import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { PublicShopCatalog } from "@/components/public-shop-chat";
import { getPublicShop } from "@/lib/public-shop";

async function ShopChatPageContent({ shopId }: { shopId: string }) {
  if (!z.string().uuid().safeParse(shopId).success) notFound();

  let shop;
  try {
    shop = await getPublicShop(shopId);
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

function ShopChatLoading() {
  return (
    <div className="mx-auto mt-16 max-w-lg px-4">
      <Card className="space-y-3 p-8">
        <div className="h-6 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
      </Card>
    </div>
  );
}

export default function ShopChatPage({
  params,
}: {
  params: Promise<{ shopId: string }>;
}) {
  return (
    <Suspense fallback={<ShopChatLoading />}>
      {params.then(({ shopId }) => <ShopChatPageContent shopId={shopId} />)}
    </Suspense>
  );
}
