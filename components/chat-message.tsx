"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { cn } from "cn";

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

/** Streamed assistant reply body with pending indicator, typewriter reveal, and Ask Ben footer. */
export function AssistantReply({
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
