/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DevtoolsPanel, openDevtoolsPanel } from "@/components/devtools-panel";
import { DEVTOOLS_OPEN_KEY } from "@/lib/devtools";

const assignLocation = vi.hoisted(() => vi.fn());
const probeRunner = vi.hoisted(() => ({
  run: undefined as ((...args: never[]) => Promise<unknown>) | undefined,
  real: undefined as ((...args: never[]) => Promise<unknown>) | undefined,
}));

vi.mock("@/lib/devtools", async () => {
  const actual = await vi.importActual<typeof import("@/lib/devtools")>("@/lib/devtools");
  probeRunner.real = actual.runDevtoolsProbe as never;
  probeRunner.run = probeRunner.real;
  return {
    ...actual,
    assignLocation,
    runDevtoolsProbe: (...args: never[]) => probeRunner.run!(...args),
  };
});

const BASE = "https://api.example.test";
const PYTHON = "https://api.python.example.test";

const fetchMock = vi.fn();

function pressShortcut(overrides: KeyboardEventInit = {}) {
  act(() => {
    window.dispatchEvent(
      new KeyboardEvent("keydown", {
        code: "KeyD",
        ctrlKey: true,
        altKey: true,
        ...overrides,
      }),
    );
  });
}

describe("DevtoolsPanel", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE);
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/");
    assignLocation.mockReset();
    probeRunner.run = probeRunner.real;
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("stays hidden until the shortcut, then closes again", () => {
    render(<DevtoolsPanel />);
    expect(
      screen.queryByRole("complementary", { name: "Developer tools" }),
    ).not.toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyD" }));
    });
    expect(
      screen.queryByRole("complementary", { name: "Developer tools" }),
    ).not.toBeInTheDocument();

    pressShortcut({ repeat: true });
    expect(
      screen.queryByRole("complementary", { name: "Developer tools" }),
    ).not.toBeInTheDocument();

    pressShortcut();
    expect(screen.getByRole("complementary", { name: "Developer tools" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Stay on Next.js frontend" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Switch to Angular frontend" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Stay on Go backend" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Switch to Python backend" })).toBeDisabled();
    expect(screen.getByRole("link", { name: "talktoben-api-go" })).toHaveAttribute(
      "href",
      "https://github.com/bensbuilds/talktoben-api-go",
    );
    expect(window.sessionStorage.getItem(DEVTOOLS_OPEN_KEY)).toBe("open");
    expect(document.getElementById("devtools-close")).toHaveFocus();

    pressShortcut();
    expect(
      screen.queryByRole("complementary", { name: "Developer tools" }),
    ).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(DEVTOOLS_OPEN_KEY)).toBeNull();
  });

  it("opens from ?devtools=1, then removes that flag", () => {
    window.history.replaceState(null, "", "/?devtools=1&theme=dark");
    render(<DevtoolsPanel />);

    expect(screen.getByRole("complementary", { name: "Developer tools" })).toBeInTheDocument();
    expect(window.location.search).toBe("?theme=dark");
    expect(window.sessionStorage.getItem(DEVTOOLS_OPEN_KEY)).toBe("open");
  });

  it("reopens when this tab already had it open", () => {
    window.sessionStorage.setItem(DEVTOOLS_OPEN_KEY, "open");
    render(<DevtoolsPanel />);
    expect(screen.getByRole("complementary", { name: "Developer tools" })).toBeInTheDocument();
  });

  it("closes from Escape and from the close button", async () => {
    const user = userEvent.setup();
    render(<DevtoolsPanel />);
    pressShortcut();

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(
      screen.queryByRole("complementary", { name: "Developer tools" }),
    ).not.toBeInTheDocument();

    pressShortcut();
    await user.click(screen.getByRole("button", { name: "Close developer tools" }));
    expect(
      screen.queryByRole("complementary", { name: "Developer tools" }),
    ).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(DEVTOOLS_OPEN_KEY)).toBeNull();
  });

  it("reloads onto the Python API and back to Go", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", PYTHON);
    render(<DevtoolsPanel />);
    pressShortcut();

    expect(screen.getByRole("button", { name: "Switch to Python backend" })).toBeEnabled();
    expect(screen.getByText(/api\.python\.example\.test/)).toBeInTheDocument();

    act(() => {
      screen.getByRole("button", { name: "Stay on Go backend" }).click();
    });
    expect(assignLocation).not.toHaveBeenCalled();

    act(() => {
      screen.getByRole("button", { name: "Switch to Python backend" }).click();
    });
    expect(assignLocation).toHaveBeenCalledWith("/?backend=python", expect.any(Function));
  });

  it("labels the Python twin and returns to Go", () => {
    vi.stubEnv("NEXT_PUBLIC_PYTHON_API_BASE_URL", PYTHON);
    window.history.replaceState(null, "", "/?backend=python");
    render(<DevtoolsPanel />);
    pressShortcut();

    expect(screen.getByRole("button", { name: "Stay on Python backend" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("link", { name: "talktoben-api-python" })).toHaveAttribute(
      "href",
      "https://github.com/bensbuilds/talktoben-api-python",
    );

    act(() => {
      screen.getByRole("button", { name: "Switch to Go backend" }).click();
    });
    expect(assignLocation).toHaveBeenCalledWith("/", expect.any(Function));
  });

  it("opens the Angular twin and keeps the active Next.js option idle", () => {
    window.history.replaceState(null, "", "http://localhost:3000/?backend=python&for=acme");
    render(<DevtoolsPanel />);
    pressShortcut();

    expect(screen.getByText(/localhost:4200/)).toBeInTheDocument();

    act(() => {
      screen.getByRole("button", { name: "Stay on Next.js frontend" }).click();
    });
    expect(assignLocation).not.toHaveBeenCalled();

    act(() => {
      screen.getByRole("button", { name: "Switch to Angular frontend" }).click();
    });
    expect(assignLocation).toHaveBeenCalledWith(
      "http://localhost:4200/?backend=python&for=acme&devtools=1",
      expect.any(Function),
    );
  });

  it("applies, rejects, and clears an audience id", async () => {
    const user = userEvent.setup();
    render(<DevtoolsPanel />);
    pressShortcut();

    await user.type(screen.getByLabelText("Audience id"), "123");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/slug/i);
    expect(assignLocation).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText("Audience id"));
    await user.type(screen.getByLabelText("Audience id"), "fixture-co");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(assignLocation).toHaveBeenCalledWith("/?for=fixture-co", expect.any(Function));
  });

  it("does not reload when the audience id is already applied, and clear removes it", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/?for=acme");
    render(<DevtoolsPanel />);
    pressShortcut();

    expect(screen.getByText("On this page: acme")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect(assignLocation).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(assignLocation).toHaveBeenCalledWith("/", expect.any(Function));
  });

  it("runs health and shows the response", async () => {
    const user = userEvent.setup();
    render(<DevtoolsPanel />);
    pressShortcut();

    await user.click(screen.getByRole("button", { name: "Run" }));
    const region = await screen.findByRole("region", { name: "API response" });
    expect(region.textContent).toContain('"status": "ok"');
    expect(region.textContent).toContain("GET 200");
    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE}/health`,
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    );
  });

  it("streams a chat probe and shows a network error", async () => {
    const user = userEvent.setup();
    render(<DevtoolsPanel />);
    pressShortcut();

    await user.selectOptions(screen.getByLabelText("Call"), "chat");
    await user.clear(screen.getByLabelText("Message"));
    expect(screen.getByRole("button", { name: "Run" })).toBeDisabled();

    await user.type(screen.getByLabelText("Message"), "Hello");
    fetchMock.mockResolvedValueOnce(new Response("event: token\ndata: hi\n\n", { status: 200 }));
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(await screen.findByText(/event: token/)).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      messages: [{ role: "user", content: "Hello" }],
    });

    fetchMock.mockRejectedValueOnce(new Error("offline"));
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(await screen.findByText("offline")).toBeInTheDocument();
  });

  it("asks before emailing Ben, and skips the send when cancelled", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<DevtoolsPanel />);
    pressShortcut();

    await user.selectOptions(screen.getByLabelText("Call"), "ask-ben");
    expect(screen.getByRole("button", { name: "Run" })).toBeDisabled();
    await user.type(screen.getByLabelText("Question"), "Where next?");
    await user.type(screen.getByLabelText("Reply"), "Columbus.");
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(confirm).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(fetchMock).toHaveBeenCalledWith(
      `${BASE}/api/ask-ben`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("copies a curl command and reports a clipboard failure", async () => {
    const user = userEvent.setup();
    render(<DevtoolsPanel />);
    pressShortcut();
    await user.click(screen.getByRole("button", { name: "Run" }));
    await screen.findByRole("region", { name: "API response" });

    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    await user.click(screen.getByRole("button", { name: "Copy curl" }));
    expect(await screen.findByText("Copied curl.")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining(`curl.exe -sS "${BASE}/health"`),
    );

    writeText.mockRejectedValueOnce(new Error("denied"));
    await user.click(screen.getByRole("button", { name: "Copy curl" }));
    expect(await screen.findByText(/Could not copy/)).toBeInTheDocument();
  });

  it("opens from the page and follows the navigation callback", () => {
    const assign = vi.fn();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...window.location, assign },
    });
    render(<DevtoolsPanel />);
    act(() => {
      openDevtoolsPanel();
    });
    expect(screen.getByRole("complementary", { name: "Developer tools" })).toBeInTheDocument();

    act(() => {
      screen.getByRole("button", { name: "Switch to Angular frontend" }).click();
    });
    const navigate = assignLocation.mock.calls.at(-1)?.[1] as (url: string) => void;
    navigate("http://localhost:4200/");
    expect(assign).toHaveBeenCalledWith("http://localhost:4200/");
  });

  it("leaves Python idle when this build has no Python URL, and ignores a repeated clear", () => {
    render(<DevtoolsPanel />);
    pressShortcut();
    fireEvent.click(screen.getByRole("button", { name: "Switch to Python backend" }));
    expect(assignLocation).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(assignLocation).not.toHaveBeenCalled();
  });

  it("ignores an unknown probe id and a non-error failure", async () => {
    const user = userEvent.setup();
    render(<DevtoolsPanel />);
    pressShortcut();
    fireEvent.change(screen.getByLabelText("Call"), { target: { value: "nope" } });
    expect(screen.getByLabelText("Call")).toHaveValue("health");

    fetchMock.mockRejectedValueOnce("down");
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(await screen.findByText("The request failed.")).toBeInTheDocument();
  });

  it("aborts the in-flight probe when the panel unmounts", async () => {
    let rejectFetch: (error: unknown) => void = () => {};
    fetchMock.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectFetch = reject;
        }),
    );
    const { unmount } = render(<DevtoolsPanel />);
    pressShortcut();
    fireEvent.click(screen.getByRole("button", { name: "Run" }));
    unmount();
    rejectFetch(new DOMException("stopped", "AbortError"));
    await Promise.resolve();

    window.sessionStorage.clear();
    rejectFetch = () => {};
    probeRunner.run = () =>
      new Promise((_resolve, reject) => {
        rejectFetch = reject;
      });
    const again = render(<DevtoolsPanel />);
    pressShortcut();
    fireEvent.click(screen.getByRole("button", { name: "Run" }));
    again.unmount();
    rejectFetch(new Error("late"));
    await Promise.resolve();
  });

  it("names an unknown host and a missing API URL", () => {
    const real = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { hostname: "", host: "", href: "http://localhost/", search: "", assign: vi.fn() },
    });
    try {
      vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
      render(<DevtoolsPanel />);
      pressShortcut();
      expect(screen.getByText(/unknown host/)).toBeInTheDocument();
      expect(screen.getByText(/NEXT_PUBLIC_API_BASE_URL is required/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Run" })).toBeDisabled();
    } finally {
      Object.defineProperty(window, "location", { configurable: true, value: real });
    }
  });

  it("shows a probe that throws, including one that is not an Error", async () => {
    const user = userEvent.setup();
    probeRunner.run = () => Promise.reject(new Error("boom"));
    render(<DevtoolsPanel />);
    pressShortcut();
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(await screen.findByText("boom")).toBeInTheDocument();

    probeRunner.run = () => Promise.reject("down");
    await user.click(screen.getByRole("button", { name: "Run" }));
    expect(await screen.findByText("The request failed.")).toBeInTheDocument();
  });

  it("renders closed during server render", () => {
    expect(renderToString(<DevtoolsPanel />)).toBe("");
  });
});
