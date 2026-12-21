import Link from "next/link";
import {
  BarChart3,
  Bot,
  Package,
  Palette,
  Printer,
  ShoppingCart,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const GUIDES = [
  {
    icon: Package,
    title: "1. Manage Inventory & Low Stock",
    description:
      "Add products with selling price, cost price, and a low-stock threshold. BizPilot automatically calculates profit margins and highlights items needing restock on your Dashboard.",
    href: "/products",
    cta: "Open Products",
  },
  {
    icon: Users,
    title: "2. Customer Profiles & WhatsApp",
    description:
      "Save customer phone numbers and addresses. Open any customer's detail page to see lifetime spend, order history, and message them in one click via WhatsApp.",
    href: "/customers",
    cta: "Open Customers",
  },
  {
    icon: ShoppingCart,
    title: "3. Create Orders & Print Invoices",
    description:
      "Creating an order atomically deducts product stock. Cancelling an order restores stock automatically. Use Print Invoice on any order detail page for a clean receipt.",
    href: "/orders/new",
    cta: "Create an Order",
  },
  {
    icon: BarChart3,
    title: "4. Profit & Category Reports",
    description:
      "Track revenue vs. cost of goods sold (COGS), gross profit margin, and top-performing categories over 7, 30, or 90 days, with one-click CSV export.",
    href: "/reports",
    cta: "View Reports",
  },
  {
    icon: Bot,
    title: "5. AI Business Assistant",
    description:
      "Ask questions in English or Roman Urdu. The assistant reads a live snapshot of your products, stock, orders, and top customers to give concrete advice or draft WhatsApp messages.",
    href: "/assistant",
    cta: "Ask Assistant",
  },
  {
    icon: Palette,
    title: "6. Themes & Sample Data",
    description:
      "Switch between Creamy, Midnight, Ocean, Forest, and Rose Sunset anytime from the top bar or Settings. You can also load sample data in Settings to explore immediately.",
    href: "/settings",
    cta: "Open Settings",
  },
];

const AI_PROMPTS = [
  "What sold best this month and how much revenue did it bring?",
  "Which products are out of stock or running low right now?",
  "Who are my top 5 customers by spending?",
  "Write a polite WhatsApp message in Roman Urdu for a delayed order.",
  "Give me 3 practical ideas to increase sales this week.",
];

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            BizPilot User Guide
          </h2>
          <p className="text-sm text-muted-foreground">
            Quick walkthrough of every feature, workflow, and AI prompt tip.
          </p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline">Back to Dashboard</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {GUIDES.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="flex flex-col justify-between">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={item.href}>
                  <Button variant="outline" size="sm">
                    {item.cta}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-primary" />
            Best Prompts for BizPilot AI
          </CardTitle>
          <CardDescription>
            Copy or try these prompts in the AI Assistant to get the most out of your shop data.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {AI_PROMPTS.map((prompt) => (
            <div
              key={prompt}
              className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 sm:flex-row sm:items-center"
            >
              <span className="text-sm">{prompt}</span>
              <Link href={`/assistant?q=${encodeURIComponent(prompt)}`}>
                <Button size="sm" variant="outline" className="shrink-0">
                  Try prompt
                </Button>
              </Link>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Printer className="h-4 w-4 text-primary" />
            Tips for Course Demo &amp; Daily Use
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            • <strong className="text-foreground">Enter vs. Shift+Enter:</strong> In the AI
            Assistant, press <kbd className="rounded border px-1.5 py-0.5 text-xs">Enter</kbd> to
            send and <kbd className="rounded border px-1.5 py-0.5 text-xs">Shift+Enter</kbd> for a
            new line.
          </p>
          <p>
            • <strong className="text-foreground">Safe Stock Control:</strong> Orders validate stock
            in PostgreSQL before saving, so you can never accidentally oversell an item.
          </p>
          <p>
            • <strong className="text-foreground">CSV Exports:</strong> Export both your filtered
            Products list and Category Profit Reports directly to CSV for Excel or Google Sheets.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
