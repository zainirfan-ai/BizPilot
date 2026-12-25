import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { productUpdateSchema } from "@/lib/validators";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  const { data: product, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("GET /api/products/[id] error:", error.message);
    return apiError("Failed to load product", "DB_ERROR", 500);
  }
  if (!product) {
    return apiError("Product not found", "NOT_FOUND", 404);
  }

  const { data: salesHistoryRaw } = await supabase
    .from("order_items")
    .select("id, quantity, unit_price, order:orders!inner(id, order_number, status, created_at)")
    .eq("product_id", id)
    .limit(50);

  const salesHistory = ((salesHistoryRaw ?? []) as unknown as {
    id: string;
    quantity: number;
    unit_price: number;
    order: { id: string; order_number: number; status: string; created_at: string };
  }[])
    .sort((a, b) => new Date(b.order.created_at).getTime() - new Date(a.order.created_at).getTime())
    .slice(0, 20);

  return apiSuccess({
    product,
    salesHistory,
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

  const parsed = productUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid product data",
      "VALIDATION_ERROR",
      400
    );
  }

  const { data, error } = await supabase
    .from("products")
    .update({
      ...parsed.data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error) {
    console.error("PATCH /api/products/[id] error:", error.message);
    return apiError("Failed to update product", "DB_ERROR", 500);
  }
  if (!data) {
    return apiError("Product not found", "NOT_FOUND", 404);
  }

  return apiSuccess(data);
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;
  const { id } = await context.params;

  const { data, error } = await supabase
    .from("products")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("DELETE /api/products/[id] error:", error.message);
    if (error.code === "23503") {
      return apiError(
        "This product is linked to order history and could not be removed. The order records were left unchanged.",
        "PRODUCT_IN_USE",
        409
      );
    }
    return apiError("Failed to delete product", "DB_ERROR", 500);
  }
  if (!data) {
    return apiError("Product not found", "NOT_FOUND", 404);
  }

  return apiSuccess({ deleted: true, id: data.id });
}
