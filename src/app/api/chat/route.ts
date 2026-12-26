import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { chatRequestSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/rate-limit";
import { buildBusinessSnapshot } from "@/lib/chat-context";
import { buildSystemPrompt, generateBusinessReply } from "@/lib/openrouter";

export async function POST(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  let limit: Awaited<ReturnType<typeof checkRateLimit>>;
  try {
    limit = await checkRateLimit(user.id, 20, 60_000);
  } catch (err) {
    console.error(
      "POST /api/chat rate limit check failed:",
      err instanceof Error ? err.name : "Unknown error"
    );
    return apiError("Request protection is temporarily unavailable.", "RATE_LIMIT_UNAVAILABLE", 503);
  }
  if (!limit.allowed) {
    return apiError(
      `Too many requests. Please wait ${limit.retryAfterSeconds} seconds and try again.`,
      "RATE_LIMITED",
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", "INVALID_JSON", 400);
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid chat message",
      "VALIDATION_ERROR",
      400
    );
  }

  let conversationId = parsed.data.conversationId;
  if (conversationId) {
    const { data: existingConv, error: checkError } = await supabase
      .from("chat_conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (checkError || !existingConv) {
      return apiError("Conversation not found", "NOT_FOUND", 404);
    }
  }

  let historyRows: { role: string; content: string }[] = [];
  let snapshot: string;
  try {
    const historyQuery = conversationId
      ? supabase
          .from("chat_messages")
          .select("role, content")
          .eq("conversation_id", conversationId)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(10)
      : Promise.resolve({ data: [], error: null });

    const [businessSnapshot, historyResult] = await Promise.all([
      buildBusinessSnapshot(supabase, user.id),
      historyQuery,
    ]);

    if (historyResult.error) {
      console.error("POST /api/chat history query failed:", {
        code: historyResult.error.code,
        message: historyResult.error.message,
      });
      return apiError("Failed to load conversation history", "DB_ERROR", 500);
    }

    snapshot = businessSnapshot;
    historyRows = historyResult.data ?? [];
  } catch (err) {
    console.error("POST /api/chat context load failed:", err instanceof Error ? err.message : err);
    return apiError("Failed to load chat context", "DB_ERROR", 500);
  }

  const history = [...historyRows].reverse().map((message) => ({
    role: message.role as "user" | "assistant",
    content: message.content,
  }));

  let content: string;
  try {
    const reply = await generateBusinessReply([
      { role: "system", content: buildSystemPrompt(snapshot) },
      ...history,
      { role: "user", content: parsed.data.message },
    ]);
    content = reply.content;
  } catch (err) {
    console.error("POST /api/chat AI request failed:", err instanceof Error ? err.message : err);
    return apiError(
      "The AI assistant is temporarily unavailable. Please try again in a moment.",
      "AI_UNAVAILABLE",
      503
    );
  }

  if (!conversationId) {
    const { data: conv, error: convError } = await supabase
      .from("chat_conversations")
      .insert({ user_id: user.id, title: parsed.data.message.slice(0, 40) })
      .select("id")
      .single();

    if (convError || !conv) {
      console.error("POST /api/chat create conversation error:", {
        code: convError?.code,
        message: convError?.message,
      });
      return apiError("Failed to start conversation", "DB_ERROR", 500);
    }
    conversationId = conv.id;
  }

  const { data: savedMessages, error: messagesError } = await supabase
    .from("chat_messages")
    .insert([
      {
        conversation_id: conversationId,
        user_id: user.id,
        role: "user",
        content: parsed.data.message,
      },
      {
        conversation_id: conversationId,
        user_id: user.id,
        role: "assistant",
        content,
      },
    ])
    .select("id, role, content, created_at");

  if (messagesError || !savedMessages) {
    console.error("POST /api/chat save messages error:", {
      code: messagesError?.code,
      message: messagesError?.message,
    });
    return apiError("Failed to save the conversation", "DB_ERROR", 500);
  }

  const userMessage = savedMessages.find((message) => message.role === "user");
  const assistantMessage = savedMessages.find((message) => message.role === "assistant");
  if (!userMessage || !assistantMessage) {
    console.error("POST /api/chat insert did not return both messages.");
    return apiError("Failed to save the conversation", "DB_ERROR", 500);
  }

  return apiSuccess({
    conversationId,
    userMessage,
    message: assistantMessage,
  });
}
