import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  DollarSign,
  LayoutDashboard,
  Package,
  Palette,
  Play,
  ShoppingCart,
  Users,
} from "lucide-react";
import { pageMetadata, serializeJsonLd, SITE_URL } from "@/lib/seo";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PublicFaq, PublicReveal } from "@/components/layout/public-motion";

export const metadata: Metadata = pageMetadata({
  title: "BizPilot: AI Business Assistant for Small Shops",
  description:
    "Manage inventory, customers, orders, and get practical AI insights for your retail shop with BizPilot.",
  path: "/",
  absoluteTitle: true,
});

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
    title: "Curated Themes",
    description:
      "Personalize your workspace with curated light and dark themes and saved preferences.",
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
    a: "On every question, our server builds a compact, privacy-safe summary of your real revenue, top products, low stock, and recent orders, never exposing customer emails or phone numbers.",
  },
  {
    q: "Can I try it without entering products one by one?",
    a: "Yes! After signing up, go to Settings and click Load sample data to populate realistic products, customers, and orders in one click.",
  },
];

function HeroAuthActions() {
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link href="/signup">
          <Button size="lg" className="h-12 px-6 text-base">
            Get started free
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
        <Link href="/how-it-works">
          <Button size="lg" variant="outline" className="h-12 px-6 text-base">
            <Play className="mr-2 h-4 w-4" />
            See how it works
          </Button>
        </Link>
      </div>
      <Link href="/login">
        <Button size="lg" variant="outline" className="h-12 px-6 text-base">
          Log in
        </Button>
      </Link>
    </>
  );
}

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "BizPilot",
      url: SITE_URL,
      description: "Business management software for independent retail shops.",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "BizPilot",
      url: SITE_URL,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "BizPilot",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "Manage retail inventory, customers, orders, reports, and AI-powered business insights.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        url: `${SITE_URL}/pricing`,
      },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
};

function DashboardPreview() {
  const revenuePoints = [18, 24, 21, 32, 28, 38, 34, 43, 40, 49, 46, 54];

  return (
    <PublicReveal className="mx-auto mt-12 max-w-5xl text-left" delay={100}>
      <div className="relative">
        <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-primary/8 blur-2xl" />
        <Card className="overflow-hidden border-border/80 bg-card py-0 shadow-[0_24px_80px_-28px_color-mix(in_oklch,var(--foreground)_24%,transparent)]">
          <div className="flex h-12 items-center gap-2 border-b border-border px-4">
            <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-warning/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
            <span className="ml-auto rounded-full border border-border bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
              Demo dashboard
            </span>
          </div>
          <div className="flex min-h-[390px]">
            <aside className="hidden w-44 shrink-0 border-r border-border bg-sidebar p-3 sm:block">
              <div className="mb-5 flex items-center gap-2 px-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Package className="h-4 w-4" />
                </div>
                <span className="font-display text-sm font-bold">BizPilot</span>
              </div>
              <div className="space-y-1">
                {[
                  [LayoutDashboard, "Dashboard", true],
                  [Package, "Products", false],
                  [Users, "Customers", false],
                  [ShoppingCart, "Orders", false],
                  [Bot, "AI Assistant", false],
                ].map(([Icon, label, active]) => {
                  const NavIcon = Icon as typeof LayoutDashboard;
                  return (
                    <div
                      key={String(label)}
                      className={`flex items-center gap-2 rounded-md px-2.5 py-2 text-xs ${
                        active
                          ? "bg-sidebar-primary text-sidebar-primary-foreground"
                          : "text-sidebar-foreground"
                      }`}
                    >
                      <NavIcon className="h-3.5 w-3.5" />
                      {String(label)}
                    </div>
                  );
                })}
              </div>
            </aside>

            <div className="min-w-0 flex-1 p-3 sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Overview
                  </p>
                  <h3 className="font-display text-lg font-bold sm:text-xl">My Shop</h3>
                </div>
                <Button size="sm" className="h-8 text-xs">
                  <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                  New order
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {[
                  { label: "Revenue", value: "PKR 86,400", icon: DollarSign },
                  { label: "Orders", value: "24", icon: ShoppingCart },
                  { label: "Products", value: "38", icon: Package },
                  { label: "Low stock", value: "4", icon: AlertTriangle },
                ].map(({ label, value, icon: Icon }) => (
                  <Card key={label} className="gap-1 py-3">
                    <CardHeader className="flex flex-row items-center justify-between px-3 pb-0">
                      <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
                      <Icon className="h-3.5 w-3.5 text-primary" />
                    </CardHeader>
                    <CardContent className="px-3">
                      <p className="font-display text-base font-bold sm:text-lg">{value}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="mt-3 grid gap-3 lg:grid-cols-[1.35fr_0.65fr]">
                <Card className="gap-2 py-3">
                  <CardHeader className="px-3 pb-0">
                    <CardTitle className="text-xs">Revenue trend</CardTitle>
                  </CardHeader>
                  <CardContent className="px-3">
                    <svg
                      viewBox="0 0 420 150"
                      role="img"
                      aria-label="Example 30-day revenue trend"
                      className="h-32 w-full sm:h-36"
                      preserveAspectRatio="none"
                    >
                      <defs>
                        <linearGradient id="previewRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor="var(--chart-1)" stopOpacity=".28" />
                          <stop offset="1" stopColor="var(--chart-1)" stopOpacity=".02" />
                        </linearGradient>
                      </defs>
                      {[30, 65, 100, 135].map((y) => (
                        <line
                          key={y}
                          x1="0"
                          x2="420"
                          y1={y}
                          y2={y}
                          stroke="var(--border)"
                          strokeWidth="1"
                          strokeDasharray="4 4"
                        />
                      ))}
                      <path
                        d={`M ${revenuePoints
                          .map((point, index) => {
                            const x = (index / (revenuePoints.length - 1)) * 420;
                            const y = 140 - point * 1.7;
                            return `${x} ${y}`;
                          })
                          .join(" L ")} L 420 150 L 0 150 Z`}
                        fill="url(#previewRevenue)"
                      />
                      <polyline
                        points={revenuePoints
                          .map((point, index) => {
                            const x = (index / (revenuePoints.length - 1)) * 420;
                            const y = 140 - point * 1.7;
                            return `${x},${y}`;
                          })
                          .join(" ")}
                        fill="none"
                        stroke="var(--chart-1)"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  </CardContent>
                </Card>

                <Card className="hidden gap-2 py-3 lg:flex">
                  <CardHeader className="px-3 pb-0">
                    <CardTitle className="text-xs">Recent orders</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 px-3">
                    {[
                      ["#B-1042", "Rose Attar", "PKR 4,500"],
                      ["#B-1041", "Silk Shirt", "PKR 3,200"],
                      ["#B-1040", "Perfume Set", "PKR 6,800"],
                    ].map(([order, product, total]) => (
                      <div
                        key={order}
                        className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium">{order}</p>
                          <p className="truncate text-[9px] text-muted-foreground">{product}</p>
                        </div>
                        <Badge variant="secondary" className="shrink-0 text-[9px]">
                          {total}
                        </Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </PublicReveal>
  );
}

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <PublicHeader />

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
            <HeroAuthActions />
          </div>
          <DashboardPreview />
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border bg-muted/35 py-16">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <PublicReveal className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold">Everything your shop needs</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              No spreadsheets, no guesswork. Every number is backed by your live database.
            </p>
          </PublicReveal>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, index) => {
              const Icon = f.icon;
              return (
                <PublicReveal key={f.title} delay={index * 55}>
                  <Card className="public-card-hover h-full border-border bg-card">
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
                </PublicReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <PublicReveal className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold">How it works</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Go from zero to live shop insights in three simple steps.
            </p>
          </PublicReveal>
          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((s, index) => (
              <PublicReveal key={s.step} delay={index * 70}>
                <Card className="public-card-hover h-full border-border bg-card">
                  <CardHeader>
                    <span className="font-display text-3xl font-bold text-primary">{s.step}</span>
                    <CardTitle className="mt-2 text-lg">{s.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {s.description}
                  </CardContent>
                </Card>
              </PublicReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Shop Types */}
      <section className="border-t border-border bg-muted/35 py-16">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <PublicReveal className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold">Built for every retail shop</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Designed around the real workflows of independent store owners.
            </p>
          </PublicReveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SHOP_TYPES.map((shop, index) => (
              <PublicReveal key={shop.title} delay={index * 55}>
                <Card className="public-card-hover h-full border-border bg-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{shop.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">
                    {shop.description}
                  </CardContent>
                </Card>
              </PublicReveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16">
        <div className="mx-auto max-w-4xl px-4 md:px-6">
          <PublicReveal className="mb-10 text-center">
            <h2 className="font-display text-3xl font-bold">Frequently asked questions</h2>
          </PublicReveal>
          <PublicReveal delay={80}>
            <PublicFaq items={FAQS} />
          </PublicReveal>
          <div className="mt-8 text-center">
            <Link href="/faq" className="text-sm font-medium text-primary hover:underline">
              See all frequently asked questions
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
