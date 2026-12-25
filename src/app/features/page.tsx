import Link from "next/link";
import { Bot, LineChart, Package, ShieldCheck, ShoppingCart, Users } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = pageMetadata({
  title: "Features",
  description: "Explore inventory tracking, customer management, orders, analytics, and AI assistant for retail shops.",
  path: "/features",
  keywords: ["retail inventory software", "small business order management", "shop sales analytics"],
});

const DETAILED_FEATURES = [
  {
    icon: Package,
    title: "Products & Inventory",
    description: "Maintain catalogue with SKUs, categories, selling prices, and cost prices with automatic profit margins and low stock alerts.",
    bullets: ["SKU and category tracking", "Profit margin calculation", "Low stock alerts", "CSV inventory export"],
  },
  {
    icon: Users,
    title: "Customer Directory",
    description: "Keep track of buyers with contact info, lifetime spend, past order history, and one-click WhatsApp messaging links.",
    bullets: ["Buyer contact details", "Lifetime spend tracking", "Order history", "WhatsApp messaging"],
  },
  {
    icon: ShoppingCart,
    title: "Transactional Orders",
    description: "Create multi-item orders with atomic stock deduction, status workflow tracking, and print-ready invoices.",
    bullets: ["Multi-item order builder", "Automatic stock deduction", "Status workflow", "Printable invoices"],
  },
  {
    icon: LineChart,
    title: "Sales Analytics",
    description: "Visualize revenue trends with interactive 30-day revenue charts and top products bar charts.",
    bullets: ["30-day revenue charts", "Top products breakdown", "Date range filters", "Key revenue KPIs"],
  },
  {
    icon: Bot,
    title: "AI Business Assistant",
    description: "Powered by OpenRouter, your assistant answers questions about best sellers and restock priorities in plain English or Roman Urdu.",
    bullets: ["Context-aware AI insights", "Persistent chat history", "Suggested questions", "Strict data privacy"],
  },
  {
    icon: ShieldCheck,
    title: "Secure Architecture",
    description: "Protected by Supabase Auth and PostgreSQL Row Level Security (RLS) for complete data isolation.",
    bullets: ["Encrypted authentication", "Row Level Security", "Automatic user profiles", "Reliable sessions"],
  },
];

export default function FeaturesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 text-center md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl space-y-4">
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Powerful tools for retail stores
            </span>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Features built for real shop owners
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Everything you need to replace messy notebooks and spreadsheets with a fast digital workspace.
            </p>
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-16">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {DETAILED_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Card key={feat.title} className="border-border bg-card flex flex-col justify-between">
                    <CardHeader>
                      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                        <Icon className="h-6 w-6" />
                      </div>
                      <CardTitle className="font-display text-xl">{feat.title}</CardTitle>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{feat.description}</p>
                    </CardHeader>
                    <CardContent className="border-t border-border pt-4 mt-2">
                      <ul className="space-y-2 text-xs text-muted-foreground">
                        {feat.bullets.map((b) => (
                          <li key={b} className="flex items-center gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            <span>{b}</span>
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
            <h2 className="font-display text-3xl font-bold">Ready to streamline your shop?</h2>
            <p className="text-sm text-muted-foreground">
              Create your free account today and experience the easiest way to manage your retail business.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/signup">
                <Button size="lg" className="h-12 px-6">
                  Get started free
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
