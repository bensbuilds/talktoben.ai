"use client";

import { RecoverableError } from "@/components/recoverable-error";
import "./globals.css";

/**
 * Root fallback, including errors in the root layout.
 * Replaces the document, so it brings its own html and body.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-background text-foreground">
        <RecoverableError error={error} retry={retry} />
      </body>
    </html>
  );
}
