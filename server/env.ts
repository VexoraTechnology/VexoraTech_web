// Reads and checks the server's settings once at startup, so a typo fails early with a clear message instead of showing up later
// as odd behavior. Every value comes from the environment (see .env.example); nothing secret is ever written into the browser bundle.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { isValidEmail } from "../src/lib/footer-utils.ts";
import { WEB3FORMS_ORIGIN, parseAccessKey } from "../src/lib/web3forms.ts";

/** The files Vite reads for a production build, most important first. */
const ENV_FILES = [".env.production.local", ".env.production", ".env.local", ".env"] as const;

/**
 * Copies settings from the project's .env files into `target` (the process environment by default), so `npm start` sees the same
 * values that `npm run build` did. That matters for VITE_WEB3FORMS_ACCESS_KEY: the build puts the key into the page, and the server
 * has to know about it too, or its Content-Security-Policy would stop the browser from reaching Web3Forms.
 *
 * Anything that is already set wins, so a host's own settings beat the files, and a more specific file beats a general one. A missing
 * file is normal. Returns the names it added (never the values).
 */
export function loadEnvFiles(directory: string, target: Record<string, string | undefined> = process.env): string[] {
  const added: string[] = [];
  for (const file of ENV_FILES) {
    const path = join(directory, file);
    if (!existsSync(path)) continue;
    for (const [name, value] of Object.entries(parseEnv(readFileSync(path, "utf8")))) {
      if (value === undefined || target[name] !== undefined) continue;
      target[name] = value;
      added.push(name);
    }
  }
  return added;
}

export interface ServerEnv {
  readonly port: number;
  /** Public origin such as https://example.com, or "" to derive it from each request. */
  readonly siteUrl: string;
  /** How many reverse proxies sit in front of this server. 0 means none, so forwarded headers are ignored. */
  readonly trustedProxyHops: number;
  readonly dbPath: string;
  readonly resendApiKey: string;
  readonly contactToEmail: string;
  readonly contactFromEmail: string;
  readonly rateLimit: number;
  readonly rateWindowMs: number;
  /** Origin of an external newsletter endpoint, so the page's Content-Security-Policy allows the footer form to reach it. */
  readonly newsletterOrigin: string;
  /**
   * The Web3Forms API origin when VITE_WEB3FORMS_ACCESS_KEY is set, so the Content-Security-Policy lets the browser send the email
   * request. The key itself is only used by the browser build and is deliberately not kept here.
   */
  readonly web3formsOrigin: string;
}

type Source = Readonly<Record<string, string | undefined>>;

function whole(source: Source, name: string, fallback: number, min: number, max: number): number {
  const raw = source[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}.`);
  }
  return value;
}

function origin(raw: string | undefined, name: string): string {
  const value = raw?.trim();
  if (!value) return "";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a full address such as https://example.com.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error(`${name} must start with https:// or http://.`);
  return url.origin;
}

function proxyHops(raw: string | undefined): number {
  const value = raw?.trim().toLowerCase() ?? "";
  if (value === "" || value === "false" || value === "0") return 0;
  if (value === "true") return 1;
  const hops = Number(value);
  if (Number.isInteger(hops) && hops >= 1 && hops <= 5) return hops;
  throw new Error("TRUST_PROXY must be false, true, or the number of proxies (1 to 5) in front of this server.");
}

export function readEnv(source: Source = process.env): ServerEnv {
  const resendApiKey = source.RESEND_API_KEY?.trim() ?? "";
  const contactToEmail = source.CONTACT_TO_EMAIL?.trim() ?? "";
  const contactFromEmail = source.CONTACT_FROM_EMAIL?.trim() ?? "";

  const mailSettings = [resendApiKey, contactToEmail, contactFromEmail].filter(Boolean).length;
  if (mailSettings !== 0 && mailSettings !== 3) {
    throw new Error("Set all of RESEND_API_KEY, CONTACT_TO_EMAIL and CONTACT_FROM_EMAIL to enable email notifications, or none of them.");
  }
  if (contactToEmail && !isValidEmail(contactToEmail)) throw new Error("CONTACT_TO_EMAIL is not a valid email address.");
  if (contactFromEmail && !isValidEmail(contactFromEmail)) throw new Error("CONTACT_FROM_EMAIL is not a valid email address.");

  const web3formsKey = source.VITE_WEB3FORMS_ACCESS_KEY?.trim() ?? "";
  if (web3formsKey && !parseAccessKey(web3formsKey)) {
    throw new Error("VITE_WEB3FORMS_ACCESS_KEY is not a Web3Forms access key. It should be letters and digits in groups of 8-4-4-4-12, copied from your Web3Forms dashboard.");
  }
  if (web3formsKey && mailSettings === 3) {
    throw new Error("Use either Resend (RESEND_API_KEY and the two addresses) or Web3Forms (VITE_WEB3FORMS_ACCESS_KEY) for email notifications, not both, or every inquiry would be emailed twice.");
  }

  let newsletterOrigin = "";
  const endpoint = source.VITE_NEWSLETTER_ENDPOINT?.trim() ?? "";
  if (/^https?:\/\//i.test(endpoint)) newsletterOrigin = origin(endpoint, "VITE_NEWSLETTER_ENDPOINT");

  return {
    port: whole(source, "PORT", 3000, 1, 65535),
    siteUrl: origin(source.SITE_URL, "SITE_URL"),
    trustedProxyHops: proxyHops(source.TRUST_PROXY),
    dbPath: source.CONTACT_DB_PATH?.trim() || "data/inquiries.sqlite",
    resendApiKey,
    contactToEmail,
    contactFromEmail,
    rateLimit: whole(source, "CONTACT_RATE_LIMIT", 5, 1, 1000),
    rateWindowMs: whole(source, "CONTACT_RATE_WINDOW_MS", 900_000, 1000, 86_400_000),
    newsletterOrigin,
    web3formsOrigin: web3formsKey ? WEB3FORMS_ORIGIN : "",
  };
}

export function isMailConfigured(env: ServerEnv): boolean {
  return Boolean(env.resendApiKey && env.contactToEmail && env.contactFromEmail);
}
