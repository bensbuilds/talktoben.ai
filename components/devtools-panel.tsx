"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DEVTOOLS_PROBES,
  DEVTOOLS_QUERY_PARAM,
  UI_FRONTEND_DETAILS,
  UI_FRONTEND_LABELS,
  assignLocation,
  curlForProbe,
  devtoolsProbeId,
  devtoolsProbeRequest,
  devtoolsQueryOpens,
  devtoolsSnapshot,
  hrefForAudience,
  hrefForBackend,
  hrefForFrontend,
  hrefWithUpdates,
  isAbortError,
  isDevtoolsShortcut,
  readDevtoolsOpen,
  runDevtoolsProbe,
  writeDevtoolsOpen,
  type DevtoolsProbeId,
  type DevtoolsProbeResult,
  type DevtoolsSnapshot,
  type UiFrontend,
} from "@/lib/devtools";
import type { ApiBackend } from "@/lib/profile";

const AUDIENCE_ERROR =
  "Use a slug that starts with a letter and contains only letters, digits, and hyphens.";

function navigate(url: string) {
  assignLocation(url, (next) => {
    window.location.assign(next);
  });
}

const REPOS = {
  ui: "https://github.com/bensbuilds/talktoben.ai",
  angular: "https://github.com/bensbuilds/talktoben-ui-angular",
  openapi: "https://github.com/bensbuilds/talktoben-openapi",
  go: "https://github.com/bensbuilds/talktoben-api-go",
  python: "https://github.com/bensbuilds/talktoben-api-python",
} as const;

type ProbeRun = {
  result: DevtoolsProbeResult;
  curl: string;
};

const devtoolsListeners = new Set<() => void>();

function emitDevtools() {
  for (const listener of devtoolsListeners) {
    listener();
  }
}

function devtoolsOpenNow(): boolean {
  return devtoolsQueryOpens(window.location.search) || readDevtoolsOpen(window.sessionStorage);
}

function setDevtoolsOpen(open: boolean) {
  // A backend switch reloads the page; sessionStorage keeps the panel up in this tab.
  writeDevtoolsOpen(window.sessionStorage, open);
  emitDevtools();
}

/** Open the hidden developer panel without navigating or reloading. */
export function openDevtoolsPanel() {
  setDevtoolsOpen(true);
}

function subscribeDevtools(onChange: () => void): () => void {
  devtoolsListeners.add(onChange);
  if (devtoolsQueryOpens(window.location.search)) {
    // Drop the flag so a copied URL does not keep revealing the panel.
    writeDevtoolsOpen(window.sessionStorage, true);
    window.history.replaceState(
      null,
      "",
      hrefWithUpdates(window.location.href, { [DEVTOOLS_QUERY_PARAM]: null }),
    );
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!isDevtoolsShortcut(event)) {
      return;
    }
    event.preventDefault();
    setDevtoolsOpen(!devtoolsOpenNow());
  }

  window.addEventListener("keydown", onKeyDown);
  return () => {
    devtoolsListeners.delete(onChange);
    window.removeEventListener("keydown", onKeyDown);
  };
}

function devtoolsClosed(): boolean {
  return false;
}

/**
 * Hidden developer panel for switching the UI twin, API language, audience, and trying API calls.
 * Open with Ctrl+Alt+D, `openDevtoolsPanel()`, or once via `?devtools=1` (then stripped from the URL).
 */
export function DevtoolsPanel() {
  const open = useSyncExternalStore(subscribeDevtools, devtoolsOpenNow, devtoolsClosed);

  if (!open) {
    return null;
  }

  return <DevtoolsSheet onClose={() => setDevtoolsOpen(false)} />;
}

function DevtoolsSheet({ onClose }: { onClose: () => void }) {
  const snapshot = devtoolsSnapshot(
    window.location.hostname,
    window.location.search,
    window.location.href,
  );

  useEffect(() => {
    document.getElementById("devtools-close")?.focus();
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <aside
      aria-label="Developer tools"
      data-region="devtools-panel"
      className="fixed inset-0 z-[80] flex flex-col bg-popover text-popover-foreground shadow-2xl sm:inset-y-0 sm:left-auto sm:w-full sm:max-w-md sm:border-l sm:border-border"
    >
      <header
        data-region="devtools-header"
        className="flex items-start justify-between gap-3 border-b border-border px-4 py-3"
      >
        <div>
          <h2 className="text-sm font-semibold">Developer tools</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Hidden on the page. Ctrl+Alt+D toggles it. This tab keeps it open across a reload.
          </p>
        </div>
        <Button
          id="devtools-close"
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Close developer tools"
          onClick={onClose}
        >
          <X />
        </Button>
      </header>
      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 py-4">
        <StackSection snapshot={snapshot} />
        <AudienceSection snapshot={snapshot} />
        <ProbeSection snapshot={snapshot} />
        <SourceSection backend={snapshot.apiBackend} uiFrontend={snapshot.uiFrontend} />
      </div>
    </aside>
  );
}

function StackOption({
  label,
  detail,
  active,
  disabled,
  ariaLabel,
  onClick,
}: {
  label: string;
  detail: string;
  active: boolean;
  disabled?: boolean;
  ariaLabel: string;
  onClick: () => void;
}) {
  const stateClass = active
    ? "border-brand/50 bg-brand/5 ring-1 ring-brand/30"
    : "border-border bg-background hover:border-brand/40 hover:bg-brand/5";
  const disabledClass = disabled
    ? "cursor-not-allowed opacity-50 hover:border-border hover:bg-background"
    : "";

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`relative flex min-w-0 flex-1 flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-colors ${stateClass} ${disabledClass}`}
    >
      <span
        className={`absolute top-1.5 right-1.5 rounded px-1.5 py-0.5 text-[0.6rem] font-medium tracking-wide uppercase ${
          active ? "bg-brand/15 text-brand" : "text-muted-foreground"
        }`}
      >
        {active ? "Active" : "Switch"}
      </span>
      <span className="pr-14 text-sm font-semibold tracking-tight text-foreground">{label}</span>
      <span className="mt-0.5 text-xs leading-4 text-muted-foreground">{detail}</span>
    </button>
  );
}

function StackSection({ snapshot }: { snapshot: DevtoolsSnapshot }) {
  function selectFrontend(frontend: UiFrontend) {
    if (frontend === snapshot.uiFrontend) {
      return;
    }
    navigate(hrefForFrontend(window.location.href, frontend));
  }

  function selectBackend(backend: ApiBackend) {
    if (backend === "python" && !snapshot.pythonConfigured) {
      return;
    }
    const next = hrefForBackend(window.location.href, backend);
    if (next === hrefWithUpdates(window.location.href, {})) {
      return;
    }
    navigate(next);
  }

  return (
    <section aria-labelledby="devtools-stack" data-region="devtools-stack">
      <h3
        id="devtools-stack"
        className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase"
      >
        Stack
      </h3>
      <div className="mt-3 space-y-4 text-sm">
        <div>
          <p className="text-muted-foreground">Frontend</p>
          <div className="mt-1.5 flex gap-2">
            <StackOption
              label={UI_FRONTEND_LABELS.next}
              detail={UI_FRONTEND_DETAILS.next}
              active={snapshot.uiFrontend === "next"}
              ariaLabel={
                snapshot.uiFrontend === "next"
                  ? "Stay on Next.js frontend"
                  : "Switch to Next.js frontend"
              }
              onClick={() => selectFrontend("next")}
            />
            <StackOption
              label={UI_FRONTEND_LABELS.angular}
              detail={UI_FRONTEND_DETAILS.angular}
              active={snapshot.uiFrontend === "angular"}
              ariaLabel={
                snapshot.uiFrontend === "angular"
                  ? "Stay on Angular frontend"
                  : "Switch to Angular frontend"
              }
              onClick={() => selectFrontend("angular")}
            />
          </div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Opens {snapshot.twinFrontendOrigin}, keeping this path and API choice.
          </p>
        </div>
        <div>
          <p className="text-muted-foreground">Backend</p>
          <div className="mt-1.5 flex gap-2">
            <StackOption
              label="Go"
              detail="HTTP API"
              active={snapshot.apiBackend === "go"}
              ariaLabel={
                snapshot.apiBackend === "go" ? "Stay on Go backend" : "Switch to Go backend"
              }
              onClick={() => selectBackend("go")}
            />
            <StackOption
              label="Python"
              detail="FastAPI"
              active={snapshot.apiBackend === "python"}
              disabled={!snapshot.pythonConfigured}
              ariaLabel={
                snapshot.apiBackend === "python"
                  ? "Stay on Python backend"
                  : "Switch to Python backend"
              }
              onClick={() => selectBackend("python")}
            />
          </div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            {snapshot.pythonConfigured
              ? `Reloads this page and calls ${snapshot.pythonApiBase}.`
              : "This build has no Python API URL. Set NEXT_PUBLIC_PYTHON_API_BASE_URL and rebuild to enable it."}
          </p>
        </div>
        <p className="font-mono text-xs break-all">
          {snapshot.host || "unknown host"}
          {" · "}
          {snapshot.apiBase}
        </p>
      </div>
    </section>
  );
}

function AudienceSection({ snapshot }: { snapshot: DevtoolsSnapshot }) {
  const [draft, setDraft] = useState(snapshot.audienceId);
  const [error, setError] = useState<string | null>(null);

  function applyAudience(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = hrefForAudience(window.location.href, draft);
    if (next === null) {
      setError(AUDIENCE_ERROR);
      return;
    }
    setError(null);
    if (next === hrefWithUpdates(window.location.href, {})) {
      return;
    }
    navigate(next);
  }

  function clearAudience() {
    setDraft("");
    setError(null);
    const next = hrefForAudience(window.location.href, "");
    if (next === null || next === hrefWithUpdates(window.location.href, {})) {
      return;
    }
    navigate(next);
  }

  return (
    <section aria-labelledby="devtools-audience" data-region="devtools-audience">
      <h3
        id="devtools-audience"
        className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase"
      >
        Audience
      </h3>
      <form className="mt-3 space-y-2" onSubmit={applyAudience}>
        <label htmlFor="devtools-audience-id" className="text-sm text-muted-foreground">
          Audience id
        </label>
        <input
          id="devtools-audience-id"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setError(null);
          }}
          autoComplete="off"
          spellCheck={false}
          maxLength={64}
          placeholder="example"
          className="h-8 w-full rounded-lg border border-border bg-background px-2 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          {snapshot.audienceId
            ? `On this page: ${snapshot.audienceId}`
            : "No audience overlay on this page."}
        </p>
        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <Button type="submit" size="sm">
            Apply
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={clearAudience}>
            Clear
          </Button>
        </div>
      </form>
    </section>
  );
}

function ProbeSection({ snapshot }: { snapshot: DevtoolsSnapshot }) {
  const [probeId, setProbeId] = useState<DevtoolsProbeId>("health");
  const [chatMessage, setChatMessage] = useState("What is your current tech stack?");
  const [askQuestion, setAskQuestion] = useState("");
  const [askReply, setAskReply] = useState("");
  const [pending, setPending] = useState(false);
  const [run, setRun] = useState<ProbeRun | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const spec = DEVTOOLS_PROBES.find((probe) => probe.id === probeId) ?? DEVTOOLS_PROBES[0];
  const request = snapshot.apiBaseReady
    ? devtoolsProbeRequest({
        id: probeId,
        apiBase: snapshot.apiBase,
        audienceId: snapshot.audienceId,
        chatMessage,
        askQuestion,
        askReply,
      })
    : null;

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function runProbe() {
    if (!request || pending) {
      return;
    }
    if (
      request.id === "ask-ben" &&
      !window.confirm("This emails the question and reply to Ben. Send them?")
    ) {
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const curl = curlForProbe(request);
    setPending(true);
    setNotice(null);
    try {
      const result = await runDevtoolsProbe(request, fetch, { signal: controller.signal });
      if (!controller.signal.aborted) {
        setRun({ result, curl });
      }
    } catch (error) {
      if (!isAbortError(error) && !controller.signal.aborted) {
        setRun({
          curl,
          result: {
            ok: false,
            status: 0,
            elapsedMs: 0,
            method: request.method,
            url: request.url,
            contentType: "",
            body: error instanceof Error ? error.message : "The request failed.",
            truncated: false,
          },
        });
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setPending(false);
      }
    }
  }

  async function copyCurl() {
    if (!run) {
      return;
    }
    try {
      await navigator.clipboard.writeText(run.curl);
      setNotice("Copied curl.");
    } catch {
      setNotice("Could not copy. Select the command from the response and copy it manually.");
    }
  }

  return (
    <section aria-labelledby="devtools-api" data-region="devtools-api">
      <h3
        id="devtools-api"
        className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase"
      >
        API
      </h3>
      <div className="mt-3 space-y-3">
        <div className="space-y-1">
          <label htmlFor="devtools-probe" className="text-sm text-muted-foreground">
            Call
          </label>
          <select
            id="devtools-probe"
            value={probeId}
            onChange={(event) => {
              const next = devtoolsProbeId(event.target.value);
              if (next) {
                setProbeId(next);
              }
            }}
            className="h-8 w-full rounded-lg border border-border bg-background px-2 text-sm"
          >
            {DEVTOOLS_PROBES.map((probe) => (
              <option key={probe.id} value={probe.id}>
                {probe.label}
              </option>
            ))}
          </select>
          <p className="text-xs leading-5 text-muted-foreground">{spec.detail}</p>
        </div>

        {probeId === "chat" ? (
          <div className="space-y-1">
            <label htmlFor="devtools-chat-message" className="text-sm text-muted-foreground">
              Message
            </label>
            <textarea
              id="devtools-chat-message"
              value={chatMessage}
              onChange={(event) => setChatMessage(event.target.value)}
              maxLength={4000}
              rows={3}
              className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
            />
          </div>
        ) : null}

        {probeId === "ask-ben" ? (
          <div className="space-y-2">
            <div className="space-y-1">
              <label htmlFor="devtools-ask-question" className="text-sm text-muted-foreground">
                Question
              </label>
              <textarea
                id="devtools-ask-question"
                value={askQuestion}
                onChange={(event) => setAskQuestion(event.target.value)}
                maxLength={4000}
                rows={2}
                className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="devtools-ask-reply" className="text-sm text-muted-foreground">
                Reply
              </label>
              <textarea
                id="devtools-ask-reply"
                value={askReply}
                onChange={(event) => setAskReply(event.target.value)}
                maxLength={4000}
                rows={2}
                className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
              />
            </div>
          </div>
        ) : null}

        <Button
          type="button"
          size="sm"
          disabled={!request || pending}
          onClick={() => {
            void runProbe();
          }}
        >
          {pending ? "Running…" : "Run"}
        </Button>

        {run ? (
          <div role="region" aria-label="API response" className="space-y-2">
            <p className="text-xs text-muted-foreground">{probeSummary(run.result)}</p>
            <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-background p-2 font-mono text-xs whitespace-pre-wrap break-words">
              {run.result.body}
            </pre>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                void copyCurl();
              }}
            >
              Copy curl
            </Button>
            {notice ? <p className="text-xs text-muted-foreground">{notice}</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function SourceSection({ backend, uiFrontend }: { backend: ApiBackend; uiFrontend: UiFrontend }) {
  const apiRepo = backend === "python" ? REPOS.python : REPOS.go;
  const apiName = backend === "python" ? "talktoben-api-python" : "talktoben-api-go";
  const uiHref = uiFrontend === "angular" ? REPOS.angular : REPOS.ui;
  const uiName = uiFrontend === "angular" ? "talktoben-ui-angular" : "talktoben.ai";
  return (
    <section aria-labelledby="devtools-source" data-region="devtools-source">
      <h3
        id="devtools-source"
        className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase"
      >
        Source
      </h3>
      <p className="mt-3 text-sm leading-6">
        <RepoLink href={uiHref}>{uiName}</RepoLink>
        {" · "}
        <RepoLink href={apiRepo}>{apiName}</RepoLink>
        {" · "}
        <RepoLink href={REPOS.openapi}>talktoben-openapi</RepoLink>
      </p>
    </section>
  );
}

function RepoLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-brand underline-offset-2 hover:underline"
    >
      {children}
    </a>
  );
}

function probeSummary(result: DevtoolsProbeResult): string {
  const status = result.status === 0 ? "failed" : String(result.status);
  const type = result.contentType ? ` · ${result.contentType}` : "";
  return `${result.method} ${status}${type} · ${result.elapsedMs} ms`;
}
