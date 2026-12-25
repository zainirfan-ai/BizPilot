import type { Metadata } from "next";

const DEFAULT_SITE_URL = "https://bizpilot-alpha.vercel.app";

function getSiteUrl(): string {
  const configuredUrl =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (!configuredUrl) return DEFAULT_SITE_URL;

  try {
    const url = new URL(configuredUrl);
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }

  return DEFAULT_SITE_URL;
}

export const SITE_URL = getSiteUrl();

interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  absoluteTitle?: boolean;
}

export function pageMetadata({
  title,
  description,
  path,
  keywords,
  absoluteTitle = false,
}: PageMetadataOptions): Metadata {
  const url = new URL(path, `${SITE_URL}/`).toString();
  const socialImage = new URL("/opengraph-image", `${SITE_URL}/`).toString();

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "BizPilot",
      title,
      description,
      url,
      images: [{ url: socialImage, alt: "BizPilot retail business management software" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage],
    },
  };
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
