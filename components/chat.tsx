"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Image from "next/image";
import { ArrowUp, Bot, TriangleAlert, UserRound } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  AssistantReply,
  ChatBubble,
  LinkedText,
  looksLikeUnknownAnswer,
  type AskBenStatus,
} from "@/components/chat-message";
import { ProfileSidebar } from "@/components/profile-sidebar";
import { SiteHeader } from "@/components/site-header";
import { StarterPrompts } from "@/components/starter-prompts";
import { UnderTheHood } from "@/components/under-the-hood";
import {
  ChatRequestError,
  publicChatError,
  streamChat,
  submitAskBen,
  type ChatMessage,
} from "@/lib/chat";
import { splitReplyPrompts } from "@/lib/reply-prompts";
import {
  embedOpeningMessage,
  openingMessageFallback,
  startersFallback,
  type ApiBackend,
  type Profile,
} from "@/lib/profile";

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

function openingTurn(profile: Profile, mode: "page" | "embed"): Turn {
  const opening = profile.openingMessage.trim();
  // The short embed greeting drops full-page cues. An audience overlay brings
  // its own greeting, including the Worth asking buttons.
  const content =
    mode === "embed" && (!profile.audience || opening === "")
      ? embedOpeningMessage
      : opening || openingMessageFallback;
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
    () => "", // empty until the client clock is available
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
  const [turns, setTurns] = useState<Turn[]>(() => [openingTurn(profile, mode)]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fadeTop, setFadeTop] = useState(false);
  const [fadeBottom, setFadeBottom] = useState(false);
  const [askBenByTurn, setAskBenByTurn] = useState<Record<string, AskBenStatus>>({});
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  /** Consecutive failures of one question. Cleared when a send succeeds. */
  const failedQuestion = useRef<{ content: string; count: number } | null>(null);
  const openingAt = useOpeningClock();

  const updateScrollFades = useCallback(() => {
    const node = listRef.current;
    // The transcript ref is committed before effects and scroll listeners run.
    /* v8 ignore next -- @preserve */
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
    /* v8 ignore next -- @preserve the transcript ref is set before this runs */
    if (!node) return;
    node.scrollTop = node.scrollHeight;
    updateScrollFades();
  }, [updateScrollFades]);

  useEffect(() => {
    scrollToEnd();
  }, [turns, error, scrollToEnd]);

  const starterList = profile.starters.length > 0 ? profile.starters : startersFallback;
  const displayName = profile.displayName || profile.name;
  const audience = profile.audience;
  const activeAudienceId = audience?.id || audienceId;

  // Re-run when the message count changes so the fade hints update.
  useEffect(() => {
    const node = listRef.current;
    /* v8 ignore next -- @preserve the transcript ref is set before this effect */
    if (!node) return;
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

  async function send(text: string) {
    const content = text.trim();
    if (!content) {
      return;
    }
    // The composer and starter buttons are disabled while a send is in flight.
    /* v8 ignore next -- @preserve */
    if (busy) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const baseTurns = withoutTrailingUserTurn(turns);

    const history: ChatMessage[] = [
      ...baseTurns.filter((turn) => !turn.localOnly).map(transcriptMessage),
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
      failedQuestion.current = null;
    } catch (error) {
      if (controller.signal.aborted) {
        // Replaced by a newer send, or the component unmounted.
        setTurns((current) =>
          current.filter((turn) => turn.id !== assistantId && turn.id !== userId),
        );
        return;
      }
      const status = error instanceof ChatRequestError ? error.status : undefined;
      const previousFailure = failedQuestion.current;
      const failureCount = previousFailure?.content === content ? previousFailure.count + 1 : 1;
      failedQuestion.current = { content, count: failureCount };
      setError(publicChatError(status, failureCount));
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
      // A second send cannot replace this controller while the composer is disabled.
      /* v8 ignore else -- @preserve */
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
    // Retry is only rendered after a visitor turn failed to get a reply.
    /* v8 ignore next -- @preserve */
    if (!lastUser) return;
    setTurns((current) => {
      const lastUserIndex = current.findLastIndex((turn) => turn.role === "user");
      /* v8 ignore next -- @preserve the user turn was just found on this list */
      return lastUserIndex === -1 ? current : current.slice(0, lastUserIndex);
    });
    void send(lastUser.content);
  }

  async function forwardAskBen(turnId: string, question: string, reply: string) {
    const trimmed = question.trim();
    // Ask Ben is only offered for a visitor question that was already trimmed.
    /* v8 ignore next -- @preserve */
    if (!trimmed) return;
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
      <a className="skip-link" href="#chat-input">
        Skip to message
      </a>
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
            data-region="about"
            className="order-2 scroll-mt-16 border-t border-border/80 px-4 py-8 sm:px-6 lg:order-1 lg:scroll-mt-0 lg:self-start lg:overflow-y-auto lg:border-t-0 lg:px-0 lg:pt-0 lg:pb-3"
          >
            <h2 className="sr-only">About Me</h2>
            <ProfileSidebar
              profile={profile}
              variant="rail"
              audienceId={activeAudienceId}
              apiBackend={apiBackend}
            />
          </aside>
        ) : null}

        <section
          data-region="chat"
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

            {!embed ? (
              <StarterPrompts
                starters={starterList}
                disabled={busy}
                onSelect={(question) => void send(question)}
              />
            ) : null}

            <div
              data-region="transcript"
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
                    const reply =
                      turn.role === "assistant"
                        ? splitReplyPrompts(turn.content, { streaming: Boolean(turn.pending) })
                        : null;
                    const showAskBen =
                      reply != null &&
                      !turn.pending &&
                      !turn.localOnly &&
                      Boolean(reply.body) &&
                      looksLikeUnknownAnswer(reply.body);
                    const askBenStatus = askBenByTurn[turn.id] ?? "idle";
                    return (
                      <ChatBubble
                        key={turn.id}
                        region={turn.id === "opening" ? "opening" : undefined}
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
                        {reply ? (
                          <AssistantReply
                            text={reply.body}
                            pending={Boolean(turn.pending)}
                            showAskBen={showAskBen}
                            askBenStatus={askBenStatus}
                            projects={profile.projects ?? []}
                            prompts={reply.prompts}
                            promptsDisabled={busy}
                            onPrompt={(question) => {
                              void send(question);
                            }}
                            onAskBen={() => {
                              // The button follows a visitor turn, so the question is present.
                              /* v8 ignore next -- @preserve */
                              const question = priorUser?.content ?? "";
                              void forwardAskBen(turn.id, question, reply.body);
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
            data-region="composer"
            onSubmit={onSubmit}
            className="shrink-0 rounded-xl border border-border bg-background px-2 py-1"
          >
            <label htmlFor="chat-input" className="sr-only">
              Message
            </label>
            <div className="flex items-center gap-2">
              <textarea
                data-region="message"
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
                data-region="send"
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

      {!embed ? <UnderTheHood apiBackend={apiBackend} /> : null}
    </div>
  );
}

export function ChatLoading({ mode = "page" }: { mode?: "page" | "embed" }) {
  const embed = mode === "embed";
  return (
    <div
      className={cn("flex flex-col bg-background", embed ? "h-dvh overflow-hidden" : "min-h-dvh")}
    >
      <a className="skip-link" href="#chat-input">
        Skip to message
      </a>
      {embed ? null : <SiteHeader />}
      <div
        className={cn(
          embed
            ? "flex min-h-0 flex-1 flex-col overflow-hidden px-3 pt-3"
            : "mx-auto flex w-full max-w-7xl flex-col lg:h-[calc(100dvh-3.875rem)] lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 lg:overflow-hidden lg:px-8 lg:pt-4",
        )}
      >
        {!embed ? (
          <div className="order-2 hidden space-y-3 lg:order-1 lg:block lg:pt-0 lg:pb-3">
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

/** Assistant text for the next request, without the tappable follow-up list. */
function transcriptMessage(turn: Turn): ChatMessage {
  if (turn.role !== "assistant") {
    return { role: turn.role, content: turn.content };
  }
  const body = splitReplyPrompts(turn.content).body.trim();
  return { role: "assistant", content: body === "" ? turn.content.trim() : body };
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
