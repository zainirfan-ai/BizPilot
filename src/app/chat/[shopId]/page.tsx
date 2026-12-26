import { cache } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { PublicShopCatalog } from "@/components/public-shop-chat";
import { getPublicShop } from "@/lib/public-shop";
import { pageMetadata } from "@/lib/seo";

const getCachedPublicShop = cache(getPublicShop);

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shopId: string }>;
}): Promise<Metadata> {
  await connection();
  const { shopId } = await params;
  if (!z.string().uuid().safeParse(shopId).success) {
    return { title: "Customer Chat | BizPilot", robots: { index: false, follow: false } };
  }

  try {
    const shop = await getCachedPublicShop(shopId);
    if (!shop) {
      return { title: "Shop Not Found | BizPilot", robots: { index: false, follow: false } };
    }

    return pageMetadata({
      title: `${shop.businessName} Customer Chat`,
      description: `Browse products and ask questions about ${shop.businessName}.`,
      path: `/chat/${shopId}`,
    });
  } catch {
    return {
      title: "Customer Chat | BizPilot",
      description: "Browse a shop's public catalog and ask product questions.",
    };
  }
}

async function ShopChatPageContent({ shopId }: { shopId: string }) {
  if (!z.string().uuid().safeParse(shopId).success) notFound();

  let shop;
  try {
    shop = await getCachedPublicShop(shopId);
  } catch (err) {
    console.error(
      "GET /chat/[shopId] shop lookup failed:",
      err instanceof Error ? err.message : err
    );
    return (
      <Card className="mx-auto mt-16 max-w-lg p-8 text-center">
        <h1 className="font-display text-xl font-semibold">Chat is temporarily unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please try again later or contact the shop directly.
        </p>
      </Card>
    );
  }

  if (!shop) notFound();
  return <PublicShopCatalog shop={shop} />;
}

export default async function ShopChatPage({
  params,
}: {
  params: Promise<{ shopId: string }>;
}) {
  await connection();
  const { shopId } = await params;
  return <ShopChatPageContent shopId={shopId} />;
}
