import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { createOrderSchema } from "@/lib/validators";
import type { Order } from "@/types/database";

export async function GET(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const { searchParams } = request.nextUrl;
  const status = (searchParams.get("status") ?? "all").trim();
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const from = (searchParams.get("from") ?? "").trim();
  const to = (searchParams.get("to") ?? "").trim();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? "10") || 10));

  let query = supabase
    .from("orders")
    .select(
      "*, customer:customers(id, name, phone, email), order_items(id, product_id, product_name, quantity, unit_price)"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }
  if (from) {
    query = query.gte("created_at", new Date(from).toISOString());
  }
  if (to) {
    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);
    query = query.lte("created_at", toDate.toISOString());
  }

  const { data, error } = await query;

  if (error) {
    console.error("GET /api/orders query failed:", {
      code: error.code,
      message: error.message,
    });
    return apiError("Failed to load orders", "DB_ERROR", 500);
  }

  let filtered = (data ?? []) as Order[];
  if (q) {
    filtered = filtered.filter((o) => {
      const orderNum = String(o.order_number);
      const custName = o.customer?.name?.toLowerCase() ?? "";
      return orderNum.includes(q.replace("#", "")) || custName.includes(q);
    });
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return apiSuccess({
    items,
    total,
    page: safePage,
    pageSize,
    totalPages,
  });
}

export async function POST(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("Invalid JSON body", "INVALID_JSON", 400);
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid order data",
      "VALIDATION_ERROR",
      400
    );
  }

  const { data: orderId, error } = await supabase.rpc("create_order", {
    p_customer_id: parsed.data.customer_id ?? null,
    p_notes: parsed.data.notes ?? null,
    p_items: parsed.data.items,
  });

  if (error) {
    console.error("POST /api/orders rpc error:", error.message);
    const isStockOrBusinessError =
      error.message.includes("Not enough stock") ||
      error.message.includes("not found") ||
      error.message.includes("at least one item");
    return apiError(
      error.message || "Failed to create order",
      isStockOrBusinessError ? "ORDER_ERROR" : "DB_ERROR",
      isStockOrBusinessError ? 409 : 500
    );
  }

  return apiSuccess({ id: orderId }, 201);
}
