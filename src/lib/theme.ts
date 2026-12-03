export type ThemeMode = "light" | "dark";
const KEY = "snaploop-theme";

export function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  return window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
}

export function setTheme(mode: ThemeMode) {
  window.localStorage.setItem(KEY, mode);
  document.documentElement.classList.toggle("dark", mode === "dark");
}

export function applyStoredTheme() {
  document.documentElement.classList.toggle("dark", getStoredTheme() === "dark");
}
