"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Mail, MapPin, MessageCircle, Phone, ShoppingBag } from "lucide-react";
import { useProfile } from "@/hooks/use-profile";
import { formatCurrency, formatDate } from "@/lib/format";
import type { ApiResponse, Customer, Order } from "@/types/database";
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

interface CustomerDetailResponse {
  customer: Customer;
  orders: Pick<Order, "id" | "order_number" | "status" | "total" | "created_at" | "notes">[];
  totalSpent: number;
  orderCount: number;
}

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { currency } = useProfile();

  const { data, isLoading, isError } = useQuery<CustomerDetailResponse>({
    queryKey: ["customer", id],
    queryFn: async () => {
      const res = await fetch(`/api/customers/${id}`);
      const json = (await res.json()) as ApiResponse<CustomerDetailResponse>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to load customer");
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
          <p className="text-sm text-destructive">Customer not found.</p>
          <Link href="/customers">
            <Button variant="outline" className="mt-4">
              Back to Customers
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const { customer, orders, totalSpent, orderCount } = data;
  const waDigits = customer.phone ? customer.phone.replace(/\D/g, "") : "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/customers">
            <Button variant="outline" size="icon" aria-label="Back to customers">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="font-display text-2xl font-bold">{customer.name}</h2>
            <p className="text-sm text-muted-foreground">
              Customer since {formatDate(customer.created_at)}
            </p>
          </div>
        </div>

        {waDigits && (
          <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer">
            <Button className="h-10 bg-success text-success-foreground hover:bg-success/90">
              <MessageCircle className="mr-2 h-4 w-4" />
              Message on WhatsApp
            </Button>
          </a>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
              Total Spent
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {formatCurrency(totalSpent, currency)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
              Total Orders
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{orderCount}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
              Contact Info
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {customer.phone && (
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                {customer.phone}
              </p>
            )}
            {customer.email && (
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                {customer.email}
              </p>
            )}
            {customer.address && (
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                {customer.address}
              </p>
            )}
            {!customer.phone && !customer.email && !customer.address && (
              <p className="text-muted-foreground">No contact details saved</p>
            )}
          </CardContent>
        </Card>
      </div>

      {customer.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">{customer.notes}</CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShoppingBag className="h-4 w-4 text-primary" />
            Order History
          </CardTitle>
          <Link href="/orders/new">
            <Button variant="outline" size="sm">
              New order
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {!orders.length ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No orders recorded for this customer yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link
                        href={`/orders/${order.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        #{order.order_number}
                      </Link>
                    </TableCell>
                    <TableCell>{formatDate(order.created_at)}</TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(order.total, currency)}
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
