"use client";
import { useEffect, useSyncExternalStore } from "react";
import { BAR_COLOR, currentTheme, saveTheme, watchTheme, type Theme } from "@/lib/theme.ts";
import { Icon } from "./Icon.tsx";

export function useTheme(): Theme {
  return useSyncExternalStore(watchTheme, currentTheme, () => "dark");
}

/** Both icons are in the page and the theme's CSS shows one, so the right one is there from the first paint. */
export function ThemeToggle() {
  const theme = useTheme();
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOR[theme]);
  }, [theme]);
  return (
    <button className="btn icon-btn ghost theme-toggle" aria-label="Light mode" aria-pressed={theme === "light"} title="Light or dark" onClick={() => saveTheme(theme === "light" ? "dark" : "light")}>
      <Icon name="sun" size={18} />
      <Icon name="moon" size={18} />
    </button>
  );
}
