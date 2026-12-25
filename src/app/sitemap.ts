import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "/",
    "/features",
    "/how-it-works",
    "/use-cases",
    "/pricing",
    "/about",
    "/contact",
    "/faq",
    "/privacy",
    "/terms",
  ];
  return routes.map((route) => ({
    url: new URL(route, `${SITE_URL}/`).toString(),
    changeFrequency: route === "/" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : 0.7,
  }));
}
