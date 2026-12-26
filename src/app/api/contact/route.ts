import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  message: z.string().trim().min(10).max(2000),
  website: z.string().max(0).optional(),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-real-ip")?.trim() || "unknown";
  let limit: Awaited<ReturnType<typeof checkRateLimit>>;
  try {
    limit = await checkRateLimit(`contact:${ip}`, 5, 60_000);
  } catch (err) {
    console.error(
      "POST /api/contact rate limit check failed:",
      err instanceof Error ? err.name : "Unknown error"
    );
    return apiError("Request protection is temporarily unavailable.", "RATE_LIMIT_UNAVAILABLE", 503);
  }
  if (!limit.allowed) {
    return apiError("Too many messages. Please wait a minute and try again.", "RATE_LIMITED", 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid request body", "INVALID_JSON", 400);
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "Please enter your name, a valid email address, and a message of at least 10 characters.",
      "VALIDATION_ERROR",
      400
    );
  }

  // Honeypot: silently accept spam bot submissions.
  if (parsed.data.website) {
    return apiSuccess({ ok: true });
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("contact_messages").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      message: parsed.data.message,
    });

    if (error) {
      // Table may not exist yet in user's DB; log server-side but return friendly message.
      console.error("Contact form insert error:", error.message);
      return apiError("Could not save your message right now. Please try again later.", "DB_ERROR", 500);
    }

    return apiSuccess({ ok: true });
  } catch (err) {
    console.error(
      "Contact form unexpected error:",
      err instanceof Error ? err.name : "Unknown error"
    );
    return apiError("Could not send your message right now. Please try again later.", "SERVER_ERROR", 500);
  }
}
