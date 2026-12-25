"use client";

import { Check, Palette } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/providers";
import { THEMES } from "@/lib/themes";
import type { ThemeId } from "@/types/database";
import { cn } from "@/lib/utils";

interface ThemeSwitcherProps {
  persistToDb?: boolean;
}

export function ThemeSwitcher({ persistToDb = true }: ThemeSwitcherProps) {
  const { theme, setTheme } = useTheme();
  const currentTheme = THEMES.find((t) => t.id === theme) ?? THEMES[0];
  const lightThemeIds: ThemeId[] = ["ocean", "creamy", "mint", "lavender"];
  const darkThemeIds: ThemeId[] = ["midnight", "noir", "deep-midnight"];
  const lightThemes = lightThemeIds.flatMap((id) => THEMES.filter((item) => item.id === id));
  const darkThemes = darkThemeIds.flatMap((id) => THEMES.filter((item) => item.id === id));
  const otherThemes = THEMES.filter(
    (item) => !lightThemeIds.includes(item.id) && !darkThemeIds.includes(item.id)
  );

  const renderThemeItem = (item: (typeof THEMES)[number]) => {
    const active = item.id === theme;
    return (
      <DropdownMenuItem
        key={item.id}
        onClick={() => {
          void setTheme(item.id, persistToDb);
        }}
        className={cn(
          "flex cursor-pointer items-center justify-between gap-2 py-2",
          active && "bg-muted font-medium"
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex items-center -space-x-1" aria-hidden="true">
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
        {active && <Check className="h-4 w-4 text-primary" aria-hidden="true" />}
      </DropdownMenuItem>
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Switch color theme"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-10 cursor-pointer gap-2 rounded-lg border-border bg-card px-2.5 text-foreground hover:bg-muted"
        )}
      >
        <Palette className="h-4 w-4 shrink-0 text-primary" />
        <span className="hidden text-xs font-medium sm:inline">{currentTheme.name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-56 border border-border bg-popover text-popover-foreground"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Light</DropdownMenuLabel>
          {lightThemes.map(renderThemeItem)}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Dark</DropdownMenuLabel>
          {darkThemes.map(renderThemeItem)}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="w-full cursor-pointer py-2">
            Other
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-[min(70vh,32rem)] w-56 overflow-y-auto border border-border bg-popover text-popover-foreground">
            <DropdownMenuGroup>{otherThemes.map(renderThemeItem)}</DropdownMenuGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
