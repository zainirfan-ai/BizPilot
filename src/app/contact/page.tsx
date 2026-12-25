import Link from "next/link";
import { LockKeyhole, Mail, MessageSquare, Store } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata } from "@/lib/seo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContactForm } from "./contact-form";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Contact BizPilot for questions, feedback, or support. We help small shop owners get set up quickly.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl space-y-4 text-center">
            <span className="inline-flex items-center rounded-full border border-border bg-muted px-3.5 py-1 text-xs font-medium text-muted-foreground">
              Contact
            </span>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
              Get in touch
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Have a question about BizPilot? Need help getting your shop set up? Send a message and we will point you in the right direction.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-5xl gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="space-y-4">
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="font-display text-lg">What you can contact us about</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-muted-foreground">
                  <div className="flex items-start gap-3">
                    <Store className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p>Help setting up products, customers, and your first order.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p>Questions about features, pricing, or how the AI assistant works.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <p>Feedback or bug reports. Include the page and what you expected to happen.</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border bg-muted/30">
                <CardContent className="p-5 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground flex items-center gap-2"><LockKeyhole className="h-4 w-4 text-primary" />Before you send a message</p>
                  <p className="mt-2">
                    You can also check the <Link href="/faq" className="font-medium text-primary hover:underline">FAQ</Link> for quick answers about accounts, data privacy, and the AI assistant.
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="font-display text-lg">Send a message</CardTitle>
              </CardHeader>
              <CardContent>
                <ContactForm />
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
