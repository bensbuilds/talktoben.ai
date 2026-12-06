"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { notifyThemeListeners, subscribeThemeListeners } from "@/components/theme-bridge";
import {
  applyThemeClass,
  clearThemeSearchParam,
  persistTheme,
  resolveActiveTheme,
  type Theme,
} from "@/lib/theme";

/**
 * Header theme control. SSR + first client paint stay on `dark` (matches
 * server HTML) without touching the DOM class — the boot script already set
 * `?theme=` / localStorage. After mount we sync icon + class to the real theme.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    function syncFromEnvironment() {
      const next = resolveActiveTheme(window.location.search);
      applyThemeClass(next);
      setTheme(next);
    }

    syncFromEnvironment();
    return subscribeThemeListeners(syncFromEnvironment);
  }, []);

  return (
    <Button
      type="button"
      data-region="theme"
      variant="ghost"
      size="icon"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => {
        const next = theme === "dark" ? "light" : "dark";
        clearThemeSearchParam();
        persistTheme(next);
        setTheme(next);
        notifyThemeListeners();
      }}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}
