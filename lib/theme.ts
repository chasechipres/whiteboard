// Dark unless the person picked light. The choice stays in this browser, and app/layout.tsx applies it before the
// first paint, so a light page never flashes dark.
export type Theme = "dark" | "light";

export const THEME_KEY = "whiteboard-theme";
export const asTheme = (value: unknown): Theme => (value === "light" ? "light" : "dark");
/** The browser's own bars on a phone, matching --bg in globals.css. */
export const BAR_COLOR: Record<Theme, string> = { dark: "#171615", light: "#f6f4ef" };

/** Runs in <head>, so it's plain text and never waits for the app's code. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="light"){document.documentElement.dataset.theme="light"}}catch{}`;

const CHANGED = "whiteboard-theme-change";

export const currentTheme = () => asTheme(document.documentElement.dataset.theme);

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new Event(CHANGED));
}

export function saveTheme(theme: Theme) {
  applyTheme(theme);
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage is off: the choice lasts until the page is closed.
  }
}

/** Calls back when the theme changes here or in another tab. */
export function watchTheme(onChange: () => void) {
  const other = (e: StorageEvent) => {
    if (e.key === THEME_KEY) applyTheme(asTheme(e.newValue));
  };
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", other);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", other);
  };
}
