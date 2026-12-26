import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import type { Profile } from "@/types/database";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export const instant = false;

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, business_name, currency, theme, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Authenticated layout profile query failed:", {
      code: profileError.code,
      message: profileError.message,
    });
  }

  return (
    <AppShell
      userEmail={user.email ?? ""}
      initialProfile={(profile as Profile | null) ?? null}
    >
      {children}
    </AppShell>
  );
}

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading BizPilot...
        </div>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
