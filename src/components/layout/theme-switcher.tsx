"use client";

import { Check, Palette } from "lucide-react";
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

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label="Switch color theme"
            className="h-10 w-10 rounded-lg border-border bg-card hover:bg-muted"
          />
        }
      >
        <Palette className="h-4 w-4 text-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {THEMES.map((item) => {
          const active = item.id === theme;
          return (
            <DropdownMenuItem
              key={item.id}
              onClick={() => void setTheme(item.id, persistToDb)}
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
