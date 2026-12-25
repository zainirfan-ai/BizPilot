"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Store,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "@/components/providers";
import { InitialProfileContext } from "@/hooks/use-profile";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { SiteBreadcrumbs } from "@/components/layout/site-breadcrumbs";
import { isValidTheme } from "@/lib/themes";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/orders", label: "Orders", icon: ShoppingCart },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/assistant", label: "AI Assistant", icon: Bot },
  { href: "/help", label: "Help & Guide", icon: HelpCircle },
  { href: "/settings", label: "Settings", icon: Settings },
];

function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/dashboard")) return "Dashboard";
  if (pathname.startsWith("/products")) return "Products";
  if (pathname.startsWith("/customers")) return "Customers";
  if (pathname.startsWith("/orders/new")) return "New Order";
  if (pathname.startsWith("/orders")) return "Orders";
  if (pathname.startsWith("/reports")) return "Reports & Profit";
  if (pathname.startsWith("/assistant")) return "AI Assistant";
  if (pathname.startsWith("/help")) return "Help & Guide";
  if (pathname.startsWith("/settings")) return "Settings";
  return "BizPilot";
}

interface AppShellProps {
  userEmail: string;
  initialProfile: Profile | null;
  children: React.ReactNode;
}

export function AppShell({ userEmail, initialProfile, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const syncedThemeRef = useRef(false);

  // Database theme wins on initial login/mount and syncs localStorage
  useEffect(() => {
    if (!syncedThemeRef.current && initialProfile?.theme && isValidTheme(initialProfile.theme)) {
      syncedThemeRef.current = true;
      void setTheme(initialProfile.theme, false);
    }
  }, [initialProfile?.theme, setTheme]);

  const handleLogout = async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Failed to log out. Please try again.");
      return;
    }
    queryClient.clear();
    toast.success("Logged out");
    router.push("/login");
    router.refresh();
  };

  const displayName = initialProfile?.full_name || userEmail.split("@")[0] || "Owner";
  const businessName = initialProfile?.business_name || "My Shop";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const renderNavLinks = (onNavigate?: () => void, isCollapsed = false) => (
    <nav className="flex flex-col gap-1.5 px-3 py-4" aria-label="Main navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isCollapsed && "justify-center px-2"
            )}
            title={isCollapsed ? item.label : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "no-print hidden md:flex md:flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-200",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Store className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-display truncate text-base font-bold leading-tight">BizPilot</p>
                <p className="truncate text-xs text-muted-foreground">{businessName}</p>
              </div>
            )}
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks(undefined, collapsed)}</div>

        <div className="border-t border-sidebar-border p-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed((prev) => !prev)}
            className="w-full justify-center text-muted-foreground hover:text-foreground"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="mr-2 h-4 w-4" />
                <span>Collapse</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card/90 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile Menu */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 md:hidden"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 bg-sidebar p-0 text-sidebar-foreground">
                <SheetHeader className="border-b border-sidebar-border px-4 py-4 text-left">
                  <SheetTitle className="flex items-center gap-2.5 font-display">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Store className="h-4 w-4" />
                    </div>
                    <span className="truncate">{businessName}</span>
                  </SheetTitle>
                </SheetHeader>
                {renderNavLinks(() => setMobileOpen(false), false)}
              </SheetContent>
            </Sheet>

            <h1 className="font-display text-lg font-semibold tracking-tight md:text-xl">
              {getPageTitle(pathname)}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <ThemeSwitcher persistToDb />

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    className="h-10 gap-2 rounded-lg border-border bg-card px-2.5 hover:bg-muted"
                    aria-label="User menu"
                  />
                }
              >
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-[140px] truncate text-sm font-medium sm:inline">
                  {displayName}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{displayName}</p>
                      <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
                    </div>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => router.push("/settings")}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer text-destructive focus:text-destructive"
                  onClick={() => void handleLogout()}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <SiteBreadcrumbs />
        <main className="flex-1 p-4 md:p-6">
          <InitialProfileContext.Provider value={initialProfile}>
            {children}
          </InitialProfileContext.Provider>
        </main>
      </div>
    </div>
  );
}
