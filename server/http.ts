// Small HTTP helpers shared by the production server and the development plugin: response headers, body reading with a size
// cap, client address and origin checks.
import { isIP } from "node:net";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { TLSSocket } from "node:tls";

export class BodyTooLargeError extends Error {}

/** Reads a request body as text and stops as soon as it grows past `limit` bytes. */
export function readBody(req: IncomingMessage, limit: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers["content-length"]);
    if (Number.isFinite(declared) && declared > limit) {
      req.resume();
      reject(new BodyTooLargeError());
      return;
    }

    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        chunks.length = 0;
        req.removeAllListeners("data");
        req.resume();
        reject(new BodyTooLargeError());
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

export function sendJson(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(payload);
}

/** The address rate limiting is keyed on. Forwarded headers are believed only for the number of proxies you configured. */
export function clientAddress(req: IncomingMessage, trustedProxyHops: number): string {
  const direct = (req.socket.remoteAddress ?? "").replace(/^::ffff:/, "");
  if (trustedProxyHops > 0) {
    const header = req.headers["x-forwarded-for"];
    const list = (Array.isArray(header) ? header.join(",") : (header ?? "")).split(",").map((part) => part.trim()).filter(Boolean);
    // The proxy closest to us appends the address it saw last, so count from the right: earlier entries can be forged.
    const candidate = list[list.length - trustedProxyHops];
    if (candidate && isIP(candidate)) return candidate;
  }
  return direct || "unknown";
}

export function isSecureRequest(req: IncomingMessage, trustedProxyHops: number): boolean {
  if ((req.socket as TLSSocket).encrypted === true) return true;
  if (trustedProxyHops <= 0) return false;
  const header = req.headers["x-forwarded-proto"];
  const value = (Array.isArray(header) ? header[0] : header) ?? "";
  return value.split(",")[0]?.trim().toLowerCase() === "https";
}

/**
 * Cross-site protection for the form endpoint. A browser always sends Origin on a cross-site POST, so a request whose Origin is
 * neither this host nor the configured site is refused. Requests with no Origin (scripts, curl) are not browsers and carry no
 * visitor's cookies, so there is nothing to forge.
 */
export function isSameOrigin(req: IncomingMessage, siteUrl: string): boolean {
  const origin = req.headers.origin;
  if (origin) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      return false;
    }
    return parsed.host === req.headers.host || (siteUrl !== "" && parsed.origin === siteUrl);
  }
  const fetchSite = req.headers["sec-fetch-site"];
  return fetchSite === undefined || fetchSite === "same-origin" || fetchSite === "none";
}

const HOST = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$|^\[[0-9a-f:]+\](:\d{1,5})?$/i;

/** This request's own origin, used only when SITE_URL is not configured. The Host header is client-supplied, so it is checked. */
export function requestOrigin(req: IncomingMessage, trustedProxyHops: number): string {
  const host = (req.headers.host ?? "").trim();
  const safeHost = HOST.test(host) ? host : "localhost";
  return `${isSecureRequest(req, trustedProxyHops) ? "https" : "http"}://${safeHost}`;
}

interface HeaderOptions {
  readonly secure: boolean;
  /** Extra origins the page may send requests to (an external newsletter endpoint). */
  readonly connectOrigins: readonly string[];
}

/** Headers for every response: a strict Content-Security-Policy, no framing, no sniffing, and HSTS over HTTPS. */
export function securityHeaders({ secure, connectOrigins }: HeaderOptions): Record<string, string> {
  const connect = ["'self'", ...connectOrigins].join(" ");
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    // The interface sets a few inline style attributes (animation values), so inline styles are allowed; scripts are not.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connect}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers: Record<string, string> = {
    "Content-Security-Policy": policy,
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
  if (secure) headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  return headers;
}
