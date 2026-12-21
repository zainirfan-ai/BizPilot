import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { customerUpdateSchema } from "@/lib/validators";
import type { Order } from "@/types/database";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  const { data: customer, error } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("GET /api/customers/[id] error:", error.message);
    return apiError("Failed to load customer", "DB_ERROR", 500);
  }
  if (!customer) {
    return apiError("Customer not found", "NOT_FOUND", 404);
  }

  const { data: ordersData, error: ordersError } = await supabase
    .from("orders")
    .select("id, order_number, status, total, created_at, notes")
    .eq("customer_id", id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (ordersError) {
    console.error("GET /api/customers/[id] orders error:", ordersError.message);
    return apiError("Failed to load customer orders", "DB_ERROR", 500);
  }

  const orders = (ordersData ?? []) as Pick<
    Order,
    "id" | "order_number" | "status" | "total" | "created_at" | "notes"
  >[];

  const totalSpent = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total), 0);

  return apiSuccess({
    customer,
    orders,
    totalSpent,
    orderCount: orders.length,
  });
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

  const parsed = customerUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid customer data",
      "VALIDATION_ERROR",
      400
    );
  }

  const { data, error } = await supabase
    .from("customers")
    .update({
      ...parsed.data,
      phone: parsed.data.phone === undefined ? undefined : parsed.data.phone || null,
      email: parsed.data.email === undefined ? undefined : parsed.data.email || null,
      address: parsed.data.address === undefined ? undefined : parsed.data.address || null,
      notes: parsed.data.notes === undefined ? undefined : parsed.data.notes || null,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("PATCH /api/customers/[id] error:", error.message);
    return apiError("Failed to update customer", "DB_ERROR", 500);
  }
  if (!data) {
    return apiError("Customer not found", "NOT_FOUND", 404);
  }

  return apiSuccess(data);
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  const { data, error } = await supabase
    .from("customers")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("DELETE /api/customers/[id] error:", error.message);
    return apiError("Failed to delete customer", "DB_ERROR", 500);
  }
  if (!data) {
    return apiError("Customer not found", "NOT_FOUND", 404);
  }

  return apiSuccess({ deleted: true, id: data.id });
}
