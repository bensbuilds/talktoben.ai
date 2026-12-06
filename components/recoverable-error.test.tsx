/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecoverableError } from "@/components/recoverable-error";
import {
  clearStaleAssetReload,
  isStaleAssetError,
  reloadPage,
  reloadStaleAsset,
} from "@/lib/stale-asset";

vi.mock("@/lib/stale-asset", () => ({
  reloadStaleAsset: vi.fn(),
  isStaleAssetError: vi.fn(),
  clearStaleAssetReload: vi.fn(),
  reloadPage: vi.fn(),
}));

describe("RecoverableError", () => {
  afterEach(() => {
    cleanup();
    vi.mocked(reloadStaleAsset).mockReset();
    vi.mocked(isStaleAssetError).mockReset();
    vi.mocked(clearStaleAssetReload).mockReset();
    vi.mocked(reloadPage).mockReset();
  });

  it("reloads once on mount when the failure is a stale chunk", () => {
    const error = new Error("Loading chunk 3 failed");
    render(<RecoverableError error={error} retry={vi.fn()} />);
    expect(reloadStaleAsset).toHaveBeenCalledWith(error);
  });

  it("asks the route to retry when the failure is not a stale chunk", async () => {
    vi.mocked(isStaleAssetError).mockReturnValue(false);
    const retry = vi.fn();
    render(<RecoverableError error={new Error("profile failed")} retry={retry} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
    expect(clearStaleAssetReload).not.toHaveBeenCalled();
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("clears the one-shot flag and reloads when the visitor tries a stale chunk again", async () => {
    vi.mocked(isStaleAssetError).mockReturnValue(true);
    render(<RecoverableError error={new Error("Loading chunk 3 failed")} retry={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(clearStaleAssetReload).toHaveBeenCalledOnce();
    expect(reloadPage).toHaveBeenCalledOnce();
  });
});
