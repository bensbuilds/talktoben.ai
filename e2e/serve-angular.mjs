// Starts the Angular app once the fixture API is accepting requests.
// Playwright launches this in parallel with the fixture, so the wait comes first.
import { spawn } from "node:child_process";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const appDir = process.env.ANGULAR_APP_DIR;
if (!appDir) {
  console.error("ANGULAR_APP_DIR is required");
  process.exit(1);
}

const port = process.env.FIXTURE_API_PORT ?? "8099";
const healthUrl = `http://127.0.0.1:${port}/health`;
const deadline = Date.now() + 60_000;
let ready = false;

while (Date.now() < deadline) {
  try {
    const response = await fetch(healthUrl);
    if (response.ok) {
      ready = true;
      break;
    }
  } catch {
    // The fixture process is still starting.
  }
  await delay(250);
}

if (!ready) {
  console.error(`Fixture API did not answer ${healthUrl}`);
  process.exit(1);
}

const ng = join(appDir, "node_modules", "@angular", "cli", "bin", "ng.js");
const child = spawn(
  process.execPath,
  [ng, "serve", "--configuration", "e2e", "--host", "127.0.0.1", "--port", "4200"],
  { cwd: appDir, stdio: "inherit" },
);

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    child.kill(signal);
  });
}

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
