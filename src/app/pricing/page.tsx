import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata = pageMetadata({
  title: "Pricing",
  description: "Simple, transparent free pricing for retail shop owners.",
  path: "/pricing",
});

const INCLUDED_FEATURES = [
  "Full product and inventory tracking with low stock alerts",
  "Customer directory with order history and WhatsApp links",
  "Transactional order creation with atomic stock deduction",
  "Printable invoices for customers",
  "Live revenue analytics and 30-day trend charts",
  "OpenRouter AI business assistant with roman Urdu and English support",
  "18 persistent color themes for a personalized workspace",
  "Secure Supabase authentication and Row Level Security",
];

export default function PricingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 text-center md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl space-y-4">
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Transparent &amp; open
            </span>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Simple, free pricing for every shop
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              BizPilot is currently free to use while we grow with independent retail store owners.
            </p>
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-16">
          <div className="mx-auto max-w-xl px-4 md:px-6">
            <Card className="border-border bg-card shadow-lg">
              <CardHeader className="text-center pb-6">
                <span className="font-display text-xs font-semibold uppercase tracking-wider text-primary">
                  Free Forever Plan
                </span>
                <div className="mt-4 flex items-baseline justify-center gap-1">
                  <span className="font-display text-5xl font-ext500 font-bold">$0</span>
                  <span className="text-sm text-muted-foreground">/ month</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Everything you need to manage your retail shop without limits.
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <ul className="space-y-3 text-sm text-muted-foreground">
                  {INCLUDED_FEATURES.map((feat) => (
                    <li key={feat} className="flex items-start gap-3">
                      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-foreground">{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4">
                  <Link href="/signup">
                    <Button className="w-full h-12 text-base">
                      Get started free
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
