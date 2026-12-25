"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, ShoppingCart } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { formatCurrency, formatDate } from "@/lib/format";
import type { ApiResponse, Order } from "@/types/database";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface OrdersResponse {
  items: Order[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function OrdersPage() {
  const { currency } = useProfile();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery<OrdersResponse>({
    queryKey: ["orders", { q, status, from, to, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        q,
        status,
        from,
        to,
        page: String(page),
        pageSize: "10",
      });
      const res = await fetch(`/api/orders?${params.toString()}`);
      const json = (await res.json()) as ApiResponse<OrdersResponse>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to load orders");
      }
      return json.data;
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Orders</h2>
          <p className="text-sm text-muted-foreground">
            Create orders, update fulfillment status, and print customer invoices.
          </p>
        </div>
        <Link href="/orders/new">
          <Button className="h-10">
            <Plus className="mr-2 h-4 w-4" />
            New order
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search # or customer..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="h-10 pl-9"
            />
          </div>

          <Select
            value={status}
            onValueChange={(val) => {
              setStatus(val ?? "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="shipped">Shipped</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <Input
            type="date"
            aria-label="From date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="h-10"
          />

          <Input
            type="date"
            aria-label="To date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="h-10"
          />
        </CardContent>
      </Card>

      {isLoading ? (
        <Card>
          <CardContent className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </CardContent>
        </Card>
      ) : isError ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-destructive">Failed to load orders.</p>
            <Button variant="outline" onClick={() => void refetch()} className="mt-4">
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : !data?.items.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-primary">
              <ShoppingCart className="h-6 w-6" />
            </div>
            <h3 className="font-display mt-4 text-lg font-semibold">No orders found</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {q || status !== "all" || from || to
                ? "Try adjusting your search or filter criteria."
                : "Record your first customer order and stock will update automatically."}
            </p>
            <Link href="/orders/new" className="mt-5">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create your first order
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/orders/${o.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          #{o.order_number}
                        </Link>
                        {o.is_demo && <Badge variant="secondary">Demo</Badge>}
                      </div>
                    </TableCell>
                    <TableCell>{o.customer?.name || "Walk-in customer"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {o.order_items?.length ?? 0} item(s)
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(o.created_at)}
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={o.status} />
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(o.total, currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <div className="grid gap-3 md:hidden">
            {data.items.map((o) => (
              <Link key={o.id} href={`/orders/${o.id}`}>
                <Card className="transition-colors hover:border-primary/50">
                  <CardContent className="space-y-2 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-primary">#{o.order_number}</span>
                      {o.is_demo && <Badge variant="secondary">Demo</Badge>}
                      <OrderStatusBadge status={o.status} />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>{o.customer?.name || "Walk-in customer"}</span>
                      <span className="font-semibold">{formatCurrency(o.total, currency)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(o.created_at)} • {o.order_items?.length ?? 0} item(s)
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {data.page} of {data.totalPages} ({data.total} orders)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
