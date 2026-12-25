"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Edit2,
  Package,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/hooks/use-profile";
import { formatCurrency } from "@/lib/format";
import type { ApiResponse, Product } from "@/types/database";
import { ProductFormDialog } from "@/components/products/product-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

interface ProductsResponse {
  items: Product[];
  categories: string[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function ProductsPage() {
  const queryClient = useQueryClient();
  const { currency } = useProfile();

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [stock, setStock] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<ProductsResponse>({
    queryKey: ["products", { q, category, stock, sort, page }],
    queryFn: async () => {
      const params = new URLSearchParams({
        q,
        category,
        stock,
        sort,
        page: String(page),
        pageSize: "10",
      });
      const res = await fetch(`/api/products?${params.toString()}`);
      const json = (await res.json()) as ApiResponse<ProductsResponse>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to load products");
      }
      return json.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      const json = (await res.json()) as ApiResponse<{ deleted: boolean }>;
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to delete product");
      }
      return json.data;
    },
    onSuccess: async () => {
      toast.success("Product deleted");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      setDeletingProduct(null);
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const handleExportCsv = () => {
    if (!data?.items.length) {
      toast.error("No products to export");
      return;
    }
    const headers = ["Name", "SKU", "Category", "Price", "Cost", "Margin", "Stock", "Low Threshold", "Active"];
    const rows = data.items.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      `"${(p.sku ?? "").replace(/"/g, '""')}"`,
      `"${(p.category ?? "").replace(/"/g, '""')}"`,
      Number(p.price).toFixed(2),
      Number(p.cost).toFixed(2),
      (Number(p.price) - Number(p.cost)).toFixed(2),
      String(p.stock),
      String(p.low_stock_threshold),
      p.is_active ? "Yes" : "No",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bizpilot-products-page-${data.page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported");
  };

  const renderStockBadge = (p: Product) => {
    if (p.stock === 0) {
      return (
        <Badge variant="outline" className="border-destructive/30 bg-destructive/15 text-destructive">
          Out of stock
        </Badge>
      );
    }
    if (p.stock <= p.low_stock_threshold) {
      return (
        <Badge variant="outline" className="border-warning/30 bg-warning/15 text-warning">
          Low ({p.stock})
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="border-success/30 bg-success/15 text-success">
        In stock ({p.stock})
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Products</h2>
          <p className="text-sm text-muted-foreground">
            Track your inventory, pricing, profit margins, and stock levels.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleExportCsv} className="h-10">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button
            className="h-10"
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search name or SKU..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              className="h-10 pl-9"
            />
          </div>

          <Select
            value={category}
            onValueChange={(val) => {
              setCategory(val ?? "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {(data?.categories ?? []).map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={stock}
            onValueChange={(val) => {
              setStock(val ?? "all");
              setPage(1);
            }}
          >
            <SelectTrigger className="h-10">
              <SelectValue placeholder="Stock status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stock levels</SelectItem>
              <SelectItem value="in">In stock</SelectItem>
              <SelectItem value="low">Low stock</SelectItem>
              <SelectItem value="out">Out of stock</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(val) => setSort(val ?? "newest")}>
            <SelectTrigger className="h-10">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="name">Name (A-Z)</SelectItem>
              <SelectItem value="price_asc">Price (Low to High)</SelectItem>
              <SelectItem value="price_desc">Price (High to Low)</SelectItem>
              <SelectItem value="stock_asc">Stock (Lowest first)</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Content */}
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
            <p className="text-sm text-destructive">Failed to load products.</p>
            <Button variant="outline" onClick={() => void refetch()} className="mt-4">
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : !data?.items.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-primary">
              <Package className="h-6 w-6" />
            </div>
            <h3 className="font-display mt-4 text-lg font-semibold">No products found</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {q || category !== "all" || stock !== "all"
                ? "No products match these filters. Clear them to see your inventory."
                : "Add your first product to start tracking inventory and recording orders."}
            </p>
            {q || category !== "all" || stock !== "all" ? (
              <Button
                variant="outline"
                className="mt-5"
                onClick={() => {
                  setQ("");
                  setCategory("all");
                  setStock("all");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button
                className="mt-5"
                onClick={() => {
                  setEditingProduct(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add your first product
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Margin</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((p) => {
                  const margin = Number(p.price) - Number(p.cost);
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/products/${p.id}`}
                            className="font-medium text-foreground hover:text-primary hover:underline"
                          >
                            {p.name}
                          </Link>
                          {p.is_demo && <Badge variant="secondary">Demo</Badge>}
                        </div>
                        {p.sku && (
                          <p className="text-xs text-muted-foreground">SKU: {p.sku}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {p.category || "Uncategorized"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(p.price, currency)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatCurrency(margin, currency)}
                      </TableCell>
                      <TableCell>{renderStockBadge(p)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${p.name}`}
                            onClick={() => {
                              setEditingProduct(p);
                              setFormOpen(true);
                            }}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${p.name}`}
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeletingProduct(p)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          {/* Mobile Card List */}
          <div className="grid gap-3 md:hidden">
            {data.items.map((p) => {
              const margin = Number(p.price) - Number(p.cost);
              return (
                <Card key={p.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/products/${p.id}`}
                            className="font-semibold text-foreground hover:text-primary hover:underline"
                          >
                            {p.name}
                          </Link>
                          {p.is_demo && <Badge variant="secondary">Demo</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {p.category || "Uncategorized"} {p.sku ? `- ${p.sku}` : ""}
                        </p>
                      </div>
                      {renderStockBadge(p)}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div>
                        <span className="text-muted-foreground">Price: </span>
                        <span className="font-semibold">{formatCurrency(p.price, currency)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Margin: </span>
                        <span>{formatCurrency(margin, currency)}</span>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-border pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingProduct(p);
                          setFormOpen(true);
                        }}
                      >
                        <Edit2 className="mr-1.5 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeletingProduct(p)}
                      >
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {data.page} of {data.totalPages} ({data.total} products)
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

      <ProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        product={editingProduct}
      />

      <Dialog
        open={Boolean(deletingProduct)}
        onOpenChange={(open) => !open && setDeletingProduct(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete product?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">{deletingProduct?.name}</span>? Past
              orders will keep their item history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingProduct(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deletingProduct && deleteMutation.mutate(deletingProduct.id)}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
