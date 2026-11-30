"use client";

import { useSyncExternalStore } from "react";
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

function getStoredTheme(): Theme {
  if (typeof window === "undefined") {
    return "dark";
  }
  const theme = resolveActiveTheme(window.location.search);
  applyThemeClass(theme);
  return theme;
}

function setTheme(theme: Theme) {
  // Visitor choice beats a host-provided ?theme= for the rest of the session.
  clearThemeSearchParam();
  persistTheme(theme);
  notifyThemeListeners();
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeThemeListeners, getStoredTheme, () => "dark");

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}
