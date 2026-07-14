import { defineConfig, loadEnv, type PluginOption } from "vite";
import react from "@vitejs/plugin-react";
// @ts-expect-error — plain .mjs core, no types needed here
import { createGeminiHandler } from "./server/gemini-proxy.mjs";
import { promises as fs } from "fs";
import path from "path";

/**
 * Same-origin Gemini proxy for `vite dev` and `vite preview`. Holds the
 * server-only GEMINI_API_KEY (never shipped to the browser) and enforces the
 * shared free-tier rate limit. Production uses the equivalent Cloudflare
 * Worker in worker/ — same core, same behaviour.
 */
function geminiProxy(env: Record<string, string>): PluginOption {
  const handler = createGeminiHandler({
    apiKey: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL || undefined,
    rpm: Number(env.GEMINI_MAX_RPM || 10),
    rpd: Number(env.GEMINI_MAX_RPD || 200),
  });

  const mount = (server: { middlewares: { use: Function } }) => {
    server.middlewares.use(
      "/api/gemini",
      (req: any, res: any, next: () => void) => {
        if (req.method !== "POST") return next();
        let body = "";
        req.on("data", (c: Buffer) => (body += c));
        req.on("end", async () => {
          const out = await handler(body);
          res.statusCode = out.status;
          res.setHeader("Content-Type", "application/json");
          res.end(out.body);
        });
      }
    );

    // Simple dev endpoints for telemetry, audit and handoff. These are
    // intentionally minimal for dev: they persist JSONL files under
    // ./dev-logs/ so developers can inspect telemetry and audit trails.
    const logsDir = path.resolve(process.cwd(), "dev-logs");
    // Best-effort ensure directory exists.
    fs.mkdir(logsDir, { recursive: true }).catch(() => {});
    server.middlewares.use((req: any, res: any, next: () => void) => {
      if (req.method !== "POST") return next();
      if (req.url === "/api/telemetry") {
        let body = "";
        req.on("data", (c: Buffer) => (body += c));
        req.on("end", () => {
          try {
            const j = JSON.parse(body);
            // eslint-disable-next-line no-console
            console.info("[telemetry]", j.kind || j, j.payload || j);
            // persist
            const line = JSON.stringify({ type: "telemetry", ts: new Date().toISOString(), body: j }) + "\n";
            void fs.appendFile(path.join(logsDir, "telemetry.log"), line).catch(() => {});
          } catch (e) {
            // eslint-disable-next-line no-console
            console.info("[telemetry] raw", body);
            const line = JSON.stringify({ type: "telemetry", ts: new Date().toISOString(), raw: body }) + "\n";
            void fs.appendFile(path.join(logsDir, "telemetry.log"), line).catch(() => {});
          }
          res.statusCode = 204;
          res.end();
        });
        return;
      }
      if (req.url === "/api/audit") {
        let body = "";
        req.on("data", (c: Buffer) => (body += c));
        req.on("end", () => {
          try {
            const j = JSON.parse(body);
            // eslint-disable-next-line no-console
            console.warn("[audit]", j.action || "audit", j.data || j);
            const line = JSON.stringify({ type: "audit", ts: new Date().toISOString(), body: j }) + "\n";
            void fs.appendFile(path.join(logsDir, "audit.log"), line).catch(() => {});
          } catch (e) {
            // eslint-disable-next-line no-console
            console.warn("[audit] raw", body);
            const line = JSON.stringify({ type: "audit", ts: new Date().toISOString(), raw: body }) + "\n";
            void fs.appendFile(path.join(logsDir, "audit.log"), line).catch(() => {});
          }
          res.statusCode = 204;
          res.end();
        });
        return;
      }
      if (req.url === "/api/handoff") {
        let body = "";
        req.on("data", (c: Buffer) => (body += c));
        req.on("end", () => {
          try {
            const j = JSON.parse(body);
            // eslint-disable-next-line no-console
            console.warn("[handoff request]", j.payload || j);
            const line = JSON.stringify({ type: "handoff", ts: new Date().toISOString(), body: j }) + "\n";
            void fs.appendFile(path.join(logsDir, "handoff.log"), line).catch(() => {});
          } catch (e) {
            // eslint-disable-next-line no-console
            console.warn("[handoff] raw", body);
            const line = JSON.stringify({ type: "handoff", ts: new Date().toISOString(), raw: body }) + "\n";
            void fs.appendFile(path.join(logsDir, "handoff.log"), line).catch(() => {});
          }
          res.statusCode = 202;
          res.end();
        });
        return;
      }
        if (req.url === "/api/agent-event") {
          let body = "";
          req.on("data", (c: Buffer) => (body += c));
          req.on("end", () => {
            try {
              const j = JSON.parse(body);
              // eslint-disable-next-line no-console
              console.log("[agent-event]", j.type || j, j.task || j);
              const line = JSON.stringify({ type: "agent-event", ts: new Date().toISOString(), body: j }) + "\n";
              void fs.appendFile(path.join(logsDir, "agent.log"), line).catch(() => {});
            } catch (e) {
              // eslint-disable-next-line no-console
              console.log("[agent-event] raw", body);
              const line = JSON.stringify({ type: "agent-event", ts: new Date().toISOString(), raw: body }) + "\n";
              void fs.appendFile(path.join(logsDir, "agent.log"), line).catch(() => {});
            }
            res.statusCode = 204;
            res.end();
          });
          return;
        }
      return next();
    });
  };

  return {
    name: "gemini-proxy",
    configureServer: mount,
    configurePreviewServer: mount,
  };
}

export default defineConfig(({ mode }) => {
  // Empty prefix → loads non-VITE_ vars too (e.g. GEMINI_API_KEY) for the proxy.
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), geminiProxy(env)],
    server: { port: 5173, open: false },
  };
});
