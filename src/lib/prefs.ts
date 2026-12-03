export type FeedMode = "latest" | "following";

export type StylePrefs = {
  moodEmoji: string;
  showMood: boolean;
  comfortStatus: string;
  comfortTheme: string;
  stickers: string[];
  feedMode: FeedMode;
  notifyLikes: boolean;
  notifyComments: boolean;
  notifyFollows: boolean;
  showAchievements: boolean;
  moodLabel: string;
  avatarFrame: string;
};

export const DEFAULT_PREFS: StylePrefs = {
  moodEmoji: "🌿",
  showMood: true,
  comfortStatus: "",
  comfortTheme: "simple",
  stickers: [],
  feedMode: "latest",
  notifyLikes: true,
  notifyComments: true,
  notifyFollows: true,
  showAchievements: true,
  moodLabel: "",
  avatarFrame: "none",
};

export const COMFORT_THEMES = [
  { id: "simple", label: "Simple", className: "bg-card border border-border/35" },
  { id: "matcha", label: "Matcha", className: "bg-secondary" },
  { id: "cream", label: "Cream", className: "bg-muted" },
  { id: "sage", label: "Sage", className: "bg-accent" },
  { id: "forest", label: "Forest", className: "bg-primary/30" },
  { id: "sunset", label: "Sunset", className: "bg-chart-2/25" },
  { id: "blossom", label: "Blossom", className: "bg-chart-5/20" },
  { id: "ocean", label: "Ocean", className: "bg-chart-4/20" },
  { id: "berry", label: "Berry", className: "bg-chart-3/20" },
] as const;

export function themeClass(id: string) {
  return COMFORT_THEMES.find((t) => t.id === id)?.className ?? "bg-card border border-border/35";
}

export const MOODS = [
  { emoji: "🌿", label: "Chill" },
  { emoji: "😊", label: "Happy" },
  { emoji: "😴", label: "Sleepy" },
  { emoji: "🥰", label: "In love" },
  { emoji: "🤩", label: "Excited" },
  { emoji: "😎", label: "Cool" },
  { emoji: "🤔", label: "Thinking" },
  { emoji: "😢", label: "Sad" },
  { emoji: "😤", label: "Grumpy" },
  { emoji: "🥳", label: "Party" },
  { emoji: "☕", label: "Coffee time" },
  { emoji: "🎮", label: "Gaming" },
  { emoji: "📚", label: "Studying" },
  { emoji: "🦥", label: "Slow day" },
  { emoji: "🌙", label: "Night owl" },
  { emoji: "🔥", label: "On fire" },
];

export const AVATAR_FRAMES = [
  { id: "none", label: "None", className: "" },
  {
    id: "leaf",
    label: "Leaf",
    className: "ring-4 ring-primary ring-offset-4 ring-offset-background",
  },
  {
    id: "gold",
    label: "Gold",
    className: "ring-4 ring-chart-2 ring-offset-4 ring-offset-background",
  },
  {
    id: "pink",
    label: "Pink",
    className: "ring-4 ring-chart-5 ring-offset-4 ring-offset-background",
  },
  {
    id: "dashed",
    label: "Dotted",
    className: "outline-dashed outline-4 outline-offset-4 outline-primary",
  },
] as const;

export function frameClass(id: string) {
  return AVATAR_FRAMES.find((f) => f.id === id)?.className ?? "";
}

export const STICKERS = [
  "🌿",
  "☕",
  "♟️",
  "🍵",
  "🌸",
  "✨",
  "🎮",
  "📸",
  "🌙",
  "🍓",
  "🦥",
  "🎧",
  "🌈",
  "🍀",
  "🐾",
  "🧸",
  "🍩",
  "💚",
];

export function normalizePrefs(raw: unknown): StylePrefs {
  const r = raw && typeof raw === "object" ? (raw as Partial<StylePrefs>) : {};
  return {
    ...DEFAULT_PREFS,
    ...r,
    stickers: Array.isArray(r.stickers) ? r.stickers.filter((s) => typeof s === "string") : [],
  };
}
