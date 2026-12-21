import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  const { error } = await supabase.rpc("cancel_order", { p_order_id: id });

  if (error) {
    console.error("POST /api/orders/[id]/cancel rpc error:", error.message);
    const isBusinessError =
      error.message.includes("not found") || error.message.includes("already cancelled");
    return apiError(
      error.message || "Failed to cancel order",
      isBusinessError ? "ORDER_ERROR" : "DB_ERROR",
      isBusinessError ? 409 : 500
    );
  }

  const { data: updated } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  return apiSuccess(updated);
}
