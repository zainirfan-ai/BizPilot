import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function getSafeNextPath(value: string | null): string {
  if (!value) return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  try {
    const url = new URL(value, "http://localhost");
    return url.pathname + url.search + url.hash;
  } catch {
    return "/dashboard";
  }
}

function getTrustedOrigin(requestUrl: URL): string {
  const allowedOrigins = new Set<string>();
  const configuredUrls = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_APP_URL,
  ];

  for (const value of configuredUrls) {
    if (!value) continue;
    try {
      allowedOrigins.add(new URL(value).origin);
    } catch {
      console.error("Ignoring invalid configured auth redirect URL.");
    }
  }

  for (const host of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
    if (!host) continue;
    try {
      allowedOrigins.add(new URL(`https://${host}`).origin);
    } catch {
      console.error("Ignoring invalid Vercel auth redirect host.");
    }
  }

  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:3000");
    allowedOrigins.add("http://127.0.0.1:3000");
  }

  if (allowedOrigins.has(requestUrl.origin)) {
    return requestUrl.origin;
  }

  const productionUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://bizpilot-alpha.vercel.app";
  try {
    return new URL(productionUrl).origin;
  } catch {
    return "https://bizpilot-alpha.vercel.app";
  }
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const { searchParams } = requestUrl;
  const trustedOrigin = getTrustedOrigin(requestUrl);
  const code = searchParams.get("code");
  const next = getSafeNextPath(searchParams.get("next") ?? searchParams.get("redirect"));

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(next, trustedOrigin));
      }
      console.error("Auth callback exchange error:", error.message);
    } catch (err) {
      console.error(
        "Auth callback unexpected error:",
        err instanceof Error ? err.name : "Unknown error"
      );
    }
  }

  return NextResponse.redirect(
    new URL("/login?error=auth_callback_failed", trustedOrigin)
  );
}
