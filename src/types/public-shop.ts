import type { CurrencyCode } from "@/types/database";

export interface PublicShopProduct {
  name: string;
  category: string | null;
  description: string | null;
  price: number;
}

export interface PublicShop {
  id: string;
  businessName: string;
  currency: CurrencyCode;
  products: PublicShopProduct[];
}
