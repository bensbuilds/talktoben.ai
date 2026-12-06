"use client";

import { useEffect, useRef, useState } from "react";
import { Briefcase, ChevronDown, Code2, ListTree, Target } from "lucide-react";
import { cn } from "cn";
import { moreStarters } from "@/lib/profile";

// One icon per starter slot. icon-starter-3 is skipped; the "More…" button uses it.
const starterPrompts = [
  { Icon: Briefcase, color: "var(--icon-starter-1)" },
  { Icon: Code2, color: "var(--icon-starter-2)" },
  { Icon: Target, color: "var(--icon-starter-4)" },
] as const;

type StarterPromptsProps = {
  starters: string[];
  disabled: boolean;
  onSelect: (question: string) => void;
};

/**
 * Suggested starter questions above the chat thread: a single dropdown on mobile
 * and three featured cards plus a "More…" menu on wider viewports.
 */
export function StarterPrompts({ starters, disabled, onSelect }: StarterPromptsProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopMoreOpen, setDesktopMoreOpen] = useState(false);
  const mobileRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLLIElement>(null);

  const allQuestions = [
    ...starters,
    ...moreStarters.filter((question) => !starters.includes(question)),
  ];

  useEffect(() => {
    if (!mobileOpen && !desktopMoreOpen) {
      return;
    }
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (mobileOpen && !mobileRef.current?.contains(target)) {
        setMobileOpen(false);
      }
      if (desktopMoreOpen && !moreRef.current?.contains(target)) {
        setDesktopMoreOpen(false);
      }
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setDesktopMoreOpen(false);
      }
    }
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen, desktopMoreOpen]);

  return (
    <>
      <div ref={mobileRef} className="relative shrink-0 sm:hidden">
        <button
          type="button"
          data-region="suggested"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
          className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-brand/40 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span
            className="flex size-8 shrink-0 items-center justify-center rounded-xl"
            style={{
              color: "var(--icon-starter-3)",
              backgroundColor: "color-mix(in srgb, var(--icon-starter-3) 18%, transparent)",
            }}
          >
            <ListTree className="size-4" aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-sm leading-5 font-medium">Suggested questions</span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              mobileOpen && "rotate-180",
            )}
            aria-hidden
          />
        </button>
        {mobileOpen ? (
          <div className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg">
            <div
              role="listbox"
              aria-label="Suggested questions"
              data-region="more-menu"
              className="subtle-scroll max-h-[min(60dvh,24rem)] overflow-y-auto p-2"
            >
              <ul className="flex flex-col gap-0.5">
                {allQuestions.map((question) => (
                  <li key={question}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={false}
                      className="w-full cursor-pointer rounded-xl px-2.5 py-2.5 text-left text-sm leading-5 text-foreground transition-colors hover:bg-muted"
                      onClick={() => {
                        setMobileOpen(false);
                        onSelect(question);
                      }}
                    >
                      {question}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </div>

      <ul
        data-region="starters"
        className="hidden shrink-0 gap-3 sm:grid sm:grid-cols-2 sm:pb-0 xl:grid-cols-4"
      >
        {starters.slice(0, 3).map((starter, index) => {
          const prompt = starterPrompts[index % starterPrompts.length];
          const Icon = prompt.Icon;
          return (
            <li key={starter} className="min-w-0">
              <button
                type="button"
                data-region={`starter-${index}`}
                disabled={disabled}
                onClick={() => onSelect(starter)}
                className="flex h-full w-full cursor-pointer items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-brand/40 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    color: prompt.color,
                    backgroundColor: `color-mix(in srgb, ${prompt.color} 18%, transparent)`,
                  }}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="text-sm leading-5 font-medium">{starter}</span>
              </button>
            </li>
          );
        })}
        <li ref={moreRef} className="relative min-w-0">
          <button
            type="button"
            data-region="starter-more"
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={desktopMoreOpen}
            aria-label="More questions"
            onClick={() => setDesktopMoreOpen((open) => !open)}
            className="flex h-full w-full cursor-pointer items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-brand/40 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-xl"
              style={{
                color: "var(--icon-starter-3)",
                backgroundColor: "color-mix(in srgb, var(--icon-starter-3) 18%, transparent)",
              }}
            >
              <ListTree className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1 text-sm leading-5 font-medium">More…</span>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform",
                desktopMoreOpen && "rotate-180",
              )}
              aria-hidden
            />
          </button>
          {desktopMoreOpen ? (
            <div className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg">
              <div
                role="listbox"
                aria-label="More questions"
                data-region="more-menu"
                className="subtle-scroll max-h-72 overflow-y-auto p-2"
              >
                <ul className="flex flex-col gap-0.5">
                  {moreStarters.map((question) => (
                    <li key={question}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        className="w-full cursor-pointer rounded-xl px-2.5 py-2 text-left text-sm leading-5 text-foreground transition-colors hover:bg-muted"
                        onClick={() => {
                          setDesktopMoreOpen(false);
                          onSelect(question);
                        }}
                      >
                        {question}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </li>
      </ul>
    </>
  );
}
