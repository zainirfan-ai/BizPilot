import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description: "BizPilot privacy policy explaining what data is stored, how it is used, and how your shop data is protected.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-4xl px-4 py-16 md:px-6 md:py-20">
          <h1 className="font-display text-4xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="mt-4 text-sm text-muted-foreground">Last updated: 2026</p>
          <div className="mt-8 space-y-8 text-sm leading-relaxed text-muted-foreground">
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">What BizPilot stores</h2>
              <p>BizPilot stores the account and business information you provide, such as your name, business name, email address, products, customers, orders, and settings like currency and theme.</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">How your data is used</h2>
              <p>Your data is used to run the app features you request: showing your dashboard, managing inventory and orders, saving settings, and generating AI answers based on your own shop data.</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">Authentication and security</h2>
              <p>BizPilot uses Supabase for authentication and database storage. Row Level Security rules are used so users can access only their own records.</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">AI assistant</h2>
              <p>When you use the AI assistant, BizPilot sends your question and a compact summary of your business data to the configured AI provider through a server-side route. Do not include secrets or sensitive personal information in chat messages.</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">Contact messages</h2>
              <p>If you submit the contact form, we store the name, email, and message you provide so we can review and respond.</p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-foreground">Your choices</h2>
              <p>You can update your profile information in settings. You can also request removal of your data by contacting the app owner/administrator.</p>
            </section>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
