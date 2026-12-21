import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if middleware is refreshing user sessions.
          }
        },
      },
    }
  );
}

export async function requireUser() {
  const supabase = await createClient();
  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        user: null,
        supabase,
        errorResponse: NextResponse.json(
          {
            data: null,
            error: { message: "Authentication required", code: "UNAUTHORIZED" },
          },
          { status: 401 }
        ),
      };
    }

    return { user, supabase, errorResponse: null };
  } catch (err) {
    console.error("requireUser error:", err);
    return {
      user: null,
      supabase,
      errorResponse: NextResponse.json(
        {
          data: null,
          error: { message: "Authentication service unavailable", code: "AUTH_ERROR" },
        },
        { status: 401 }
      ),
    };
  }
}
