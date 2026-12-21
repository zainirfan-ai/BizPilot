import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  const { data: conv } = await supabase
    .from("chat_conversations")
    .select("id, title, created_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!conv) {
    return apiError("Conversation not found", "NOT_FOUND", 404);
  }

  const { data: messages, error } = await supabase
    .from("chat_messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("GET /api/chat/conversations/[id] error:", error.message);
    return apiError("Failed to load messages", "DB_ERROR", 500);
  }

  return apiSuccess({
    conversation: conv,
    messages: messages ?? [],
  });
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  const { data, error } = await supabase
    .from("chat_conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("DELETE /api/chat/conversations/[id] error:", error.message);
    return apiError("Failed to delete conversation", "DB_ERROR", 500);
  }
  if (!data) {
    return apiError("Conversation not found", "NOT_FOUND", 404);
  }

  return apiSuccess({ deleted: true, id: data.id });
}
