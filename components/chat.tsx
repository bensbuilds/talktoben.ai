"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import {
  ArrowUp,
  Bot,
  Briefcase,
  ChevronDown,
  Code2,
  ListTree,
  Mail,
  Target,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { ProfileSidebar } from "@/components/profile-sidebar";
import { SiteHeader } from "@/components/site-header";
import {
  ChatRequestError,
  publicChatError,
  streamChat,
  submitAskBen,
  type ChatMessage,
} from "@/lib/chat";
import {
  moreStarters,
  embedOpeningMessage,
  openingMessageFallback,
  startersFallback,
  type ApiBackend,
  type Profile,
} from "@/lib/profile";

type AskBenStatus = "idle" | "sending" | "sent" | "error";

type ChatProps = {
  profile: Profile;
  profileAvailable: boolean;
  profileError?: string;
  /** Known audience overlay id from ?for= — sent with each chat turn. */
  audienceId?: string;
  /** `embed` = chat-only chrome for iframe / widget hosts. */
  mode?: "page" | "embed";
  /** Language backend serving this host (drives Under the Hood copy). */
  apiBackend?: ApiBackend;
};

type Turn = ChatMessage & {
  id: string;
  pending?: boolean;
  at: string;
  /** Display-only greeting — not sent to POST /api/chat. */
  localOnly?: boolean;
};

// One icon per starter slot. icon-starter-3 is skipped; the "More…" button uses it.
const starterPrompts = [
  { Icon: Briefcase, color: "var(--icon-starter-1)" },
  { Icon: Code2, color: "var(--icon-starter-2)" },
  { Icon: Target, color: "var(--icon-starter-4)" },
] as const;

function openingTurn(profile: Profile, mode: "page" | "embed"): Turn {
  const content =
    mode === "embed"
      ? embedOpeningMessage
      : profile.openingMessage.trim() || openingMessageFallback;
  return {
    id: "opening",
    role: "assistant",
    content,
    // Empty in state — client clock comes from useOpeningClock (avoids SSR locale #418).
    at: "",
    localOnly: true,
  };
}

let cachedOpeningClock = "";

function subscribeNoop(): () => void {
  return () => {};
}

/** Stable client-only clock for the welcome bubble (empty during SSR). */
function useOpeningClock(): string {
  return useSyncExternalStore(
    subscribeNoop,
    () => {
      if (!cachedOpeningClock) {
        cachedOpeningClock = formatClock(new Date());
      }
      return cachedOpeningClock;
    },
    () => "",
  );
}

export function Chat({
  profile,
  profileAvailable,
  profileError,
  audienceId = "",
  mode = "page",
  apiBackend = "go",
}: ChatProps) {
  const embed = mode === "embed";
  const pythonBackend = apiBackend === "python";
  const apiLabel = pythonBackend ? "Python API" : "Go API";
  const apiLanguage = pythonBackend ? "Python (FastAPI)" : "Go";
  const twinLabel = pythonBackend ? "Go twin" : "Python FastAPI twin";
  const [turns, setTurns] = useState<Turn[]>(() => [openingTurn(profile, mode)]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBottom, setFadeBottom] = useState(false);
  const [askBenByTurn, setAskBenByTurn] = useState<Record<string, AskBenStatus>>({});
  const [mobileStartersOpen, setMobileStartersOpen] = useState(false);
  const [desktopMoreOpen, setDesktopMoreOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const moreRef = useRef<HTMLElement | null>(null);
  const mobileStartersRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const openingAt = useOpeningClock();

  const updateScrollFades = useCallback(() => {
    const node = listRef.current;
    if (!node) {
      setFadeTop(false);
      setFadeBottom(false);
      return;
    }
    const maxScroll = node.scrollHeight - node.clientHeight;
    if (maxScroll <= 1) {
      setFadeTop(false);
      setFadeBottom(false);
      return;
    }
    setFadeTop(node.scrollTop > 4);
    setFadeBottom(node.scrollTop < maxScroll - 4);
  }, []);

  const scrollToEnd = useCallback(() => {
    const node = listRef.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
      updateScrollFades();
    }
  }, [updateScrollFades]);

  useEffect(() => {
    scrollToEnd();
  }, [turns, error, scrollToEnd]);

  const starterList = profile.starters.length > 0 ? profile.starters : startersFallback;
  const allStarterQuestions = [
    ...starterList,
    ...moreStarters.filter((question) => !starterList.includes(question)),
  ];
  const displayName = profile.displayName || profile.name;
  const audience = profile.audience;
  const activeAudienceId = audience?.id || audienceId;

  // Re-run when the message count changes so the fade hints update.
  useEffect(() => {
    const node = listRef.current;
    if (!node) {
      return;
    }
    updateScrollFades();
    node.addEventListener("scroll", updateScrollFades, { passive: true });
    const observer = new ResizeObserver(() => updateScrollFades());
    observer.observe(node);
    return () => {
      node.removeEventListener("scroll", updateScrollFades);
      observer.disconnect();
    };
  }, [turns.length, updateScrollFades]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!mobileStartersOpen && !desktopMoreOpen) {
      return;
    }
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (mobileStartersOpen && !mobileStartersRef.current?.contains(target)) {
        setMobileStartersOpen(false);
      }
      if (desktopMoreOpen && !moreRef.current?.contains(target)) {
        setDesktopMoreOpen(false);
      }
    }
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileStartersOpen(false);
        setDesktopMoreOpen(false);
      }
    }
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileStartersOpen, desktopMoreOpen]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const baseTurns = withoutTrailingUserTurn(turns);

    const history: ChatMessage[] = [
      ...baseTurns
        .filter((turn) => !turn.localOnly)
        .map(({ role, content: body }) => ({ role, content: body })),
      { role: "user", content },
    ];
    const userId = crypto.randomUUID();
    const assistantId = crypto.randomUUID();
    const at = formatClock(new Date());

    setError(null);
    setDraft("");
    setBusy(true);
    setTurns([
      ...baseTurns,
      { id: userId, role: "user", content, at },
      { id: assistantId, role: "assistant", content: "", pending: true, at },
    ]);

    try {
      await streamChat(
        history,
        {
          signal: controller.signal,
          onToken(token) {
            setTurns((current) =>
              current.map((turn) =>
                turn.id === assistantId
                  ? { ...turn, content: turn.content + token, pending: true }
                  : turn,
              ),
            );
          },
          onDone() {
            setTurns((current) =>
              current.map((turn) => (turn.id === assistantId ? { ...turn, pending: false } : turn)),
            );
          },
        },
        activeAudienceId || undefined,
      );
    } catch (error) {
      if (controller.signal.aborted) {
        // Replaced by a newer send, or the component unmounted.
        setTurns((current) =>
          current.filter((turn) => turn.id !== assistantId && turn.id !== userId),
        );
        return;
      }
      const status = error instanceof ChatRequestError ? error.status : undefined;
      setError(publicChatError(status));
      setTurns((current) => {
        const assistant = current.find((turn) => turn.id === assistantId);
        if (assistant && assistant.content.trim() !== "") {
          return current.map((turn) =>
            turn.id === assistantId ? { ...turn, pending: false } : turn,
          );
        }
        // Keep the user turn so Retry can resend; strip it on the next send.
        return current.filter((turn) => turn.id !== assistantId);
      });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(draft);
    }
  }

  function retry() {
    const lastUser = [...turns].reverse().find((turn) => turn.role === "user");
    if (!lastUser) {
      return;
    }
    setTurns((current) => {
      const lastUserIndex = current.findLastIndex((turn) => turn.role === "user");
      return lastUserIndex === -1 ? current : current.slice(0, lastUserIndex);
    });
    void send(lastUser.content);
  }

  async function forwardAskBen(turnId: string, question: string, reply: string) {
    const trimmed = question.trim();
    if (!trimmed) {
      return;
    }
    setAskBenByTurn((current) => ({ ...current, [turnId]: "sending" }));
    try {
      await submitAskBen({ question: trimmed, reply });
      setAskBenByTurn((current) => ({ ...current, [turnId]: "sent" }));
    } catch {
      setAskBenByTurn((current) => ({ ...current, [turnId]: "error" }));
    }
  }

  return (
    <div
      className={cn("flex flex-col bg-background", embed ? "h-dvh overflow-hidden" : "min-h-dvh")}
    >
      {embed ? null : <SiteHeader />}
      <div
        className={cn(
          embed
            ? "flex min-h-0 flex-1 flex-col overflow-hidden px-3 pt-3"
            : "mx-auto flex w-full max-w-7xl flex-col lg:h-[calc(100dvh-3.875rem)] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 lg:overflow-hidden lg:px-8 lg:pt-4",
        )}
      >
        {!embed ? (
          <aside
            id="about"
            className="order-2 scroll-mt-16 border-t border-border/80 px-4 py-8 sm:px-6 lg:order-1 lg:scroll-mt-0 lg:self-start lg:overflow-y-auto lg:border-t-0 lg:px-0 lg:py-3"
          >
            <h2 className="mb-4 text-2xl font-semibold tracking-tight text-foreground lg:sr-only">
              About Me
            </h2>
            <ProfileSidebar profile={profile} variant="rail" />
          </aside>
        ) : null}

        <section
          className={cn(
            "relative order-1 flex min-h-0 min-w-0 flex-col gap-3 lg:order-2 lg:h-full lg:overflow-hidden",
            embed
              ? "min-h-0 flex-1 pb-3"
              : "h-[calc(100dvh-3.875rem)] px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 lg:h-full lg:px-0 lg:pt-0 lg:pb-4",
          )}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden pb-1 sm:gap-4">
            {!profileAvailable && profileError ? (
              <p className="shrink-0 text-sm leading-6 text-muted-foreground">{profileError}</p>
            ) : null}

            {audience ? (
              <p className="shrink-0 rounded-xl border border-border/80 bg-muted/30 px-3 py-2 text-sm leading-6 text-muted-foreground">
                Tailored for <span className="font-medium text-foreground">{audience.company}</span>
                <span className="text-muted-foreground"> — {audience.label}</span>
              </p>
            ) : null}

            {!embed ? (
              <>
                <div ref={mobileStartersRef} className="relative shrink-0 sm:hidden">
                  <button
                    type="button"
                    disabled={busy}
                    aria-haspopup="listbox"
                    aria-expanded={mobileStartersOpen}
                    onClick={() => setMobileStartersOpen((open) => !open)}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-left transition-colors hover:border-brand/40 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        color: "var(--icon-starter-3)",
                        backgroundColor:
                          "color-mix(in srgb, var(--icon-starter-3) 18%, transparent)",
                      }}
                    >
                      <ListTree className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 text-sm leading-5 font-medium">
                      Suggested questions
                    </span>
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform",
                        mobileStartersOpen && "rotate-180",
                      )}
                      aria-hidden
                    />
                  </button>
                  {mobileStartersOpen ? (
                    <div className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-30 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-lg">
                      <div
                        role="listbox"
                        aria-label="Suggested questions"
                        className="subtle-scroll max-h-[min(60dvh,24rem)] overflow-y-auto p-2"
                      >
                        <ul className="flex flex-col gap-0.5">
                          {allStarterQuestions.map((question) => (
                            <li key={question}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={false}
                                className="w-full cursor-pointer rounded-xl px-2.5 py-2.5 text-left text-sm leading-5 text-foreground transition-colors hover:bg-muted"
                                onClick={() => {
                                  setMobileStartersOpen(false);
                                  void send(question);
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

                <ul className="hidden shrink-0 gap-3 sm:grid sm:grid-cols-2 sm:pb-0 xl:grid-cols-4">
                  {starterList.slice(0, 3).map((starter, index) => {
                    const prompt = starterPrompts[index % starterPrompts.length];
                    const Icon = prompt.Icon;
                    return (
                      <li key={starter} className="min-w-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void send(starter)}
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
                  <li
                    ref={(node) => {
                      moreRef.current = node;
                    }}
                    className="relative min-w-0"
                  >
                    <button
                      type="button"
                      disabled={busy}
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
                          backgroundColor:
                            "color-mix(in srgb, var(--icon-starter-3) 18%, transparent)",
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
                                    void send(question);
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
            ) : null}

            <div
              className={cn(
                "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden pr-2.5 sm:pr-3",
                embed ? "bg-transparent" : "rounded-2xl border border-border bg-card/40",
              )}
            >
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 z-10 h-4 bg-gradient-to-b to-transparent transition-opacity duration-200 sm:h-5",
                  embed ? "from-background" : "from-card",
                  fadeTop ? "opacity-100" : "opacity-0",
                )}
              />
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 bottom-0 z-10 h-4 bg-gradient-to-t to-transparent transition-opacity duration-200 sm:h-5",
                  embed ? "from-background" : "from-card",
                  fadeBottom ? "opacity-100" : "opacity-0",
                )}
              />
              <div
                ref={listRef}
                className={cn(
                  "chat-scroll subtle-scroll flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto",
                  embed ? "py-2 pl-1 sm:py-3 sm:pl-2" : "py-4 pl-4 sm:py-5 sm:pl-5",
                )}
                aria-live="polite"
              >
                <ul className="flex min-w-0 flex-col gap-3">
                  {turns.map((turn, index) => {
                    const priorUser = [...turns.slice(0, index)]
                      .reverse()
                      .find((item) => item.role === "user" && !item.localOnly);
                    const showAskBen =
                      turn.role === "assistant" &&
                      !turn.pending &&
                      !turn.localOnly &&
                      Boolean(turn.content) &&
                      looksLikeUnknownAnswer(turn.content);
                    const askBenStatus = askBenByTurn[turn.id] ?? "idle";
                    return (
                      <ChatBubble
                        key={turn.id}
                        className={
                          turn.role === "user"
                            ? "border-border bg-muted/50 dark:border-border dark:bg-muted"
                            : "border-border bg-card dark:border-border/80 dark:bg-background/60"
                        }
                      >
                        <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                          {turn.role === "assistant" && profile.photoUrl ? (
                            <Image
                              src={profile.photoUrl}
                              alt=""
                              width={28}
                              height={28}
                              className="size-7 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex size-7 items-center justify-center rounded-full bg-brand/15 text-brand">
                              {turn.role === "user" ? (
                                <UserRound className="size-3.5" aria-hidden />
                              ) : (
                                <Bot className="size-3.5" aria-hidden />
                              )}
                            </span>
                          )}
                          <span className="font-medium text-foreground">
                            {turn.role === "user" ? "You" : `${displayName} (AI)`}
                          </span>
                          <span aria-hidden>·</span>
                          <time suppressHydrationWarning>
                            {turn.id === "opening" ? openingAt : turn.at}
                          </time>
                        </div>
                        {turn.role === "assistant" ? (
                          <AssistantReply
                            text={turn.content}
                            pending={Boolean(turn.pending)}
                            showAskBen={showAskBen}
                            askBenStatus={askBenStatus}
                            onAskBen={() => {
                              void forwardAskBen(turn.id, priorUser?.content ?? "", turn.content);
                            }}
                            onProgress={scrollToEnd}
                          />
                        ) : (
                          <p className="whitespace-pre-wrap break-words text-sm leading-7">
                            <LinkedText text={turn.content} />
                          </p>
                        )}
                      </ChatBubble>
                    );
                  })}
                </ul>
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-950 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-100"
              >
                <TriangleAlert
                  className="size-4 shrink-0 text-amber-600 dark:text-amber-300"
                  aria-hidden
                />
                <p className="min-w-0 flex-1 leading-6">{error}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={retry}
                  disabled={busy}
                  className="cursor-pointer border-amber-500/50 bg-background/70 hover:bg-background disabled:cursor-not-allowed dark:border-amber-400/40"
                >
                  Retry
                </Button>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={onSubmit}
            className="shrink-0 rounded-xl border border-border bg-background px-2 py-1"
          >
            <label htmlFor="chat-input" className="sr-only">
              Message
            </label>
            <div className="flex items-center gap-2">
              <textarea
                id="chat-input"
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                maxLength={4000}
                disabled={busy}
                placeholder="Ask me anything..."
                className="max-h-28 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-5 outline-none placeholder:text-muted-foreground disabled:opacity-50"
              />
              <Button
                type="submit"
                size="icon-sm"
                disabled={busy || draft.trim() === ""}
                className="rounded-full bg-brand text-brand-foreground hover:bg-brand/90"
                aria-label={busy ? "Sending" : "Send message"}
              >
                <ArrowUp />
              </Button>
            </div>
          </form>
        </section>
      </div>

      {!embed ? (
        <section id="under-the-hood" className="scroll-mt-16 border-t border-border/80">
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
                (with a {twinLabel} behind the same OpenAPI contract). It streams answers about
                Ben’s experience from a private curated knowledge store — not a live conversation
                with Ben himself.
              </p>
              <p>
                The UI and API deploy independently on Amazon ECS Express Mode. The browser keeps
                the session transcript and posts each turn straight to the API; replies stream back
                over Server-Sent Events (SSE). Approved Markdown and profile JSON load from S3 into
                the API’s memory and reload when the content sync publishes a new revision, so edits
                go live without a redeploy. Each turn builds the system prompt from those notes
                (prompt grounding, not RAG). A chat-only{" "}
                <span className="font-mono text-xs text-foreground/80">/embed</span> route lets
                other sites (like whoisben.dev) host the same assistant in an iframe.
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
                    Profile JSON + Markdown (+ optional audience overlays). Synced from a private
                    repo; loaded by the API into the system prompt — not RAG.
                  </p>
                </div>
              </div>
            </figure>

            <dl className="mt-8 grid max-w-4xl gap-5 sm:grid-cols-2">
              <div className="border-t border-border/80 pt-4">
                <dt className="text-sm font-medium text-foreground">Frontend</dt>
                <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  Next.js App Router and React 19. Server Components load the public profile; Client
                  Components own chat, streaming, and the mobile section menu.{" "}
                  <span className="font-mono text-xs text-foreground/80">/embed</span> is the same
                  chat without site chrome, locked down with{" "}
                  <span className="font-mono text-xs text-foreground/80">frame-ancestors</span>.
                </dd>
              </div>
              <div className="border-t border-border/80 pt-4">
                <dt className="text-sm font-medium text-foreground">API</dt>
                <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  {pythonBackend ? (
                    <>
                      A Python FastAPI service on ECS Express Mode exposes{" "}
                      <span className="font-mono text-xs text-foreground/80">GET /api/profile</span>{" "}
                      and{" "}
                      <span className="font-mono text-xs text-foreground/80">POST /api/chat</span>{" "}
                      from a shared OpenAPI spec (Go twin for parity). This{" "}
                      <span className="font-mono text-xs text-foreground/80">
                        python.talktoben.ai
                      </span>{" "}
                      host is wired to that FastAPI backend. Credentials never reach the browser.
                    </>
                  ) : (
                    <>
                      A Go service on ECS Express Mode exposes{" "}
                      <span className="font-mono text-xs text-foreground/80">GET /api/profile</span>{" "}
                      and{" "}
                      <span className="font-mono text-xs text-foreground/80">POST /api/chat</span>{" "}
                      from a shared OpenAPI spec (Python FastAPI twin for parity). Credentials never
                      reach the browser.
                    </>
                  )}
                </dd>
              </div>
              <div className="border-t border-border/80 pt-4">
                <dt className="text-sm font-medium text-foreground">Streaming</dt>
                <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  The browser talks to the API directly over SSE — no Next.js chat proxy. Visitors
                  can cancel an in-flight request; TalkToBen does not persist full chat transcripts
                  in its own database.
                </dd>
              </div>
              <div className="border-t border-border/80 pt-4">
                <dt className="text-sm font-medium text-foreground">Knowledge</dt>
                <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  Private Markdown and profile JSON sync to S3 on merge, and the APIs pick up new
                  revisions within about a minute. Optional{" "}
                  <span className="font-mono text-xs text-foreground/80">?for=</span> audience
                  overlays re-rank approved facts only. If a topic is not covered, the assistant
                  says so instead of inventing details.
                </dd>
              </div>
            </dl>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function ChatLoading({ mode = "page" }: { mode?: "page" | "embed" } = {}) {
  const embed = mode === "embed";
  return (
    <div
      className={cn("flex flex-col bg-background", embed ? "h-dvh overflow-hidden" : "min-h-dvh")}
    >
      {embed ? null : <SiteHeader />}
      <div
        className={cn(
          embed
            ? "flex min-h-0 flex-1 flex-col overflow-hidden px-3 pt-3"
            : "mx-auto flex w-full max-w-7xl flex-col lg:h-[calc(100dvh-3.875rem)] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 lg:overflow-hidden lg:px-8 lg:pt-4",
        )}
      >
        {!embed ? (
          <div className="order-2 hidden space-y-3 lg:order-1 lg:block lg:py-3">
            <div className="aspect-square w-full rounded-full bg-muted" />
            <div className="h-6 w-16 rounded bg-muted" />
            <div className="h-16 rounded bg-muted" />
          </div>
        ) : null}
        <div
          className={cn(
            "order-1 flex min-h-0 flex-col gap-3 lg:order-2",
            embed
              ? "flex-1 pb-3"
              : "h-[calc(100dvh-3.875rem)] px-3 pt-3 pb-3 sm:px-6 lg:h-full lg:px-0 lg:pt-0",
          )}
        >
          {!embed ? <div className="h-11 shrink-0 rounded-xl bg-muted sm:hidden" /> : null}
          {!embed ? (
            <div className="hidden gap-3 sm:grid sm:grid-cols-2 xl:grid-cols-4">
              <div className="h-16 rounded-2xl bg-muted" />
              <div className="h-16 rounded-2xl bg-muted" />
              <div className="h-16 rounded-2xl bg-muted" />
              <div className="h-16 rounded-2xl bg-muted" />
            </div>
          ) : null}
          <div className="min-h-0 flex-1 rounded-2xl bg-muted" />
          <div className="h-12 shrink-0 rounded-xl bg-muted" />
        </div>
      </div>
    </div>
  );
}

function ChatBubble({ className, children }: { className?: string; children: ReactNode }) {
  const [entered, setEntered] = useState(() => prefersReducedMotion());

  useEffect(() => {
    if (entered) {
      return;
    }
    // Double rAF so the browser paints opacity-0 before transitioning in.
    let inner = 0;
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      window.cancelAnimationFrame(outer);
      window.cancelAnimationFrame(inner);
    };
  }, [entered]);

  return (
    <li
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border px-4 py-3 transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
        entered ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        className,
      )}
    >
      {children}
    </li>
  );
}

/**
 * Drop a trailing failed user turn (no completed assistant reply) so roles
 * stay alternating when the visitor asks something new after an error.
 */
function withoutTrailingUserTurn(turns: Turn[]): Turn[] {
  const ready = turns.filter((turn) => !turn.pending);
  return ready.at(-1)?.role === "user" ? ready.slice(0, -1) : ready;
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

const chatLinkClassName = "font-medium text-brand underline-offset-2 hover:underline";

function LinkedText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  const pattern = /https?:\/\/[^\s]+|\bUnder the Hood\b/g;
  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const index = match.index ?? 0;
    if (index > lastIndex) {
      nodes.push(text.slice(lastIndex, index));
    }
    if (raw === "Under the Hood") {
      nodes.push(
        <a
          key={`${index}-under-the-hood`}
          href="#under-the-hood"
          className={chatLinkClassName}
          onClick={(event) => {
            event.preventDefault();
            const target = document.querySelector("#under-the-hood");
            if (target instanceof HTMLElement) {
              target.scrollIntoView({ behavior: "smooth", block: "start" });
              window.history.replaceState(null, "", "#under-the-hood");
            }
          }}
        >
          Under the Hood
        </a>,
      );
    } else {
      // Keep trailing sentence punctuation outside the link.
      const trimmed = raw.replace(/[),.;:!?]+$/u, "");
      const trailing = raw.slice(trimmed.length);
      nodes.push(
        <a
          key={`${index}-${trimmed}`}
          href={trimmed}
          target="_blank"
          rel="noopener noreferrer"
          className={chatLinkClassName}
        >
          {trimmed.replace(/^https?:\/\//, "")}
        </a>,
      );
      if (trailing) {
        nodes.push(trailing);
      }
    }
    lastIndex = index + raw.length;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return <>{nodes.length > 0 ? nodes : text}</>;
}

// Heuristic: replies that admit they lack the answer get the "Send to the real Ben" button.
// Model output uses both straight and curly apostrophes, so both forms are matched.
function looksLikeUnknownAnswer(content: string): boolean {
  return /not in (my |the )?(public |published )?notes|not (coming |in my )?mind|can('t|’t|not) remember|offhand|have to ask (the real )?Ben|I('ll| will) have to ask (the real )?Ben|don('t|’t) have (that |it |that one )?(written|locked|documented)|written down/i.test(
    content,
  );
}

function PendingDots() {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setFrame((current) => (current + 1) % 3);
    }, 400);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span aria-label="Waiting for reply" className="inline-block min-w-[1.5em]">
      {".".repeat(frame + 1)}
    </span>
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function AssistantReply({
  text,
  pending,
  showAskBen,
  askBenStatus,
  onAskBen,
  onProgress,
}: {
  text: string;
  pending: boolean;
  showAskBen: boolean;
  askBenStatus: AskBenStatus;
  onAskBen: () => void;
  onProgress: () => void;
}) {
  const [typedDone, setTypedDone] = useState(() => prefersReducedMotion());

  if (!text && pending) {
    return (
      <p className="whitespace-pre-wrap break-words text-sm leading-7">
        <PendingDots />
      </p>
    );
  }

  return (
    <>
      <p className="whitespace-pre-wrap break-words text-sm leading-7">
        <TypewriterText text={text} onProgress={onProgress} onDoneChange={setTypedDone} />
      </p>
      {showAskBen && typedDone && !pending ? (
        <div className="mt-3 border-t border-border/70 pt-3">
          {askBenStatus === "sent" ? (
            <p className="text-xs text-muted-foreground">
              Sent to the real Ben — thanks for the question.
            </p>
          ) : (
            <button
              type="button"
              disabled={askBenStatus === "sending"}
              onClick={onAskBen}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-brand transition-colors hover:underline disabled:cursor-wait disabled:opacity-70"
            >
              <Mail className="size-3.5" aria-hidden />
              {askBenStatus === "sending"
                ? "Sending…"
                : askBenStatus === "error"
                  ? "Retry send to Ben"
                  : "Send this question to the real Ben"}
            </button>
          )}
        </div>
      ) : null}
    </>
  );
}

const PUNCTUATION_PATTERN = /[.,!?;:]/;

/** Milliseconds before revealing the next character. Pauses longer at line breaks and punctuation. */
function typingDelay(char: string): number {
  if (char === "\n") {
    return 140;
  }
  if (PUNCTUATION_PATTERN.test(char)) {
    return 90;
  }
  return char === " " ? 32 : 28;
}

/** Reveal assistant text at a steady typing pace (follows SSE as it grows). */
function TypewriterText({
  text,
  onProgress,
  onDoneChange,
}: {
  text: string;
  onProgress?: () => void;
  onDoneChange?: (done: boolean) => void;
}) {
  const source = text;
  const [reduced] = useState(() => prefersReducedMotion());
  const [count, setCount] = useState(() => (reduced ? source.length : 0));
  const [trackedText, setTrackedText] = useState(source);

  // Adjust local typewriter progress when the streamed text changes
  // (React: store previous prop and update state during render).
  if (source !== trackedText) {
    setTrackedText(source);
    if (reduced) {
      setCount(source.length);
    } else if (source.startsWith(trackedText) || trackedText.startsWith(source)) {
      setCount((current) => Math.min(current, source.length));
    } else {
      setCount(0);
    }
  }

  useEffect(() => {
    onDoneChange?.(reduced || count >= source.length);
  }, [count, source.length, onDoneChange, reduced]);

  useEffect(() => {
    if (reduced || count >= source.length) {
      return;
    }
    const nextChar = source[count] ?? "";
    const isPause = nextChar === "\n" || PUNCTUATION_PATTERN.test(nextChar);
    const step = isPause || nextChar === " " ? 1 : 2;
    const delay = typingDelay(nextChar);
    const id = window.setTimeout(() => {
      setCount((current) => Math.min(current + step, source.length));
      onProgress?.();
    }, delay);
    return () => window.clearTimeout(id);
  }, [count, source, onProgress, reduced]);

  const shown = source.slice(0, Math.min(count, source.length));
  const typing = !reduced && count < source.length;

  return (
    <>
      <LinkedText text={shown} />
      {typing ? (
        <span
          className="type-caret ml-0.5 inline-block h-[1em] w-[0.08em] translate-y-[0.1em] bg-foreground align-baseline"
          aria-hidden
        />
      ) : null}
    </>
  );
}
