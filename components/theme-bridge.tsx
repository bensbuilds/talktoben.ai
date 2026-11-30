"use client";

import { useEffect } from "react";
import { applyThemeClass, isThemeMessage, resolveActiveTheme, type Theme } from "@/lib/theme";

const listeners = new Set<() => void>();

/** Notify ThemeToggle subscribers after an external theme apply. */
export function notifyThemeListeners(): void {
  listeners.forEach((listener) => listener());
}

/** Subscribe to external theme changes (used by ThemeToggle). */
export function subscribeThemeListeners(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Apply a host-driven theme without writing talktoben-theme (embed sync).
 */
export function applyHostTheme(theme: Theme): void {
  applyThemeClass(theme);
  notifyThemeListeners();
}

/**
 * After hydration, re-apply `?theme=` / storage and listen for parent
 * `talktoben:set-theme` postMessages (whoisben embed).
 */
export function ThemeBridge() {
  useEffect(() => {
    applyThemeClass(resolveActiveTheme(window.location.search));

    function onMessage(event: MessageEvent) {
      if (!isThemeMessage(event.data)) {
        return;
      }
      applyHostTheme(event.data.theme);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return null;
}
