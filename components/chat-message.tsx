"use client";

import { useEffect, useState, type ReactNode } from "react";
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
export function ChatBubble({ className, children }: { className?: string; children: ReactNode }) {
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

/** Streamed assistant reply: Markdown body, profile project cards, opening questions, and Ask Ben footer. */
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
  /** Called as each typed step lands, so the transcript can follow the caret. */
  onProgress?: () => void;
  /** Approved sites. A card renders only when the typed text contains that site's URL. */
  projects?: readonly ProjectCard[];
  /** Role questions from the opening message, rendered as buttons instead of a list. */
  prompts?: readonly string[];
  /** Sends a prompt as the visitor's next message. */
  onPrompt?: (question: string) => void;
  /** Disables prompt buttons while a reply is in flight. */
  promptsDisabled?: boolean;
}) {
  const { shown, typing } = useTypedReveal(text, onProgress);

  if (!text && pending) {
    return (
      <p className="whitespace-pre-wrap break-words text-sm leading-7">
        <PendingDots />
      </p>
    );
  }

  const cards = projectsMentionedInReply(shown, projects);
  const showCaret = pending || typing;

  return (
    <>
      <div className={cn("break-words text-sm leading-7", showCaret && "is-typing")}>
        <AssistantMarkdown text={shown} />
      </div>
      {cards.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-2">
          {cards.map((project) => (
            <li key={project.id}>
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.name}. ${project.summary}`}
                className={replyCardClassName}
              >
                <span className="block text-sm font-medium text-brand">{project.name}</span>
                <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                  {project.summary}
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
      {prompts.length > 0 && onPrompt ? (
        <ul className="mt-3 flex flex-col gap-2">
          {prompts.map((prompt) => (
            <li key={prompt}>
              <button
                type="button"
                disabled={promptsDisabled}
                onClick={() => onPrompt(prompt)}
                className={cn(
                  replyCardClassName,
                  "w-full cursor-pointer text-left disabled:cursor-not-allowed disabled:opacity-50",
                )}
              >
                <span className="block text-sm font-medium text-brand">{prompt}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {showAskBen && !pending && !typing ? (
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
