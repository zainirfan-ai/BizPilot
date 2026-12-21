import Link from "next/link";
import { Package, ShoppingCart, Users, Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">Welcome to BizPilot</h2>
        <p className="text-sm text-muted-foreground">
          Your shop overview will populate as we connect Products, Customers, Orders, and Analytics.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Products</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Package className="h-5 w-5 text-primary" />
            <Link href="/products">
              <Button variant="outline" size="sm">Manage</Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Customers</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Users className="h-5 w-5 text-primary" />
            <Link href="/customers">
              <Button variant="outline" size="sm">Manage</Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Orders</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <ShoppingCart className="h-5 w-5 text-primary" />
            <Link href="/orders">
              <Button variant="outline" size="sm">Manage</Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">AI Assistant</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Bot className="h-5 w-5 text-primary" />
            <Link href="/assistant">
              <Button variant="outline" size="sm">Open Chat</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
