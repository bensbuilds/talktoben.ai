import type { ApiBackend } from "@/lib/profile";

type UnderTheHoodProps = {
  apiBackend: ApiBackend;
};

type GithubRepo = {
  name: string;
  href: string;
};

const GITHUB_ORG = "https://github.com/bensbuilds";

function githubRepo(name: string): GithubRepo {
  return { name, href: `${GITHUB_ORG}/${name}` };
}

const UI_REPO = githubRepo("talktoben.ai");
const ANGULAR_UI_REPO = githubRepo("talktoben-ui-angular");
const OPENAPI_REPO = githubRepo("talktoben-openapi");
const API_REPOS: Record<ApiBackend, GithubRepo> = {
  go: githubRepo("talktoben-api-go"),
  python: githubRepo("talktoben-api-python"),
};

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

/** Architecture overview rendered below the full-page chat (omitted in `/embed`). */
export function UnderTheHood({ apiBackend }: UnderTheHoodProps) {
  const pythonBackend = apiBackend === "python";
  const apiLabel = pythonBackend ? "Python API" : "Go API";
  const apiLanguage = pythonBackend ? "Python (FastAPI)" : "Go";
  const twinBackend: ApiBackend = pythonBackend ? "go" : "python";
  const twinLabel = pythonBackend ? "Go twin" : "Python FastAPI twin";

  return (
    <section
      id="under-the-hood"
      data-region="under-the-hood"
      className="scroll-mt-16 border-t border-border/80"
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Under the Hood
          </h2>
          <p className="text-sm text-muted-foreground">
            Live backend:{" "}
            <span className="font-medium text-foreground">
              {pythonBackend ? "Python (FastAPI)" : "Go"}
            </span>
          </p>
        </div>
        <div className="max-w-3xl space-y-3 text-sm leading-7 text-muted-foreground sm:text-base">
          <p>
            TalkToBen is a full-stack AI chat built with Next.js, TypeScript, and {apiLanguage}{" "}
            (with a {twinLabel} behind the same OpenAPI contract). An Angular + TypeScript twin
            serves the same visitor experience at{" "}
            <a
              href="https://angular.talktoben.ai"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand underline-offset-2 hover:underline"
            >
              angular.talktoben.ai
            </a>
            . It streams answers about Ben’s experience from a private curated knowledge store — not
            a live conversation with Ben himself.
          </p>
          <p>
            The UI and API deploy independently on Amazon ECS Express Mode. The browser keeps the
            session transcript and posts each turn straight to the API; replies stream back over
            Server-Sent Events (SSE). Approved Markdown and profile JSON load from S3 into the API’s
            memory and reload when the content sync publishes a new revision, so edits go live
            without a redeploy. Each turn builds the system prompt from those notes (prompt
            grounding, not RAG). A chat-only{" "}
            <span className="font-mono text-xs text-foreground/80">/embed</span> route lets other
            sites (like whoisben.dev) host the same assistant in an iframe.
          </p>
        </div>

        <figure className="mt-8 max-w-4xl" aria-label="TalkToBen architecture">
          <figcaption className="mb-3 text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Architecture
          </figcaption>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-0">
            <div className="flex min-w-0 flex-1 flex-col justify-center border border-border/80 px-4 py-3">
              <p className="text-sm font-medium text-foreground">Next.js + React</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Full page · /embed · mobile section menu
              </p>
            </div>
            <div
              className="flex items-center justify-center px-2 text-xs text-muted-foreground sm:w-16 sm:flex-col sm:px-0"
              aria-hidden
            >
              <span className="hidden sm:block">HTTP</span>
              <span className="hidden sm:block">SSE</span>
              <span className="sm:hidden">↓ HTTP / SSE</span>
              <span className="hidden text-lg leading-none sm:mt-1 sm:block">→</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center border border-border/80 px-4 py-3">
              <p className="text-sm font-medium text-foreground">{apiLabel}</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                OpenAPI · orchestration · keys stay server-side
              </p>
            </div>
            <div
              className="flex items-center justify-center px-2 text-xs text-muted-foreground sm:w-12 sm:flex-col sm:px-0"
              aria-hidden
            >
              <span className="sm:hidden">↓</span>
              <span className="hidden text-lg leading-none sm:block">→</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center border border-border/80 px-4 py-3">
              <p className="text-sm font-medium text-foreground">OpenAI</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Response generation in streamed chunks
              </p>
            </div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <div className="hidden sm:block" aria-hidden />
            <div className="hidden sm:block" aria-hidden />
            <div className="border border-border/80 px-4 py-3">
              <p className="text-sm font-medium text-foreground">Private knowledge (S3)</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Profile JSON + Markdown (+ optional audience overlays). Synced from a private repo;
                loaded by the API into the system prompt — not RAG.
              </p>
            </div>
          </div>
        </figure>

        <dl className="mt-8 grid max-w-4xl gap-5 sm:grid-cols-2">
          <div className="border-t border-border/80 pt-4">
            <dt className="text-sm font-medium text-foreground">Frontend</dt>
            <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
              Next.js App Router and React 19 (this host). Server Components load the public
              profile; Client Components own chat, streaming, and the mobile section menu.{" "}
              <span className="font-mono text-xs text-foreground/80">/embed</span> is the same chat
              without site chrome, locked down with{" "}
              <span className="font-mono text-xs text-foreground/80">frame-ancestors</span>. An
              Angular twin at{" "}
              <a
                href="https://angular.talktoben.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand underline-offset-2 hover:underline"
              >
                angular.talktoben.ai
              </a>{" "}
              matches the same visitor chat against the same APIs.
            </dd>
          </div>
          <div className="border-t border-border/80 pt-4">
            <dt className="text-sm font-medium text-foreground">API</dt>
            <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
              {pythonBackend ? (
                <>
                  A Python FastAPI service on ECS Express Mode exposes{" "}
                  <span className="font-mono text-xs text-foreground/80">GET /api/profile</span>,{" "}
                  <span className="font-mono text-xs text-foreground/80">POST /api/chat</span>, and{" "}
                  <span className="font-mono text-xs text-foreground/80">POST /api/ask-ben</span>{" "}
                  from a shared OpenAPI spec (Go twin for parity). This page calls that FastAPI
                  backend. Credentials never reach the browser.
                </>
              ) : (
                <>
                  A Go service on ECS Express Mode exposes{" "}
                  <span className="font-mono text-xs text-foreground/80">GET /api/profile</span>,{" "}
                  <span className="font-mono text-xs text-foreground/80">POST /api/chat</span>, and{" "}
                  <span className="font-mono text-xs text-foreground/80">POST /api/ask-ben</span>{" "}
                  from a shared OpenAPI spec (Python FastAPI twin for parity). Credentials never
                  reach the browser.
                </>
              )}
            </dd>
          </div>
          <div className="border-t border-border/80 pt-4">
            <dt className="text-sm font-medium text-foreground">Streaming</dt>
            <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
              The browser talks to the API directly over SSE — no Next.js chat proxy. Visitors can
              cancel an in-flight request. The full transcript stays in the browser. The API appends
              the latest question from each turn to a JSONL log and does not keep a transcript
              database.
            </dd>
          </div>
          <div className="border-t border-border/80 pt-4">
            <dt className="text-sm font-medium text-foreground">Knowledge</dt>
            <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
              Private Markdown and profile JSON sync to S3 on merge, and the APIs pick up new
              revisions within about a minute. Optional{" "}
              <span className="font-mono text-xs text-foreground/80">?for=</span> audience overlays
              re-rank approved facts only. If a topic is not covered, the assistant says so instead
              of inventing details, and the visitor can send that question to the real Ben.
            </dd>
          </div>
          <div className="border-t border-border/80 pt-4 sm:col-span-2">
            <dt className="text-sm font-medium text-foreground">Source</dt>
            <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
              Public code for this host: <RepoLink repo={UI_REPO} />,{" "}
              <RepoLink repo={API_REPOS[apiBackend]} />, and <RepoLink repo={OPENAPI_REPO} />. The
              Angular twin lives in <RepoLink repo={ANGULAR_UI_REPO} />. The {twinLabel} lives in{" "}
              <RepoLink repo={API_REPOS[twinBackend]} />.
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
