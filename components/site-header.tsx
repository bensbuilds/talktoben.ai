"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { cn } from "cn";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";

const navLinks = [
  { href: "#about", label: "About Me" },
  { href: "#under-the-hood", label: "Under the Hood" },
] as const;

/**
 * Site chrome: brand, section links, and theme toggle.
 * The links stay in the header from the desktop breakpoint up and fold into
 * the three-line menu below it, matching whoisben.dev.
 */
export function SiteHeader() {
  const [navOpen, setNavOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!navOpen) {
      return;
    }
    function onPointerDown(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setNavOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNavOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [navOpen]);

  return (
    <header data-region="header" className="site-header shrink-0 border-b border-rule-seen">
      <div className="mx-auto flex min-h-[62px] w-full max-w-7xl items-center justify-between gap-3 px-3 pt-3 pb-0.5 sm:gap-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          data-region="brand"
          className="flex min-w-0 items-center gap-2.5 font-semibold tracking-tight"
        >
          <BrandMark className="size-8 shrink-0 text-brand" />
          <span className="truncate text-[0.98rem]">
            TalkToBen <span className="text-brand">AI</span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div ref={navRef} className="relative flex items-center">
            <button
              type="button"
              data-region="menu"
              aria-label={navOpen ? "Close menu" : "Open menu"}
              aria-expanded={navOpen}
              aria-controls={menuId}
              onClick={() => setNavOpen((open) => !open)}
              className="inline-flex size-[30px] cursor-pointer items-center justify-center rounded-md border border-border bg-transparent text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground lg:hidden"
            >
              {navOpen ? (
                <X className="size-4" aria-hidden />
              ) : (
                <Menu className="size-4" aria-hidden />
              )}
            </button>
            <nav
              id={menuId}
              aria-label="Page sections"
              className={cn(
                "section-nav-links",
                navOpen ? "flex" : "hidden",
                "absolute top-[calc(100%+0.5rem)] right-0 z-50 min-w-[12rem] flex-col gap-0.5 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg",
              )}
            >
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="section-nav-link block cursor-pointer rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                  onClick={() => setNavOpen(false)}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
