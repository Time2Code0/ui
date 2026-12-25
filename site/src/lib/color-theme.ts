export const COLOR_PALETTE_VAR_NAMES = [
  "background",
  "background-muted",
  "foreground",
  "foreground-muted",
  "accent",
  "primary",
  "secondary",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
] as const;

export const COLOR_PALETTE_VAR_LABELS: Record<ColorPaletteVarName, string> = {
  accent: "Accent",
  background: "Background",
  "background-muted": "Background muted",
  "chart-1": "Chart 1",
  "chart-2": "Chart 2",
  "chart-3": "Chart 3",
  "chart-4": "Chart 4",
  "chart-5": "Chart 5",
  foreground: "Foreground",
  "foreground-muted": "Foreground muted",
  primary: "Primary",
  secondary: "Secondary",
};

export type ColorPaletteVarName = (typeof COLOR_PALETTE_VAR_NAMES)[number];

export type ColorPaletteColors = Record<ColorPaletteVarName, string>;

export type ColorPaletteMode = "light" | "dark";

export interface ColorPalette {
  dark: ColorPaletteColors;
  id: string;
  light: ColorPaletteColors;
  name: string;
}

export type ColorThemePreview = {
  mode: ColorPaletteMode;
  vars: Partial<Record<ColorPaletteVarName, string>>;
} | null;

const primaryColorPalette: ColorPalette = {
  dark: {
    accent: "oklch(0.248 0 0)",
    background: "oklch(0.191 0 0)",
    "background-muted": "oklch(0.218 0 0)",
    "chart-1": "oklch(0.585 0.233 277.117)",
    "chart-2": "oklch(0.852 0.199 91.936)",
    "chart-3": "oklch(0.667 0.295 322.15)",
    "chart-4": "oklch(0.56 0.021 213.5)",
    "chart-5": "oklch(1 0 0)",
    foreground: "oklch(0.96 0.004 295)",
    "foreground-muted": "oklch(0.64 0.004 295)",
    primary: "oklch(0.739 0.104 258)",
    secondary: "oklch(0.7 0.17 297)",
  },
  id: "primary",
  light: {
    accent: "oklch(0.94 0.003 295)",
    background: "oklch(0.99 0.003 295)",
    "background-muted": "oklch(0.98 0.003 295)",
    "chart-1": "oklch(0.585 0.233 277.117)",
    "chart-2": "oklch(0.852 0.199 91.936)",
    "chart-3": "oklch(0.667 0.295 322.15)",
    "chart-4": "oklch(0.56 0.021 213.5)",
    "chart-5": "oklch(0 0 0)",
    foreground: "oklch(0.22 0.014 295)",
    "foreground-muted": "oklch(0.54 0.014 295)",
    primary: "oklch(0.739 0.104 258)",
    secondary: "oklch(0.7 0.17 297)",
  },
  name: "Primary",
};

const monochromeColorPalette: ColorPalette = {
  dark: {
    accent: "oklch(0.269 0 0)",
    background: "oklch(0.145 0 0)",
    "background-muted": "oklch(0.205 0 0)",
    "chart-1": "oklch(0.967 0.001 286.375)",
    "chart-2": "oklch(0.871 0.006 286.286)",
    "chart-3": "oklch(0.705 0.015 286.067)",
    "chart-4": "oklch(0.552 0.016 285.938)",
    "chart-5": "oklch(0.442 0.017 285.786)",
    foreground: "oklch(0.97 0 0)",
    "foreground-muted": "oklch(0.708 0 0)",
    primary: "oklch(0.87 0 0)",
    secondary: "oklch(0.556 0 0)",
  },
  id: "monochrome",
  light: {
    accent: "oklch(0.922 0 0)",
    background: "oklch(0.985 0 0)",
    "background-muted": "oklch(0.97 0 0)",
    "chart-1": "oklch(0.268 0.007 34.298)",
    "chart-2": "oklch(0.444 0.011 73.639)",
    "chart-3": "oklch(0.709 0.01 56.259)",
    "chart-4": "oklch(0.869 0.005 56.366)",
    "chart-5": "oklch(0.923 0.003 48.717)",
    foreground: "oklch(0.205 0 0)",
    "foreground-muted": "oklch(0.556 0 0)",
    primary: "oklch(0.371 0 0)",
    secondary: "oklch(0.708 0 0)",
  },
  name: "Monochrome",
};

const oceanColorPalette: ColorPalette = {
  dark: {
    accent: "oklch(0.274 0.006 286.033)",
    background: "oklch(0.141 0.005 285.823)",
    "background-muted": "oklch(0.21 0.006 285.885)",
    "chart-1": "oklch(0.623 0.214 259.815)",
    "chart-2": "oklch(0.789 0.154 211.53)",
    "chart-3": "oklch(0.855 0.138 181.071)",
    "chart-4": "oklch(0.785 0.115 274.713)",
    "chart-5": "oklch(0.901 0.058 230.902)",
    foreground: "oklch(0.967 0.001 286.375)",
    "foreground-muted": "oklch(0.705 0.015 286.067)",
    primary: "oklch(0.871 0.006 286.286)",
    secondary: "oklch(0.552 0.016 285.938)",
  },
  id: "ocean",
  light: {
    accent: "oklch(0.92 0.004 286.32)",
    background: "oklch(0.985 0 0)",
    "background-muted": "oklch(0.967 0.001 286.375)",
    "chart-1": "oklch(0.546 0.245 262.881)",
    "chart-2": "oklch(0.715 0.143 215.221)",
    "chart-3": "oklch(0.777 0.152 181.912)",
    "chart-4": "oklch(0.673 0.182 276.935)",
    "chart-5": "oklch(0.828 0.111 230.318)",
    foreground: "oklch(0.21 0.006 285.885)",
    "foreground-muted": "oklch(0.552 0.016 285.938)",
    primary: "oklch(0.37 0.013 285.805)",
    secondary: "oklch(0.705 0.015 286.067)",
  },
  name: "Ocean",
};

const sunsetColorPalette: ColorPalette = {
  dark: {
    accent: "oklch(0.268 0.011 36.5)",
    background: "oklch(0.147 0.004 49.3)",
    "background-muted": "oklch(0.214 0.009 43.1)",
    "chart-1": "oklch(0.75 0.183 55.934)",
    "chart-2": "oklch(0.712 0.194 13.428)",
    "chart-3": "oklch(0.879 0.169 91.605)",
    "chart-4": "oklch(0.714 0.203 305.504)",
    "chart-5": "oklch(0.899 0.061 343.231)",
    foreground: "oklch(0.96 0.002 17.2)",
    "foreground-muted": "oklch(0.714 0.014 41.2)",
    primary: "oklch(0.868 0.007 39.5)",
    secondary: "oklch(0.547 0.021 43.1)",
  },
  id: "sunset",
  light: {
    accent: "oklch(0.922 0.005 34.3)",
    background: "oklch(0.986 0.002 67.8)",
    "background-muted": "oklch(0.96 0.002 17.2)",
    "chart-1": "oklch(0.705 0.213 47.604)",
    "chart-2": "oklch(0.645 0.246 16.439)",
    "chart-3": "oklch(0.828 0.189 84.429)",
    "chart-4": "oklch(0.627 0.265 303.9)",
    "chart-5": "oklch(0.823 0.12 346.018)",
    foreground: "oklch(0.214 0.009 43.1)",
    "foreground-muted": "oklch(0.547 0.021 43.1)",
    primary: "oklch(0.367 0.016 35.7)",
    secondary: "oklch(0.714 0.014 41.2)",
  },
  name: "Sunset",
};

const groveColorPalette: ColorPalette = {
  dark: {
    accent: "oklch(0.268 0.007 34.298)",
    background: "oklch(0.147 0.004 49.25)",
    "background-muted": "oklch(0.216 0.006 56.043)",
    "chart-1": "oklch(0.765 0.177 163.223)",
    "chart-2": "oklch(0.841 0.238 128.85)",
    "chart-3": "oklch(0.6 0.118 184.704)",
    "chart-4": "oklch(0.828 0.189 84.429)",
    "chart-5": "oklch(0.709 0.01 56.259)",
    foreground: "oklch(0.97 0.001 106.424)",
    "foreground-muted": "oklch(0.709 0.01 56.259)",
    primary: "oklch(0.869 0.005 56.366)",
    secondary: "oklch(0.553 0.013 58.071)",
  },
  id: "grove",
  light: {
    accent: "oklch(0.923 0.003 48.717)",
    background: "oklch(0.985 0.001 106.423)",
    "background-muted": "oklch(0.97 0.001 106.424)",
    "chart-1": "oklch(0.596 0.145 163.225)",
    "chart-2": "oklch(0.768 0.233 130.85)",
    "chart-3": "oklch(0.511 0.096 186.391)",
    "chart-4": "oklch(0.769 0.188 70.08)",
    "chart-5": "oklch(0.709 0.01 56.259)",
    foreground: "oklch(0.216 0.006 56.043)",
    "foreground-muted": "oklch(0.553 0.013 58.071)",
    primary: "oklch(0.374 0.01 67.558)",
    secondary: "oklch(0.709 0.01 56.259)",
  },
  name: "Grove",
};

const vividColorPalette: ColorPalette = {
  dark: {
    accent: "oklch(0.263 0.024 320.12)",
    background: "oklch(0.145 0.008 326)",
    "background-muted": "oklch(0.212 0.019 322.12)",
    "chart-1": "oklch(0.702 0.183 293.541)",
    "chart-2": "oklch(0.718 0.202 349.761)",
    "chart-3": "oklch(0.865 0.127 207.078)",
    "chart-4": "oklch(0.897 0.196 126.665)",
    "chart-5": "oklch(0.75 0.183 55.934)",
    foreground: "oklch(0.96 0.003 325.6)",
    "foreground-muted": "oklch(0.711 0.019 323.02)",
    primary: "oklch(0.865 0.012 325.68)",
    secondary: "oklch(0.542 0.034 322.5)",
  },
  id: "vivid",
  light: {
    accent: "oklch(0.922 0.005 325.62)",
    background: "oklch(0.985 0 0)",
    "background-muted": "oklch(0.96 0.003 325.6)",
    "chart-1": "oklch(0.606 0.25 292.717)",
    "chart-2": "oklch(0.656 0.241 354.308)",
    "chart-3": "oklch(0.715 0.143 215.221)",
    "chart-4": "oklch(0.768 0.233 130.85)",
    "chart-5": "oklch(0.705 0.213 47.604)",
    foreground: "oklch(0.212 0.019 322.12)",
    "foreground-muted": "oklch(0.542 0.034 322.5)",
    primary: "oklch(0.364 0.029 323.89)",
    secondary: "oklch(0.711 0.019 323.02)",
  },
  name: "Vivid",
};

export const DEFAULT_COLOR_PALETTE_ID = primaryColorPalette.id;
export const CUSTOM_COLOR_PALETTE_ID = "custom";

export const COLOR_PALETTES: ColorPalette[] = [
  primaryColorPalette,
  monochromeColorPalette,
  oceanColorPalette,
  sunsetColorPalette,
  groveColorPalette,
  vividColorPalette,
];

export const colorPalettesById: Record<string, ColorPalette> =
  Object.fromEntries(COLOR_PALETTES.map((palette) => [palette.id, palette]));

export function getColorPalette(id: string) {
  return colorPalettesById[id] ?? primaryColorPalette;
}
