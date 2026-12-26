import { NextRequest } from "next/server";
import { apiError } from "@/lib/api-response";
import { buildBusinessSnapshot } from "@/lib/chat-context";
import { streamBusinessReply, buildSystemPrompt } from "@/lib/openrouter";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/supabase/server";
import { chatRequestSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  let limit: Awaited<ReturnType<typeof checkRateLimit>>;
  try {
    limit = await checkRateLimit(user.id, 20, 60_000);
  } catch (err) {
    console.error(
      "POST /api/chat/stream rate limit check failed:",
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

  let conversation: { id: string; user_id: string; title: string; created_at: string } | null = null;
  if (parsed.data.conversationId) {
    const { data, error } = await supabase
      .from("chat_conversations")
      .select("id, user_id, title, created_at")
      .eq("id", parsed.data.conversationId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      return apiError("Conversation not found", "NOT_FOUND", 404);
    }
    conversation = data;
  }

  let snapshot: string;
  let historyRows: { role: string; content: string }[] = [];
  try {
    const historyQuery = conversation
      ? supabase
          .from("chat_messages")
          .select("role, content")
          .eq("conversation_id", conversation.id)
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(10)
      : Promise.resolve({ data: [], error: null });
    const [businessSnapshot, historyResult] = await Promise.all([
      buildBusinessSnapshot(supabase, user.id),
      historyQuery,
    ]);

    if (historyResult.error) {
      console.error("POST /api/chat/stream history query failed:", {
        code: historyResult.error.code,
        message: historyResult.error.message,
      });
      return apiError("Failed to load conversation history", "DB_ERROR", 500);
    }

    snapshot = businessSnapshot;
    historyRows = historyResult.data ?? [];
  } catch (err) {
    console.error(
      "POST /api/chat/stream context load failed:",
      err instanceof Error ? err.message : err
    );
    return apiError("Failed to load chat context", "DB_ERROR", 500);
  }

  const messages = [
    { role: "system" as const, content: buildSystemPrompt(snapshot) },
    ...[...historyRows].reverse().map((message) => ({
      role: message.role as "user" | "assistant",
      content: message.content,
    })),
    { role: "user" as const, content: parsed.data.message },
  ];
  const encoder = new TextEncoder();
  const abortController = new AbortController();
  let cancelled = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        if (!cancelled) {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        }
      };

      let content = "";
      try {
        for await (const chunk of streamBusinessReply(messages, abortController.signal)) {
          content += chunk;
          send("delta", { content: chunk });
        }

        if (cancelled || abortController.signal.aborted) return;
        if (!content.trim()) throw new Error("The AI service returned an empty response.");

        if (!conversation) {
          const { data, error } = await supabase
            .from("chat_conversations")
            .insert({ user_id: user.id, title: parsed.data.message.slice(0, 40) })
            .select("id, user_id, title, created_at")
            .single();

          if (error || !data) {
            console.error("POST /api/chat/stream create conversation failed:", {
              code: error?.code,
              message: error?.message,
            });
            send("error", { message: "Failed to save this conversation. Please try again." });
            return;
          }
          conversation = data;
        }

        const { data: savedMessages, error } = await supabase
          .from("chat_messages")
          .insert([
            {
              conversation_id: conversation.id,
              user_id: user.id,
              role: "user",
              content: parsed.data.message,
            },
            {
              conversation_id: conversation.id,
              user_id: user.id,
              role: "assistant",
              content,
            },
          ])
          .select("id, role, content, created_at");

        if (error || !savedMessages) {
          console.error("POST /api/chat/stream save messages failed:", {
            code: error?.code,
            message: error?.message,
          });
          send("error", {
            message: "The response could not be saved. Please try again.",
          });
          return;
        }

        const userMessage = savedMessages.find((message) => message.role === "user");
        const assistantMessage = savedMessages.find((message) => message.role === "assistant");
        if (!userMessage || !assistantMessage) {
          send("error", {
            message: "The response could not be saved. Please try again.",
          });
          return;
        }

        send("done", { conversation, userMessage, assistantMessage });
      } catch (err) {
        if (cancelled || abortController.signal.aborted) return;
        console.error(
          "POST /api/chat/stream AI request failed:",
          err instanceof Error ? err.message : err
        );
        send("error", {
          message:
            err instanceof Error && err.message.includes("not configured")
              ? "The AI assistant is not configured yet. Please contact your shop owner."
              : "The AI assistant is temporarily unavailable. Please try again in a moment.",
        });
      } finally {
        if (!cancelled) controller.close();
      }
    },
    cancel() {
      cancelled = true;
      abortController.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
