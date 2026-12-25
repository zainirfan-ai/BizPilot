"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useProfile } from "@/hooks/use-profile";
import { productSchema } from "@/lib/validators";
import type { ApiResponse, Product } from "@/types/database";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";

type ProductFormValues = z.input<typeof productSchema>;

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
}

export function ProductFormDialog({ open, onOpenChange, product }: ProductFormDialogProps) {
  const queryClient = useQueryClient();
  const { currency } = useProfile();
  const isEditing = Boolean(product);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      sku: "",
      category: "",
      description: "",
      price: 0,
      cost: 0,
      stock: 0,
      low_stock_threshold: 5,
      is_active: true,
    },
  });

  useEffect(() => {
    if (product) {
      form.reset({
        name: product.name,
        sku: product.sku ?? "",
        category: product.category ?? "",
        description: product.description ?? "",
        price: Number(product.price),
        cost: Number(product.cost),
        stock: product.stock,
        low_stock_threshold: product.low_stock_threshold,
        is_active: product.is_active,
      });
    } else {
      form.reset({
        name: "",
        sku: "",
        category: "",
        description: "",
        price: 0,
        cost: 0,
        stock: 0,
        low_stock_threshold: 5,
        is_active: true,
      });
    }
  }, [product, open, form]);

  const mutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      const url = isEditing ? `/api/products/${product!.id}` : "/api/products";
      const method = isEditing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as ApiResponse<Product>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to save product");
      }
      return json.data;
    },
    onSuccess: async () => {
      toast.success(isEditing ? "Product updated" : "Product added");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      onOpenChange(false);
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit product" : "Add product"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update product pricing, stock, or details."
              : "Add a new item to your shop inventory."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={form.handleSubmit((vals) => mutation.mutate(vals))}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="prod-name">Product name *</Label>
            <Input id="prod-name" required className="h-10" {...form.register("name")} />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prod-sku">SKU</Label>
              <Input id="prod-sku" placeholder="e.g. PER-001" className="h-10" {...form.register("sku")} />
              {form.formState.errors.sku && (
                <p className="text-xs text-destructive">{form.formState.errors.sku.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prod-category">Category</Label>
              <Input
                id="prod-category"
                placeholder="e.g. Perfumes"
                className="h-10"
                {...form.register("category")}
              />
              {form.formState.errors.category && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.category.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prod-price">Selling price ({currency}) *</Label>
              <Input
                id="prod-price"
                type="number"
                step="0.01"
                min="0.01"
                required
                className="h-10"
                {...form.register("price")}
              />
              {form.formState.errors.price && (
                <p className="text-xs text-destructive">{form.formState.errors.price.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prod-cost">Cost price ({currency})</Label>
              <Input
                id="prod-cost"
                type="number"
                step="0.01"
                min="0"
                className="h-10"
                {...form.register("cost")}
              />
              {form.formState.errors.cost && (
                <p className="text-xs text-destructive">{form.formState.errors.cost.message}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prod-stock">Stock quantity *</Label>
              <Input
                id="prod-stock"
                type="number"
                min="0"
                required
                className="h-10"
                {...form.register("stock")}
              />
              {form.formState.errors.stock && (
                <p className="text-xs text-destructive">{form.formState.errors.stock.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prod-threshold">Low stock alert at</Label>
              <Input
                id="prod-threshold"
                type="number"
                min="0"
                className="h-10"
                {...form.register("low_stock_threshold")}
              />
              {form.formState.errors.low_stock_threshold && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.low_stock_threshold.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-desc">Description</Label>
            <Textarea
              id="prod-desc"
              rows={2}
              placeholder="Optional notes about size, scent, or supplier"
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-destructive">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border accent-primary"
              {...form.register("is_active")}
            />
            <span>Active (available for new orders)</span>
          </label>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditing ? "Save changes" : "Add product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
