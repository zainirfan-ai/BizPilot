import { NextRequest } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { productSchema } from "@/lib/validators";

const productPageSchema = z.object({
  items: z.array(
    z.object({
      id: z.string().uuid(),
      user_id: z.string().uuid(),
      name: z.string(),
      sku: z.string().nullable(),
      category: z.string().nullable(),
      description: z.string().nullable(),
      price: z.coerce.number(),
      cost: z.coerce.number(),
      stock: z.number().int(),
      low_stock_threshold: z.number().int(),
      is_active: z.boolean(),
      is_demo: z.boolean(),
      created_at: z.string(),
      updated_at: z.string(),
    })
  ),
  categories: z.array(z.string()),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  totalPages: z.number().int().positive(),
});

export async function GET(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const { searchParams } = request.nextUrl;
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const category = (searchParams.get("category") ?? "").trim();
  if (q.length > 150 || category.length > 80) {
    return apiError("Product search filters are too long", "VALIDATION_ERROR", 400);
  }
  const stockFilter = searchParams.get("stock") ?? "all";
  const sort = searchParams.get("sort") ?? "newest";
  const requestedPage = Number(searchParams.get("page") ?? "1");
  const requestedPageSize = Number(searchParams.get("pageSize") ?? "10");
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? Math.min(requestedPage, 2_147_483_647)
      : 1;
  const pageSize =
    Number.isSafeInteger(requestedPageSize) && requestedPageSize > 0
      ? Math.min(100, requestedPageSize)
      : 10;

  const { data, error } = await supabase.rpc("get_product_page", {
    p_q: q,
    p_category: category || "all",
    p_stock_filter: stockFilter,
    p_sort: sort,
    p_page: page,
    p_page_size: pageSize,
  });

  if (error) {
    console.error("GET /api/products query failed:", {
      code: error.code,
      message: error.message,
    });
    return apiError("Failed to load products", "DB_ERROR", 500);
  }

  const parsed = productPageSchema.safeParse(data);
  if (!parsed.success) {
    console.error("GET /api/products RPC returned an invalid response:", parsed.error.issues);
    return apiError("Failed to load products", "DB_ERROR", 500);
  }

  return apiSuccess(parsed.data);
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
