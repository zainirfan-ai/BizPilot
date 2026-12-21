"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Package } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { formatCurrency, formatDate } from "@/lib/format";
import type { ApiResponse, OrderStatus, Product } from "@/types/database";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ProductDetailResponse {
  product: Product;
  salesHistory: {
    id: string;
    quantity: number;
    unit_price: number;
    order: {
      id: string;
      order_number: number;
      status: OrderStatus;
      created_at: string;
    };
  }[];
}

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { currency } = useProfile();

  const { data, isLoading, isError } = useQuery<ProductDetailResponse>({
    queryKey: ["product", id],
    queryFn: async () => {
      const res = await fetch(`/api/products/${id}`);
      const json = (await res.json()) as ApiResponse<ProductDetailResponse>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to load product");
      }
      return json.data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-sm text-destructive">Product not found.</p>
          <Link href="/products">
            <Button variant="outline" className="mt-4">
              Back to Products
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const { product, salesHistory } = data;
  const margin = Number(product.price) - Number(product.cost);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/products">
          <Button variant="outline" size="icon" aria-label="Back to products">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="font-display text-2xl font-bold">{product.name}</h2>
          <p className="text-sm text-muted-foreground">
            {product.category || "Uncategorized"} {product.sku ? `• SKU: ${product.sku}` : ""}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
              Selling Price
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {formatCurrency(product.price, currency)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
              Cost Price
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {formatCurrency(product.cost, currency)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
              Profit Margin
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-success">
            {formatCurrency(margin, currency)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
              Current Stock
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {product.stock}{" "}
            <span className="text-sm font-normal text-muted-foreground">
              (alert ≤ {product.low_stock_threshold})
            </span>
          </CardContent>
        </Card>
      </div>

      {product.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Description</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{product.description}</CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Package className="h-4 w-4 text-primary" />
            Recent Sales History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!salesHistory.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              This product has not been sold in any orders yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salesHistory.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link
                        href={`/orders/${item.order.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        #{item.order.order_number}
                      </Link>
                    </TableCell>
                    <TableCell>{formatDate(item.order.created_at)}</TableCell>
                    <TableCell>
                      <OrderStatusBadge status={item.order.status} />
                    </TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(item.unit_price, currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
