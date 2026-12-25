"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_URL, serializeJsonLd } from "@/lib/seo";

const SEGMENT_LABELS: Record<string, string> = {
  about: "About",
  assistant: "AI Assistant",
  "how-it-works": "How it works",
  customers: "Customers",
  dashboard: "Dashboard",
  features: "Features",
  faq: "FAQ",
  help: "Help",
  login: "Log in",
  orders: "Orders",
  products: "Products",
  privacy: "Privacy policy",
  pricing: "Pricing",
  reports: "Reports",
  "reset-password": "Reset password",
  settings: "Settings",
  signup: "Sign up",
  terms: "Terms of service",
  contact: "Contact",
  "use-cases": "Use cases",
};

function getSegmentLabel(segment: string, parent: string | undefined): string {
  if (segment === "new" && parent === "orders") return "New order";
  if (parent === "products") return "Product details";
  if (parent === "customers") return "Customer details";
  if (parent === "orders") return "Order details";

  return (
    SEGMENT_LABELS[segment] ??
    segment.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

export function SiteBreadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  const breadcrumbs = [
    { name: "Home", path: "/" },
    ...segments.map((segment, index) => ({
      name: getSegmentLabel(segment, segments[index - 1]),
      path: `/${segments.slice(0, index + 1).join("/")}`,
    })),
  ];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: new URL(item.path, `${SITE_URL}/`).toString(),
    })),
  };

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mx-auto w-full max-w-6xl px-4 py-3 text-sm md:px-6"
      >
        <ol className="flex flex-wrap items-center gap-2 text-muted-foreground">
          {breadcrumbs.map((item, index) => {
            const isCurrent = index === breadcrumbs.length - 1;
            return (
              <li key={item.path} className="flex items-center gap-2">
                {index > 0 && <span aria-hidden="true">/</span>}
                {isCurrent ? (
                  <span aria-current="page" className="font-medium text-foreground">
                    {item.name}
                  </span>
                ) : (
                  <Link href={item.path} className="hover:text-foreground hover:underline">
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
    </>
  );
}
