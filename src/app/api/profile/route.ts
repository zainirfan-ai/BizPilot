import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { profileUpdateSchema } from "@/lib/validators";

export async function GET() {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const { data: existing, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("GET /api/profile error:", error.message);
    return apiError("Failed to load profile", "DB_ERROR", 500);
  }

  if (existing) {
    return apiSuccess(existing);
  }

  // Fallback: create profile if trigger did not run
  const { data: created, error: insertError } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      full_name: (user.user_metadata?.full_name as string) ?? "",
      business_name: (user.user_metadata?.business_name as string) ?? "",
    })
    .select("*")
    .single();

  if (insertError) {
    console.error("GET /api/profile fallback insert error:", insertError.message);
    return apiError("Failed to initialize profile", "DB_ERROR", 500);
  }

  return apiSuccess(created);
}

export async function PATCH(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", "INVALID_JSON", 400);
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid profile data",
      "VALIDATION_ERROR",
      400
    );
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, ...parsed.data }, { onConflict: "id" })
    .select("*")
    .single();

  if (error) {
    console.error("PATCH /api/profile error:", error.message);
    return apiError("Failed to update profile", "DB_ERROR", 500);
  }

  return apiSuccess(data);
}

const deleteDataSchema = z.object({
  confirm: z.literal("DELETE"),
});

export async function DELETE(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", "INVALID_JSON", 400);
  }

  const parsed = deleteDataSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("Type DELETE to confirm data deletion", "VALIDATION_ERROR", 400);
  }

  const tables = ["chat_messages", "chat_conversations", "orders", "customers", "products"] as const;
  for (const table of tables) {
    const { error } = await supabase.from(table).delete().eq("user_id", user.id);
    if (error) {
      console.error(`DELETE /api/profile (${table}) error:`, error.message);
      return apiError(`Failed to clear ${table}`, "DB_ERROR", 500);
    }
  }

  return apiSuccess({ cleared: true });
}
