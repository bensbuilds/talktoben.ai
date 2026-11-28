"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

type MobileAction = {
  label: string;
  onClick: () => void;
  expanded?: boolean;
};

type SiteHeaderProps = {
  /** Phone-only control (e.g. toggle About). Hidden from `lg` up. */
  mobileAction?: MobileAction;
};

export function SiteHeader({ mobileAction }: SiteHeaderProps = {}) {
  return (
    <header className="shrink-0 border-b border-border/80">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-bold text-brand-foreground">
            B
          </span>
          <span className="truncate">
            TalkToBen <span className="text-brand">AI</span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          {mobileAction ? (
            <button
              type="button"
              onClick={mobileAction.onClick}
              aria-expanded={mobileAction.expanded}
              aria-controls="about"
              className="cursor-pointer rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/60 lg:hidden"
            >
              {mobileAction.label}
            </button>
          ) : null}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
