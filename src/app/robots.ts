import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/products",
          "/customers",
          "/orders",
          "/assistant",
          "/settings",
          "/reports",
          "/help",
          "/login",
          "/signup",
          "/forgot-password",
          "/reset-password",
          "/auth",
          "/api",
        ],
      },
    ],
    sitemap: new URL("/sitemap.xml", `${SITE_URL}/`).toString(),
    host: SITE_URL,
  };
}
