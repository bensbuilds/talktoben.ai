"use client";

import {
  ChevronDown,
  Code2,
  ExternalLink,
  Layers,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";

import { openDevtoolsPanel } from "@/components/devtools-panel";
import { TechPill, type TechItem } from "@/components/tech-pill";
import { subscribeThemeListeners } from "@/components/theme-bridge";
import { withExperienceParams } from "@/lib/experience-url";
import { hrefForAngularTwin, hrefForBackend, hrefWithHashAndUpdates } from "@/lib/devtools";
import { normalizeAudienceId, type ApiBackend } from "@/lib/profile";
import { resolveActiveTheme, type Theme } from "@/lib/theme";

const HOOD_HASH = "under-the-hood";
const SSR_PAGE_HREF = "https://talktoben.ai/";

/** Shared with Angular `.hood-heading` — Architecture + section titles. */
const HOOD_HEADING = "text-base font-semibold text-foreground";
/** Shared with Angular `.hood-subheading` — tech groups + How I Build titles. */
const HOOD_SUBHEADING = "text-sm font-medium text-foreground";
/** Diagram lane chrome only — not a section heading. */
const HOOD_LANE_LABEL =
  "text-[0.65rem] font-medium tracking-[0.16em] text-muted-foreground uppercase";

function subscribeToLocation(onStoreChange: () => void): () => void {
  window.addEventListener("popstate", onStoreChange);
  return () => window.removeEventListener("popstate", onStoreChange);
}

/** Live document URL so diagram links can preserve the current query string. */
function usePageHref(): string {
  return useSyncExternalStore(
    subscribeToLocation,
    () => window.location.href,
    () => SSR_PAGE_HREF,
  );
}

type UnderTheHoodProps = {
  apiBackend: ApiBackend;
};

type GithubRepo = {
  name: string;
  href: string;
};

type TechGroup = {
  title: string;
  items: TechItem[];
};

function tech(label: string, summary: string): TechItem {
  return { label, summary };
}

type DiagramLogo = "next" | "angular" | "go" | "python" | "openai" | "aws";

/** Column centers in the shared 200-wide connector viewBox (matches `sm:grid-cols-2`). */
const COL = { left: 50, right: 150 } as const;

/** This host’s frontend twin — Angular would set `"angular"` on its site. */
const ACTIVE_FRONTEND: "next" | "angular" = "next";

const STROKE = { muted: 1, active: 2 } as const;

type SourceRepo = {
  label: string;
  repo: GithubRepo;
};

function columnForFrontend(frontend: "next" | "angular"): number {
  return frontend === "next" ? COL.left : COL.right;
}

function columnForBackend(backend: ApiBackend): number {
  return backend === "go" ? COL.left : COL.right;
}

function frontendLabel(frontend: "next" | "angular"): string {
  return frontend === "next" ? "Next.js" : "Angular";
}

function backendLabel(backend: ApiBackend): string {
  return backend === "go" ? "Go" : "Python";
}

function activeStackLabel(frontend: "next" | "angular", backend: ApiBackend): string {
  return `Active stack: ${frontendLabel(frontend)} → ${backendLabel(backend)}`;
}

type BuildPractice = {
  title: string;
  icon: typeof Layers;
  body: ReactNode;
};

const GITHUB_ORG = "https://github.com/bensbuilds";

function githubRepo(name: string): GithubRepo {
  return { name, href: `${GITHUB_ORG}/${name}` };
}

const UI_REPO = githubRepo("talktoben.ai");
const ANGULAR_REPO = githubRepo("talktoben-ui-angular");
const OPENAPI_REPO = githubRepo("talktoben-openapi");
const API_REFERENCE_URL = "https://docs.talktoben.ai";
const INFRA_REPO = githubRepo("talktoben-infra");
const API_REPOS: Record<ApiBackend, GithubRepo> = {
  go: githubRepo("talktoben-api-go"),
  python: githubRepo("talktoben-api-python"),
};

const SOURCE_REPOS: SourceRepo[] = [
  { label: "Next.js Frontend", repo: UI_REPO },
  { label: "Angular Frontend", repo: ANGULAR_REPO },
  { label: "Go Backend", repo: API_REPOS.go },
  { label: "Python / FastAPI Backend", repo: API_REPOS.python },
  { label: "Shared OpenAPI Contract", repo: OPENAPI_REPO },
  { label: "AWS Infrastructure", repo: INFRA_REPO },
];

const TECH_GROUPS: TechGroup[] = [
  {
    title: "Frontend",
    items: [
      tech(
        "Next.js",
        "Default chat UI at talktoben.ai — React Server Components plus the client transcript.",
      ),
      tech(
        "React 19",
        "UI library for the Next.js frontend, including the streaming chat surface.",
      ),
      tech("Angular", "Twin chat UI at angular.talktoben.ai, kept in visitor UX parity with Next."),
      tech(
        "TypeScript",
        "Shared language across both frontends and the generated OpenAPI client types.",
      ),
    ],
  },
  {
    title: "Backend & APIs",
    items: [
      tech("Go", "Reference HTTP API for profile, chat SSE, and Ask Ben."),
      tech("Python", "Twin API that implements the same OpenAPI contract as the Go service."),
      tech("FastAPI", "Framework behind the Python API twin."),
      tech("OpenAPI", "Shared contract that keeps Go, Python, and both UIs aligned."),
      tech("REST", "Profile and Ask Ben use ordinary JSON HTTP endpoints."),
      tech("SSE", "Chat streams assistant tokens to the browser over Server-Sent Events."),
    ],
  },
  {
    title: "AI & Knowledge",
    items: [
      tech("OpenAI", "Generates grounded replies from Ben's private knowledge store."),
      tech(
        "Prompt Grounding",
        "Injects profile and knowledge into prompts so answers stay on-brand.",
      ),
      tech(
        "Markdown",
        "Knowledge files and assistant replies are authored and rendered as Markdown.",
      ),
      tech("JSON", "Profile payloads, audience overlays, and API request/response bodies."),
    ],
  },
  {
    title: "Cloud & Infrastructure",
    items: [
      tech(
        "AWS",
        "Hosts compute, storage, CDN, DNS, certificates, and secrets for the live stack.",
      ),
      tech("Terraform", "Provisions long-lived AWS resources in talktoben-infra."),
      tech("ECS Express Mode", "Runs the Next.js UI and both API containers."),
      tech("ECR", "Stores Docker images for UI and API deploys."),
      tech("S3", "Holds private knowledge content the APIs reload on revision."),
      tech("Docker", "Packages the Next UI and API services for ECS."),
      tech("CloudFront", "CDN for the Angular static site and custom-domain edge delivery."),
      tech("Route 53", "DNS for talktoben.ai and related hosts."),
      tech("ACM", "TLS certificates for HTTPS on the custom domains."),
      tech("Secrets Manager", "Holds runtime secrets such as the OpenAI API key."),
    ],
  },
  {
    title: "Testing & Quality",
    items: [
      tech("Vitest", "Unit and coverage tests for the Next.js UI helpers and components."),
      tech("Playwright", "Cross-frontend browser tests for layout, appearance, and chat."),
      tech("pytest", "Python API test suite with coverage gates."),
      tech("Go Testing", "Go API unit and integration tests with coverage gates."),
      tech("Schemathesis", "Property-based checks against the shared OpenAPI contract."),
      tech("Ruff", "Lint and format the Python API."),
      tech("ESLint", "Lint the Next.js UI."),
      tech("Biome", "Format the Next.js UI (and related static checks)."),
      tech("Prettier", "Format the Angular UI."),
    ],
  },
  {
    title: "Development & CI/CD",
    items: [
      tech("Cursor", "AI coding partner used to explore, write, refactor, and ship the stack."),
      tech(
        "Skills Files",
        "Repo-specific agent guidance for conventions, privacy, and quality bars.",
      ),
      tech("GitHub", "Source control for the public TalkToBen portfolio repos."),
      tech("GitHub Actions", "CI, image builds, and deploy pipelines on merge to main."),
      tech("pnpm", "Package manager for the Next.js and Angular UIs."),
      tech("uv", "Python tooling and dependency management for the FastAPI twin."),
    ],
  },
];

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.48 0-.24-.01-.87-.01-1.7-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.73 0 0 .84-.27 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.7.12 2.5.34 1.9-1.32 2.74-1.05 2.74-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .26.18.59.69.48A10.03 10.03 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function TechLogo({ name }: { name: DiagramLogo }) {
  const box = "size-4 shrink-0";
  switch (name) {
    case "next":
      return (
        <svg viewBox="0 0 24 24" className={`${box} text-foreground`} aria-hidden>
          <circle cx="12" cy="12" r="10" fill="currentColor" />
          <path
            fill="var(--background)"
            d="M8.2 7.5h1.7l5.4 8.1V7.5H17v9h-1.7L9.9 8.4v8.1H8.2v-9Z"
          />
        </svg>
      );
    case "angular":
      return (
        <svg viewBox="0 0 24 24" className={box} aria-hidden>
          <path fill="#DD0031" d="M12 2.5 3.5 5.4l1.4 12.1L12 21.5l7.1-3.99 1.4-12.1L12 2.5Z" />
          <path
            fill="#C3002F"
            d="M12 4.7 6.1 6.75l1.08 9.35L12 18.9l4.82-2.8 1.08-9.35L12 4.7Z"
            opacity="0.9"
          />
          <path fill="#fff" d="M9.8 8.75h1.55l.65 1.65h.01L13 8.75h1.55l-2.35 5.5h-1.5l-2.1-5.5Z" />
        </svg>
      );
    case "go":
      return (
        <svg viewBox="0 0 24 24" className={box} aria-hidden>
          <path
            fill="#00ADD8"
            d="M4.2 10.1c-.2 0-.3.1-.3.3v.8c0 .2.1.3.3.3h6.4c.2 0 .2-.1.3-.2.2-.5.7-1.2 1.9-1.2 1.4 0 2.1.8 2.1 2.1v.2H9.4c-1.9 0-3.6 1.1-3.6 3.2 0 1.9 1.5 3.1 3.4 3.1 1.5 0 2.5-.6 3.1-1.7h.1c.2.9 1.1 1.7 2.6 1.7 1.6 0 2.5-.8 3.1-1.7h.7c.2 0 .3-.1.3-.3v-.8c0-.2-.1-.3-.3-.3H4.2Zm7.9 3.3c-.1.9-1 1.8-2.3 1.8-1.2 0-2-.8-2-1.9 0-1.1.8-1.8 2.1-1.8h2.3v1.9Zm4.9 1.8c-.9 0-1.5-.6-1.6-1.4h3.1c-.2.8-.8 1.4-1.5 1.4Z"
          />
        </svg>
      );
    case "python":
      return (
        <svg viewBox="0 0 24 24" className={box} aria-hidden>
          <path
            fill="#3776AB"
            d="M12.1 2c-2.4 0-2.2.9-2.2 2v1.4h4.4V5.5c0-1.5.1-3.5-2.2-3.5Zm-5 3.4C5.1 5.4 4 6.6 4 8.7v2.3c0 1.5.9 2.5 2.5 2.8 1.1.2 3.5.3 4.6 0 1.3-.3 2.3-1 2.3-2.8V9.4H9.1c0 0-1.9.1-1.9 2v1.1c0 .8.5 1.2 1.4 1.2h1.3V12h4.6c1.8 0 2.6-1 2.6-2.8V8.7c0-2.4-1.3-3.3-3.7-3.3H7.1Z"
          />
          <path
            fill="#FFD43B"
            d="M9.4 13.8v1.6c0 1.5-.2 3.6 2.7 3.6 2.4 0 2.2-1 2.2-2v-1.4h-4.4c0 0 .1 1.4 1.9 1.4.9 0 1.4-.4 1.4-1.2v-1.1c0 0-1.9-.1-1.9 0H6.7c-1.8 0-3.3 1-3.3 3.3v1.6c0 2.1 1.2 3.3 3.7 3.3h5.5c2.2 0 3.7-1.1 3.7-3.3v-2.3c0-1.6-1-2.6-2.5-2.8-1.3-.2-3.4-.2-4.4 0-1.7.4-2.5 1.2-2.5 2.8v.5h2.5Z"
          />
        </svg>
      );
    case "openai":
      // Blossom mark via currentColor so it stays readable in light and dark themes.
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${box} text-foreground`}
          aria-hidden
          fill="currentColor"
        >
          <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .5157 4.9111 6.051 6.051 0 0 0 6.5126 2.9A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0555 6.0555 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.141.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.141-.0852-4.783-2.7622a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.052v-5.5826a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 7.481a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654c.1832-.1057.4112-.1057.5944 0l4.9215 2.8403c.1832.1057.304.2982.304.5079v5.6807c0 .2097-.1209.4022-.304.5079a.5551.5551 0 0 1-.5944 0L9.4041 16.59a.584.584 0 0 1-.304-.5079V11.0055c0-.2097.1209-.4022.304-.5079z" />
        </svg>
      );
    case "aws":
      return (
        <svg viewBox="0 0 24 24" className={box} aria-hidden>
          <path
            fill="#FF9900"
            d="M6.8 10.4c0 .2.2.3.4.2l1.1-.4c.2-.1.2-.2.2-.4V6.7h1.7c.8 0 1.4.2 1.8.5.4.3.6.8.6 1.4 0 .6-.2 1.1-.6 1.4-.4.4-1 .5-1.8.5H9.1v.5c0 .2-.1.3-.3.3H7.2c-.2 0-.4-.1-.4-.3v-1.1Zm2.1-1.3h.6c.7 0 1.1-.3 1.1-.8s-.4-.8-1.1-.8h-.6v1.6Zm5.2 1.6c0 .2.1.3.4.3h.9c.2 0 .3-.1.4-.2l2.4-3.5v3.4c0 .2.1.3.4.3h1c.2 0 .3-.1.3-.3V6.4c0-.2-.1-.3-.3-.3h-.9c-.2 0-.3.1-.4.2l-2.4 3.5V6.4c0-.2-.1-.3-.4-.3h-1c-.2 0-.3.1-.3.3v4.3Zm-9.5 5.4c2.4 1.4 5.5 2.1 8.4 2.1 2.1 0 4.4-.4 6.4-1.3.3-.1.6.2.3.5-1.7 2-5.1 3.1-8.1 3.1-3.9 0-7.4-1.4-9.2-3.2-.2-.2 0-.5.3-.4.6.1 1.2.3 1.9.2Z"
          />
        </svg>
      );
  }
}

type ConnectorTone = "active" | "muted" | "emphasis";

function connectorClass(tone: ConnectorTone): string {
  if (tone === "active") return "text-brand";
  if (tone === "emphasis") return "text-foreground/70";
  return "text-muted-foreground/45";
}

function ConnectorPath({
  d,
  active,
  tone,
  dashed,
}: {
  d: string;
  active?: boolean;
  tone?: ConnectorTone;
  dashed?: boolean;
}) {
  const resolved: ConnectorTone = tone ?? (active ? "active" : "muted");
  return (
    <path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeWidth={resolved === "muted" ? STROKE.muted : STROKE.active}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashed ? "4 3" : undefined}
      vectorEffect="non-scaling-stroke"
      className={connectorClass(resolved)}
    />
  );
}

function ConnectorChevron({
  x,
  y,
  active,
  tone,
}: {
  x: number;
  y: number;
  active?: boolean;
  tone?: ConnectorTone;
}) {
  const resolved: ConnectorTone = tone ?? (active ? "active" : "muted");
  return (
    <path
      d={`M${x - 3.5} ${y - 5} L${x} ${y} L${x + 3.5} ${y - 5}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={resolved === "muted" ? STROKE.muted : STROKE.active}
      strokeLinecap="round"
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      className={connectorClass(resolved)}
    />
  );
}

/**
 * Tall vertical rail at a card-column center (25% / 75%).
 * Fixed CSS width — stretched SVG strokes scale into thick bars when the OpenAPI block grows.
 */
function ColumnRail({ active, side }: { active?: boolean; side: "left" | "right" }) {
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 z-0 -translate-x-1/2 ${
        side === "left" ? "left-1/4" : "left-3/4"
      } ${active ? "w-0.5 bg-brand" : "w-px bg-border"}`}
      aria-hidden
    />
  );
}

function ActiveStackBadge({
  activeFrontend,
  activeBackend,
}: {
  activeFrontend: "next" | "angular";
  activeBackend: ApiBackend;
}) {
  return (
    <p className="rounded-md border border-brand/40 bg-brand/10 px-2.5 py-1.5 text-center text-[0.7rem] font-medium tracking-wide text-brand">
      {activeStackLabel(activeFrontend, activeBackend)}
    </p>
  );
}

/**
 * FE ↔ BE runtime spine: desktop rails hug card column centers and route around OpenAPI.
 * Below `sm`, cards stack so dual rails are replaced with an explicit active-stack label.
 */
function RuntimeSpine({
  activeFrontend,
  activeBackend,
  label,
}: {
  activeFrontend: "next" | "angular";
  activeBackend: ApiBackend;
  label: string;
}) {
  const feX = columnForFrontend(activeFrontend);
  const beX = columnForBackend(activeBackend);
  const crossActive = feX !== beX;
  const leftRailActive = feX === COL.left;
  const rightRailActive = feX === COL.right;
  const idleFeX = feX === COL.left ? COL.right : COL.left;
  const idleBeX = beX === COL.left ? COL.right : COL.left;

  return (
    <div className="w-full">
      {/* Stacked cards: dual-column rails would mis-map — spell out the active route instead. */}
      <div className="space-y-2 pt-2 sm:hidden">
        <ActiveStackBadge activeFrontend={activeFrontend} activeBackend={activeBackend} />
        <p className="text-center text-[0.65rem] font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
      </div>

      {/* Desktop top stubs meet the mid rails with no gap (V32). */}
      <div className="relative hidden sm:block" aria-hidden>
        <svg viewBox="0 0 200 32" className="h-8 w-full" preserveAspectRatio="none" fill="none">
          <ConnectorPath d={`M${idleFeX} 2 V32`} />
          <ConnectorPath d={`M${COL.left} 16 H${COL.right}`} />
          <ConnectorPath d={`M${feX} 2 V32`} active />
        </svg>
        <span className="absolute top-[10px] left-1/2 z-10 -translate-x-1/2 rounded-md border border-border/70 bg-background px-2 py-0.5 text-[0.6rem] font-medium tracking-wide text-muted-foreground uppercase shadow-sm">
          {label}
        </span>
      </div>

      <div className="relative">
        <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden>
          <ColumnRail side="left" active={leftRailActive} />
          <ColumnRail side="right" active={rightRailActive} />
        </div>
        {/* One contract card for every breakpoint — rails (desktop) or label (mobile) frame it. */}
        <div className="relative z-10 mx-auto w-full max-w-xs py-1 sm:w-[min(100%,36%)] sm:min-w-[11rem] sm:max-w-[17rem]">
          <OpenApiContractLane />
        </div>
      </div>

      <p className="pb-2 text-center text-[0.65rem] leading-5 text-muted-foreground sm:hidden">
        OpenAPI is the shared contract — runtime traffic does not hop through it.
      </p>

      {/* Desktop bottom bar + drops: active path continues from the FE rail to the active backend. */}
      <div className="hidden sm:block" aria-hidden>
        <svg viewBox="0 0 200 32" className="h-8 w-full" preserveAspectRatio="none" fill="none">
          <ConnectorPath d={`M${COL.left} 0 H${COL.right}`} />
          <ConnectorPath d={`M${idleBeX} 0 V18`} />
          <ConnectorChevron x={idleBeX} y={26} />
          {crossActive ? <ConnectorPath d={`M${feX} 0 H${beX}`} active /> : null}
          <ConnectorPath d={`M${beX} 0 V18`} active />
          <ConnectorChevron x={beX} y={26} active />
        </svg>
      </div>
    </div>
  );
}

/**
 * Backends share OpenAI (chat) and S3 (knowledge loaded into API memory separately from chat).
 * Solid left branch = response generation; dashed right branch = knowledge loading.
 */
function BackendToAiConnector() {
  return (
    <div className="w-full">
      <div className="space-y-1.5 py-2 sm:hidden">
        <div className="flex flex-col items-center gap-1 text-center text-[0.65rem] leading-5 text-foreground/80">
          <span>
            ↓ <span className="font-medium text-foreground">Response generation</span> · OpenAI
            (chat)
          </span>
          <span>
            ↓ <span className="font-medium text-foreground">Knowledge loading</span> · S3 → API
            memory
          </span>
        </div>
      </div>

      <div className="relative hidden py-1 sm:block" aria-hidden>
        <svg viewBox="0 0 200 48" className="h-12 w-full" preserveAspectRatio="none" fill="none">
          <ConnectorPath d={`M${COL.left} 2 V12`} tone="emphasis" />
          <ConnectorPath d={`M${COL.right} 2 V12`} tone="emphasis" />
          <ConnectorPath d={`M${COL.left} 12 H${COL.right}`} tone="emphasis" />
          <ConnectorPath d="M100 12 V20" tone="emphasis" />
          {/* OpenAI — runtime chat */}
          <ConnectorPath d={`M100 20 H${COL.left}`} tone="emphasis" />
          <ConnectorPath d={`M${COL.left} 20 V34`} tone="emphasis" />
          <ConnectorChevron x={COL.left} y={42} tone="emphasis" />
          {/* S3 — loaded into memory, not per-chat fetch */}
          <ConnectorPath d={`M100 20 H${COL.right}`} tone="emphasis" dashed />
          <ConnectorPath d={`M${COL.right} 20 V34`} tone="emphasis" dashed />
          <ConnectorChevron x={COL.right} y={42} tone="emphasis" />
        </svg>
        <span className="pointer-events-none absolute top-[22px] left-[12%] max-w-[5.5rem] text-[0.55rem] leading-tight font-medium text-foreground/75">
          Response generation
        </span>
        <span className="pointer-events-none absolute top-[22px] right-[10%] max-w-[5.5rem] text-right text-[0.55rem] leading-tight font-medium text-foreground/75">
          Knowledge loading
        </span>
      </div>
    </div>
  );
}

function DiagramCard({
  title,
  subtitle,
  logo,
  active,
  href,
  external,
  repo,
  why,
  switchLabel,
}: {
  title: string;
  subtitle: string;
  logo: DiagramLogo;
  active?: boolean;
  href?: string;
  external?: boolean;
  repo?: GithubRepo;
  why: string;
  switchLabel?: string;
}) {
  const className = `relative flex h-full flex-col rounded-xl border px-2.5 py-2.5 text-left transition-colors ${
    active ? "border-brand/50 bg-brand/5 ring-1 ring-brand/30" : "border-border/80 bg-background/40"
  } ${href ? "hover:border-brand/40 hover:bg-brand/5" : ""}`;

  const heading = (
    <div className="flex items-start gap-2 pr-10">
      <TechLogo name={logo} />
      <div className="min-w-0">
        <p className="text-sm font-semibold tracking-tight text-foreground">{title}</p>
        <p className="mt-0.5 text-[0.7rem] leading-4 text-muted-foreground sm:text-xs sm:leading-5">
          {subtitle}
        </p>
      </div>
    </div>
  );

  return (
    <div className={className} aria-current={active ? "true" : undefined}>
      {active ? (
        <span className="absolute top-2.5 right-2.5 rounded bg-brand/15 px-1.5 py-0.5 text-[0.6rem] font-medium tracking-wide text-brand uppercase">
          Active
        </span>
      ) : href ? (
        <span className="absolute top-2.5 right-2.5 rounded px-1.5 py-0.5 text-[0.6rem] font-medium tracking-wide text-muted-foreground uppercase">
          Switch
        </span>
      ) : null}

      {href ? (
        <a
          href={href}
          className="block rounded-md outline-offset-2 focus-visible:outline focus-visible:outline-brand"
          aria-current={active ? "page" : undefined}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {heading}
          {/* Keep switch context in the name without overriding visible title/subtitle (WCAG 2.5.3). */}
          <span className="sr-only">{switchLabel ? ` — ${switchLabel}` : ` — Open ${title}`}</span>
        </a>
      ) : (
        heading
      )}

      {repo ? (
        <a
          href={repo.href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 inline-flex items-center gap-1 text-[0.65rem] text-muted-foreground underline-offset-2 hover:text-brand hover:underline"
        >
          <GitHubMark className="size-3" />
          <span>{repo.name}</span>
          <ExternalLink className="size-2.5 opacity-70" aria-hidden />
        </a>
      ) : null}

      <details className="mt-1.5 border-t border-border/60 pt-1.5">
        <summary className="cursor-pointer text-[0.7rem] font-medium text-muted-foreground hover:text-foreground">
          Why I chose this
        </summary>
        <p className="mt-1.5 text-[0.7rem] leading-5 text-muted-foreground">{why}</p>
      </details>
    </div>
  );
}

function DiagramLane({
  label,
  region,
  children,
}: {
  label?: string;
  region: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5" data-region={region}>
      {label ? <p className={HOOD_LANE_LABEL}>{label}</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">{children}</div>
    </div>
  );
}

function OpenApiContractLane() {
  return (
    <div
      data-region="hood-openapi"
      className="rounded-lg border border-dashed border-border/90 bg-background/95 px-3 py-2.5 shadow-sm"
    >
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
          <Code2 className="size-3.5 text-muted-foreground" aria-hidden strokeWidth={1.75} />
          Shared OpenAPI Contract
        </p>
        <p className="text-[0.7rem] font-medium text-foreground/85">
          Different languages. Same contract.
        </p>
        <p className="text-[0.7rem] leading-5 text-muted-foreground">
          A shared API specification keeps every implementation compatible.
        </p>
        <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <a
            href={OPENAPI_REPO.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[0.65rem] text-muted-foreground underline-offset-2 hover:text-brand hover:underline"
          >
            <GitHubMark className="size-3" />
            {OPENAPI_REPO.name}
            <ExternalLink className="size-2.5 opacity-70" aria-hidden />
          </a>
          <a
            href={API_REFERENCE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[0.65rem] text-muted-foreground underline-offset-2 hover:text-brand hover:underline"
          >
            API reference
            <ExternalLink className="size-2.5 opacity-70" aria-hidden />
          </a>
        </div>
        <details className="group mt-1.5 w-full border-t border-border/50 pt-1.5 text-left">
          <summary className="flex cursor-pointer list-none items-center justify-center gap-1 text-[0.7rem] font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
            <ChevronDown
              className="size-3 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden
              strokeWidth={1.75}
            />
            Why I chose this
          </summary>
          <p className="mt-1.5 text-[0.7rem] leading-5 text-muted-foreground">
            I wanted the freedom to swap out entire implementations without reinventing the API
            every time. A shared contract keeps the different stacks compatible and gives me
            something concrete to validate them against.
          </p>
        </details>
      </div>
    </div>
  );
}

/** Architecture overview rendered below the full-page chat (omitted in `/embed`). */
export function UnderTheHood({ apiBackend }: UnderTheHoodProps) {
  const pageHref = usePageHref();
  const [theme, setTheme] = useState<Theme>("dark");
  const pythonBackend = apiBackend === "python";
  // Helpers return path+search+hash; re-absolutize before chaining so `new URL` stays valid.
  const asAbsolute = (path: string) => new URL(path, pageHref).href;
  const hoodPageHref = asAbsolute(hrefWithHashAndUpdates(pageHref, HOOD_HASH));
  const nextHref = hrefWithHashAndUpdates(pageHref, HOOD_HASH);
  const pageHrefForBackend = asAbsolute(hrefForBackend(pageHref, apiBackend));
  const angularHref = hrefForAngularTwin(pageHrefForBackend);
  const goBackendHref = hrefForBackend(hoodPageHref, "go");
  const pythonBackendHref = hrefForBackend(hoodPageHref, "python");
  const pageSearch = (() => {
    try {
      return new URL(pageHref).search;
    } catch {
      return "";
    }
  })();
  const audienceId = normalizeAudienceId(new URLSearchParams(pageSearch).get("for"));
  const whoisbenHref = withExperienceParams("https://whoisben.dev", {
    theme,
    audienceId,
    backend: apiBackend,
    frontend: ACTIVE_FRONTEND,
  });

  useEffect(() => {
    function syncTheme() {
      setTheme(resolveActiveTheme(window.location.search));
    }
    syncTheme();
    return subscribeThemeListeners(syncTheme);
  }, []);

  const buildPractices: BuildPractice[] = [
    {
      title: "Learning by building",
      icon: Layers,
      body: (
        <>
          <p>
            Why build another throwaway demo every time I want to learn a new language or framework?
          </p>
          <p className="mt-2">
            I&apos;d rather build the same real application in different ways, compare the
            tradeoffs, and learn what each technology brings to the table.
          </p>
          <p className="mt-2">
            Same Ben. Different stacks. Occasionally different opinions about which one I like
            better.
          </p>
        </>
      ),
    },
    {
      title: "AI-assisted development",
      icon: Sparkles,
      body: (
        <>
          <p>
            Cursor is my coding partner. I use it to explore ideas, write code, refactor, generate
            tests, and work through architectural decisions.
          </p>
          <p className="mt-2">
            Repository-specific skills files help establish consistent conventions, testing
            expectations, and architectural boundaries across projects.
          </p>
          <p className="mt-2">
            AI helps me move faster. Understanding the code and making the engineering decisions are
            still my responsibility.
          </p>
          <p className="mt-2">
            And yes, I&apos;m using AI to help build an AI version of myself. Very meta.
          </p>
        </>
      ),
    },
    {
      title: "Trust, but verify",
      icon: ShieldCheck,
      body: (
        <>
          <p>I like AI-assisted coding. I also like knowing the code actually works.</p>
          <p className="mt-2">
            Automated tests, browser testing, accessibility checks, code quality tools, and OpenAPI
            contract validation help keep the different implementations reliable and compatible.
          </p>
          <p className="mt-2">AI can write code. Tests keep it honest.</p>
        </>
      ),
    },
    {
      title: "Automate the boring stuff",
      icon: Workflow,
      body: (
        <>
          <p>GitHub Actions handles continuous integration, testing, builds, and deployments.</p>
          <p className="mt-2">
            The Next.js frontend and both backend APIs deploy independently on AWS ECS Express Mode.
            Angular gets its own static CloudFront deployment, while knowledge updates follow a
            separate publishing pipeline.
          </p>
          <p className="mt-2">
            Terraform defines the long-lived AWS resources, and GitHub Actions still ships the
            images and knowledge.
          </p>
          <p className="mt-2">Even my digital twin has a CI/CD pipeline.</p>
          <p className="mt-2">Apparently, neither of us gets to skip the tests.</p>
        </>
      ),
    },
  ];

  return (
    <section
      id="under-the-hood"
      data-region="under-the-hood"
      className="scroll-mt-16 border-t border-border/80"
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-3">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Under the Hood
          </h2>
        </div>

        {/* Fixed type scale matches Angular (no sm: bumps on intro / figure lead). */}
        <div className="max-w-3xl text-sm leading-7 text-muted-foreground">
          <h3 className={HOOD_HEADING}>Why I built TalkToBen</h3>
          <p className="mt-3">
            I built TalkToBen.ai to make my résumé interactive. You can ask about my work, dig into
            the projects that interest you, and get answers grounded in my experience. I used the
            project to get hands-on with languages and frameworks I had less experience with,
            compare their tradeoffs across different versions of the app, and learn what it takes to
            ship and maintain an AI-powered app.
          </p>
          <h3 className={`${HOOD_HEADING} mt-5`}>How TalkToBen works</h3>
          <div className="mt-3 space-y-3">
            <p>
              TalkToBen streams answers about my experience from a private curated knowledge store —
              not a live conversation with me. It&apos;s one product with multiple implementations:
              either frontend (Next.js or Angular) can talk to either backend (Go or Python) over
              the same OpenAPI contract. The browser keeps the full session transcript and posts
              each turn straight to the API over Server-Sent Events (no Next.js chat proxy);
              credentials stay server-side.
            </p>
            <p>
              Approved Markdown and profile JSON load from S3 into the API&apos;s memory and reload
              when the content sync publishes a new revision (usually within about a minute), so
              edits go live without a redeploy. Each turn builds the system prompt from those notes
              — prompt grounding, not RAG. The API appends only the latest question to a JSONL log
              and does not keep a transcript database. Optional{" "}
              <span className="font-mono text-xs text-foreground/80">?for=</span> audience overlays
              tailor the chat for a company or role by re-ranking approved facts only. If a topic is
              not covered, the assistant says so instead of inventing details, and you can send that
              question to the real Ben with Ask Ben.
            </p>
          </div>
        </div>

        <figure className="mt-8 max-w-3xl" aria-label="TalkToBen architecture">
          <figcaption className={`mb-3 ${HOOD_HEADING}`}>Architecture</figcaption>

          <div
            className="space-y-2 rounded-2xl border border-border/80 bg-muted/20 p-3 sm:p-4"
            data-region="hood-diagram"
          >
            <DiagramLane label="Frontend Implementations" region="hood-lane-frontend">
              <DiagramCard
                title="Next.js"
                subtitle="React 19 · TypeScript"
                logo="next"
                active={ACTIVE_FRONTEND === "next"}
                href={nextHref}
                repo={UI_REPO}
                switchLabel="Stay on Next.js frontend"
                why="My first serious dive into modern React. What better way to learn than to build an AI version of myself?"
              />
              <DiagramCard
                title="Angular"
                subtitle="TypeScript"
                logo="angular"
                active={ACTIVE_FRONTEND === "angular"}
                href={angularHref}
                repo={ANGULAR_REPO}
                switchLabel="Open Angular frontend"
                why="I wanted to see how a different frontend framework approaches the same problems. Same product, different perspective."
              />
            </DiagramLane>

            <RuntimeSpine
              activeFrontend={ACTIVE_FRONTEND}
              activeBackend={apiBackend}
              label="HTTP · SSE"
            />

            <DiagramLane label="Backend Implementations" region="hood-lane-backend">
              <DiagramCard
                title="Go"
                subtitle="HTTP API"
                logo="go"
                active={!pythonBackend}
                href={goBackendHref}
                repo={API_REPOS.go}
                switchLabel="Switch to Go backend"
                why="Coming from C#/.NET, I wanted to explore a different approach to backend development, particularly simplicity and concurrency."
              />
              <DiagramCard
                title="Python"
                subtitle="FastAPI"
                logo="python"
                active={pythonBackend}
                href={pythonBackendHref}
                repo={API_REPOS.python}
                switchLabel="Switch to Python backend"
                why="A natural opportunity to explore Python's AI ecosystem and see how FastAPI compares to other backend frameworks."
              />
            </DiagramLane>

            <BackendToAiConnector />

            <DiagramLane label="AI & Knowledge" region="hood-lane-ai">
              <DiagramCard
                title="OpenAI"
                subtitle="Response generation"
                logo="openai"
                why="The conversational part of my digital twin. It's given approved information about me, not permission to invent a more impressive résumé."
              />
              <DiagramCard
                title="Amazon S3"
                subtitle="Knowledge loading · API memory"
                logo="aws"
                why="Private Markdown and profile JSON sync into S3, then load into API memory on a content revision — not fetched per chat turn. Sometimes a few files are all you need."
              />
            </DiagramLane>

            <p className="pt-2 text-center text-[0.7rem] text-muted-foreground">
              Hosted on AWS · Independently deployed services
            </p>
          </div>
        </figure>

        <div className="mt-10 max-w-4xl border-t border-border/80 pt-8" data-region="hood-tech">
          <h3 className={HOOD_HEADING}>Technology Overview</h3>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">
              Hover over a label for how TalkToBen uses it.
            </span>
            <span className="inline [@media(hover:hover)_and_(pointer:fine)]:hidden">
              Tap a label for how TalkToBen uses it.
            </span>
          </p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TECH_GROUPS.map((group) => (
              <div key={group.title}>
                <p className={HOOD_SUBHEADING}>{group.title}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={group.title}>
                  {group.items.map((item) => (
                    <li key={item.label} className="list-none">
                      <TechPill label={item.label} summary={item.summary} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div
          className="mt-10 max-w-4xl border-t border-border/80 pt-8"
          data-region="hood-practices"
        >
          <h3 className={HOOD_HEADING}>How I Build</h3>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2">
            {buildPractices.map((practice) => {
              const Icon = practice.icon;
              return (
                <li key={practice.title} className="min-w-0">
                  <div className="flex items-start gap-2.5">
                    <Icon
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                      strokeWidth={1.75}
                    />
                    <div>
                      <h4 className={HOOD_SUBHEADING}>{practice.title}</h4>
                      <div className="mt-1.5 text-sm leading-7 text-muted-foreground">
                        {practice.body}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-10 max-w-3xl border-t border-border/80 pt-8" data-region="hood-extras">
          <h3 className={HOOD_HEADING}>Extras</h3>
          <div className="mt-4 space-y-5">
            <div>
              <p className={HOOD_SUBHEADING}>Dev tools</p>
              <p className="mt-1.5 text-sm leading-7 text-muted-foreground">
                There&apos;s a hidden developer panel for switching backends, testing
                audience-specific experiences, and inspecting API behavior. Press{" "}
                <span className="font-mono text-xs text-foreground/80">Ctrl+Alt+D</span> (Windows)
                or <span className="font-mono text-xs text-foreground/80">Control+Option+D</span>{" "}
                (Mac) or{" "}
                <button
                  type="button"
                  className="font-medium text-brand underline-offset-2 hover:underline"
                  onClick={() => openDevtoolsPanel()}
                >
                  click here
                </button>{" "}
                to take a look.
              </p>
            </div>
            <div>
              <p className={HOOD_SUBHEADING}>talktoben.ai embed</p>
              <p className="mt-1.5 text-sm leading-7 text-muted-foreground">
                The{" "}
                <a
                  href="/embed"
                  className="font-mono text-xs font-medium text-brand underline-offset-2 hover:underline"
                >
                  /embed
                </a>{" "}
                route provides a standalone chat experience that can be embedded into other sites,
                such as my resume site,{" "}
                <a
                  href={whoisbenHref}
                  className="font-medium text-brand underline-offset-2 hover:underline"
                >
                  whoisben.dev
                </a>
                .
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 max-w-4xl border-t border-border/80 pt-8" data-region="hood-source">
          <h3 className={HOOD_HEADING}>Explore the Source</h3>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {SOURCE_REPOS.map(({ label, repo }) => (
              <li key={repo.name}>
                <a
                  href={repo.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2 rounded-[0.6rem] border border-border/70 bg-background/40 px-3 py-2.5 text-sm transition-colors hover:border-brand/40 hover:bg-brand/5"
                >
                  <GitHubMark className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.7rem] text-muted-foreground">{label}</span>
                    <span className="font-medium text-foreground group-hover:text-brand">
                      {repo.name}
                    </span>
                  </span>
                  <ExternalLink
                    className="size-3 shrink-0 text-muted-foreground opacity-70"
                    aria-hidden
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
