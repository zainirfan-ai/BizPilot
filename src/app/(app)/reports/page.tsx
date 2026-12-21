"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Download, DollarSign, Percent, ShoppingBag, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/hooks/use-profile";
import { formatCurrency } from "@/lib/format";
import type { ApiResponse } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

interface ReportData {
  range: string;
  orderCount: number;
  cancelledCount: number;
  unitsSold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  marginPercent: number;
  avgOrderValue: number;
  inventoryValue: number;
  statusBreakdown: Record<string, number>;
  categories: {
    category: string;
    units: number;
    revenue: number;
    profit: number;
  }[];
}

export default function ReportsPage() {
  const { currency } = useProfile();
  const [range, setRange] = useState("30d");

  const { data, isLoading, isError, refetch } = useQuery<ReportData>({
    queryKey: ["reports", range],
    queryFn: async () => {
      const res = await fetch(`/api/reports?range=${range}`);
      const json = (await res.json()) as ApiResponse<ReportData>;
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message || "Failed to load report");
      }
      return json.data;
    },
  });

  const handleExportCsv = () => {
    if (!data?.categories.length) {
      toast.error("No category data to export");
      return;
    }
    const headers = ["Category", "Units Sold", "Revenue", "Estimated Profit"];
    const rows = data.categories.map((c) => [
      `"${c.category.replace(/"/g, '""')}"`,
      String(c.units),
      c.revenue.toFixed(2),
      c.profit.toFixed(2),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bizpilot-report-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report CSV exported");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Reports &amp; Profit</h2>
          <p className="text-sm text-muted-foreground">
            Analyze revenue, cost of goods sold, profit margins, and category performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={range} onValueChange={(val) => setRange(val ?? "30d")}>
            <SelectTrigger className="h-10 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" className="h-10" onClick={handleExportCsv}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : isError || !data ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-destructive">Failed to load report.</p>
            <Button variant="outline" onClick={() => void refetch()} className="mt-4">
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Revenue
                </CardTitle>
                <DollarSign className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold">
                  {formatCurrency(data.revenue, currency)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {data.orderCount} active orders ({data.unitsSold} units)
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Gross Profit
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-success" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold text-success">
                  {formatCurrency(data.grossProfit, currency)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  COGS: {formatCurrency(data.cogs, currency)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Profit Margin
                </CardTitle>
                <Percent className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold">
                  {data.marginPercent.toFixed(1)}%
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Avg order: {formatCurrency(data.avgOrderValue, currency)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium uppercase text-muted-foreground">
                  Stock Cost Value
                </CardTitle>
                <ShoppingBag className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="font-display text-2xl font-bold">
                  {formatCurrency(data.inventoryValue, currency)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Current inventory at cost
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Revenue vs. Profit by Category
                </CardTitle>
                <CardDescription>Comparison across product categories</CardDescription>
              </CardHeader>
              <CardContent>
                {!data.categories.length ? (
                  <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                    No sales in this period yet.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.categories} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                        <XAxis
                          dataKey="category"
                          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                          width={54}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            borderColor: "var(--border)",
                            borderRadius: "var(--radius)",
                            color: "var(--foreground)",
                          }}
                          formatter={(value, name) => [
                            formatCurrency(Number(value ?? 0), currency),
                            name === "revenue" ? "Revenue" : "Profit",
                          ]}
                        />
                        <Bar dataKey="revenue" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="profit" fill="var(--chart-3)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Category Breakdown</CardTitle>
                <CardDescription>Units sold, revenue, and estimated profit</CardDescription>
              </CardHeader>
              <CardContent>
                {!data.categories.length ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    Create orders to see category metrics here.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Units</TableHead>
                        <TableHead className="text-right">Revenue</TableHead>
                        <TableHead className="text-right">Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.categories.map((cat) => (
                        <TableRow key={cat.category}>
                          <TableCell className="font-medium">{cat.category}</TableCell>
                          <TableCell className="text-right">{cat.units}</TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(cat.revenue, currency)}
                          </TableCell>
                          <TableCell className="text-right font-medium text-success">
                            {formatCurrency(cat.profit, currency)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
