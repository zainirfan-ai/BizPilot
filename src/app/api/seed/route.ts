import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function POST() {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  // Idempotent guard: only seed if user has 0 products
  const { count, error: countError } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  if (countError) {
    console.error("POST /api/seed count error:", countError.message);
    return apiError("Failed to check existing data", "DB_ERROR", 500);
  }

  if ((count ?? 0) > 0) {
    return apiSuccess({
      seeded: false,
      message: "Sample data skipped because you already have products.",
    });
  }

  const { data: products, error: prodError } = await supabase
    .from("products")
    .insert([
      {
        user_id: user.id,
        name: "Oud Royal Perfume 100ml",
        sku: "PRF-001",
        category: "Perfumes",
        price: 4500,
        cost: 2600,
        stock: 18,
        low_stock_threshold: 5,
      },
      {
        user_id: user.id,
        name: "Rose Musk Attar 12ml",
        sku: "PRF-002",
        category: "Perfumes",
        price: 1800,
        cost: 900,
        stock: 3,
        low_stock_threshold: 5,
      },
      {
        user_id: user.id,
        name: "Peshawari Classic Chappal",
        sku: "SND-001",
        category: "Sandals",
        price: 3800,
        cost: 2200,
        stock: 12,
        low_stock_threshold: 4,
      },
      {
        user_id: user.id,
        name: "Quilted Crossbody Tote",
        sku: "BAG-001",
        category: "Bags",
        price: 4200,
        cost: 2400,
        stock: 9,
        low_stock_threshold: 4,
      },
      {
        user_id: user.id,
        name: "Silk Floral Hijab Scarf",
        sku: "ACC-001",
        category: "Accessories",
        price: 1350,
        cost: 680,
        stock: 25,
        low_stock_threshold: 6,
      },
      {
        user_id: user.id,
        name: "Gold-Plated Hoop Earrings",
        sku: "ACC-002",
        category: "Accessories",
        price: 950,
        cost: 400,
        stock: 0,
        low_stock_threshold: 5,
      },
    ])
    .select("id, name, price");

  if (prodError || !products?.length) {
    console.error("POST /api/seed products error:", prodError?.message);
    return apiError("Failed to seed sample products", "DB_ERROR", 500);
  }

  const { data: customers, error: custError } = await supabase
    .from("customers")
    .insert([
      {
        user_id: user.id,
        name: "Ayesha Siddiqui",
        phone: "+92 300 4128901",
        email: "ayesha@example.com",
        address: "Gulberg III, Lahore",
      },
      {
        user_id: user.id,
        name: "Bilal Ahmed",
        phone: "+92 321 9845120",
        email: "bilal@example.com",
        address: "DHA Phase 5, Karachi",
      },
      {
        user_id: user.id,
        name: "Fatima Tariq",
        phone: "+92 333 5512340",
        address: "F-10 Markaz, Islamabad",
      },
      {
        user_id: user.id,
        name: "Zainab Raza",
        phone: "+92 301 6623490",
        address: "Clifton Block 4, Karachi",
      },
    ])
    .select("id");

  if (custError || !customers?.length) {
    console.error("POST /api/seed customers error:", custError?.message);
    return apiError("Failed to seed sample customers", "DB_ERROR", 500);
  }

  const now = Date.now();
  const sampleOrders = [
    { daysAgo: 18, custIdx: 0, prodIdx: 0, qty: 2, status: "delivered" },
    { daysAgo: 14, custIdx: 1, prodIdx: 2, qty: 1, status: "delivered" },
    { daysAgo: 10, custIdx: 2, prodIdx: 3, qty: 1, status: "paid" },
    { daysAgo: 6, custIdx: 3, prodIdx: 4, qty: 3, status: "shipped" },
    { daysAgo: 2, custIdx: 0, prodIdx: 1, qty: 2, status: "pending" },
    { daysAgo: 1, custIdx: 1, prodIdx: 0, qty: 1, status: "paid" },
  ];

  for (const s of sampleOrders) {
    const prod = products[s.prodIdx];
    const cust = customers[s.custIdx];
    const total = Number(prod.price) * s.qty;
    const createdAt = new Date(now - s.daysAgo * 24 * 60 * 60 * 1000).toISOString();

    const { data: order } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        customer_id: cust.id,
        status: s.status,
        total,
        created_at: createdAt,
      })
      .select("id")
      .single();

    if (order) {
      await supabase.from("order_items").insert({
        order_id: order.id,
        product_id: prod.id,
        product_name: prod.name,
        quantity: s.qty,
        unit_price: prod.price,
      });
    }
  }

  return apiSuccess({
    seeded: true,
    message: "Sample products, customers, and orders loaded!",
  });
}
