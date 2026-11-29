import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { askBrain, checkBrain } from "./brain.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(here, "../app");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml"
};

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw new Error("Request body exceeds 1 MB.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

export function startAppServer({ host = process.env.MR_CODE_HOST || "127.0.0.1", port = Number(process.env.MR_CODE_PORT || 4173) } = {}) {
  const server = createServer(async (req, res) => {
    try {
      const pathname = new URL(req.url || "/", `http://${host}:${port}`).pathname;
      if (req.method === "GET" && pathname === "/api/health") {
        const models = await checkBrain();
        return send(res, 200, JSON.stringify({ ok: true, models: models.data || [] }));
      }
      if (req.method === "POST" && pathname === "/api/chat") {
        const body = await readBody(req);
        if (!Array.isArray(body.messages) || body.messages.length > 50) {
          return send(res, 400, JSON.stringify({ error: "messages must be an array of at most 50 items." }));
        }
        const mode = body.mode === "plan" ? "plan" : "ask";
        const system = mode === "plan"
          ? "You are Mr Code Plan mode. Produce an implementation plan only. Do not claim to edit files or run commands."
          : "You are Mr Code, a helpful local coding assistant. Explain clearly and do not claim to change project files.";
        const messages = [{ role: "system", content: system }];
        for (const item of body.messages) {
          if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") continue;
          messages.push({ role: item.role, content: item.content.slice(0, 20000) });
        }
        if (!messages.some(x => x.role === "user")) return send(res, 400, JSON.stringify({ error: "At least one user message is required." }));
        const message = await askBrain(messages);
        return send(res, 200, JSON.stringify({ content: message.content || "" }));
      }

      if (req.method === "GET") {
        const requested = pathname === "/" ? "index.html" : pathname.slice(1);
        if (requested.includes("..") || requested.includes("\\") || requested.startsWith("/")) {
          return send(res, 400, "Bad path", "text/plain; charset=utf-8");
        }
        const file = path.join(appDir, requested);
        const content = await readFile(file);
        return send(res, 200, content, mime[path.extname(file)] || "application/octet-stream");
      }
      return send(res, 404, JSON.stringify({ error: "Not found" }));
    } catch (error) {
      const message = error.message || String(error);
      const status = message.includes("ENOENT") ? 404 : 500;
      return send(res, status, JSON.stringify({ error: message }));
    }
  });

  server.listen(port, host, () => {
    console.log(`Mr Code app running at http://${host}:${port}`);
    console.log("Keep this terminal open. Press Ctrl+C to stop.");
  });
  return server;
}
