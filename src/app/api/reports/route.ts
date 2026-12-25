import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import type { Order, Product } from "@/types/database";

export async function GET(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const range = request.nextUrl.searchParams.get("range") ?? "30d";
  const now = new Date();
  let startDate: Date | null = null;

  if (range === "7d") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (range === "30d") {
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  } else if (range === "90d") {
    startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  }

  const [productsRes, ordersRes] = await Promise.all([
    supabase.from("products").select("id, name, category, cost, price, stock").eq("user_id", user.id),
    supabase
      .from("orders")
      .select("id, status, total, created_at, order_items(product_id, product_name, quantity, unit_price)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const queryErrors = [
    ["products", productsRes.error],
    ["orders", ordersRes.error],
  ] as const;
  for (const [query, error] of queryErrors) {
    if (error) {
      console.error(`GET /api/reports ${query} query failed:`, {
        code: error.code,
        message: error.message,
      });
    }
  }
  if (queryErrors.some(([, error]) => error)) {
    return apiError("Failed to generate report", "DB_ERROR", 500);
  }

  const products = (productsRes.data ?? []) as Pick<
    Product,
    "id" | "name" | "category" | "cost" | "price" | "stock"
  >[];
  const productMap = new Map(products.map((p) => [p.id, p]));

  const allOrders = (ordersRes.data ?? []) as unknown as (Pick<
    Order,
    "id" | "status" | "total" | "created_at"
  > & {
    order_items: {
      product_id: string | null;
      product_name: string;
      quantity: number;
      unit_price: number;
    }[];
  })[];

  const filteredOrders = startDate
    ? allOrders.filter((o) => new Date(o.created_at) >= startDate)
    : allOrders;

  const nonCancelled = filteredOrders.filter((o) => o.status !== "cancelled");

  let revenue = 0;
  let cogs = 0;
  let unitsSold = 0;

  const categoryMap = new Map<
    string,
    { category: string; units: number; revenue: number; profit: number }
  >();

  for (const order of nonCancelled) {
    revenue += Number(order.total);
    for (const item of order.order_items ?? []) {
      const prod = item.product_id ? productMap.get(item.product_id) : undefined;
      const unitCost = prod ? Number(prod.cost) : 0;
      const itemRevenue = Number(item.unit_price) * item.quantity;
      const itemCost = unitCost * item.quantity;
      const itemProfit = itemRevenue - itemCost;

      cogs += itemCost;
      unitsSold += item.quantity;

      const cat = prod?.category?.trim() || "Uncategorized";
      const existing = categoryMap.get(cat) ?? {
        category: cat,
        units: 0,
        revenue: 0,
        profit: 0,
      };
      existing.units += item.quantity;
      existing.revenue += itemRevenue;
      existing.profit += itemProfit;
      categoryMap.set(cat, existing);
    }
  }

  const grossProfit = revenue - cogs;
  const marginPercent = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  const avgOrderValue = nonCancelled.length > 0 ? revenue / nonCancelled.length : 0;
  const inventoryValue = products.reduce(
    (sum, p) => sum + Number(p.cost) * p.stock,
    0
  );

  const statusBreakdown = {
    pending: 0,
    paid: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };
  for (const o of filteredOrders) {
    statusBreakdown[o.status] = (statusBreakdown[o.status] ?? 0) + 1;
  }

  const categories = Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue);

  return apiSuccess({
    range,
    orderCount: nonCancelled.length,
    cancelledCount: statusBreakdown.cancelled,
    unitsSold,
    revenue,
    cogs,
    grossProfit,
    marginPercent,
    avgOrderValue,
    inventoryValue,
    statusBreakdown,
    categories,
  });
}
