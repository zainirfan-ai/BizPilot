import Link from "next/link";
import { ArrowRight, CheckCircle2, ShoppingBag, Sparkles, Store, Zap } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = pageMetadata({
  title: "Use Cases",
  description: "Discover how BizPilot helps clothing boutiques, cosmetics shops, grocery stores, and local retail merchants.",
  path: "/use-cases",
  keywords: ["boutique inventory management", "grocery shop software", "retail business tools"],
});

const USE_CASES = [
  {
    icon: ShoppingBag,
    title: "Clothing Boutiques",
    description: "Manage seasonal apparel, variant sizes, colors, and wholesale profit margins. Track your top VIP buyers and send restock alerts via WhatsApp.",
    highlights: ["Size & color tracking", "VIP buyer spending history", "Profit margin calculations"],
  },
  {
    icon: Sparkles,
    title: "Perfumes & Cosmetics",
    description: "Monitor fast-moving bottles, testers, and high-value inventory items. Never run out of best-selling fragrances with low-stock alerts.",
    highlights: ["SKU barcode organization", "Low stock threshold alerts", "Instant inventory count"],
  },
  {
    icon: Zap,
    title: "Footwear & Accessories",
    description: "Organize diverse accessory lines, track daily sales trends, and record multi-item customer orders with automatic stock reduction.",
    highlights: ["Multi-item order builder", "Printable invoices", "Sales analytics over time"],
  },
  {
    icon: Store,
    title: "Groceries & General Retail",
    description: "Keep tabs on fast turnover items, daily revenue totals, and restock priorities using AI insights in plain English or Roman Urdu.",
    highlights: ["Daily revenue KPIs", "Fast product search", "AI restock advisor"],
  },
];

export default function UseCasesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 text-center md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl space-y-4">
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Tailored for local merchants
            </span>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Built for your specific type of shop
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Whether you sell designer clothing, artisanal perfumes, or daily groceries, BizPilot adapts to your workflow.
            </p>
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-16">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <div className="grid gap-8 md:grid-cols-2">
              {USE_CASES.map((uc) => {
                const Icon = uc.icon;
                return (
                  <Card key={uc.title} className="border-border bg-card flex flex-col justify-between">
                    <CardHeader>
                      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                        <Icon className="h-6 w-6" />
                      </div>
                      <CardTitle className="font-display text-2xl">{uc.title}</CardTitle>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                        {uc.description}
                      </p>
                    </CardHeader>
                    <CardContent className="border-t border-border pt-4 mt-2">
                      <ul className="space-y-2 text-xs text-foreground font-medium">
                        {uc.highlights.map((h) => (
                          <li key={h} className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-20 text-center">
          <div className="mx-auto max-w-3xl px-4 space-y-6">
            <h2 className="font-display text-3xl font-bold">Ready to modernize your store?</h2>
            <p className="text-sm text-muted-foreground">
              Join store owners who rely on BizPilot for daily management.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/signup">
                <Button size="lg" className="h-12 px-6">
                  Get started free
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
