import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Package,
  Palette,
  ShoppingCart,
  Store,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Package,
    title: "Inventory & Stock",
    description:
      "Track products, SKUs, profit margins, and automatic low-stock alerts with CSV export.",
  },
  {
    icon: Users,
    title: "Customer Directory",
    description:
      "Save buyer profiles, view order history and lifetime spend, and message via WhatsApp.",
  },
  {
    icon: ShoppingCart,
    title: "Transactional Orders",
    description:
      "Create multi-item orders with atomic stock deduction, status tracking, and print invoices.",
  },
  {
    icon: Bot,
    title: "AI Business Assistant",
    description:
      "Ask questions about your real sales, top customers, and low stock in plain English or Roman Urdu.",
  },
  {
    icon: Palette,
    title: "5 Curated Themes",
    description:
      "Switch instantly between Creamy, Midnight, Ocean, Forest, and Rose Sunset with saved preferences.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Add your products & customers",
    description: "Set selling prices, cost, stock counts, and low-stock alert thresholds in minutes.",
  },
  {
    step: "02",
    title: "Record orders effortlessly",
    description:
      "Build multi-item orders and print clean invoices while inventory updates automatically.",
  },
  {
    step: "03",
    title: "Ask BizPilot AI for insights",
    description:
      "Get instant answers on best sellers, restock priorities, and ready-to-send customer messages.",
  },
];

const SHOP_TYPES = [
  {
    title: "Clothing & Boutiques",
    description: "Track seasonal collections, unit margins, and repeat VIP buyers.",
  },
  {
    title: "Perfumes & Cosmetics",
    description: "Monitor fast-moving bottles, attar testers, and low-stock alerts.",
  },
  {
    title: "Footwear & Accessories",
    description: "Organize SKUs, categories, and multi-item customer orders with ease.",
  },
  {
    title: "Groceries & General Retail",
    description: "View daily revenue charts, profit reports, and instant restock lists.",
  },
];

const FAQS = [
  {
    q: "Is my shop data private?",
    a: "Yes. Every account is protected by Supabase Auth and PostgreSQL Row Level Security (RLS), so only you can view or edit your shop data.",
  },
  {
    q: "How does the AI Assistant know my numbers?",
    a: "On every question, our server builds a compact, privacy-safe summary of your real revenue, top products, low stock, and recent orders—never exposing customer emails or phone numbers.",
  },
  {
    q: "Can I try it without entering products one by one?",
    a: "Yes! After signing up, go to Settings and click Load sample data to populate realistic products, customers, and orders in one click.",
  },
];

async function getIsAuthenticated(): Promise<boolean> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return false;
  }
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return Boolean(user);
  } catch {
    return false;
  }
}

async function HeaderAuthActions() {
  const isLoggedIn = await getIsAuthenticated();

  if (isLoggedIn) {
    return (
      <Link href="/dashboard">
        <Button className="h-10">Open dashboard</Button>
      </Link>
    );
  }

  return (
    <>
      <Link href="/login">
        <Button variant="ghost" className="h-10">
          Log in
        </Button>
      </Link>
      <Link href="/signup">
        <Button className="h-10">Get started</Button>
      </Link>
    </>
  );
}

async function HeroAuthActions() {
  const isLoggedIn = await getIsAuthenticated();

  if (isLoggedIn) {
    return (
      <Link href="/dashboard">
        <Button size="lg" className="h-12 px-6 text-base">
          Open dashboard
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </Link>
    );
  }

  return (
    <>
      <Link href="/signup">
        <Button size="lg" className="h-12 px-6 text-base">
          Get started free
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </Link>
      <Link href="/login">
        <Button size="lg" variant="outline" className="h-12 px-6 text-base">
          Log in
        </Button>
      </Link>
    </>
  );
}

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Store className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold">BizPilot</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeSwitcher persistToDb={false} />
            <Suspense
              fallback={
                <Link href="/signup">
                  <Button className="h-10">Get started</Button>
                </Link>
              }
            >
              <HeaderAuthActions />
            </Suspense>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center md:px-6 md:py-24">
        <div className="mx-auto max-w-3xl space-y-6">
          <span className="inline-flex items-center rounded-full border border-border bg-muted px-3.5 py-1 text-xs font-medium text-muted-foreground">
            Built for small retail shops, boutiques &amp; local stores
          </span>
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
            Run your shop smarter with an{" "}
            <span className="text-primary">AI Business Assistant</span>
          </h1>
          <p className="mx-auto max-w-2xl text-base text-muted-foreground sm:text-lg">
            BizPilot brings your products, customers, orders, sales charts, and an OpenRouter AI
            advisor together in one fast, mobile-friendly workspace.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Suspense
              fallback={
                <Link href="/signup">
                  <Button size="lg" className="h-12 px-6 text-base">
                    Get started free
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              }
            >
              <HeroAuthActions />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border bg-muted/35 py-16">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold">Everything your shop needs</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              No spreadsheets, no guesswork — every number backed by your live database.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title} className="border-border bg-card">
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-lg">{f.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {f.description}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold">How it works</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Go from zero to live shop insights in three simple steps.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <Card key={s.step} className="border-border bg-card">
                <CardHeader>
                  <span className="font-display text-3xl font-bold text-primary">{s.step}</span>
                  <CardTitle className="mt-2 text-lg">{s.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {s.description}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Shop Types */}
      <section className="border-t border-border bg-muted/35 py-16">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold">Built for every retail shop</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Designed around the real workflows of independent store owners.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SHOP_TYPES.map((shop) => (
              <Card key={shop.title} className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{shop.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {shop.description}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16">
        <div className="mx-auto max-w-4xl px-4 md:px-6">
          <div className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold">Frequently asked questions</h2>
          </div>
          <div className="space-y-4">
            {FAQS.map((faq) => (
              <Card key={faq.q} className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{faq.q}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{faq.a}</CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-border bg-card py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row md:px-6">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <Store className="h-4 w-4 text-primary" />
            <span>BizPilot</span>
          </div>
          <p>Built with Next.js, Supabase, Tailwind CSS, and OpenRouter.</p>
        </div>
      </footer>
    </div>
  );
}
