import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import type { Order, Product } from "@/types/database";

export async function GET() {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const [productsRes, customersRes, ordersRes] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, sku, stock, low_stock_threshold, is_demo")
      .eq("user_id", user.id),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase
      .from("orders")
      .select(
        "id, order_number, status, total, created_at, is_demo, customer:customers(name), order_items(product_name, quantity, unit_price)"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  const queryErrors = [
    ["products", productsRes.error],
    ["customers", customersRes.error],
    ["orders", ordersRes.error],
  ] as const;
  for (const [query, error] of queryErrors) {
    if (error) {
      console.error(`GET /api/dashboard ${query} query failed:`, {
        code: error.code,
        message: error.message,
      });
    }
  }
  if (queryErrors.some(([, error]) => error)) {
    return apiError("Failed to load dashboard data", "DB_ERROR", 500);
  }

  const products = (productsRes.data ?? []) as Pick<
    Product,
    "id" | "name" | "sku" | "stock" | "low_stock_threshold" | "is_demo"
  >[];
  const totalCustomers = customersRes.count ?? 0;
  const orders = (ordersRes.data ?? []) as unknown as (Pick<
    Order,
    "id" | "order_number" | "status" | "total" | "created_at"
  > & {
    is_demo: boolean;
    customer: { name: string } | null;
    order_items: { product_name: string; quantity: number; unit_price: number }[];
  })[];

  const nonCancelled = orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = nonCancelled.reduce((sum, o) => sum + Number(o.total), 0);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const ordersThisMonth = nonCancelled.filter(
    (o) => new Date(o.created_at) >= monthStart
  ).length;

  const lowStockProducts = products
    .filter((p) => p.stock <= p.low_stock_threshold)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 10)
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      stock: p.stock,
      low_stock_threshold: p.low_stock_threshold,
    }));

  const lowStockCount = products.filter((p) => p.stock <= p.low_stock_threshold).length;

  // Build 30-day revenue series (oldest -> newest, missing days filled with 0)
  const dayMap = new Map<string, number>();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    dayMap.set(iso, 0);
  }

  for (const order of nonCancelled) {
    const iso = new Date(order.created_at).toISOString().slice(0, 10);
    if (dayMap.has(iso)) {
      dayMap.set(iso, (dayMap.get(iso) ?? 0) + Number(order.total));
    }
  }

  const revenueLast30Days = Array.from(dayMap.entries()).map(([iso, revenue]) => {
    const dateObj = new Date(`${iso}T00:00:00`);
    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(dateObj);
    return { date: label, iso, revenue };
  });

  // Top 5 products by units sold
  const productSales = new Map<string, { name: string; units: number; revenue: number }>();
  for (const order of nonCancelled) {
    for (const item of order.order_items ?? []) {
      const existing = productSales.get(item.product_name) ?? {
        name: item.product_name,
        units: 0,
        revenue: 0,
      };
      existing.units += item.quantity;
      existing.revenue += item.quantity * Number(item.unit_price);
      productSales.set(item.product_name, existing);
    }
  }

  const topProducts = Array.from(productSales.values())
    .sort((a, b) => b.units - a.units)
    .slice(0, 5);

  const recentOrders = orders.slice(0, 5).map((o) => ({
    id: o.id,
    order_number: o.order_number,
    customer_name: o.customer?.name ?? "Walk-in customer",
    status: o.status,
    total: Number(o.total),
    created_at: o.created_at,
    is_demo: o.is_demo,
  }));

  return apiSuccess({
    totalRevenue,
    ordersThisMonth,
    totalProducts: products.length,
    totalCustomers,
    lowStockCount,
    revenueLast30Days,
    topProducts,
    recentOrders,
    lowStockProducts,
  });
}
