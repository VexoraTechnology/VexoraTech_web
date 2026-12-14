// POST /api/newsletter. Validates and rate-limits sign-ups on the server and forwards to NEWSLETTER_ENDPOINT without ever
// exposing the upstream endpoint URL or credentials to the browser.
import type { IncomingMessage, ServerResponse } from "node:http";
import { isValidEmail } from "../src/lib/footer-utils.ts";
import { isNewsletterConfigured, type ServerEnv } from "./env.ts";
import { BodyTooLargeError, clientAddress, isSameOrigin, readBody, sendJson } from "./http.ts";
import type { RateLimiter } from "./rate-limit.ts";

const MAX_BODY_BYTES = 4096;
const TIMEOUT_MS = 10_000;

export interface NewsletterDeps {
  readonly env: ServerEnv;
  readonly limiter: RateLimiter;
  readonly fetchImpl?: typeof fetch;
  readonly mockDelayMs?: number;
}

export async function handleNewsletter(req: IncomingMessage, res: ServerResponse, deps: NewsletterDeps): Promise<void> {
  const { env, limiter, fetchImpl = fetch, mockDelayMs = 0 } = deps;

  if (!isNewsletterConfigured(env)) {
    sendJson(res, 404, { ok: false });
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false }, { Allow: "POST" });
    return;
  }
  if (!isSameOrigin(req, env.siteUrl)) {
    sendJson(res, 403, { ok: false });
    return;
  }
  const type = (req.headers["content-type"] ?? "").split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") {
    sendJson(res, 415, { ok: false });
    return;
  }

  let raw: string;
  try {
    raw = await readBody(req, MAX_BODY_BYTES);
  } catch (error) {
    if (error instanceof BodyTooLargeError) sendJson(res, 413, { ok: false }, { Connection: "close" });
    else sendJson(res, 400, { ok: false });
    return;
  }

  let email: unknown;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      sendJson(res, 400, { ok: false });
      return;
    }
    email = (parsed as { email?: unknown }).email;
  } catch {
    sendJson(res, 400, { ok: false });
    return;
  }

  if (typeof email !== "string" || !isValidEmail(email)) {
    sendJson(res, 400, { ok: false });
    return;
  }

  const address = clientAddress(req, env.trustedProxyHops);
  const wait = limiter.retryAfter(address);
  if (wait > 0) {
    sendJson(res, 429, { ok: false }, { "Retry-After": String(wait) });
    return;
  }
  limiter.record(address);

  // Local mock destination (used by server/.env.development) answers 204 without leaving the server.
  if (env.newsletterEndpoint.startsWith("/")) {
    if (mockDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, mockDelayMs));
    res.writeHead(204, { "Cache-Control": "no-store" });
    res.end();
    return;
  }

  try {
    const response = await fetchImpl(env.newsletterEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: email.trim() }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`newsletter: upstream provider answered ${response.status}`);
      sendJson(res, 502, { ok: false });
      return;
    }
    res.writeHead(204, { "Cache-Control": "no-store" });
    res.end();
  } catch {
    console.error("newsletter: upstream provider could not be reached");
    sendJson(res, 502, { ok: false });
  }
}
