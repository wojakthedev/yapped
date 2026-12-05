// Gradient themes. Each card blends 4 soft colour blobs over a base, then grain on top.

export interface Theme {
  id: ThemeId;
  name: string;
  base: string;
  blobs: [string, string, string, string];
  ink: string;
  soft: string;
  accent: string;
  accent2: string;
  paper: string;
  dark?: boolean;
}

export type ThemeId = "sky" | "peach" | "mint" | "lemon" | "lilac" | "ocean" | "rose" | "midnight" | "onyx";

export const THEMES: Record<ThemeId, Theme> = {
  sky: {
    id: "sky",
    name: "Sky Pop",
    base: "#dcefff",
    blobs: ["#86c8ff", "#c3b2ff", "#ffffff", "#6fb0ff"],
    ink: "#0d0b14",
    soft: "#2b3a55",
    accent: "#ff3d6e",
    accent2: "#2f5bff",
    paper: "#ffffff",
  },
  peach: {
    id: "peach",
    name: "Peach Fizz",
    base: "#ffe8dc",
    blobs: ["#ffae94", "#d4b2ff", "#fff1c2", "#ff9db6"],
    ink: "#1a0d12",
    soft: "#5b3340",
    accent: "#6b3bff",
    accent2: "#ff5a36",
    paper: "#fffaf6",
  },
  mint: {
    id: "mint",
    name: "Mint Breeze",
    base: "#e2fff3",
    blobs: ["#86eccb", "#8fd3ff", "#f6ffcc", "#62dccf"],
    ink: "#07161a",
    soft: "#1f4a4a",
    accent: "#ff4f8b",
    accent2: "#1f6bff",
    paper: "#ffffff",
  },
  lemon: {
    id: "lemon",
    name: "Lemon Soda",
    base: "#fff7d1",
    blobs: ["#ffde5c", "#ffa98a", "#ff8fa8", "#fff2a8"],
    ink: "#1a1205",
    soft: "#5c4415",
    accent: "#ff3b3b",
    accent2: "#3a2fff",
    paper: "#fffdf3",
  },
  lilac: {
    id: "lilac",
    name: "Lilac Crush",
    base: "#f2e6ff",
    blobs: ["#cdacff", "#ffaedb", "#b3c0ff", "#ffe0f2"],
    ink: "#140a1f",
    soft: "#4a3266",
    accent: "#ff2e88",
    accent2: "#5b3bff",
    paper: "#fffaff",
  },
  ocean: {
    id: "ocean",
    name: "Ocean Sand",
    base: "#e4f5ff",
    blobs: ["#79cdee", "#f3dcae", "#a3e2ff", "#ffe4c2"],
    ink: "#061420",
    soft: "#1f4560",
    accent: "#ff6a3d",
    accent2: "#0f6fd6",
    paper: "#fffdf8",
  },
  rose: {
    id: "rose",
    name: "Rose Candy",
    base: "#ffe3ec",
    blobs: ["#ff8fb4", "#ffc27a", "#ffd6e6", "#ff6f9c"],
    ink: "#1f0912",
    soft: "#66293d",
    accent: "#2f5bff",
    accent2: "#ff2e6e",
    paper: "#fff8fa",
  },
  midnight: {
    id: "midnight",
    name: "Midnight Glow",
    base: "#0f0c1c",
    blobs: ["#5a3bff", "#ff3d8b", "#1fc4ff", "#2a1a6e"],
    ink: "#ffffff",
    soft: "#cfc8ff",
    accent: "#c8ff3d",
    accent2: "#ff5fa2",
    paper: "#1b1630",
    dark: true,
  },
  onyx: {
    id: "onyx",
    name: "X Black",
    base: "#000000",
    blobs: ["#1d9bf04d", "#7856ff3d", "#ffffff0f", "#f918802e"],
    ink: "#ffffff",
    soft: "#9aa6b2",
    accent: "#1d9bf0",
    accent2: "#ff3d6e",
    paper: "#16181c",
    dark: true,
  },
};

export const LIGHT_THEME_IDS: ThemeId[] = ["sky", "peach", "mint", "lemon", "lilac", "ocean", "rose"];
export const ALL_THEME_IDS: ThemeId[] = ["onyx", ...LIGHT_THEME_IDS, "midnight"];

export type ThemeChoice = ThemeId | "mixed";

/** Default per-card rotation: every card gets its own background. */
const MIXED: ThemeId[] = ["onyx", "lemon", "mint", "peach", "ocean", "lilac", "rose", "sky", "midnight"];

export function themeForCard(index: number, choice: ThemeChoice, opts: { nightOwl?: boolean } = {}): Theme {
  if (choice !== "mixed") return THEMES[choice];
  // The rhythm card goes dark for night owls.
  // Swap with the last card so no two cards share a background.
  if (opts.nightOwl && index === 3) return THEMES.midnight;
  if (opts.nightOwl && index === MIXED.indexOf("midnight")) return THEMES.peach;
  return THEMES[MIXED[index % MIXED.length]];
}

/** Layered radial gradients that read as a soft mesh. `seed` shifts the blob positions per card. */
export function meshBackground(theme: Theme, seed = 0): string {
  const spots = [
    [12, 8],
    [88, 22],
    [20, 78],
    [82, 92],
    [55, 45],
  ];
  const shift = (v: number, i: number) => Math.max(-5, Math.min(105, v + (((seed * 37 + i * 23) % 21) - 10)));
  const [a, b, c, d] = theme.blobs;
  const layers = [
    `radial-gradient(60% 45% at ${shift(spots[0][0], 0)}% ${shift(spots[0][1], 1)}%, ${a} 0%, transparent 70%)`,
    `radial-gradient(55% 45% at ${shift(spots[1][0], 2)}% ${shift(spots[1][1], 3)}%, ${b} 0%, transparent 70%)`,
    `radial-gradient(65% 45% at ${shift(spots[2][0], 4)}% ${shift(spots[2][1], 5)}%, ${c} 0%, transparent 72%)`,
    `radial-gradient(60% 50% at ${shift(spots[3][0], 6)}% ${shift(spots[3][1], 7)}%, ${d} 0%, transparent 70%)`,
    `radial-gradient(40% 30% at ${shift(spots[4][0], 8)}% ${shift(spots[4][1], 9)}%, ${theme.dark ? "#ffffff14" : "#ffffffaa"} 0%, transparent 70%)`,
  ];
  return `${layers.join(", ")}, ${theme.base}`;
}
