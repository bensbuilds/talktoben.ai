"use client";

import { useEffect } from "react";
import {
  clearStaleAssetReload,
  isStaleAssetError,
  reloadPage,
  reloadStaleAsset,
} from "@/lib/stale-asset";

/**
 * Shown when a route or the root layout throws.
 * A stale `/_next/static` chunk reloads the tab once; any other error stays here.
 */
export function RecoverableError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    reloadStaleAsset(error);
  }, [error]);

  function onTryAgain() {
    if (isStaleAssetError(error)) {
      clearStaleAssetReload();
      reloadPage();
      return;
    }
    retry();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-xl font-semibold tracking-tight">This page hit a loading error</h1>
      <p className="text-sm leading-6 text-muted-foreground">
        Reload the page. That picks up a fresh copy when a deploy is still rolling out.
      </p>
      <button
        type="button"
        onClick={onTryAgain}
        className="inline-flex h-8 items-center rounded-lg bg-foreground px-3 text-sm font-medium text-background"
      >
        Try again
      </button>
    </main>
  );
}
