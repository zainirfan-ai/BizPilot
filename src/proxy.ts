import { NextRequest, type NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

const NONCE_PREFIXES = [
  "/dashboard",
  "/products",
  "/customers",
  "/orders",
  "/assistant",
  "/settings",
  "/reports",
  "/help",
  "/chat",
];

function needsNonce(pathname: string): boolean {
  return NONCE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function createCsp(nonce: string, supabaseOrigin: string): string {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'sha256-l9JD+MLgUmryWEvOH6ZwGVVJD3lNhj41f3O+L+pTxWc='`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${supabaseOrigin}`,
  ].join("; ");
}

function getSupabaseOrigin(): string {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    return url ? new URL(url).origin : "https://*.supabase.co";
  } catch {
    console.error("Invalid NEXT_PUBLIC_SUPABASE_URL; using the default CSP Supabase host.");
    return "https://*.supabase.co";
  }
}

export async function proxy(request: NextRequest) {
  if (!needsNonce(request.nextUrl.pathname)) {
    return updateSession(request);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const cspHeader = createCsp(nonce, getSupabaseOrigin());
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);
  const forwardedRequest = new NextRequest(request, { headers: requestHeaders });
  const response: NextResponse = await updateSession(forwardedRequest);
  response.headers.set("Content-Security-Policy", cspHeader);
  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/products/:path*",
    "/customers/:path*",
    "/orders/:path*",
    "/assistant/:path*",
    "/settings/:path*",
    "/reports/:path*",
    "/help/:path*",
    "/chat/:path*",
    "/login",
    "/signup",
    "/forgot-password",
  ],
};
