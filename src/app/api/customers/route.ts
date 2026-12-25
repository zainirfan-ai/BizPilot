import { NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { customerSchema } from "@/lib/validators";
import type { Customer } from "@/types/database";

export async function GET(request: NextRequest) {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const { searchParams } = request.nextUrl;
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const pageSize = Math.min(100, Math.max(1, Number(searchParams.get("pageSize") ?? "10") || 10));

  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("GET /api/customers query failed:", {
      code: error.code,
      message: error.message,
    });
    return apiError("Failed to load customers", "DB_ERROR", 500);
  }

  let filtered = (data ?? []) as Customer[];
  if (q) {
    filtered = filtered.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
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

  const parsed = customerSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid customer data",
      "VALIDATION_ERROR",
      400
    );
  }

  const { data, error } = await supabase
    .from("customers")
    .insert({
      ...parsed.data,
      user_id: user.id,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      address: parsed.data.address || null,
      notes: parsed.data.notes || null,
    })
    .select("*")
    .single();

  if (error) {
    console.error("POST /api/customers error:", error.message);
    return apiError("Failed to create customer", "DB_ERROR", 500);
  }

  return apiSuccess(data, 201);
}
