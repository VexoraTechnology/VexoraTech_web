// Reads and checks the server's settings once at startup, so a typo fails early with a clear message instead of showing up later
// as odd behavior. Every value comes from the environment or server/.env* files; nothing secret is ever written into the browser bundle.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { isValidEmail } from "../src/lib/footer-utils.ts";
import { parseAccessKey } from "./web3forms.ts";

/** The files loaded for a production run, most specific first. */
const PRODUCTION_ENV_FILES = [".env.production.local", ".env.production", ".env.local", ".env"] as const;
/** The files loaded during local development (`npm run dev`), most specific first. */
const DEVELOPMENT_ENV_FILES = [".env.development.local", ".env.development", ".env.local", ".env"] as const;

export type EnvMode = "production" | "development";

/**
 * Copies settings from the server/.env* files into `target` (the process environment by default).
 *
 * Anything that is already set wins, so a host's own settings beat the files, and a more specific file beats a general one. A missing
 * file is normal. Returns the names it added (never the values).
 */
export function loadEnvFiles(
  directory: string,
  target: Record<string, string | undefined> = process.env,
  mode: EnvMode = "production",
): string[] {
  const files = mode === "development" ? DEVELOPMENT_ENV_FILES : PRODUCTION_ENV_FILES;
  const added: string[] = [];
  for (const file of files) {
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
  readonly web3formsAccessKey: string;
  readonly rateLimit: number;
  readonly rateWindowMs: number;
  /** Server-side newsletter destination ("/api/newsletter" for the dev mock or an external http(s) endpoint). */
  readonly newsletterEndpoint: string;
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

function parseNewsletterEndpoint(raw: string | undefined): string {
  const value = raw?.trim() ?? "";
  if (!value) return "";
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("NEWSLETTER_ENDPOINT must be /api/newsletter or a full address such as https://example.com/subscribe.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("NEWSLETTER_ENDPOINT must start with https://, http://, or /.");
  }
  return url.href;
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

  const rawWeb3FormsKey = source.WEB3FORMS_ACCESS_KEY?.trim() ?? "";
  const web3formsAccessKey = parseAccessKey(rawWeb3FormsKey);
  if (rawWeb3FormsKey && !web3formsAccessKey) {
    throw new Error("WEB3FORMS_ACCESS_KEY is not a Web3Forms access key. It should be letters and digits in groups of 8-4-4-4-12, copied from your Web3Forms dashboard.");
  }
  if (web3formsAccessKey && mailSettings === 3) {
    throw new Error("Use either Resend (RESEND_API_KEY and the two addresses) or Web3Forms (WEB3FORMS_ACCESS_KEY) for email notifications, not both, or every inquiry would be emailed twice.");
  }

  return {
    port: whole(source, "PORT", 3000, 1, 65535),
    siteUrl: origin(source.SITE_URL, "SITE_URL"),
    trustedProxyHops: proxyHops(source.TRUST_PROXY),
    dbPath: source.CONTACT_DB_PATH?.trim() || "data/inquiries.sqlite",
    resendApiKey,
    contactToEmail,
    contactFromEmail,
    web3formsAccessKey,
    rateLimit: whole(source, "CONTACT_RATE_LIMIT", 5, 1, 1000),
    rateWindowMs: whole(source, "CONTACT_RATE_WINDOW_MS", 900_000, 1000, 86_400_000),
    newsletterEndpoint: parseNewsletterEndpoint(source.NEWSLETTER_ENDPOINT),
  };
}

export function isMailConfigured(env: ServerEnv): boolean {
  return Boolean(env.resendApiKey && env.contactToEmail && env.contactFromEmail);
}

export function isWeb3FormsConfigured(env: ServerEnv): boolean {
  return Boolean(env.web3formsAccessKey);
}

export function isNewsletterConfigured(env: ServerEnv): boolean {
  return Boolean(env.newsletterEndpoint);
}
