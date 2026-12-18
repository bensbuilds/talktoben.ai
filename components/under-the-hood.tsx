"use client";

import {
  Code2,
  ExternalLink,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { openDevtoolsPanel } from "@/components/devtools-panel";
import { TechPill, type TechItem } from "@/components/tech-pill";
import { subscribeThemeListeners } from "@/components/theme-bridge";
import { embedPath, withExperienceParams } from "@/lib/experience-url";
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

/** This host’s frontend twin — Angular would set `"angular"` on its site. */
const ACTIVE_FRONTEND: "next" | "angular" = "next";

/** Which card column a route line uses. Matches the two-column diagram grid. */
type DiagramSide = "left" | "right";

type SourceRepo = {
  label: string;
  repo: GithubRepo;
};

/** Next.js is the left diagram column. Angular is the right column. */
export function sideForFrontend(frontend: "next" | "angular"): DiagramSide {
  return frontend === "next" ? "left" : "right";
}

/** Outer rail: the left edge beside Next.js, or the right edge beside Angular. */
export function stackRailX(side: DiagramSide, width: number): number {
  return side === "left" ? 1 : Math.max(1, width - 1);
}

function sideForBackend(backend: ApiBackend): DiagramSide {
  return backend === "go" ? "left" : "right";
}

/** Visitor name for a frontend card. */
export function frontendLabel(frontend: "next" | "angular"): string {
  return frontend === "next" ? "Next.js" : "Angular";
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
      tech(
        "DynamoDB",
        "Shared per-address counters for chat and Ask Ben. Keys expire; it is not a transcript database.",
      ),
      tech("Docker", "Packages the Next UI and API services for ECS."),
      tech("CloudFront", "CDN for the Angular static site and custom-domain edge delivery."),
      tech(
        "AWS WAF",
        "Rate-based rules on the API load balancer that blunt request bursts before they reach the apps.",
      ),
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

/** Length of every short vertical leg, from a card edge or corner to the next corner or arrow tip. */
const ROUTE_LEG = 26;
/** Junction ring radius. The stem is this much longer so the line reaches the ring at the same length as the other legs. */
const ROUTE_RING = 4;
/** Arrowhead height. The stroke stops at the base so the tip is the end of the leg. */
const ROUTE_ARROW = 7;
/** Matches the diagram grid's `gap-2`. */
const COLUMN_GAP = 8;
/** How far a corner eases off the sharp turn. Small next to the 26px legs. */
const ROUTE_CORNER = 6;
/** Gap between Python's dashed drop and the start of the timing label. */
const PYTHON_LABEL_GAP = 12;
/** Keep the timing label this far inside the route box. */
const PYTHON_LABEL_EDGE = 8;
/** Rendered width of "Startup load · Background refresh" at 0.65rem. */
const PYTHON_LABEL_WIDTH = 160;
/** Widest line of the wrapped label ("Background refresh") at 0.65rem. */
const PYTHON_LABEL_WRAP_WIDTH = 96;
/** Keep Python's drop at least this far inside the right-hand card. */
const PYTHON_CARD_INSET = 12;

/** Center of one card in the diagram's two-column grid. */
function columnX(width: number, side: DiagramSide): number {
  const span = (width - COLUMN_GAP) / 4;
  return side === "left" ? span : width - span;
}

/**
 * Desktop routes from the active backend to OpenAI (solid) and S3 (dashed).
 * For Go, `s3X` is the right column center. For Python the stem and the S3 drop share that x.
 */
export function knowledgeRoutePoints(
  leftX: number,
  rightX: number,
  s3X: number,
  top: number,
  leg: number,
  backendOnLeft: boolean,
): { solid: string; dashed: string; jointY: number; tipY: number } {
  const jointY = top + leg + ROUTE_RING;
  const tipY = jointY + leg;
  const base = tipY - ROUTE_ARROW;
  const solid = backendOnLeft
    ? `${leftX},${top} ${leftX},${base}`
    : `${s3X},${top} ${s3X},${jointY} ${leftX},${jointY} ${leftX},${base}`;
  const dashed = backendOnLeft
    ? `${leftX},${jointY} ${rightX},${jointY} ${rightX},${base}`
    : `${s3X},${jointY} ${s3X},${base}`;
  return { solid, dashed, jointY, tipY };
}

/**
 * Python's timing label stays on one line to the right of the dashed drop when that line fits.
 * A narrower row wraps it onto two lines from the same anchor.
 */
export function pythonLabelFitsOnOneLine(width: number, rightX: number): boolean {
  return rightX + PYTHON_LABEL_GAP + PYTHON_LABEL_WIDTH <= width - PYTHON_LABEL_EDGE;
}

/**
 * X of Python's straight drop into S3.
 * Uses the column center when the timing label fits beside it, and steps left only as far as the label needs.
 * On a row too narrow for one line, the drop stays on the card and the label wraps.
 */
export function pythonDropX(width: number, columnCenter: number): number {
  const minX = (width + COLUMN_GAP) / 2 + PYTHON_CARD_INSET;
  // One pixel of slack, so device-pixel snapping cannot push the label past the edge.
  const roomFor = (labelWidth: number) =>
    width - PYTHON_LABEL_EDGE - PYTHON_LABEL_GAP - labelWidth - 1;
  const oneLineX = roomFor(PYTHON_LABEL_WIDTH);
  if (oneLineX >= minX) {
    return Math.min(columnCenter, oneLineX);
  }
  return Math.min(columnCenter, Math.max(minX, roomFor(PYTHON_LABEL_WRAP_WIDTH)));
}

function routeCoord(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

type CssBox = { left: number; top: number; width: number; height: number };

/** Drawn phone routes, in diagram coordinates. */
export type PhoneDiagramRoutes = {
  stack: string;
  /** Arrowhead polygon. Points left into the active backend. */
  stackArrow: string;
  stackArrowX: number;
  stackArrowTip: number;
  solid: string;
  dashed: string;
  solidArrowX: number;
  solidArrowTip: number;
  dashedArrowX: number;
  dashedArrowTip: number;
  junctionX: number;
  junctionY: number;
  timingX: number;
  timingY: number;
  /** Python drops straight into S3. The timing label sits to the right of that drop. */
  straightS3: boolean;
  /** The straight-drop label fits on one line. */
  timingOneLine: boolean;
};

/** Room for the arrow shaft between the knowledge fork and the AI cards. */
const PHONE_FORK_CLEARANCE = 20;
/** Keep the timing label to the right of the junction ring and clear of the side rail. */
const PHONE_TIMING_INSET = 8;
/** Go's incoming arrow stays in the upper part of the card, above the side exit. */
const PHONE_SIDE_ENTER = 0.3;
/** Python has no side exit, so the incoming arrow meets the vertical middle. */
const PHONE_PYTHON_SIDE_ENTER = 0.5;
/** Rail inset from the diagram's right edge, so the line clears the border. */
const PHONE_RAIL_INSET = 12;
/** Outgoing line meets the card this far above the bottom, clear of the rounded corner. */
const PHONE_CORNER_CLEAR = 20;
/** Phone Python drop sits this far left of the widest label-fit position. */
const PHONE_S3_NUDGE = 24;

/**
 * Phone routes for one measured diagram.
 * The stack rail sits in the right padding. It arrows into the right side of the active backend.
 * Go's arrow stays above that card's side exit. Python's arrow meets the vertical middle.
 * Go's knowledge line leaves that card's lower right side and forks to OpenAI and S3.
 * Python drops straight into S3 from the bottom of the card, as close to center as the label allows.
 * Returns null when the boxes are not laid out yet.
 */
export function phoneDiagramRoutes(
  origin: CssBox,
  gutter: number,
  frontend: CssBox,
  backend: CssBox,
  openai: CssBox,
  s3: CssBox,
  straightIntoS3 = false,
): PhoneDiagramRoutes | null {
  if (
    origin.width < 1 ||
    frontend.height < 1 ||
    backend.height < 1 ||
    openai.height < 1 ||
    s3.height < 1
  ) {
    return null;
  }
  const xAt = (box: CssBox, fraction: number) => box.left - origin.left + box.width * fraction;
  const yAt = (box: CssBox, fraction: number) => box.top - origin.top + box.height * fraction;
  const railX = origin.width - gutter;
  const startX = xAt(frontend, 1);
  const startY = yAt(frontend, 0.5);
  const tipY = yAt(backend, 0);
  const baseY = tipY - ROUTE_ARROW;
  const aiTop = Math.min(yAt(openai, 0), yAt(s3, 0));
  const jointY = aiTop - ROUTE_ARROW - PHONE_FORK_CLEARANCE;
  const beBottom = yAt(backend, 1);
  if (baseY <= startY || jointY <= beBottom) {
    return null;
  }
  const beX = xAt(backend, 0.5);
  const openaiX = xAt(openai, 0.5);
  const s3X = xAt(s3, 0.5);
  const solidBase = yAt(openai, 0) - ROUTE_ARROW;
  const dashedBase = yAt(s3, 0) - ROUTE_ARROW;
  const cardRight = Math.round(xAt(backend, 1));
  const enterFraction = straightIntoS3 ? PHONE_PYTHON_SIDE_ENTER : PHONE_SIDE_ENTER;
  const enterY = Math.round(yAt(backend, enterFraction));
  const leaveY = Math.round(
    Math.min(beBottom - 2, Math.max(enterY + 12, beBottom - PHONE_CORNER_CLEAR)),
  );
  const sideTipX = Math.min(cardRight, railX - ROUTE_ARROW);
  const neckX = sideTipX + ROUTE_ARROW;
  const stack = `${startX},${startY} ${railX},${startY} ${railX},${enterY}${neckX < railX ? ` ${neckX},${enterY}` : ""}`;
  const dropX = straightIntoS3
    ? Math.min(
        s3X,
        Math.max(
          xAt(s3, 0) + PYTHON_CARD_INSET,
          openaiX + ROUTE_LEG,
          pythonDropX(origin.width, s3X) - PHONE_S3_NUDGE,
        ),
      )
    : s3X;
  const solid = straightIntoS3
    ? `${dropX},${beBottom} ${dropX},${jointY} ${openaiX},${jointY} ${openaiX},${solidBase}`
    : `${cardRight},${leaveY} ${railX},${leaveY} ${railX},${jointY} ${beX},${jointY} ${openaiX},${jointY} ${openaiX},${solidBase}`;
  const dashed = straightIntoS3
    ? `${dropX},${jointY} ${dropX},${dashedBase}`
    : `${beX},${jointY} ${s3X},${jointY} ${s3X},${dashedBase}`;
  return {
    stack,
    stackArrow: arrowPointsLeft(sideTipX, enterY),
    stackArrowX: sideTipX,
    stackArrowTip: enterY,
    solid,
    dashed,
    solidArrowX: openaiX,
    solidArrowTip: yAt(openai, 0),
    dashedArrowX: straightIntoS3 ? dropX : s3X,
    dashedArrowTip: yAt(s3, 0),
    junctionX: straightIntoS3 ? dropX : beX,
    junctionY: jointY,
    timingX: straightIntoS3 ? dropX : beX + PHONE_TIMING_INSET,
    timingY: jointY,
    straightS3: straightIntoS3,
    timingOneLine: straightIntoS3 && pythonLabelFitsOnOneLine(origin.width, dropX),
  };
}

function cardBox(diagram: HTMLElement, name: string): CssBox | null {
  const el = diagram.querySelector(`[data-diagram-card="${name}"]`);
  if (!el) {
    return null;
  }
  const rect = el.getBoundingClientRect();
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

/** True while the diagram is the one-column phone layout. */
export function isPhoneDiagram(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(max-width: 639px)").matches;
}

/** Measure the phone routes from the cards currently in `diagram`. */
export function readPhoneRoutes(
  diagram: HTMLElement | null,
  narrow: boolean,
  frontend: "next" | "angular",
  backend: ApiBackend,
): PhoneDiagramRoutes | null {
  if (!diagram || !narrow) {
    return null;
  }
  const frontendBox = cardBox(diagram, frontend);
  const backendBox = cardBox(diagram, backend);
  const openai = cardBox(diagram, "openai");
  const s3 = cardBox(diagram, "s3");
  if (!frontendBox || !backendBox || !openai || !s3) {
    return null;
  }
  const rect = diagram.getBoundingClientRect();
  return phoneDiagramRoutes(
    { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    PHONE_RAIL_INSET,
    frontendBox,
    backendBox,
    openai,
    s3,
    backend === "python",
  );
}

/** Orthogonal route as an SVG path, with a short curve at each corner. */
export function roundedRoutePath(points: string): string {
  const coords = points
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((pair) => {
      const [x, y] = pair.split(",").map(Number);
      return { x, y };
    });
  if (coords.length < 2) {
    return "";
  }
  const parts = [`M ${routeCoord(coords[0].x)} ${routeCoord(coords[0].y)}`];
  for (let index = 1; index < coords.length - 1; index++) {
    const prev = coords[index - 1];
    const curr = coords[index];
    const next = coords[index + 1];
    const inX = curr.x - prev.x;
    const inY = curr.y - prev.y;
    const outX = next.x - curr.x;
    const outY = next.y - curr.y;
    const inLen = Math.hypot(inX, inY);
    const outLen = Math.hypot(outX, outY);
    const radius = Math.min(ROUTE_CORNER, inLen / 2, outLen / 2);
    if (radius < 0.5) {
      parts.push(`L ${routeCoord(curr.x)} ${routeCoord(curr.y)}`);
      continue;
    }
    const startX = curr.x - (inX / inLen) * radius;
    const startY = curr.y - (inY / inLen) * radius;
    const endX = curr.x + (outX / outLen) * radius;
    const endY = curr.y + (outY / outLen) * radius;
    parts.push(
      `L ${routeCoord(startX)} ${routeCoord(startY)} Q ${routeCoord(curr.x)} ${routeCoord(curr.y)} ${routeCoord(endX)} ${routeCoord(endY)}`,
    );
  }
  const last = coords[coords.length - 1];
  parts.push(`L ${routeCoord(last.x)} ${routeCoord(last.y)}`);
  return parts.join(" ");
}

function arrowPoints(x: number, tipY: number): string {
  const base = tipY - ROUTE_ARROW;
  return `${x - 5},${base} ${x + 5},${base} ${x},${tipY}`;
}

/** Arrowhead pointing left, with the tip at `tipX`. */
function arrowPointsLeft(tipX: number, y: number): string {
  const base = tipX + ROUTE_ARROW;
  return `${base},${y - 5} ${base},${y + 5} ${tipX},${y}`;
}

type RouteMetrics = {
  width: number;
  height: number;
  /** Same device-pixel width for every segment, including dashes and the junction ring. */
  stroke: number;
  /** Same device-pixel length for every short vertical leg. */
  leg: number;
  snapX: (css: number) => number;
  snapY: (css: number) => number;
};

const EMPTY_ROUTE: RouteMetrics = {
  width: 0,
  height: 0,
  stroke: 2,
  leg: ROUTE_LEG,
  snapX: (value) => value,
  snapY: (value) => value,
};

/**
 * A stroke that is not aligned to the screen grid gets rounded to a different width on
 * each segment. Pick one whole number of device pixels, a bit under 2 CSS pixels, and
 * snap every coordinate so each segment paints that same width.
 */
function useRouteMetrics(ref: RefObject<HTMLElement | null>): RouteMetrics {
  const [metrics, setMetrics] = useState<RouteMetrics>(EMPTY_ROUTE);
  useLayoutEffect(() => {
    const el = ref.current;
    // The route box is committed before this layout effect, so the ref is set.
    /* v8 ignore next -- @preserve */
    if (!el) return;
    let frame = 0;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const deviceStroke = Math.max(2, Math.round(1.5 * dpr));
      const snap = (origin: number, css: number) => {
        const device = (origin + css) * dpr;
        const aligned = deviceStroke % 2 === 0 ? Math.round(device) : Math.floor(device) + 0.5;
        return Math.round(((aligned - origin * dpr) / dpr) * 1000) / 1000;
      };
      setMetrics({
        width: el.clientWidth,
        height: el.clientHeight,
        stroke: deviceStroke / dpr,
        leg: Math.round(ROUTE_LEG * dpr) / dpr,
        snapX: (css) => snap(rect.left, css),
        snapY: (css) => snap(rect.top, css),
      });
    };
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
    };
    measure();
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    window.addEventListener("scroll", schedule, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule, true);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
  return metrics;
}

function RouteStroke({
  points,
  stroke,
  dashed = false,
}: {
  points: string;
  stroke: number;
  dashed?: boolean;
}) {
  return (
    <path
      d={roundedRoutePath(points)}
      fill="none"
      stroke="var(--diagram-line)"
      strokeWidth={stroke}
      strokeLinejoin="round"
      strokeLinecap="butt"
      strokeDasharray={dashed ? "4 3" : undefined}
    />
  );
}

function RouteArrowhead({ x, tipY }: { x: number; tipY: number }) {
  return <polygon points={arrowPoints(x, tipY)} fill="var(--diagram-line)" />;
}

/**
 * One orthogonal route for the active frontend and backend.
 * It leaves the active frontend column, runs down the outer edge beside the contract, and
 * turns back into the active backend. Inactive cards are not connected.
 */
function ActiveStackLines({ fe, be }: { fe: DiagramSide; be: DiagramSide }) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, height, stroke, leg, snapX, snapY } = useRouteMetrics(ref);
  const feX = snapX(columnX(width, fe));
  const beX = snapX(columnX(width, be));
  const railX = snapX(stackRailX(fe, width));
  const top = snapY(0);
  const legY = top + leg;
  const tipY = snapY(height - 4);
  const turnY = tipY - leg;
  const points = `${feX},${top} ${feX},${legY} ${railX},${legY} ${railX},${turnY} ${beX},${turnY} ${beX},${tipY - ROUTE_ARROW}`;

  return (
    <div
      ref={ref}
      className="pointer-events-none absolute inset-x-0 top-0 -bottom-13 z-20 hidden sm:block"
      aria-hidden
    >
      {width > 0 && turnY > legY ? (
        <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
          <RouteStroke points={points} stroke={stroke} />
          <RouteArrowhead x={beX} tipY={tipY} />
        </svg>
      ) : null}
    </div>
  );
}

/**
 * Contract band between the frontend and backend rows.
 * Desktop draws the active route through the band. Phone draws that route on the diagram.
 */
function ActiveStackBand({
  activeFrontend,
  activeBackend,
}: {
  activeFrontend: "next" | "angular";
  activeBackend: ApiBackend;
}) {
  const fe = sideForFrontend(activeFrontend);
  const be = sideForBackend(activeBackend);

  return (
    <div className="relative">
      <ActiveStackLines fe={fe} be={be} />
      {/* Phone top padding matches the 1rem under this card, above Backend Implementations. */}
      <div className="pt-4 pb-4 sm:px-[6%] sm:pt-10">
        <p className={`${HOOD_LANE_LABEL} mb-1.5`}>Shared API Contract</p>
        <OpenApiContractLane />
      </div>
    </div>
  );
}

/**
 * The active backend calls OpenAI while answering. S3 stores the knowledge bundle.
 * Solid line is response generation. Dashed line is the startup load and background refresh.
 * Python's line drops straight into S3, on the column center when the timing label fits beside it.
 */
function KnowledgeRoute({ activeBackend }: { activeBackend: ApiBackend }) {
  const backendOnLeft = sideForBackend(activeBackend) === "left";
  const ref = useRef<HTMLDivElement>(null);
  const { width, stroke, leg, snapX, snapY } = useRouteMetrics(ref);
  const leftX = snapX(columnX(width, "left"));
  const rightCol = columnX(width, "right");
  const rightX = snapX(rightCol);
  const s3X = backendOnLeft ? rightX : snapX(pythonDropX(width, rightCol));
  const top = snapY(0);
  const {
    solid,
    dashed,
    jointY: joint,
    tipY: tip,
  } = knowledgeRoutePoints(leftX, rightX, s3X, top, leg, backendOnLeft);
  const timingX = backendOnLeft ? (leftX + rightX) / 2 : s3X;
  const fitsOnOneLine = backendOnLeft || pythonLabelFitsOnOneLine(width, s3X);

  return (
    <>
      <div className="sr-only">
        <p>↓ OpenAI · response generation</p>
        <p>↓ Amazon S3 · Startup load · Background refresh</p>
      </div>
      <div className="pointer-events-none relative hidden h-[calc(1.625rem+4px)] sm:block">
        <div ref={ref} className="absolute inset-x-0 top-0 -bottom-[1.625rem] z-20" aria-hidden>
          {width > 0 && joint > 0 ? (
            <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              <RouteStroke points={solid} stroke={stroke} />
              <RouteStroke points={dashed} stroke={stroke} dashed />
              <circle
                cx={backendOnLeft ? leftX : s3X}
                cy={joint}
                r={4}
                fill="var(--background)"
                stroke="var(--diagram-line)"
                strokeWidth={stroke}
              />
              <RouteArrowhead x={leftX} tipY={tip} />
              <RouteArrowhead x={s3X} tipY={tip} />
            </svg>
          ) : null}
        </div>
        {width > 0 && joint > 0 ? (
          <p
            className={`absolute z-20 m-0 text-[0.65rem] leading-4 whitespace-nowrap text-muted-foreground ${
              backendOnLeft
                ? "-translate-x-1/2 -translate-y-[calc(100%+6px)]"
                : fitsOnOneLine
                  ? "translate-x-[12px] translate-y-[2px]"
                  : "translate-x-[12px] -translate-y-[calc(50%+4px)]"
            }`}
            style={{ left: timingX, top: joint }}
          >
            {fitsOnOneLine ? (
              "Startup load · Background refresh"
            ) : (
              <>
                Startup load · <br />
                Background refresh
              </>
            )}
          </p>
        ) : null}
      </div>
    </>
  );
}

function WhyDetails({ why }: { why: string }) {
  return (
    <details className="group mt-1.5 border-t border-border/60 pt-1.5">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[0.7rem] font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden
          className="inline-block size-0 shrink-0 border-y-[3px] border-l-[5px] border-y-transparent border-l-current transition-transform group-open:rotate-90"
        />
        Why I chose this
      </summary>
      <p className="mt-1.5 text-[0.7rem] leading-5 text-muted-foreground">{why}</p>
    </details>
  );
}

function PhoneRoutes({
  activeFrontend,
  activeBackend,
}: {
  activeFrontend: "next" | "angular";
  activeBackend: ApiBackend;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [routes, setRoutes] = useState<PhoneDiagramRoutes | null>(null);
  const [stroke, setStroke] = useState(2);

  useLayoutEffect(() => {
    const node = ref.current as HTMLDivElement;
    const measure = () => {
      const dpr = window.devicePixelRatio || 1;
      setStroke(Math.max(2, Math.round(1.5 * dpr)) / dpr);
      setRoutes(
        readPhoneRoutes(
          node.parentElement as HTMLElement | null,
          isPhoneDiagram(),
          activeFrontend,
          activeBackend,
        ),
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [activeFrontend, activeBackend]);

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 z-20 sm:hidden" aria-hidden>
      {routes ? (
        <>
          <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
            <RouteStroke points={routes.stack} stroke={stroke} />
            <polygon points={routes.stackArrow} fill="var(--diagram-line)" />
            <RouteStroke points={routes.solid} stroke={stroke} />
            <RouteStroke points={routes.dashed} stroke={stroke} dashed />
            <circle
              cx={routes.junctionX}
              cy={routes.junctionY}
              r={4}
              fill="var(--background)"
              stroke="var(--diagram-line)"
              strokeWidth={stroke}
            />
            <RouteArrowhead x={routes.solidArrowX} tipY={routes.solidArrowTip} />
            <RouteArrowhead x={routes.dashedArrowX} tipY={routes.dashedArrowTip} />
          </svg>
          <p
            className={`absolute z-20 m-0 whitespace-nowrap text-muted-foreground ${
              routes.straightS3
                ? routes.timingOneLine
                  ? "translate-x-[12px] translate-y-[2px] text-[0.65rem] leading-4"
                  : "translate-x-[12px] -translate-y-[calc(50%+4px)] text-left text-[0.65rem] leading-4"
                : "-translate-y-[calc(100%+6px)] text-[0.6rem] leading-4"
            }`}
            style={{ left: routes.timingX, top: routes.timingY }}
          >
            {routes.straightS3 && !routes.timingOneLine ? (
              <>
                Startup load · <br />
                Background refresh
              </>
            ) : (
              "Startup load · Background refresh"
            )}
          </p>
        </>
      ) : null}
    </div>
  );
}

function DiagramCard({
  node,
  title,
  subtitle,
  logo,
  active,
  href,
  repo,
  why,
  switchLabel,
}: {
  node: string;
  title: string;
  subtitle: string;
  logo: DiagramLogo;
  active?: boolean;
  href?: string;
  repo?: GithubRepo;
  why: string;
  switchLabel?: string;
}) {
  const className = `relative flex h-full flex-col rounded-xl border px-2.5 py-2.5 text-left transition-colors ${
    active
      ? "border-[var(--diagram-line)] bg-[color-mix(in_srgb,var(--diagram-line)_8%,transparent)] shadow-[0_0_0_1px_var(--diagram-line)]"
      : "border-border/80 bg-background/40"
  } ${href && !active ? "hood-card-invite" : ""} ${href ? "hover:border-[var(--diagram-line)]/70" : ""}`;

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
    <div className={className} data-diagram-card={node} aria-current={active ? "true" : undefined}>
      {active ? (
        <span className="absolute top-2.5 right-2.5 rounded border border-[var(--diagram-line)]/50 bg-[color-mix(in_srgb,var(--diagram-line)_16%,transparent)] px-1.5 py-0.5 text-[0.6rem] font-medium tracking-wide text-[var(--diagram-line)] uppercase">
          Active
        </span>
      ) : href ? (
        // Painted above the heading link. Ignore hits so Switch still opens that service.
        <span className="pointer-events-none absolute top-2.5 right-2.5 rounded px-1.5 py-0.5 text-[0.6rem] font-medium tracking-wide text-muted-foreground uppercase">
          Switch
        </span>
      ) : null}

      {href ? (
        <a
          href={href}
          className="block rounded-md outline-offset-2 focus-visible:outline focus-visible:outline-brand"
          aria-current={active ? "page" : undefined}
        >
          {heading}
          {/* Keep switch context in the name without overriding visible title/subtitle (WCAG 2.5.3). */}
          <span className="sr-only">{` — ${switchLabel}`}</span>
        </a>
      ) : (
        heading
      )}

      {repo ? (
        // The card is a column flex box, which stretches this link across the row.
        <a
          href={repo.href}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 inline-flex w-fit items-center gap-1 self-start text-[0.65rem] text-muted-foreground underline-offset-2 hover:text-brand hover:underline"
        >
          <GitHubMark className="size-3" />
          <span>{repo.name}</span>
          <ExternalLink className="size-2.5 opacity-70" aria-hidden />
        </a>
      ) : null}

      <WhyDetails why={why} />
    </div>
  );
}

function DiagramLane({
  label,
  region,
  className,
  labelClassName = "mb-1.5",
  gridClassName = "grid gap-2 sm:grid-cols-2",
  children,
}: {
  label: string;
  region: string;
  className?: string;
  labelClassName?: string;
  gridClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className={className} data-region={region}>
      <p className={`${HOOD_LANE_LABEL} ${labelClassName}`}>{label}</p>
      <div className={gridClassName}>{children}</div>
    </div>
  );
}

function ProtocolBadge({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-border/80 px-1.5 py-px text-[0.6rem] font-medium tracking-wide text-muted-foreground uppercase">
      {label}
    </span>
  );
}

function OpenApiContractLane() {
  return (
    <div
      data-region="hood-openapi"
      className="rounded-lg border border-dashed border-border/90 bg-background/95 px-3 py-2.5 shadow-sm"
    >
      <div className="flex flex-col gap-1 text-left">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="inline-flex flex-wrap items-center gap-2.5 text-sm font-semibold text-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Code2 className="size-3.5 text-muted-foreground" aria-hidden strokeWidth={1.75} />
              OpenAPI
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ProtocolBadge label="HTTP" />
              <ProtocolBadge label="SSE" />
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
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
            <span className="hidden h-3.5 w-px bg-border sm:block" aria-hidden />
            <a
              href={API_REFERENCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[0.65rem] text-muted-foreground underline-offset-2 hover:text-brand hover:underline"
            >
              <FileText className="size-3" aria-hidden strokeWidth={1.75} />
              API reference
              <ExternalLink className="size-2.5 opacity-70" aria-hidden />
            </a>
          </div>
        </div>
        <p className="text-[0.7rem] leading-5 text-muted-foreground">
          One API specification for both frontends and backends.
        </p>
        <WhyDetails why="I wanted the freedom to swap out entire implementations without reinventing the API every time. A shared contract keeps the different stacks compatible and gives me something concrete to validate them against." />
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
  const pageSearch = new URL(pageHref).search;
  const audienceId = normalizeAudienceId(new URLSearchParams(pageSearch).get("for"));
  const whoisbenHref = withExperienceParams("https://whoisben.dev", {
    theme,
    audienceId,
    backend: apiBackend,
    frontend: ACTIVE_FRONTEND,
  });
  const embedHref = asAbsolute(embedPath(pageSearch));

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
        <p>
          I built the TalkToBen chat interface in Next.js and Angular and implemented its API in Go
          and Python. The project gave me hands-on experience with languages and frameworks I&apos;d
          used less, along with new tools for testing, deployment, and infrastructure.
        </p>
      ),
    },
    {
      title: "AI-assisted development",
      icon: Sparkles,
      body: (
        <p>
          I direct the implementation in Cursor, which generates and revises the code and tests. I
          used Cursor with the GitHub CLI to open pull requests and set up GitHub Actions workflows,
          and with the AWS CLI to provision and configure the infrastructure. Repository-specific
          skills files guide Cursor on coding conventions, testing expectations, and architectural
          boundaries. I make the design decisions and review the changes.
        </p>
      ),
    },
    {
      title: "Testing and verification",
      icon: ShieldCheck,
      body: (
        <p>
          I use unit and integration tests to check behavior, with coverage gates on both APIs.
          Schemathesis checks both APIs against the shared OpenAPI contract, and Playwright checks
          layout and chat behavior across both frontends. I also run accessibility checks on the
          chat interface.
        </p>
      ),
    },
    {
      title: "Build and deployment automation",
      icon: Workflow,
      body: (
        <p>
          I use Terraform to define long-lived AWS resources and GitHub Actions to run tests, build
          the apps, and deploy each implementation independently. The Next.js frontend and both APIs
          run in containers on AWS ECS Express Mode, while CloudFront serves the Angular frontend as
          a static site. A separate pipeline publishes knowledge updates to S3, so I can update the
          chat&apos;s source material without redeploying the app.
        </p>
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
            I built TalkToBen to make my résumé interactive. You can ask about my work, dig into the
            projects that interest you, and get answers grounded in my experience. I used the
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
              and does not keep a transcript database. A short-lived counter per network address
              limits how often chat and Ask Ben can be called. It is not a transcript. Optional{" "}
              <span className="font-mono text-xs text-foreground/80">?for=</span> audience overlays
              tailor the chat for a company or role by re-ranking approved facts only. If a topic is
              not covered, the assistant says so instead of inventing details, and you can send that
              question to the real Ben.
            </p>
          </div>
        </div>

        <figure className="mt-8 max-w-3xl" aria-label="TalkToBen architecture">
          <figcaption className={`mb-3 ${HOOD_HEADING}`}>Architecture</figcaption>

          <div
            className="relative flex flex-col gap-2 rounded-2xl border border-border/80 bg-muted/20 p-3 pr-7 sm:p-4"
            data-region="hood-diagram"
          >
            <PhoneRoutes activeFrontend={ACTIVE_FRONTEND} activeBackend={apiBackend} />
            <div className="flex flex-col">
              <DiagramLane label="Frontend Implementations" region="hood-lane-frontend">
                <DiagramCard
                  node="next"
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
                  node="angular"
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

              <ActiveStackBand activeFrontend={ACTIVE_FRONTEND} activeBackend={apiBackend} />

              <DiagramLane
                label="Backend Implementations"
                region="hood-lane-backend"
                className="sm:[&>p]:pl-3 sm:[&>.grid]:mt-8"
              >
                <DiagramCard
                  node="go"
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
                  node="python"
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
            </div>

            {/*
              Phone mt-2 plus the diagram gap is the same 1rem.
              mb-8 keeps the timing label on the lane row and the fork just under it.
            */}
            <div className="mt-2 flex flex-col sm:-mt-2">
              <KnowledgeRoute activeBackend={apiBackend} />

              <DiagramLane
                label="AI & Knowledge"
                region="hood-lane-ai"
                labelClassName="mb-8 sm:mb-1.5"
                gridClassName="grid grid-cols-2 gap-2"
              >
                <DiagramCard
                  node="openai"
                  title="OpenAI"
                  subtitle="Response generation"
                  logo="openai"
                  why="The conversational part of my digital twin. It's given approved information about me, not permission to invent a more impressive résumé."
                />
                <DiagramCard
                  node="s3"
                  title="Amazon S3"
                  subtitle="Knowledge bundle storage"
                  logo="aws"
                  why="Private Markdown and profile JSON sync into S3, then load into API memory on a content revision — not fetched per chat turn. Sometimes a few files are all you need."
                />
              </DiagramLane>
            </div>

            <p className="pt-2 text-center text-[0.7rem] text-muted-foreground">
              Hosted on AWS · Independently deployed services
            </p>
          </div>
        </figure>

        <div className="mt-10 max-w-4xl border-t border-border/80 pt-8" data-region="hood-tech">
          <h3 className={HOOD_HEADING}>Technology Overview</h3>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">
              Hover over a label to see how TalkToBen uses it.
            </span>
            <span className="inline [@media(hover:hover)_and_(pointer:fine)]:hidden">
              Tap a label to see how TalkToBen uses it.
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

        <div className="mt-10 max-w-4xl border-t border-border/80 pt-8" data-region="hood-extras">
          <h3 className={HOOD_HEADING}>Extras</h3>
          <div className="mt-4 max-w-3xl space-y-5">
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
              <p className={HOOD_SUBHEADING}>TalkToBen embed</p>
              <p className="mt-1.5 text-sm leading-7 text-muted-foreground">
                The{" "}
                <a
                  href={embedHref}
                  className="font-mono text-xs font-medium text-brand underline-offset-2 hover:underline"
                >
                  /embed
                </a>{" "}
                route provides a standalone chat experience that can be embedded into other sites,
                for example, my resume site,{" "}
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
