"use client";

import { Check, Palette } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/providers";
import { THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

interface ThemeSwitcherProps {
  persistToDb?: boolean;
}

export function ThemeSwitcher({ persistToDb = true }: ThemeSwitcherProps) {
  const { theme, setTheme } = useTheme();
  const currentTheme = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            aria-label="Switch color theme"
            className="h-10 gap-2 rounded-lg border-border bg-card px-2.5 text-foreground hover:bg-muted"
          />
        }
      >
        <Palette className="h-4 w-4 shrink-0 text-primary" />
        <span className="hidden text-xs font-medium sm:inline">{currentTheme.name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 border border-border bg-popover text-popover-foreground"
      >
        <DropdownMenuLabel>Color Theme</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {THEMES.map((item) => {
          const active = item.id === theme;
          return (
            <DropdownMenuItem
              key={item.id}
              onClick={() => {
                void setTheme(item.id, persistToDb);
                toast.success(`Theme: ${item.name}`);
              }}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-2 py-2",
                active && "bg-muted font-medium"
              )}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex items-center -space-x-1">
                  <span
                    className="h-4 w-4 rounded-full border border-border"
                    style={{ backgroundColor: item.swatches.background }}
                  />
                  <span
                    className="h-4 w-4 rounded-full border border-border"
                    style={{ backgroundColor: item.swatches.primary }}
                  />
                  <span
                    className="h-4 w-4 rounded-full border border-border"
                    style={{ backgroundColor: item.swatches.accent }}
                  />
                </span>
                <span>{item.name}</span>
              </div>
              {active && <Check className="h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
