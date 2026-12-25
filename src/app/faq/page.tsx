import Link from "next/link";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata, serializeJsonLd } from "@/lib/seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata = pageMetadata({
  title: "FAQ",
  description: "Frequently asked questions about BizPilot, including accounts, data privacy, orders, and the AI assistant.",
  path: "/faq",
});

const FAQS = [
  { q: "What is BizPilot?", a: "BizPilot is a business assistant for small retail shops. It helps you manage products, customers, orders, sales charts, and get practical advice from an AI assistant based on your shop data." },
  { q: "Who is BizPilot for?", a: "BizPilot is built for clothing boutiques, grocery stores, electronics shops, cosmetics shops, and other local retail businesses that want a simple way to track daily operations." },
  { q: "Is BizPilot free?", a: "Yes. BizPilot currently offers a Free plan that includes the core features available in the app, such as inventory, customers, orders, reports, and the AI assistant." },
  { q: "Do I need technical skills to use it?", a: "No. The screens are designed to be simple and clear. You can start by creating an account, adding products, and recording your first order." },
  { q: "Is my shop data private?", a: "Yes. Your account is protected by Supabase authentication. The database uses Row Level Security rules so each user can access only their own data." },
  { q: "How does the AI assistant work?", a: "When you ask a question, BizPilot sends a compact summary of your own business data to the AI service through a secure server route. It uses that context to answer questions like what to restock or which products are selling well." },
  { q: "Does the AI assistant make up numbers?", a: "It is instructed to use only your BizPilot data snapshot. If the data is missing, it should say so and suggest what to add, such as products or orders." },
  { q: "Can I use BizPilot on mobile?", a: "Yes. The website and dashboard are designed to work on phones, tablets, and desktop screens." },
  { q: "What happens after I sign up?", a: "You create your account, confirm your email if confirmation is enabled, then log in to your dashboard. From there you can add products, customers, and orders." },
  { q: "Can I load sample data?", a: "Yes. The settings area includes a sample data option so you can explore the dashboard quickly. It is useful for testing before adding your real shop records." },
  { q: "Which currencies are supported?", a: "BizPilot supports currency settings in the app, including PKR and USD. You can choose your preferred currency from settings." },
  { q: "What should I do if I forget my password?", a: "Use the Forgot password link on the login page. You will receive a reset link by email so you can set a new password." },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: { "@type": "Answer", text: item.a },
  })),
};

export default function FAQPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-4 py-16 md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl space-y-4 text-center">
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-3.5 py-1 text-xs font-medium text-muted-foreground">FAQ</span>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">Frequently asked questions</h1>
            <p className="text-base text-muted-foreground sm:text-lg">Clear answers about BizPilot, your data, and how to get started.</p>
          </div>

          <div className="mt-12 space-y-4">
            {FAQS.map((item) => (
              <Card key={item.q} className="border-border bg-card">
                <CardContent className="p-6">
                  <h2 className="font-display text-lg font-semibold text-foreground">{item.q}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-border bg-muted/30 p-6 text-center">
            <h2 className="font-display text-xl font-semibold">Still have a question?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Send us a message and we will help you.</p>
            <Link href="/contact" className="mt-4 inline-block">
              <Button>Contact us</Button>
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
