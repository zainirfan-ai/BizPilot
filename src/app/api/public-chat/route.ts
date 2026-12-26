import { NextRequest } from "next/server";
import { apiError } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { getPublicShop, buildPublicShopPrompt } from "@/lib/public-shop";
import { streamBusinessReply } from "@/lib/openrouter";
import { publicChatRequestSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", "INVALID_JSON", 400);
  }

  const parsed = publicChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid chat message",
      "VALIDATION_ERROR",
      400
    );
  }

  const clientIp = request.headers.get("x-real-ip")?.trim() || "unknown";
  let limit: Awaited<ReturnType<typeof checkRateLimit>>;
  try {
    limit = await checkRateLimit(`public-shop-chat:${clientIp}`, 10, 60_000);
  } catch (err) {
    console.error(
      "POST /api/public-chat rate limit check failed:",
      err instanceof Error ? err.name : "Unknown error"
    );
    return apiError("Request protection is temporarily unavailable.", "RATE_LIMIT_UNAVAILABLE", 503);
  }
  if (!limit.allowed) {
    return apiError(
      `You're sending messages too quickly. Please try again in ${limit.retryAfterSeconds} seconds.`,
      "RATE_LIMITED",
      429
    );
  }

  let shop;
  try {
    shop = await getPublicShop(parsed.data.shopId);
  } catch (err) {
    console.error(
      "POST /api/public-chat shop lookup failed:",
      err instanceof Error ? err.message : err
    );
    return apiError(
      "This shop's chat is temporarily unavailable. Please try again later.",
      "SHOP_UNAVAILABLE",
      503
    );
  }
  if (!shop) return apiError("Shop not found", "NOT_FOUND", 404);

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
        for await (const chunk of streamBusinessReply(
          [
            { role: "system", content: buildPublicShopPrompt(shop) },
            { role: "user", content: parsed.data.message },
          ],
          abortController.signal
        )) {
          content += chunk;
          send("delta", { content: chunk });
        }
        if (cancelled || abortController.signal.aborted) return;
        if (!content.trim()) throw new Error("The AI service returned an empty response.");
        send("done", {});
      } catch (err) {
        if (cancelled || abortController.signal.aborted) return;
        console.error(
          "POST /api/public-chat AI request failed:",
          err instanceof Error ? err.message : err
        );
        send("error", {
          message:
            err instanceof Error && err.message.includes("not configured")
              ? "The shop assistant is not available yet."
              : "The shop assistant is temporarily unavailable. Please try again.",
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
