import type { ThemeId } from "@/types/database";

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  isDark: boolean;
  swatches: {
    background: string;
    card: string;
    primary: string;
    accent: string;
  };
}

export const THEME_STORAGE_KEY = "bizpilot-theme";
export const DEFAULT_THEME: ThemeId = "creamy";

export const THEMES: ThemeMeta[] = [
  {
    id: "creamy",
    name: "Creamy",
    description: "Warm, soft paper & caramel accents",
    isDark: false,
    swatches: {
      background: "#FAF5EC",
      card: "#FFFDF8",
      primary: "#B5651D",
      accent: "#D9A66B",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    description: "Deep indigo dark mode with electric violet",
    isDark: true,
    swatches: {
      background: "#0F1220",
      card: "#171B2E",
      primary: "#7C83FF",
      accent: "#4FD1C5",
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    description: "Crisp coastal blue & aqua clarity",
    isDark: false,
    swatches: {
      background: "#F0F7FF",
      card: "#FFFFFF",
      primary: "#1D6FEB",
      accent: "#00B4D8",
    },
  },
  {
    id: "forest",
    name: "Forest",
    description: "Calm botanical sage & emerald green",
    isDark: false,
    swatches: {
      background: "#F1F6F1",
      card: "#FFFFFF",
      primary: "#2F7D4F",
      accent: "#A3C644",
    },
  },
  {
    id: "rose-sunset",
    name: "Rose Sunset",
    description: "Blush coral & warm terracotta glow",
    isDark: false,
    swatches: {
      background: "#FFF3F1",
      card: "#FFFFFF",
      primary: "#D6456B",
      accent: "#FF8A5B",
    },
  },
];

export const VALID_THEME_IDS: ThemeId[] = THEMES.map((t) => t.id);

export function isValidTheme(value: unknown): value is ThemeId {
  return typeof value === "string" && VALID_THEME_IDS.includes(value as ThemeId);
}
