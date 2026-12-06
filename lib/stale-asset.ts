/** sessionStorage flag so a stale-chunk reload happens once per tab. */
export const STALE_ASSET_RELOAD_KEY = "talktoben-chunk-reload";

/**
 * Text that means the HTML and `/_next/static` files came from different deploys.
 * Kept in one list so the boot script and the error screen use the same checks.
 */
export const STALE_ASSET_MARKERS = [
  "/_next/static/",
  "ChunkLoadError",
  "Loading chunk",
  "Failed to fetch dynamically imported module",
  "Importing a module script failed",
] as const;

/**
 * Inline boot script. Registers before hydration and reloads once when a
 * static script or stylesheet 404s during a rolling deploy.
 */
export const STALE_ASSET_BOOT_SCRIPT = `(function(){var KEY=${JSON.stringify(STALE_ASSET_RELOAD_KEY)};var MARKERS=${JSON.stringify(STALE_ASSET_MARKERS)};var reloading=false;function stale(value){if(typeof value!=="string")return false;for(var i=0;i<MARKERS.length;i++){if(value.indexOf(MARKERS[i])!==-1)return true;}return false;}function textFrom(event){var target=event&&event.target;if(target&&typeof target.src==="string"&&target.src)return target.src;if(target&&typeof target.href==="string"&&target.href)return target.href;var reason=event&&(event.reason||event.error);if(typeof reason==="string")return reason;if(reason&&typeof reason.message==="string")return (reason.name||"")+" "+reason.message;return event&&typeof event.message==="string"?event.message:"";}function recover(value){if(reloading||!stale(value))return;try{if(sessionStorage.getItem(KEY)==="1")return;sessionStorage.setItem(KEY,"1");}catch(e){return;}reloading=true;location.reload();}window.addEventListener("error",function(event){recover(textFrom(event));},true);window.addEventListener("unhandledrejection",function(event){recover(textFrom(event));});window.addEventListener("load",function(){if(reloading)return;try{sessionStorage.removeItem(KEY);}catch(e){}});})();`;

function textHasStaleAssetMarker(value: string): boolean {
  return STALE_ASSET_MARKERS.some((marker) => value.includes(marker));
}

/**
 * Whether `error` is a missing Next.js chunk from a deploy overlap.
 * Strings are accepted because script-load failures are URLs, not Error objects.
 */
export function isStaleAssetError(error: unknown): boolean {
  if (typeof error === "string") {
    return textHasStaleAssetMarker(error);
  }
  if (error instanceof Error) {
    return (
      error.name === "ChunkLoadError" || textHasStaleAssetMarker(`${error.name} ${error.message}`)
    );
  }
  return false;
}

function sessionStore(): Pick<Storage, "getItem" | "setItem" | "removeItem"> | null {
  if (typeof sessionStorage === "undefined") {
    return null;
  }
  return sessionStorage;
}

function pageReload(): (() => void) | null {
  if (typeof location === "undefined") {
    return null;
  }
  return () => location.reload();
}

/**
 * Reload once when `error` is a stale chunk. Returns true when a reload starts.
 * A second call in the same tab does nothing, so a real bug cannot loop.
 */
export function reloadStaleAsset(
  error: unknown,
  storage?: Pick<Storage, "getItem" | "setItem"> | null,
  reload?: () => void,
): boolean {
  if (!isStaleAssetError(error)) {
    return false;
  }
  const store = storage ?? sessionStore();
  const refresh = reload ?? pageReload();
  if (!store || !refresh) {
    return false;
  }
  try {
    if (store.getItem(STALE_ASSET_RELOAD_KEY) === "1") {
      return false;
    }
    store.setItem(STALE_ASSET_RELOAD_KEY, "1");
  } catch {
    return false;
  }
  refresh();
  return true;
}

/** Load the document again. Used when the visitor asks to retry a stale chunk. */
export function reloadPage(reload?: () => void): void {
  const refresh = reload ?? pageReload();
  if (!refresh) {
    return;
  }
  refresh();
}

/** Forget the one-shot reload so the visitor can ask for another full load. */
export function clearStaleAssetReload(storage?: Pick<Storage, "removeItem"> | null): void {
  const store = storage ?? sessionStore();
  if (!store) {
    return;
  }
  try {
    store.removeItem(STALE_ASSET_RELOAD_KEY);
  } catch {
    /* private mode */
  }
}
