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
    name: "Dark",
    description: "Comfortable dark mode with violet accents",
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
    name: "Light",
    description: "Clean light theme with soft blue accents",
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
  {
    id: "lavender",
    name: "Lavender",
    description: "Soft violet surfaces with rich purple accents",
    isDark: false,
    swatches: {
      background: "#F7F4FC",
      card: "#FFFDFF",
      primary: "#6D4C9F",
      accent: "#B7A1D4",
    },
  },
  {
    id: "slate",
    name: "Slate",
    description: "Cool gray surfaces with crisp blue-gray accents",
    isDark: false,
    swatches: {
      background: "#F3F6F9",
      card: "#FFFFFF",
      primary: "#334155",
      accent: "#64748B",
    },
  },
  {
    id: "noir",
    name: "Noir",
    description: "Deep charcoal surfaces with warm gold accents",
    isDark: true,
    swatches: {
      background: "#101114",
      card: "#1B1D22",
      primary: "#F5C451",
      accent: "#9CA3AF",
    },
  },
  {
    id: "mint",
    name: "Mint",
    description: "Fresh mint surfaces with evergreen accents",
    isDark: false,
    swatches: {
      background: "#EFFBF7",
      card: "#FFFFFF",
      primary: "#147A62",
      accent: "#51BFA0",
    },
  },
  {
    id: "sage",
    name: "Sage",
    description: "Quiet botanical neutrals with forest-green accents",
    isDark: false,
    swatches: {
      background: "#F4F6ED",
      card: "#FFFFFF",
      primary: "#4D6536",
      accent: "#99AD6B",
    },
  },
  {
    id: "cherry",
    name: "Cherry",
    description: "Bright cherry surfaces with deep berry accents",
    isDark: false,
    swatches: {
      background: "#FFF4F5",
      card: "#FFFFFF",
      primary: "#A81842",
      accent: "#E0587E",
    },
  },
  {
    id: "coral",
    name: "Coral",
    description: "Warm peach surfaces with bold coral accents",
    isDark: false,
    swatches: {
      background: "#FFF5F0",
      card: "#FFFFFF",
      primary: "#BD4B2E",
      accent: "#F28B6B",
    },
  },
  {
    id: "sand",
    name: "Sand",
    description: "Natural sandstone neutrals with earthy brown accents",
    isDark: false,
    swatches: {
      background: "#F7F3E8",
      card: "#FFFDF7",
      primary: "#86602B",
      accent: "#CA9E60",
    },
  },
  {
    id: "amber",
    name: "Amber",
    description: "Golden cream surfaces with rich amber accents",
    isDark: false,
    swatches: {
      background: "#FFFAEB",
      card: "#FFFFFF",
      primary: "#A36008",
      accent: "#E8AD34",
    },
  },
  {
    id: "arctic",
    name: "Arctic",
    description: "Icy blue surfaces with clear ocean-blue accents",
    isDark: false,
    swatches: {
      background: "#EFF8FF",
      card: "#FFFFFF",
      primary: "#146C9E",
      accent: "#56B4E5",
    },
  },
  {
    id: "berry",
    name: "Berry",
    description: "Blush-tinted surfaces with vivid berry accents",
    isDark: false,
    swatches: {
      background: "#FCF1F8",
      card: "#FFFFFF",
      primary: "#953C79",
      accent: "#D17BB7",
    },
  },
  {
    id: "plum",
    name: "Plum",
    description: "Soft plum surfaces with saturated violet accents",
    isDark: false,
    swatches: {
      background: "#F8F1FB",
      card: "#FFFFFF",
      primary: "#6E3A86",
      accent: "#AC79BA",
    },
  },
  {
    id: "cobalt",
    name: "Cobalt",
    description: "Pale blue surfaces with confident cobalt accents",
    isDark: false,
    swatches: {
      background: "#EEF5FF",
      card: "#FFFFFF",
      primary: "#1358AC",
      accent: "#4C8CE0",
    },
  },
  {
    id: "deep-midnight",
    name: "Midnight",
    description: "Deep navy surfaces with clear blue accents",
    isDark: true,
    swatches: {
      background: "#080B16",
      card: "#11172B",
      primary: "#87A5FF",
      accent: "#5EEAD4",
    },
  },
];

export const VALID_THEME_IDS: ThemeId[] = THEMES.map((t) => t.id);

export function isValidTheme(value: unknown): value is ThemeId {
  return typeof value === "string" && VALID_THEME_IDS.includes(value as ThemeId);
}
