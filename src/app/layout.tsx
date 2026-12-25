import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { DEFAULT_THEME, THEME_STORAGE_KEY, VALID_THEME_IDS } from "@/lib/themes";
import { SITE_URL } from "@/lib/seo";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BizPilot: AI Business Assistant for Small Shops",
    template: "%s | BizPilot",
  },
  description:
    "Manage inventory, customers, orders, and get practical AI insights for your retail shop with BizPilot.",
  applicationName: "BizPilot",
  keywords: [
    "small shop management",
    "inventory management",
    "order tracking",
    "AI business assistant",
    "retail shop software",
  ],
  openGraph: {
    type: "website",
    siteName: "BizPilot",
    title: "BizPilot: AI Business Assistant for Small Shops",
    description:
      "Manage inventory, customers, orders, and get practical AI insights for your retail shop with BizPilot.",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "BizPilot: AI Business Assistant for Small Shops",
    description:
      "Manage inventory, customers, orders, and get practical AI insights for your retail shop with BizPilot.",
  },
};

const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY
)});var v=${JSON.stringify(VALID_THEME_IDS)};document.documentElement.setAttribute('data-theme',v.indexOf(t)!==-1?t:${JSON.stringify(
  DEFAULT_THEME
)});}catch(e){document.documentElement.setAttribute('data-theme',${JSON.stringify(
  DEFAULT_THEME
)});}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      suppressHydrationWarning
      className={`${dmSans.variable} ${fraunces.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-background text-foreground font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
