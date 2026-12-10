"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import {
  completeRoleOverlaySteps,
  createRoleOverlay,
  noteRoleOverlayProgress,
  roleOverlayErrorMessage,
  roleOverlayPath,
  type RoleOverlayStepView,
} from "@/lib/role-overlay";

/**
 * Page that accepts a job posting URL, shows overlay progress, and opens the chat.
 */
export function RoleOverlayForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [steps, setSteps] = useState<RoleOverlayStepView[]>([]);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (running) {
      return;
    }
    const postingUrl = url.trim();
    setError("");
    setSteps([]);
    if (!postingUrl) {
      setError("Enter an https link to a job posting.");
      return;
    }
    setRunning(true);
    try {
      const result = await createRoleOverlay(postingUrl, {
        onProgress: (step) => {
          setSteps((current) => noteRoleOverlayProgress(current, step));
        },
      });
      setSteps((current) => completeRoleOverlaySteps(current));
      window.setTimeout(() => {
        router.push(roleOverlayPath(result.id));
      }, 600);
    } catch (caught) {
      setError(roleOverlayErrorMessage(caught));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <a className="skip-link" href="#role-url">
        Skip to role link
      </a>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-3 py-10 sm:px-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Create a role overlay
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Paste a job posting link. TalkToBen reads the public page, writes an overlay from it,
            and opens a chat framed for that role.
          </p>
          <p className="text-sm leading-6 text-muted-foreground">
            Tracked roles are in the{" "}
            <a
              href="https://docs.google.com/spreadsheets/d/1URrJMiuRYmvPCHID-L2xsfJhwjzqYlKXhmWZ-izEJz0/edit?gid=0#gid=0"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-2"
            >
              job applications
            </a>{" "}
            spreadsheet.
          </p>
        </div>
        <form className="flex flex-col gap-3" onSubmit={(event) => void onSubmit(event)}>
          <label htmlFor="role-url" className="text-sm font-medium text-foreground">
            Role URL
          </label>
          <input
            id="role-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            required
            placeholder="https://jobs.example.com/role/123"
            value={url}
            disabled={running}
            onChange={(event) => setUrl(event.target.value)}
            className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          />
          <Button type="submit" disabled={running}>
            {running ? "Creating overlay" : "Create overlay"}
          </Button>
        </form>
        {steps.length > 0 ? (
          <ol aria-live="polite" className="flex flex-col gap-2">
            {steps.map((step) => (
              <li key={step.step} className="flex items-center gap-2 text-sm text-foreground">
                <span
                  aria-hidden
                  className={step.status === "done" ? "text-brand" : "text-muted-foreground"}
                >
                  {step.status === "done" ? "✓" : "•"}
                </span>
                {step.label}
              </li>
            ))}
          </ol>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm leading-6 text-destructive">
            {error}
          </p>
        ) : null}
      </main>
    </div>
  );
}
