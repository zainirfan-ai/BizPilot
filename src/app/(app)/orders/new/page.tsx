"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/hooks/use-profile";
import { formatCurrency } from "@/lib/format";
import type { ApiResponse, Customer, Product } from "@/types/database";
import { CustomerFormDialog } from "@/components/customers/customer-form-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface OrderLine {
  product_id: string;
  quantity: number;
}

export default function NewOrderPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { currency } = useProfile();

  const [customerId, setCustomerId] = useState<string>("walk-in");
  const [customerSearch, setCustomerSearch] = useState("");
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<OrderLine[]>([{ product_id: "", quantity: 1 }]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: productsData } = useQuery<{ items: Product[] }>({
    queryKey: ["products", { pageSize: 100 }],
    queryFn: async () => {
      const res = await fetch("/api/products?pageSize=100");
      const json = (await res.json()) as ApiResponse<{ items: Product[] }>;
      if (!res.ok || !json.data) throw new Error("Failed to load products");
      return json.data;
    },
  });

  const { data: customersData } = useQuery<{ items: Customer[] }>({
    queryKey: ["customers", { pageSize: 100 }],
    queryFn: async () => {
      const res = await fetch("/api/customers?pageSize=100");
      const json = (await res.json()) as ApiResponse<{ items: Customer[] }>;
      if (!res.ok || !json.data) throw new Error("Failed to load customers");
      return json.data;
    },
  });

  const activeProducts = useMemo(
    () => (productsData?.items ?? []).filter((p) => p.is_active && p.stock > 0),
    [productsData]
  );

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of productsData?.items ?? []) {
      map.set(p.id, p);
    }
    return map;
  }, [productsData]);

  const filteredCustomers = useMemo(() => {
    const list = customersData?.items ?? [];
    if (!customerSearch.trim()) return list;
    const q = customerSearch.toLowerCase();
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q))
    );
  }, [customersData, customerSearch]);

  const orderTotal = useMemo(() => {
    return lines.reduce((sum, line) => {
      const product = productMap.get(line.product_id);
      if (!product) return sum;
      return sum + Number(product.price) * (Number(line.quantity) || 0);
    }, 0);
  }, [lines, productMap]);

  const createMutation = useMutation({
    mutationFn: async () => {
      setErrorMsg(null);
      const validLines = lines.filter((l) => l.product_id && l.quantity > 0);
      if (validLines.length === 0) {
        throw new Error("Please select at least one product");
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customerId === "walk-in" ? null : customerId,
          notes: notes.trim() || null,
          items: validLines,
        }),
      });
      const json = (await res.json()) as ApiResponse<{ id: string }>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to create order");
      }
      return json.data;
    },
    onSuccess: (created) => {
      toast.success("Order created and stock updated");
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      router.push(`/orders/${created.id}`);
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
      toast.error(err.message);
    },
  });

  const updateLine = (idx: number, patch: Partial<OrderLine>) => {
    setLines((prev) => prev.map((line, i) => (i === idx ? { ...line, ...patch } : line)));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/orders">
          <Button variant="outline" size="icon" aria-label="Back to orders">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="font-display text-2xl font-bold">New Order</h2>
          <p className="text-sm text-muted-foreground">
            Select a customer and add items. Inventory stock deducts automatically.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Customer</CardTitle>
          <CardDescription>Optional ,  leave as Walk-in customer or select one.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              placeholder="Filter customers..."
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              className="h-10 sm:w-56"
            />
            <Select value={customerId} onValueChange={(val) => setCustomerId(val ?? "walk-in")}>
              <SelectTrigger className="h-10 flex-1">
                <SelectValue placeholder="Walk-in customer" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="walk-in">Walk-in customer</SelectItem>
                {filteredCustomers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              className="h-10"
              onClick={() => setAddCustomerOpen(true)}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Add customer
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Order Items</CardTitle>
            <CardDescription>Choose products and quantities.</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLines((prev) => [...prev, { product_id: "", quantity: 1 }])}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add item
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {lines.map((line, idx) => {
            const selected = productMap.get(line.product_id);
            const lineTotal = selected ? Number(selected.price) * (line.quantity || 0) : 0;

            return (
              <div
                key={idx}
                className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="space-y-1.5 sm:col-span-6">
                  <Label>Product</Label>
                  <Select
                    value={line.product_id}
                    onValueChange={(val) => updateLine(idx, { product_id: val ?? "", quantity: 1 })}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Select product..." />
                    </SelectTrigger>
                    <SelectContent>
                      {activeProducts.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} ,  {formatCurrency(p.price, currency)} ({p.stock} left)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Qty</Label>
                  <Input
                    type="number"
                    min={1}
                    max={selected?.stock ?? 9999}
                    value={line.quantity}
                    onChange={(e) =>
                      updateLine(idx, { quantity: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="h-10"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-3">
                  <Label>Line total</Label>
                  <div className="flex h-10 items-center font-semibold">
                    {formatCurrency(lineTotal, currency)}
                  </div>
                </div>

                <div className="flex justify-end sm:col-span-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={lines.length === 1}
                    aria-label="Remove item"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}

          <div className="space-y-1.5 pt-2">
            <Label htmlFor="order-notes">Order notes</Label>
            <Textarea
              id="order-notes"
              rows={2}
              placeholder="Delivery instructions, payment method, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex flex-col items-end justify-between gap-4 border-t border-border pt-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm text-muted-foreground">Order Total</p>
              <p className="font-display text-2xl font-bold">
                {formatCurrency(orderTotal, currency)}
              </p>
            </div>
            <Button
              size="lg"
              className="h-11 w-full sm:w-auto"
              disabled={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create order
            </Button>
          </div>
        </CardContent>
      </Card>

      <CustomerFormDialog
        open={addCustomerOpen}
        onOpenChange={setAddCustomerOpen}
        onCreated={(c) => setCustomerId(c.id)}
      />
    </div>
  );
}
