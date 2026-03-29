import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { createSession, submitTurn } from "./game.mjs";
import { CASE } from "./data.mjs";
import { createProvider, describeProviderEnv, getPublicProviderInfo } from "./providers.mjs";

async function loadDotEnv() {
  try {
    const envPath = join(process.cwd(), ".env");
    const raw = await readFile(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const index = trimmed.indexOf("=");
      if (index === -1) {
        continue;
      }
      const key = trimmed.slice(0, index).trim();
      const value = trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, "");
      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
  } catch {
    return;
  }
}

await loadDotEnv();

const sessions = new Map();
const publicDir = join(process.cwd(), "play", "public");
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
let provider = null;
let providerInitError = null;

try {
  provider = createProvider();
} catch (error) {
  providerInitError = error instanceof Error ? error.message : "Unknown provider initialization error.";
}

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function serializeSession(state) {
  return {
    sessionId: state.sessionId,
    caseId: state.caseId,
    phase: state.phase,
    turnCount: state.turnCount,
    canAdvancePhase: state.canAdvancePhase,
    canAccuse: state.canAccuse,
    askedNpcIds: state.askedNpcIds,
    unlockedClueIds: state.unlockedClueIds,
    discoveredFactIds: state.discoveredFactIds,
    transcript: state.transcript,
    suspects: CASE.suspects,
    clues: CASE.clues.filter((clue) => state.unlockedClueIds.includes(clue.id))
  };
}

async function serveStatic(req, res) {
  const path = req.url === "/" ? "/index.html" : req.url;
  const filePath = join(publicDir, path);
  const file = await readFile(filePath);
  res.writeHead(200, {
    "content-type": contentTypes[extname(filePath)] || "application/octet-stream"
  });
  res.end(file);
}

const server = createServer(async (req, res) => {
  try {
    if (!req.url || !req.method) {
      sendJson(res, 400, { error: "Bad request." });
      return;
    }

    if (req.method === "GET" && (req.url === "/" || req.url.startsWith("/app.js") || req.url.startsWith("/styles.css"))) {
      await serveStatic(req, res);
      return;
    }

    if (req.method === "GET" && req.url === "/api/case") {
      sendJson(res, 200, {
        case: CASE,
        provider: getPublicProviderInfo(),
        providerEnv: describeProviderEnv(),
        providerInitError
      });
      return;
    }

    if (req.method === "POST" && req.url === "/api/session") {
      const state = createSession();
      sessions.set(state.sessionId, state);
      sendJson(res, 201, { session: serializeSession(state) });
      return;
    }

    if (req.method === "GET" && req.url.startsWith("/api/session/")) {
      const sessionId = req.url.split("/").pop();
      const state = sessions.get(sessionId);
      if (!state) {
        sendJson(res, 404, { error: "Session not found." });
        return;
      }
      sendJson(res, 200, { session: serializeSession(state) });
      return;
    }

    if (req.method === "POST" && req.url.startsWith("/api/session/") && req.url.endsWith("/turn")) {
      const [, , , sessionId] = req.url.split("/");
      const state = sessions.get(sessionId);
      if (!state) {
        sendJson(res, 404, { error: "Session not found." });
        return;
      }
      const body = await readBody(req);
      if (!body.input || typeof body.input !== "string") {
        sendJson(res, 400, { error: "Missing input." });
        return;
      }
      if (!provider) {
        sendJson(res, 500, { error: providerInitError || "Provider is not available." });
        return;
      }
      const result = await submitTurn(state, body.input, provider);
      sessions.set(sessionId, result.state);
      sendJson(res, 200, {
        action: result.action,
        reply: result.reply,
        newlyUnlocked: result.newlyUnlocked,
        session: serializeSession(result.state),
        provider: getPublicProviderInfo()
      });
      return;
    }

    sendJson(res, 404, { error: "Not found." });
  } catch (error) {
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : "Unknown server error."
    });
  }
});

server.listen(port, host, () => {
  const publicProvider = getPublicProviderInfo();
  console.log(`AI Mystery Game demo running at http://${host}:${port}`);
  console.log(`AI provider: ${publicProvider.mode} (${publicProvider.model})`);
  if (providerInitError) {
    console.log(`AI provider init error: ${providerInitError}`);
  }
});
