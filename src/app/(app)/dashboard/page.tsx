"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bot,
  DollarSign,
  Loader2,
  Package,
  Plus,
  Send,
  ShoppingCart,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/hooks/use-profile";
import { formatCurrency, formatDate } from "@/lib/format";
import type { ApiResponse, OrderStatus } from "@/types/database";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const DashboardCharts = dynamic(
  () => import("@/components/dashboard/dashboard-charts").then((module) => module.DashboardCharts),
  {
    loading: () => (
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    ),
  }
);

interface DashboardData {
  totalRevenue: number;
  ordersThisMonth: number;
  totalProducts: number;
  totalCustomers: number;
  lowStockCount: number;
  revenueLast30Days: { date: string; iso: string; revenue: number }[];
  topProducts: { name: string; units: number; revenue: number }[];
  recentOrders: {
    id: string;
    order_number: number;
    customer_name: string;
    status: OrderStatus;
    total: number;
    created_at: string;
    is_demo: boolean;
  }[];
  lowStockProducts: {
    id: string;
    name: string;
    sku: string | null;
    stock: number;
    low_stock_threshold: number;
  }[];
}

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currency } = useProfile();

  const [question, setQuestion] = useState("");
  const [restockItem, setRestockItem] = useState<DashboardData["lowStockProducts"][number] | null>(
    null
  );
  const [addQty, setAddQty] = useState("10");

  const { data, isLoading, isError, refetch } = useQuery<DashboardData>({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard");
      const json = (await res.json()) as ApiResponse<DashboardData>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to load dashboard");
      }
      return json.data;
    },
  });

  const restockMutation = useMutation({
    mutationFn: async () => {
      if (!restockItem) return;
      const qty = Math.max(1, parseInt(addQty, 10) || 0);
      const res = await fetch(`/api/products/${restockItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: restockItem.stock + qty }),
      });
      const json = (await res.json()) as ApiResponse<unknown>;
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to restock");
      }
      return json.data;
    },
    onSuccess: () => {
      toast.success("Stock updated");
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      setRestockItem(null);
      setAddQty("10");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleAskAssistant = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      router.push("/assistant");
      return;
    }
    router.push(`/assistant?q=${encodeURIComponent(trimmed)}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm text-destructive">Failed to load dashboard analytics.</p>
          <Button variant="outline" onClick={() => void refetch()} className="mt-4">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isCompletelyEmpty =
    data.totalProducts === 0 && data.totalCustomers === 0 && data.recentOrders.length === 0;

  return (
    <div className="space-y-6">
      {/* Compact Ask the Assistant bar */}
      <Card className="border-primary/25 bg-card">
        <CardContent className="p-4">
          <form onSubmit={handleAskAssistant} className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-primary">
              <Bot className="h-5 w-5 shrink-0" />
              <span className="font-display text-sm font-semibold whitespace-nowrap">
                Ask BizPilot AI
              </span>
            </div>
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What sold best this month? Which items are low on stock?"
              className="h-10 flex-1"
            />
            <Button type="submit" className="h-10 shrink-0">
              <Send className="mr-2 h-4 w-4" />
              Ask Assistant
            </Button>
          </form>
        </CardContent>
      </Card>

      {isCompletelyEmpty && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-primary">
              <Package className="h-7 w-7" />
            </div>
            <h2 className="font-display mt-4 text-xl font-bold">Your shop is ready!</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Add your first product or load sample data in Settings to see live sales charts,
              low-stock alerts, and AI insights.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/products">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add your first product
                </Button>
              </Link>
              <Link href="/settings">
                <Button variant="outline">Go to Settings</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Total Revenue
                </CardTitle>
                <DollarSign className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold">
                  {formatCurrency(data.totalRevenue, currency)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Orders This Month
                </CardTitle>
                <ShoppingCart className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold">{data.ordersThisMonth}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Total Products
                </CardTitle>
                <Package className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold">{data.totalProducts}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Total Customers
                </CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold">{data.totalCustomers}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Low Stock
                </CardTitle>
                <AlertTriangle className="h-4 w-4 text-warning" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold">{data.lowStockCount}</p>
              </CardContent>
            </Card>
      </div>

      {!isCompletelyEmpty && (
        <>
          {/* Charts */}
          <DashboardCharts
            revenueLast30Days={data.revenueLast30Days}
            topProducts={data.topProducts}
            currency={currency}
          />

          {/* Recent Orders & Low Stock */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">Recent Orders</CardTitle>
                  <CardDescription>Latest 5 orders in your shop</CardDescription>
                </div>
                <Link href="/orders">
                  <Button variant="outline" size="sm">
                    View all
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {!data.recentOrders.length ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No orders recorded yet.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.recentOrders.map((o) => (
                        <TableRow key={o.id}>
                          <TableCell>
                            <Link
                              href={`/orders/${o.id}`}
                              className="font-medium text-primary hover:underline"
                            >
                              #{o.order_number}
                            </Link>
                            {o.is_demo && <Badge variant="secondary">Demo</Badge>}
                            <p className="text-xs text-muted-foreground">
                              {formatDate(o.created_at)}
                            </p>
                          </TableCell>
                          <TableCell>{o.customer_name}</TableCell>
                          <TableCell>
                            <OrderStatusBadge status={o.status} />
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(o.total, currency)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base">Low Stock Alerts</CardTitle>
                  <CardDescription>Items at or below their threshold</CardDescription>
                </div>
                <Link href="/products?stock=low">
                  <Button variant="outline" size="sm">
                    Manage
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {!data.lowStockProducts.length ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    All products are well stocked!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.lowStockProducts.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                      >
                        <div className="min-w-0">
                          <Link
                            href={`/products/${item.id}`}
                            className="truncate font-medium hover:text-primary hover:underline"
                          >
                            {item.name}
                          </Link>
                          <div className="mt-1 flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className={
                                item.stock === 0
                                  ? "border-destructive/30 bg-destructive/15 text-destructive"
                                  : "border-warning/30 bg-warning/15 text-warning"
                              }
                            >
                              {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              Alert ≤ {item.low_stock_threshold}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setRestockItem(item);
                            setAddQty("10");
                          }}
                        >
                          Restock
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Quick Restock Dialog */}
      <Dialog open={Boolean(restockItem)} onOpenChange={(open) => !open && setRestockItem(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restock {restockItem?.name}</DialogTitle>
            <DialogDescription>
              Current stock: {restockItem?.stock ?? 0}. Enter how many units to add.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="restock-qty">Units to add</Label>
            <Input
              id="restock-qty"
              type="number"
              min={1}
              value={addQty}
              onChange={(e) => setAddQty(e.target.value)}
              className="h-10"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestockItem(null)}>
              Cancel
            </Button>
            <Button
              disabled={restockMutation.isPending}
              onClick={() => restockMutation.mutate()}
            >
              {restockMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add stock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
