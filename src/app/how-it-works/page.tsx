import Link from "next/link";
import { ArrowRight, Bot, Database, Package, ShoppingCart } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = pageMetadata({
  title: "How It Works",
  description: "Learn how to get started with BizPilot in three simple steps.",
  path: "/how-it-works",
});

const STEPS = [
  {
    num: "01",
    title: "Create your free account",
    description: "Sign up with your name, business name, and email. You will instantly enter your secure, isolated workspace.",
    icon: Database,
  },
  {
    num: "02",
    title: "Add products or load sample data",
    description: "Enter your items with prices, costs, and stock levels. Or click 'Load sample data' in Settings to instantly test with realistic items.",
    icon: Package,
  },
  {
    num: "03",
    title: "Record orders and track inventory",
    description: "Build multi-item orders for your customers. Stock updates automatically, and invoices are ready to print.",
    icon: ShoppingCart,
  },
  {
    num: "04",
    title: "Ask the AI assistant for advice",
    description: "Open the AI Assistant to query your real sales data, check low stock items, and get ready-to-send WhatsApp text.",
    icon: Bot,
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 text-center md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl space-y-4">
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Simple 4-step guide
            </span>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
              How BizPilot works for your store
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Designed for speed and simplicity so you spend less time on paperwork and more time with customers.
            </p>
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-16">
          <div className="mx-auto max-w-4xl px-4 md:px-6 space-y-8">
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.num} className="border-border bg-card">
                  <CardHeader className="flex flex-row items-start gap-4 pb-2">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground font-display text-lg font-bold">
                      {s.num}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Icon className="h-5 w-5 text-primary" />
                        <CardTitle className="font-display text-xl">{s.title}</CardTitle>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed pt-1">
                        {s.description}
                      </p>
                    </div>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="py-20 text-center">
          <div className="mx-auto max-w-3xl px-4 space-y-6">
            <h2 className="font-display text-3xl font-bold">Ready to get started?</h2>
            <p className="text-sm text-muted-foreground">
              Set up your shop in under two minutes. No credit card required.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/signup">
                <Button size="lg" className="h-12 px-6">
                  Create account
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
