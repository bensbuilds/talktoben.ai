// Stand-in for GET /api/profile and POST /api/chat.
// Next.js loads the profile in the server process, so browser route stubs never see that
// request. Every frontend under test calls this process instead of OpenAI.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const contract = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "fixture-profile.json"), "utf8"),
);

const port = Number(process.env.FIXTURE_API_PORT ?? "8099");

function corsHeaders(request) {
  const origin = request.headers.origin;
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Accept, Content-Type",
    Vary: "Origin",
  };
}

function sseEvent(event, data) {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

function chatStream() {
  const reply = contract.reply;
  const midpoint = Math.ceil(reply.length / 2);
  return (
    sseEvent("token", { text: reply.slice(0, midpoint) }) +
    sseEvent("token", { text: reply.slice(midpoint) }) +
    sseEvent("done", {})
  );
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on("data", (chunk) => chunks.push(chunk));
    request.on("end", () => resolve(Buffer.concat(chunks)));
    request.on("error", reject);
  });
}

function send(response, status, headers, body) {
  response.writeHead(status, headers);
  response.end(body);
}

async function handle(request, response) {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");
  const cors = corsHeaders(request);

  if (request.method === "OPTIONS") {
    send(response, 204, cors);
    return;
  }

  if (request.method === "GET" && url.pathname === "/health") {
    send(response, 200, { ...cors, "Content-Type": "application/json" }, '{"status":"ok"}');
    return;
  }

  if (request.method === "GET" && url.pathname === "/api/profile") {
    const audience = url.searchParams.get("for")?.trim() ?? "";
    const profile =
      audience !== "" && contract.audienceProfile ? contract.audienceProfile : contract.profile;
    send(
      response,
      200,
      { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
      JSON.stringify(profile),
    );
    return;
  }

  if (request.method === "POST" && url.pathname === "/api/chat") {
    await readBody(request);
    send(
      response,
      200,
      {
        ...cors,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
      chatStream(),
    );
    return;
  }

  send(response, 404, { ...cors, "Content-Type": "text/plain" }, "Not found");
}

const server = createServer((request, response) => {
  handle(request, response).catch((error) => {
    const message = error instanceof Error ? error.message : "Fixture API failed";
    if (!response.headersSent) {
      send(response, 500, { "Content-Type": "text/plain" }, message);
      return;
    }
    response.end();
  });
});

server.on("error", (error) => {
  console.error(`Fixture API failed to listen on ${port}: ${error.message}`);
  process.exit(1);
});

server.listen(port, "127.0.0.1");
