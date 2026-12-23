import type { ResolvedThemeMode, ThemeMode } from "./theme";

/** Theme key shared with the original Takaful app. Holds the resolved mode: "light" or "dark". */
export const LEGACY_THEME_STORAGE_KEY = "takaful_dashboard_theme";

function writeLegacyTheme(mode: ResolvedThemeMode) {
  try {
    window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, mode);
  } catch {
    // Storage can be unavailable (private mode, quota); the cookie still holds the preference.
  }
}

function resolveThemeMode(mode: ThemeMode): ResolvedThemeMode {
  if (mode === "system") {
    const prefersDark = typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
    return prefersDark ? "dark" : "light";
  }
  return mode === "dark" ? "dark" : "light";
}

export function applyThemeMode(mode: ThemeMode): ResolvedThemeMode {
  const resolved = resolveThemeMode(mode);
  const doc = document.documentElement;
  doc.setAttribute("data-theme-mode", mode);
  doc.classList.add("disable-transitions");
  doc.classList.toggle("dark", resolved === "dark");
  doc.style.colorScheme = resolved;
  requestAnimationFrame(() => {
    doc.classList.remove("disable-transitions");
  });
  writeLegacyTheme(resolved);
  return resolved;
}

export function subscribeToSystemTheme(onChange: (mode: ResolvedThemeMode) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  if (!media) return () => undefined;

  const listener = (event: MediaQueryListEvent) => {
    onChange(event.matches ? "dark" : "light");
  };

  media.addEventListener("change", listener);

  return () => {
    media.removeEventListener("change", listener);
  };
}
