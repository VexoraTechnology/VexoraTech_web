// POST /api/contact. The order matters and is deliberate:
//   method, origin and content type -> size-capped JSON body -> spam traps -> validation -> rate limit -> save -> answer -> email.
// Success is reported only after the inquiry is in the database. Email is a best-effort extra and never delays the answer.
import type { IncomingMessage, ServerResponse } from "node:http";
import { checkSubmission, contactMessages, validateContact } from "../src/lib/validation.ts";
import type { InquiryStore } from "./db.ts";
import type { ServerEnv } from "./env.ts";
import { BodyTooLargeError, clientAddress, isSameOrigin, readBody, sendJson } from "./http.ts";
import type { MailSender } from "./mail.ts";
import type { RateLimiter } from "./rate-limit.ts";

export const MAX_BODY_BYTES = 32 * 1024;
const VALIDATION_MESSAGE = "Please check the highlighted fields and try again.";

export interface ContactDeps {
  readonly env: ServerEnv;
  readonly store: InquiryStore;
  readonly limiter: RateLimiter;
  readonly mail: MailSender;
  readonly now?: () => number;
}

/** Resolves after the response has been sent and the email attempt (if any) has finished. */
export async function handleContact(req: IncomingMessage, res: ServerResponse, deps: ContactDeps): Promise<void> {
  const { env, store, limiter, mail, now = Date.now } = deps;

  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, message: contactMessages.failed }, { Allow: "POST" });
    return;
  }
  if (!isSameOrigin(req, env.siteUrl)) {
    sendJson(res, 403, { ok: false, message: contactMessages.failed });
    return;
  }
  const type = (req.headers["content-type"] ?? "").split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") {
    sendJson(res, 415, { ok: false, message: contactMessages.failed });
    return;
  }

  let raw: string;
  try {
    raw = await readBody(req, MAX_BODY_BYTES);
  } catch (error) {
    if (error instanceof BodyTooLargeError) sendJson(res, 413, { ok: false, message: contactMessages.failed }, { Connection: "close" });
    else sendJson(res, 400, { ok: false, message: contactMessages.failed });
    return;
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    sendJson(res, 400, { ok: false, message: contactMessages.failed });
    return;
  }

  // Bots get the same generic answer whichever trap caught them, so it teaches them nothing.
  if (checkSubmission(body, now()) !== "ok") {
    sendJson(res, 400, { ok: false, message: contactMessages.failed });
    return;
  }

  const result = validateContact(body);
  if (!result.ok) {
    sendJson(res, 400, { ok: false, message: VALIDATION_MESSAGE, errors: result.errors });
    return;
  }

  const address = clientAddress(req, env.trustedProxyHops);
  const wait = limiter.retryAfter(address);
  if (wait > 0) {
    sendJson(res, 429, { ok: false, message: contactMessages.rateLimited }, { "Retry-After": String(wait) });
    return;
  }

  // Save and count with nothing asynchronous in between, so two requests at once cannot both slip under the limit.
  let id: number;
  try {
    id = store.save(result.value, new Date(now()));
    limiter.record(address);
  } catch {
    console.error("contact: could not save an inquiry");
    sendJson(res, 500, { ok: false, message: contactMessages.failed });
    return;
  }

  sendJson(res, 200, { ok: true, message: contactMessages.sent });

  try {
    store.setMailStatus(id, await mail(env, result.value));
  } catch {
    /* the inquiry is saved; a failed status update is not worth surfacing */
  }
}
