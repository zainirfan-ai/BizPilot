import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { productSchema } from "@/lib/validators";
import type { Product } from "@/types/database";

export async function GET(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const { searchParams } = request.nextUrl;
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const category = (searchParams.get("category") ?? "").trim();
  const stockFilter = searchParams.get("stock") ?? "all";
  const sort = searchParams.get("sort") ?? "newest";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? "10") || 10));

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("GET /api/products query failed:", {
      code: error.code,
      message: error.message,
    });
    return apiError("Failed to load products", "DB_ERROR", 500);
  }

  const allProducts = (data ?? []) as Product[];
  const categories = Array.from(
    new Set(allProducts.map((p) => p.category).filter((c): c is string => Boolean(c && c.trim())))
  ).sort((a, b) => a.localeCompare(b));

  let filtered = allProducts;

  if (q) {
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q))
    );
  }

  if (category && category !== "all") {
    filtered = filtered.filter((p) => p.category === category);
  }

  if (stockFilter === "in") {
    filtered = filtered.filter((p) => p.stock > p.low_stock_threshold);
  } else if (stockFilter === "low") {
    filtered = filtered.filter((p) => p.stock > 0 && p.stock <= p.low_stock_threshold);
  } else if (stockFilter === "out") {
    filtered = filtered.filter((p) => p.stock === 0);
  }

  filtered = [...filtered].sort((a, b) => {
    switch (sort) {
      case "name":
        return a.name.localeCompare(b.name);
      case "price_asc":
        return Number(a.price) - Number(b.price);
      case "price_desc":
        return Number(b.price) - Number(a.price);
      case "stock_asc":
        return a.stock - b.stock;
      case "newest":
      default:
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return apiSuccess({
    items,
    categories,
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

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid product data",
      "VALIDATION_ERROR",
      400
    );
  }

  const { data, error } = await supabase
    .from("products")
    .insert({
      ...parsed.data,
      user_id: user.id,
      sku: parsed.data.sku || null,
      category: parsed.data.category || null,
      description: parsed.data.description || null,
    })
    .select("*")
    .single();

  if (error) {
    console.error("POST /api/products error:", error.message);
    return apiError("Failed to create product", "DB_ERROR", 500);
  }

  return apiSuccess(data, 201);
}
