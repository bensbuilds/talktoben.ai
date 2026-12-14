"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { applyTooltipShift } from "@/lib/tech-tip-placement";

export type TechItem = {
  label: string;
  /** How TalkToBen uses this technology. */
  summary: string;
};

const pillClassName =
  "cursor-pointer rounded-md border border-border/80 bg-background/50 px-2 py-0.5 text-xs leading-4 text-muted-foreground transition-colors outline-none hover:border-border hover:bg-background hover:text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 data-[open=true]:border-border data-[open=true]:bg-background data-[open=true]:text-foreground";

/**
 * Interactive Technology Overview chip: hover, focus, or click for a short
 * TalkToBen-specific explanation.
 */
export function TechPill({ label, summary }: TechItem) {
  const tipId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stickyRef = useRef(false);
  const [open, setOpen] = useState(false);

  function clearCloseTimer() {
    if (closeTimerRef.current != null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function show() {
    clearCloseTimer();
    setOpen(true);
  }

  function hideSoon() {
    if (stickyRef.current) {
      return;
    }
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 100);
  }

  function toggleSticky() {
    clearCloseTimer();
    if (stickyRef.current) {
      stickyRef.current = false;
      setOpen(false);
      return;
    }
    stickyRef.current = true;
    setOpen(true);
  }

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!stickyRef.current) {
        return;
      }
      if (rootRef.current?.contains(event.target as Node)) {
        return;
      }
      stickyRef.current = false;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || !stickyRef.current) {
        return;
      }
      stickyRef.current = false;
      setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => () => clearCloseTimer(), []);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    // The tip is rendered for this commit, and the label span is always mounted.
    const root = rootRef.current as HTMLSpanElement;
    const tip = tipRef.current as HTMLSpanElement;
    const place = () => applyTooltipShift(root, tip);
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  return (
    <span ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        className={pillClassName}
        data-open={open ? "true" : undefined}
        aria-expanded={open}
        aria-controls={tipId}
        aria-label={`${label}. ${summary}`}
        onClick={toggleSticky}
        onMouseEnter={show}
        onMouseLeave={hideSoon}
        onFocus={show}
        onBlur={hideSoon}
      >
        {label}
      </button>
      {open ? (
        <span
          ref={tipRef}
          id={tipId}
          role="tooltip"
          className="absolute bottom-[calc(100%+0.375rem)] left-0 z-50 w-max max-w-64 rounded-md border border-border bg-popover px-2.5 py-2 text-popover-foreground shadow-md"
          onMouseEnter={show}
          onMouseLeave={hideSoon}
        >
          <span className="block text-xs font-medium text-foreground">{label}</span>
          <span className="mt-1 block text-xs leading-4 text-muted-foreground">{summary}</span>
        </span>
      ) : null}
    </span>
  );
}
