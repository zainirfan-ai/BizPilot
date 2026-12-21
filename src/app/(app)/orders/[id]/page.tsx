"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Ban, Loader2, Printer } from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/hooks/use-profile";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type { ApiResponse, Order, OrderStatus } from "@/types/database";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const { profile, currency } = useProfile();
  const [cancelOpen, setCancelOpen] = useState(false);

  const { data: order, isLoading, isError } = useQuery<Order>({
    queryKey: ["order", id],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${id}`);
      const json = (await res.json()) as ApiResponse<Order>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to load order");
      }
      return json.data;
    },
  });

  const statusMutation = useMutation({
    mutationFn: async (status: Exclude<OrderStatus, "cancelled">) => {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as ApiResponse<Order>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to update status");
      }
      return json.data;
    },
    onSuccess: () => {
      toast.success("Order status updated");
      void queryClient.invalidateQueries({ queryKey: ["order", id] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/orders/${id}/cancel`, { method: "POST" });
      const json = (await res.json()) as ApiResponse<Order>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to cancel order");
      }
      return json.data;
    },
    onSuccess: () => {
      toast.success("Order cancelled and stock restored");
      void queryClient.invalidateQueries({ queryKey: ["order", id] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setCancelOpen(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-sm text-destructive">Order not found.</p>
          <Link href="/orders">
            <Button variant="outline" className="mt-4">
              Back to Orders
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isCancelled = order.status === "cancelled";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Action Bar */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/orders">
            <Button variant="outline" size="icon" aria-label="Back to orders">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-2xl font-bold">Order #{order.order_number}</h2>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-sm text-muted-foreground">{formatDateTime(order.created_at)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isCancelled && (
            <Select
              value={order.status}
              disabled={statusMutation.isPending}
              onValueChange={(val) =>
                statusMutation.mutate(val as Exclude<OrderStatus, "cancelled">)
              }
            >
              <SelectTrigger className="h-10 w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Button variant="outline" className="h-10" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print invoice
          </Button>

          {!isCancelled && (
            <Button
              variant="destructive"
              className="h-10"
              onClick={() => setCancelOpen(true)}
            >
              <Ban className="mr-2 h-4 w-4" />
              Cancel order
            </Button>
          )}
        </div>
      </div>

      {/* Printable Invoice Card */}
      <Card className="print:border-none print:shadow-none">
        <CardHeader className="border-b border-border pb-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row">
            <div>
              <p className="font-display text-xl font-bold">
                {profile?.business_name || "BizPilot Shop"}
              </p>
              <p className="text-sm text-muted-foreground">Invoice #{order.order_number}</p>
            </div>
            <div className="text-sm sm:text-right">
              <p className="font-medium">
                Customer: {order.customer?.name || "Walk-in customer"}
              </p>
              {order.customer?.phone && (
                <p className="text-muted-foreground">{order.customer.phone}</p>
              )}
              {order.customer?.email && (
                <p className="text-muted-foreground">{order.customer.email}</p>
              )}
              <p className="mt-1 text-muted-foreground">{formatDateTime(order.created_at)}</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Unit Price</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead className="text-right">Line Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(order.order_items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.product_name}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(item.unit_price, currency)}
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(Number(item.unit_price) * item.quantity, currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex flex-col justify-between gap-4 border-t border-border pt-4 sm:flex-row">
            <div className="text-sm text-muted-foreground">
              {order.notes ? (
                <>
                  <span className="font-medium text-foreground">Notes: </span>
                  {order.notes}
                </>
              ) : (
                <span>Thank you for your business!</span>
              )}
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="font-display text-2xl font-bold">
                {formatCurrency(order.total, currency)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel order #{order.order_number}?</DialogTitle>
            <DialogDescription>
              This will mark the order as cancelled and restore all item quantities back to product
              stock. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>
              Keep order
            </Button>
            <Button
              variant="destructive"
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              {cancelMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
