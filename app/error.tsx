"use client";

import { RecoverableError } from "@/components/recoverable-error";

/** Route-segment fallback. Keeps the root layout and reloads once for a stale chunk. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <RecoverableError error={error} retry={retry} />;
}
