import Link from "next/link";
import { ArrowRight, Shield, Store, Users } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = pageMetadata({
  title: "About",
  description: "Learn about BizPilot's mission to help independent retail shops manage daily work.",
  path: "/about",
});

const VALUES = [
  {
    icon: Store,
    title: "Designed for small retail",
    description: "Big enterprise software is too complex for local stores. BizPilot focuses strictly on what boutique and retail owners need every day.",
  },
  {
    icon: Shield,
    title: "Absolute data privacy",
    description: "Your shop numbers belong to you. We protect your database with Supabase Row Level Security so your competitors and outsiders never see it.",
  },
  {
    icon: Users,
    title: "Simple & human",
    description: "No confusing jargon or complicated workflows. Built with clear English and support for Roman Urdu so anyone can run their shop smoothly.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 text-center md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl space-y-4">
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Our mission
            </span>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Empowering independent store owners
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              BizPilot was created to replace messy paper notebooks and clunky spreadsheets with a fast, modern digital assistant for small retail shops.
            </p>
          </div>
        </section>

        <section className="border-t border-border bg-muted/30 py-16">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <div className="grid gap-8 md:grid-cols-3">
              {VALUES.map((val) => {
                const Icon = val.icon;
                return (
                  <Card key={val.title} className="border-border bg-card">
                    <CardHeader>
                      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
                        <Icon className="h-6 w-6" />
                      </div>
                      <CardTitle className="font-display text-xl">{val.title}</CardTitle>
                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                        {val.description}
                      </p>
                    </CardHeader>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section className="py-20 text-center">
          <div className="mx-auto max-w-3xl px-4 space-y-6">
            <h2 className="font-display text-3xl font-bold">Join the community</h2>
            <p className="text-sm text-muted-foreground">
              Start managing your shop with confidence today.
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
