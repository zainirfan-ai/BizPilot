import { requireUser } from "@/lib/supabase/server";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function GET() {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const { count, error } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("is_demo", true);

  if (error) {
    console.error("GET /api/seed demo status query failed:", {
      code: error.code,
      message: error.message,
    });
    return apiError("Failed to check demo data", "DB_ERROR", 500);
  }

  return apiSuccess({ hasDemoData: (count ?? 0) > 0 });
}

export async function POST() {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const { data: seeded, error } = await supabase.rpc("load_demo_data");
  if (error) {
    console.error("POST /api/seed demo data error:", {
      code: error.code,
      message: error.message,
    });
    return apiError("Failed to load demo data", "DB_ERROR", 500);
  }

  return apiSuccess({
    seeded,
    message: seeded
      ? "Demo products, customers, and orders added to your shop."
      : "Demo data is already loaded. Remove it before loading it again.",
  });
}

export async function DELETE() {
  const { user, supabase, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse!;

  const { data, error } = await supabase.rpc("remove_demo_data");
  if (error) {
    console.error("DELETE /api/seed demo data error:", {
      code: error.code,
      message: error.message,
    });
    return apiError("Failed to remove demo data", "DB_ERROR", 500);
  }

  return apiSuccess({ removed: true, counts: data });
}
