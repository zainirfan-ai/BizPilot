import type { SupabaseClient } from "@supabase/supabase-js";
import type { Order, Product } from "@/types/database";

export async function buildBusinessSnapshot(
  supabase: SupabaseClient,
  userId: string
): Promise<string> {
  const [profileRes, productsRes, customersCountRes, ordersRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("business_name, currency")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("products")
      .select("name, stock, low_stock_threshold, price")
      .eq("user_id", userId)
      .limit(200),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase
      .from("orders")
      .select(
        "order_number, status, total, created_at, customer:customers(name), order_items(product_name, quantity, unit_price)"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const queryErrors = [
    ["profile", profileRes.error],
    ["products", productsRes.error],
    ["customers", customersCountRes.error],
    ["orders", ordersRes.error],
  ] as const;
  for (const [query, error] of queryErrors) {
    if (error) {
      console.error(`Chat business snapshot ${query} query failed:`, {
        code: error.code,
        message: error.message,
      });
    }
  }
  if (queryErrors.some(([, error]) => error)) {
    throw new Error("Failed to load business data for the assistant.");
  }

  const businessName = profileRes.data?.business_name || "My Shop";
  const currency = profileRes.data?.currency || "PKR";
  const today = new Date().toISOString().slice(0, 10);

  const products = (productsRes.data ?? []) as Pick<
    Product,
    "name" | "stock" | "low_stock_threshold" | "price"
  >[];
  const totalCustomers = customersCountRes.count ?? 0;

  const orders = (ordersRes.data ?? []) as unknown as (Pick<
    Order,
    "order_number" | "status" | "total" | "created_at"
  > & {
    customer: { name: string } | null;
    order_items: { product_name: string; quantity: number; unit_price: number }[];
  })[];

  const nonCancelled = orders.filter((o) => o.status !== "cancelled");
  const totalRevenue = nonCancelled.reduce((sum, o) => sum + Number(o.total), 0);

  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const revenueThisMonth = nonCancelled
    .filter((o) => new Date(o.created_at) >= thisMonthStart)
    .reduce((sum, o) => sum + Number(o.total), 0);

  const revenueLastMonth = nonCancelled
    .filter((o) => {
      const d = new Date(o.created_at);
      return d >= lastMonthStart && d < thisMonthStart;
    })
    .reduce((sum, o) => sum + Number(o.total), 0);

  // Order counts by status
  const statusCounts: Record<string, number> = {
    pending: 0,
    paid: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };
  for (const o of orders) {
    statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
  }

  // Top 5 products in last 30 days
  const prodSales = new Map<string, { units: number; revenue: number }>();
  for (const o of nonCancelled) {
    if (new Date(o.created_at) < thirtyDaysAgo) continue;
    for (const item of o.order_items ?? []) {
      const cur = prodSales.get(item.product_name) ?? { units: 0, revenue: 0 };
      cur.units += item.quantity;
      cur.revenue += item.quantity * Number(item.unit_price);
      prodSales.set(item.product_name, cur);
    }
  }
  const topProducts = Array.from(prodSales.entries())
    .sort((a, b) => b[1].units - a[1].units)
    .slice(0, 5);

  // Low & out of stock products (max 10)
  const lowStock = products
    .filter((p) => p.stock <= p.low_stock_threshold)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 10);

  // Top 5 customers by spend (names & totals only)
  const custSpend = new Map<string, { spent: number; orders: number }>();
  for (const o of nonCancelled) {
    const name = o.customer?.name;
    if (!name) continue;
    const cur = custSpend.get(name) ?? { spent: 0, orders: 0 };
    cur.spent += Number(o.total);
    cur.orders += 1;
    custSpend.set(name, cur);
  }
  const topCustomers = Array.from(custSpend.entries())
    .sort((a, b) => b[1].spent - a[1].spent)
    .slice(0, 5);

  // 10 most recent orders
  const recentOrders = orders.slice(0, 10);

  const lines: string[] = [
    `BUSINESS OVERVIEW`,
    `- Shop Name: ${businessName}`,
    `- Currency: ${currency}`,
    `- Today's Date: ${today}`,
    `- Total Products: ${products.length}`,
    `- Total Customers: ${totalCustomers}`,
    `- Total Orders: ${orders.length} (Pending: ${statusCounts.pending}, Paid: ${statusCounts.paid}, Shipped: ${statusCounts.shipped}, Delivered: ${statusCounts.delivered}, Cancelled: ${statusCounts.cancelled})`,
    `- All-Time Revenue (non-cancelled): ${currency} ${totalRevenue.toFixed(0)}`,
    `- Revenue This Month: ${currency} ${revenueThisMonth.toFixed(0)}`,
    `- Revenue Last Month: ${currency} ${revenueLastMonth.toFixed(0)}`,
    ``,
    `TOP 5 PRODUCTS (LAST 30 DAYS)`,
    ...(topProducts.length
      ? topProducts.map(
          ([name, s]) => `- ${name}: ${s.units} units, ${currency} ${s.revenue.toFixed(0)}`
        )
      : [`- No sales in the last 30 days.`]),
    ``,
    `LOW OR OUT OF STOCK PRODUCTS (MAX 10)`,
    ...(lowStock.length
      ? lowStock.map(
          (p) => `- ${p.name}: ${p.stock} in stock (threshold: ${p.low_stock_threshold})`
        )
      : [`- All products are adequately stocked.`]),
    ``,
    `TOP 5 CUSTOMERS BY SPEND`,
    ...(topCustomers.length
      ? topCustomers.map(
          ([name, c]) => `- ${name}: ${currency} ${c.spent.toFixed(0)} (${c.orders} orders)`
        )
      : [`- No customer order totals yet.`]),
    ``,
    `10 MOST RECENT ORDERS`,
    ...(recentOrders.length
      ? recentOrders.map(
          (o) =>
            `- #${o.order_number} | ${o.customer?.name ?? "Walk-in"} | ${o.status} | ${currency} ${Number(
              o.total
            ).toFixed(0)} | ${new Date(o.created_at).toISOString().slice(0, 10)}`
        )
      : [`- No orders recorded yet.`]),
  ];

  return lines.join("\n");
}
