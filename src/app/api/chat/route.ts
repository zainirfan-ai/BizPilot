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

  const limit = checkRateLimit(user.id, 20, 60_000);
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

  if (!conversationId) {
    const title = parsed.data.message.slice(0, 40);
    const { data: conv, error: convError } = await supabase
      .from("chat_conversations")
      .insert({ user_id: user.id, title })
      .select("id")
      .single();

    if (convError || !conv) {
      console.error("POST /api/chat create conversation error:", convError?.message);
      return apiError("Failed to start conversation", "DB_ERROR", 500);
    }
    conversationId = conv.id;
  } else {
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

  // Save user message
  const { error: userMsgError } = await supabase.from("chat_messages").insert({
    conversation_id: conversationId,
    user_id: user.id,
    role: "user",
    content: parsed.data.message,
  });

  if (userMsgError) {
    console.error("POST /api/chat save user message error:", userMsgError.message);
    return apiError("Failed to save message", "DB_ERROR", 500);
  }

  // Load last 10 messages for short-term memory
  const { data: historyRows } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  const history = [...(historyRows ?? [])].reverse().map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  try {
    const snapshot = await buildBusinessSnapshot(supabase, user.id);
    const systemPrompt = buildSystemPrompt(snapshot);

    const { content } = await generateBusinessReply([
      { role: "system", content: systemPrompt },
      ...history,
    ]);

    const { data: savedReply, error: replyError } = await supabase
      .from("chat_messages")
      .insert({
        conversation_id: conversationId,
        user_id: user.id,
        role: "assistant",
        content,
      })
      .select("id, role, content, created_at")
      .single();

    if (replyError || !savedReply) {
      console.error("POST /api/chat save assistant message error:", replyError?.message);
      return apiError("Failed to save AI response", "DB_ERROR", 500);
    }

    return apiSuccess({
      conversationId,
      message: savedReply,
    });
  } catch (err) {
    console.error("POST /api/chat OpenRouter error:", err instanceof Error ? err.message : err);
    return apiError(
      "The AI assistant is temporarily unavailable. Please try again in a moment.",
      "AI_UNAVAILABLE",
      503
    );
  }
}
