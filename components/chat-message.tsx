"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { cn } from "cn";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import {
  prepareAssistantMarkdown,
  projectsMentionedInReply,
  type ProjectCard,
} from "@/lib/assistant-markdown";

/** Delivery state for the "Send this question to the real Ben" action on an assistant turn. */
export type AskBenStatus = "idle" | "sending" | "sent" | "error";

/** Animated list item wrapper for a single chat turn. */
export function ChatBubble({
  className,
  children,
  region,
}: {
  className?: string;
  children: ReactNode;
  /** Layout comparison name. Omitted on ordinary turns. */
  region?: string;
}) {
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
      data-region={region}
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

const chatLinkClassName = "font-medium text-brand underline-offset-2 hover:underline";

/** Shared chrome for in-reply site cards and opening-question buttons. */
const replyCardClassName =
  "block rounded-xl border border-border px-3 py-2 transition-colors hover:border-brand/50 hover:bg-muted/40";

/** Render chat text with clickable URLs and smooth-scroll "Under the Hood" references. */
export function LinkedText({ text }: { text: string }) {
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
export function looksLikeUnknownAnswer(content: string): boolean {
  return /not in (my |the )?(public |published )?notes|not (coming |in my )?mind|can('t|’t|not) remember|offhand|have to ask (the real )?Ben|I('ll| will) have to ask (the real )?Ben|don('t|’t) have (that |it |that one )?(written|locked|documented)|written down/i.test(
    content,
  );
}

/** Streamed assistant reply: Markdown body, profile project cards, and Ask Ben footer. */
export function AssistantReply({
  text,
  pending,
  showAskBen,
  askBenStatus,
  onAskBen,
  onProgress,
  projects = [],
  prompts = [],
  onPrompt,
  promptsDisabled = false,
}: {
  text: string;
  pending: boolean;
  showAskBen: boolean;
  askBenStatus: AskBenStatus;
  onAskBen: () => void;
  /**
   * Called as each typed step lands, including site cards and follow-up prompts,
   * so the transcript can follow.
   */
  onProgress?: () => void;
  /**
   * Approved sites. After the reply finishes, each mentioned site types in
   * before the follow-up questions.
   */
  projects?: readonly ProjectCard[];
  /** Follow-up questions. Each types in after the reply and any site cards finish. */
  prompts?: readonly string[];
  /** Sends a prompt as the visitor's next message. */
  onPrompt?: (question: string) => void;
  /** Disables prompt buttons while a reply is in flight. */
  promptsDisabled?: boolean;
}) {
  const { shown, typing } = useTypedReveal(text, onProgress);
  const replySettled = !pending && !typing;
  const [trackedReply, setTrackedReply] = useState(text);
  const [cardsSettled, setCardsSettled] = useState(false);
  if (text !== trackedReply) {
    setTrackedReply(text);
    setCardsSettled(false);
  }

  if (!text && pending) {
    return (
      <p className="whitespace-pre-wrap break-words text-sm leading-7">
        <PendingDots />
      </p>
    );
  }

  const mentioned = replySettled ? projectsMentionedInReply(text, projects) : [];
  const waitingOnCards = mentioned.length > 0 && !cardsSettled;
  const showPrompts = replySettled && !waitingOnCards && prompts.length > 0 && onPrompt != null;
  const showCaret = pending || typing;

  return (
    <>
      <div className={cn("break-words text-sm leading-7", showCaret && "is-typing")}>
        <AssistantMarkdown text={shown} />
      </div>
      {mentioned.length > 0 ? (
        <ProjectCards
          cards={mentioned}
          onProgress={onProgress}
          onSettled={() => setCardsSettled(true)}
        />
      ) : null}
      {showPrompts && onPrompt ? (
        <OpeningPrompts
          prompts={prompts}
          disabled={promptsDisabled}
          onPrompt={onPrompt}
          onProgress={onProgress}
        />
      ) : null}
      {showAskBen && replySettled && !waitingOnCards ? (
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

const assistantMarkdownClassName = cn(
  "[&_a]:font-medium [&_a]:text-brand [&_a]:underline-offset-2 hover:[&_a]:underline",
  "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em]",
  "[&_li>p]:m-0 [&_li]:mt-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_p+p]:mt-2 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3",
  "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5",
);

function AssistantMarkdown({ text }: { text: string }) {
  return (
    <div className={cn(assistantMarkdownClassName, "assistant-markdown")}>
      <ReactMarkdown
        remarkPlugins={[remarkBreaks]}
        allowedElements={["p", "br", "ul", "ol", "li", "a", "code", "pre"]}
        unwrapDisallowed
        components={{ a: MarkdownAnchor }}
      >
        {prepareAssistantMarkdown(text)}
      </ReactMarkdown>
    </div>
  );
}

function MarkdownAnchor({ href, children }: { href?: string; children?: ReactNode }) {
  if (href === "#under-the-hood") {
    return (
      <a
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
        {children}
      </a>
    );
  }
  if (!href || !isSafeHref(href)) {
    return <span>{children}</span>;
  }
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={chatLinkClassName}
    >
      {displayLinkLabel(href, children)}
    </a>
  );
}

function isSafeHref(href: string): boolean {
  if (href.startsWith("/") && !href.startsWith("//")) {
    return true;
  }
  return /^https?:\/\//i.test(href);
}

function displayLinkLabel(href: string, children: ReactNode): ReactNode {
  const label = linkLabelText(children);
  if (label === href) {
    return href.replace(/^https?:\/\//, "");
  }
  return children;
}

function linkLabelText(children: ReactNode): string | null {
  if (typeof children === "string") {
    return children;
  }
  if (Array.isArray(children) && children.length === 1 && typeof children[0] === "string") {
    return children[0];
  }
  return null;
}

/**
 * Opening questions after the greeting. Reduced motion shows every button at once.
 * Otherwise each question rises in and types before the next one starts.
 */
function OpeningPrompts({
  prompts,
  disabled,
  onPrompt,
  onProgress,
}: {
  prompts: readonly string[];
  disabled: boolean;
  onPrompt: (question: string) => void;
  onProgress?: () => void;
}) {
  const { reduced, finished, shown, typing } = useSequentialTypedReveal(prompts, onProgress);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (reduced || (finished === 0 && !shown)) {
      return;
    }
    listRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [reduced, finished, shown]);

  return (
    <ul ref={listRef} className="mt-3 flex flex-col gap-2">
      {prompts.map((prompt, index) => {
        const isFinished = reduced || index < finished;
        const isActive = !isFinished && index === finished;
        const label = isFinished ? prompt : isActive ? shown : "";
        if (!label) {
          return null;
        }
        return (
          <li key={prompt} className="prompt-rise">
            <button
              type="button"
              aria-label={prompt}
              disabled={disabled || !isFinished}
              onClick={() => onPrompt(prompt)}
              className={cn(
                replyCardClassName,
                "w-full text-left",
                isFinished && "cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                isActive && "cursor-default disabled:opacity-100",
              )}
            >
              <span
                className={cn(
                  "block text-sm font-medium text-brand",
                  isActive && typing && "prompt-caret",
                )}
              >
                {label}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Name, then summary, so a site card types as one label. */
function projectCardLabel(project: ProjectCard): string {
  return `${project.name}\n${project.summary}`;
}

function splitProjectCardLabel(label: string): { name: string; summary: string } {
  const newline = label.indexOf("\n");
  if (newline === -1) {
    return { name: label, summary: "" };
  }
  return { name: label.slice(0, newline), summary: label.slice(newline + 1) };
}

/**
 * Site cards after the reply. Same rise-and-type sequence as follow-up questions.
 * The name types, then the summary, and the next card waits until both are done.
 */
function ProjectCards({
  cards,
  onProgress,
  onSettled,
}: {
  cards: readonly ProjectCard[];
  onProgress?: () => void;
  onSettled: () => void;
}) {
  const labels = cards.map((card) => projectCardLabel(card));
  const { reduced, finished, shown, typing } = useSequentialTypedReveal(labels, onProgress);
  const listRef = useRef<HTMLUListElement>(null);
  const settled = reduced || finished >= cards.length;

  useEffect(() => {
    if (settled) {
      onSettled();
    }
  }, [settled, onSettled]);

  useEffect(() => {
    if (reduced || (finished === 0 && !shown)) {
      return;
    }
    listRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [reduced, finished, shown]);

  return (
    <ul ref={listRef} className="mt-3 flex flex-col gap-2">
      {cards.map((project, index) => {
        const isFinished = reduced || index < finished;
        const isActive = !isFinished && index === finished;
        const visible = isFinished ? projectCardLabel(project) : isActive ? shown : "";
        const { name, summary } = splitProjectCardLabel(visible);
        if (!name) {
          return null;
        }
        const caretOnSummary = isActive && typing && visible.includes("\n");
        return (
          <li key={project.id} className="prompt-rise">
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${project.name}. ${project.summary}`}
              aria-disabled={isFinished ? undefined : true}
              tabIndex={isFinished ? undefined : -1}
              onClick={(event) => {
                if (!isFinished) {
                  event.preventDefault();
                }
              }}
              className={cn(replyCardClassName, !isFinished && "pointer-events-none")}
            >
              <span
                className={cn(
                  "block text-sm font-medium text-brand",
                  isActive && typing && !caretOnSummary && "prompt-caret",
                )}
              >
                {name}
              </span>
              {summary || caretOnSummary ? (
                <span
                  className={cn(
                    "mt-0.5 block text-xs leading-5 text-muted-foreground",
                    caretOnSummary && "prompt-caret",
                  )}
                >
                  {summary}
                </span>
              ) : null}
            </a>
          </li>
        );
      })}
    </ul>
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

/**
 * Reveal Markdown at the pre-Markdown typing pace.
 * The source is sliced, then parsed, so lists and links appear as the caret reaches them.
 * Reduced motion shows the whole reply at once.
 */
function useTypedReveal(text: string, onProgress?: () => void): { shown: string; typing: boolean } {
  const [reduced] = useState(() => prefersReducedMotion());
  const [count, setCount] = useState(() => (prefersReducedMotion() ? text.length : 0));
  const [trackedText, setTrackedText] = useState(text);

  if (text !== trackedText) {
    setTrackedText(text);
    if (reduced) {
      setCount(text.length);
    } else if (text.startsWith(trackedText) || trackedText.startsWith(text)) {
      setCount((current) => Math.min(current, text.length));
    } else {
      setCount(0);
    }
  }

  useEffect(() => {
    if (reduced || count >= text.length) {
      return;
    }
    const nextChar = text[count] ?? "";
    const isPause = nextChar === "\n" || PUNCTUATION_PATTERN.test(nextChar);
    const step = isPause || nextChar === " " ? 1 : 2;
    const id = window.setTimeout(() => {
      setCount((current) => Math.min(current + step, text.length));
      onProgress?.();
    }, typingDelay(nextChar));
    return () => window.clearTimeout(id);
  }, [count, text, onProgress, reduced]);

  const shown = text.slice(0, Math.min(count, text.length));
  return { shown, typing: !reduced && count < text.length };
}

/**
 * Types each label in order, using the same pace as a reply.
 * Reduced motion marks every label finished immediately.
 * `finished` is how many labels have typed out.
 */
function useSequentialTypedReveal(
  labels: readonly string[],
  onProgress?: () => void,
): { reduced: boolean; finished: number; shown: string; typing: boolean } {
  const [reduced] = useState(() => prefersReducedMotion());
  const [finished, setFinished] = useState(0);
  const activeLabel = reduced || finished >= labels.length ? "" : labels[finished];
  const typed = useTypedReveal(activeLabel, onProgress);

  useEffect(() => {
    if (reduced || !activeLabel || typed.typing || typed.shown !== activeLabel) {
      return;
    }
    // Let the finished label paint before the next one starts typing.
    const id = window.setTimeout(() => {
      setFinished((current) => (current === finished ? current + 1 : current));
    }, 0);
    return () => window.clearTimeout(id);
  }, [reduced, activeLabel, typed.typing, typed.shown, finished]);

  return { reduced, finished, shown: typed.shown, typing: typed.typing };
}
