import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { orderStatusUpdateSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  const { data, error } = await supabase
    .from("orders")
    .select(
      "*, customer:customers(id, name, phone, email, address), order_items(id, product_id, product_name, quantity, unit_price)"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("GET /api/orders/[id] error:", error.message);
    return apiError("Failed to load order", "DB_ERROR", 500);
  }
  if (!data) {
    return apiError("Order not found", "NOT_FOUND", 404);
  }

  return apiSuccess(data);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", "INVALID_JSON", 400);
  }

  const parsed = orderStatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid status",
      "VALIDATION_ERROR",
      400
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("orders")
    .select("id, status")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (fetchError) {
    return apiError("Failed to check order", "DB_ERROR", 500);
  }
  if (!existing) {
    return apiError("Order not found", "NOT_FOUND", 404);
  }
  if (existing.status === "cancelled") {
    return apiError("Cancelled orders cannot change status", "ORDER_CANCELLED", 409);
  }

  const { data, error } = await supabase
    .from("orders")
    .update({ status: parsed.data.status })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    console.error("PATCH /api/orders/[id] error:", error.message);
    return apiError("Failed to update order status", "DB_ERROR", 500);
  }

  return apiSuccess(data);
}

export async function DELETE() {
  return apiError("Orders cannot be deleted; cancel the order instead", "METHOD_NOT_ALLOWED", 405);
}
