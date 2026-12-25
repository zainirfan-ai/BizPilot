import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms of Service",
  description: "BizPilot terms of service for using the app, accounts, and business data features.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-4 py-16 md:px-6 md:py-20">
          <h1 className="font-display text-4xl font-bold tracking-tight">Terms of Service</h1>
          <p className="mt-4 text-sm text-muted-foreground">Last updated: 2026</p>
          <div className="mt-8 space-y-8 text-sm leading-relaxed text-muted-foreground">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">Using BizPilot</h2>
              <p>BizPilot is provided to help you manage shop operations such as products, customers, orders, and reports. You are responsible for the accuracy of the data you enter.</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">Accounts</h2>
              <p>You are responsible for keeping your login credentials secure. You must provide a valid email address and use the app in a lawful way.</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">AI assistant</h2>
              <p>The AI assistant provides suggestions based on available data. You should review important business decisions before acting on them.</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">Availability</h2>
              <p>Features may change or be unavailable during maintenance or third-party service outages (such as hosting, database, or AI provider services).</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">Acceptable use</h2>
              <p>Do not misuse the service, attempt unauthorized access, or submit harmful or illegal content.</p>
            </section>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
