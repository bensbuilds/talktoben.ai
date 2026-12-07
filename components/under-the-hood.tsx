"use client";

import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

import type { ApiBackend } from "@/lib/profile";

type UnderTheHoodProps = {
  apiBackend: ApiBackend;
};

type GithubRepo = {
  name: string;
  href: string;
};

type TechGroup = {
  title: string;
  items: string[];
};

type DiagramLogo = "next" | "angular" | "go" | "python" | "openai" | "aws";

const GITHUB_ORG = "https://github.com/bensbuilds";

function githubRepo(name: string): GithubRepo {
  return { name, href: `${GITHUB_ORG}/${name}` };
}

const UI_REPO = githubRepo("talktoben.ai");
const ANGULAR_REPO = githubRepo("talktoben-ui-angular");
const OPENAPI_REPO = githubRepo("talktoben-openapi");
const API_REPOS: Record<ApiBackend, GithubRepo> = {
  go: githubRepo("talktoben-api-go"),
  python: githubRepo("talktoben-api-python"),
};

const TECH_GROUPS: TechGroup[] = [
  {
    title: "Frontend",
    items: ["Next.js", "React 19", "Angular", "TypeScript"],
  },
  {
    title: "Backend & APIs",
    items: ["Go", "Python", "FastAPI", "OpenAPI", "REST", "SSE"],
  },
  {
    title: "AI & Development",
    items: ["OpenAI", "Cursor", "Skills Files", "Prompt Grounding"],
  },
  {
    title: "Cloud & Infrastructure",
    items: [
      "AWS",
      "ECS Express Mode",
      "ECR",
      "S3",
      "Docker",
      "CloudFront",
      "Route 53",
      "ACM",
      "Secrets Manager",
    ],
  },
  {
    title: "Testing & Quality",
    items: [
      "Vitest",
      "Playwright",
      "pytest",
      "Go Testing",
      "Schemathesis",
      "Ruff",
      "ESLint",
      "Biome",
      "Prettier",
    ],
  },
  {
    title: "CI/CD & Tooling",
    items: ["GitHub", "GitHub Actions", "pnpm", "uv"],
  },
];

function RepoLink({ repo }: { repo: GithubRepo }) {
  return (
    <a
      href={repo.href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-brand underline-offset-2 hover:underline"
    >
      {repo.name}
    </a>
  );
}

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
      return (
        <svg viewBox="0 0 24 24" className={box} aria-hidden>
          <path
            fill="#10A37F"
            d="M22.3 10.5a6 6 0 0 0-5.1-8.7 6 6 0 0 0-5.1-2.7 6 6 0 0 0-5.2 2.7A6 6 0 0 0 1.7 10.4a6 6 0 0 0 .8 7.1 6 6 0 0 0 5.1 2.7 6 6 0 0 0 5.2 2.7 6 6 0 0 0 5.1-2.7 6 6 0 0 0 4.4-9.7Z"
          />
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

/** Solid runtime paths: either frontend can call either backend. */
function RuntimeConnector() {
  return (
    <div className="relative px-3 py-0.5" aria-hidden>
      <svg
        viewBox="0 0 100 28"
        className="h-7 w-full text-muted-foreground/70"
        preserveAspectRatio="none"
      >
        <path d="M25 1 V11" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <path d="M75 1 V11" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <path d="M25 11 H75" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <path d="M25 11 V27" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <path d="M75 11 V27" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <path
          d="M25 1 C40 14, 60 14, 75 27"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.45"
        />
        <path
          d="M75 1 C60 14, 40 14, 25 27"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          opacity="0.45"
        />
        <path d="M22.5 23.5 l2.5 4 2.5-4" fill="none" stroke="currentColor" strokeWidth="1.25" />
        <path d="M72.5 23.5 l2.5 4 2.5-4" fill="none" stroke="currentColor" strokeWidth="1.25" />
      </svg>
      <span className="absolute top-[9px] left-1/2 -translate-x-1/2 rounded-md border border-border/80 bg-background px-2 py-0.5 text-[0.6rem] font-medium tracking-wide text-muted-foreground uppercase">
        REST · SSE
      </span>
    </div>
  );
}

function SimpleConnector() {
  return (
    <div className="flex justify-center py-0.5 text-muted-foreground/70" aria-hidden>
      <svg viewBox="0 0 20 16" className="h-4 w-5">
        <path d="M10 1 v9" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6.5 8.5 l3.5 5 3.5-5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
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
        <span className="absolute top-1.5 right-1.5 rounded bg-brand/15 px-1.5 py-0.5 text-[0.6rem] font-medium tracking-wide text-brand uppercase">
          Active
        </span>
      ) : null}

      {href ? (
        <a
          href={href}
          className="block rounded-md outline-offset-2 focus-visible:outline focus-visible:outline-brand"
          aria-current={active ? "page" : undefined}
          aria-label={switchLabel ?? `Open ${title}`}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {heading}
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

function DiagramLane({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      {label ? (
        <p className="text-[0.65rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">
          {label}
        </p>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2">{children}</div>
    </div>
  );
}

/** Architecture overview rendered below the full-page chat (omitted in `/embed`). */
export function UnderTheHood({ apiBackend }: UnderTheHoodProps) {
  const pythonBackend = apiBackend === "python";
  const twinBackend: ApiBackend = pythonBackend ? "go" : "python";
  const twinLabel = pythonBackend ? "Go twin" : "Python FastAPI twin";
  const angularHref = pythonBackend
    ? "https://angular.talktoben.ai/?backend=python"
    : "https://angular.talktoben.ai/";
  const goBackendHref = "/#under-the-hood";
  const pythonBackendHref = "/?backend=python#under-the-hood";
  const devtoolsHref = pythonBackend ? "/?backend=python&devtools=1" : "/?devtools=1";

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

        <div className="max-w-3xl space-y-3 text-sm leading-7 text-muted-foreground sm:text-base">
          <p className="text-base font-medium text-foreground sm:text-lg">
            A talking résumé that got a little out of hand.
          </p>
          <p>
            I originally wanted to build an AI version of myself. Somewhere along the way, it became
            a personal playground for exploring new technologies, experimenting with architecture,
            and figuring out how AI fits into modern software engineering.
          </p>
          <p>
            Why build another throwaway demo application every time I want to learn a new framework
            when I can keep evolving this one?
          </p>
        </div>

        <figure className="mt-8 max-w-3xl" aria-label="TalkToBen architecture">
          <figcaption className="mb-3 text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Architecture
          </figcaption>

          <div className="mb-4 max-w-2xl space-y-2">
            <p className="text-base font-medium text-foreground sm:text-lg">
              Same Ben. Different stacks.
            </p>
            <p className="text-sm leading-7 text-muted-foreground sm:text-[0.95rem]">
              One application, multiple implementations, and an excuse to keep learning new
              technologies. Here&apos;s what&apos;s powering the conversation you&apos;re having
              right now.
            </p>
          </div>

          <div className="space-y-2 rounded-2xl border border-border/80 bg-muted/20 p-3 sm:p-4">
            <DiagramLane label="Frontend Implementations">
              <DiagramCard
                title="Next.js"
                subtitle="React · TypeScript"
                logo="next"
                active
                href="/#under-the-hood"
                repo={UI_REPO}
                switchLabel="Stay on Next.js frontend"
                why="My first serious dive into modern React. What better way to learn than to build an AI version of myself?"
              />
              <DiagramCard
                title="Angular"
                subtitle="TypeScript"
                logo="angular"
                href={angularHref}
                external
                repo={ANGULAR_REPO}
                switchLabel="Open Angular frontend"
                why="I wanted to see how a different frontend framework approaches the same problems. Same product, different perspective."
              />
            </DiagramLane>

            <div className="rounded-lg border border-dashed border-brand/40 bg-brand/5 px-3 py-2 text-center">
              <p className="text-xs font-medium text-brand">Shared OpenAPI Contract</p>
              <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                One specification. Four implementations.
              </p>
              <a
                href={OPENAPI_REPO.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-[0.65rem] text-muted-foreground underline-offset-2 hover:text-brand hover:underline"
              >
                <GitHubMark className="size-3" />
                {OPENAPI_REPO.name}
                <ExternalLink className="size-2.5 opacity-70" aria-hidden />
              </a>
              <details className="mt-1.5 text-left sm:mx-auto sm:max-w-md">
                <summary className="cursor-pointer text-center text-[0.7rem] font-medium text-muted-foreground hover:text-foreground">
                  Why I chose this
                </summary>
                <p className="mt-1.5 text-[0.7rem] leading-5 text-muted-foreground">
                  Different languages shouldn&apos;t mean different contracts. This keeps everyone
                  speaking the same language, figuratively speaking.
                </p>
              </details>
            </div>

            <RuntimeConnector />

            <DiagramLane label="Backend Implementations">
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

            <SimpleConnector />

            <DiagramLane label="AI & Knowledge">
              <DiagramCard
                title="OpenAI"
                subtitle="Response generation"
                logo="openai"
                why="The conversational part of my digital twin. It's given approved information about me, not permission to invent a more impressive résumé."
              />
              <DiagramCard
                title="Amazon S3"
                subtitle="Private Markdown · JSON"
                logo="aws"
                why="Sometimes a few Markdown and JSON files are all you need. Not everything needs a database."
              />
            </DiagramLane>

            <p className="pt-1 text-center text-[0.7rem] text-muted-foreground">
              Hosted on AWS · Independently deployed services
            </p>
          </div>

          <p className="mt-3 max-w-2xl text-[0.7rem] leading-5 text-muted-foreground">
            Conceptual architecture — OpenAPI defines the contract, rather than acting as a runtime
            service.
          </p>
        </figure>

        <div className="mt-10 max-w-4xl border-t border-border/80 pt-8">
          <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
            Technology Overview
          </h3>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-muted-foreground sm:text-[0.95rem]">
            Here&apos;s everything that goes into making my digital twin tick. Is it a lot of
            technology for a talking résumé? Probably. Is that part of the fun? Absolutely.
          </p>
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {TECH_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="text-sm font-medium text-foreground">{group.title}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={group.title}>
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="rounded-md border border-border/80 bg-background/50 px-2 py-0.5 text-xs text-muted-foreground"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 max-w-3xl border-t border-border/80 pt-8">
          <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
            How I Build
          </h3>
          <p className="mt-2 text-sm leading-7 text-muted-foreground sm:text-[0.95rem]">
            The technology is only half the story. Here&apos;s how I put it all together.
          </p>
          <dl className="mt-5 space-y-5">
            <div>
              <dt className="text-sm font-medium text-foreground">Learning by building</dt>
              <dd className="mt-1 text-sm leading-7 text-muted-foreground">
                One real application, multiple implementations. A playground for exploring new
                languages and frameworks.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-foreground">AI-assisted development</dt>
              <dd className="mt-1 text-sm leading-7 text-muted-foreground">
                Cursor is my coding partner. Skills files keep its guidance consistent across
                repositories. A hidden developer panel can switch backends, set audience overlays,
                and probe API routes — open it with{" "}
                <span className="font-mono text-xs text-foreground/80">Ctrl+Alt+D</span>, or{" "}
                <a
                  href={devtoolsHref}
                  className="font-medium text-brand underline-offset-2 hover:underline"
                >
                  open the developer tools
                </a>{" "}
                once via <span className="font-mono text-xs text-foreground/80">?devtools=1</span>.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-foreground">Trust, but verify</dt>
              <dd className="mt-1 text-sm leading-7 text-muted-foreground">
                Automated tests and contract validation keep the different implementations aligned.
                AI can write code. Tests keep it honest. A chat-only{" "}
                <span className="font-mono text-xs text-foreground/80">/embed</span> route lets
                other sites (like whoisben.dev) host the same assistant in an iframe.
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-foreground">Automate the boring stuff</dt>
              <dd className="mt-1 text-sm leading-7 text-muted-foreground">
                GitHub Actions handles CI/CD, testing, builds, and deployments. Even my digital twin
                has a deployment pipeline — Next.js and both APIs on ECS Express Mode, Angular as a
                static CloudFront build, and knowledge publishing on its own track.
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-10 max-w-3xl border-t border-border/80 pt-8">
          <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
            Explore the Source
          </h3>
          <p className="mt-2 text-sm leading-7 text-muted-foreground sm:text-[0.95rem]">
            The public code is available on{" "}
            <a
              href={GITHUB_ORG}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand underline-offset-2 hover:underline"
            >
              GitHub
            </a>
            . Compare implementations, explore the architecture, or find out how many times
            I&apos;ve changed my mind.
          </p>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            Public code for this host: <RepoLink repo={UI_REPO} />,{" "}
            <RepoLink repo={API_REPOS[apiBackend]} />, and <RepoLink repo={OPENAPI_REPO} />. The{" "}
            {twinLabel} lives in <RepoLink repo={API_REPOS[twinBackend]} />. The Angular frontend is{" "}
            <RepoLink repo={ANGULAR_REPO} />.
          </p>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            This project isn&apos;t really meant to be finished. It&apos;s meant to keep evolving as
            I do.
          </p>
          <p className="mt-3 font-medium text-foreground">
            Always building. Always learning. Occasionally overengineering.
          </p>
        </div>
      </div>
    </section>
  );
}
