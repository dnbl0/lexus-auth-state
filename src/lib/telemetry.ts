/** Lightweight telemetry / audit helper used by the local dev server.
 * Sends non-PII events to the dev middleware at /api/telemetry or /api/audit.
 *
 * The receiving endpoints only exist as Vite dev/preview middleware, so in a
 * static production build (e.g. GitHub Pages) there is nothing to POST to. We
 * gate the network calls on DEV to avoid a stream of 404s in production; swap
 * this for a real collector if you wire one up.
 */
const TELEMETRY_ENABLED =
  typeof import.meta !== "undefined" && Boolean(import.meta.env?.DEV);

/**
 * Fire-and-forget a POST without ever surfacing an error to the caller. The
 * rejection is attached to `.catch` (not a bare `void fetch(...)` inside a
 * synchronous try/catch, which would leak an unhandled promise rejection).
 */
function beacon(path: string, body: unknown): void {
  if (!TELEMETRY_ENABLED || typeof window === "undefined") return;
  void fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    /* swallow — telemetry must never break app flow */
  });
}

export async function logEvent(kind: string, payload: Record<string, unknown> = {}) {
  beacon("/api/telemetry", { kind, payload, ts: new Date().toISOString() });
}

export async function auditAction(action: string, data: Record<string, unknown> = {}) {
  beacon("/api/audit", { action, data, ts: new Date().toISOString() });
}

export async function requestHandoff(payload: Record<string, unknown> = {}) {
  // Handoff needs a real response, so it awaits — but a missing endpoint (prod)
  // or a network error resolves to `false` so the caller can show a fallback
  // (e.g. the concierge phone number) rather than hanging.
  if (!TELEMETRY_ENABLED || typeof window === "undefined") return false;
  try {
    const res = await fetch("/api/handoff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload, ts: new Date().toISOString() }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
