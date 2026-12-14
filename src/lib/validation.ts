// Contact form rules. The browser validates for fast feedback and POST /api/contact runs the same function again, because
// nothing the browser sends can be trusted. Keep this file free of DOM types and `import.meta` so Node can load it.
import { getServiceSlugs } from "../config/services.ts";
import { isValidEmail } from "./footer-utils.ts";

export const CONTACT_FIELDS = [
  "fullName",
  "email",
  "companyName",
  "phone",
  "serviceRequired",
  "estimatedBudget",
  "projectDescription",
] as const;

export type ContactField = (typeof CONTACT_FIELDS)[number];
export type ContactInput = Record<ContactField, string>;
export type ContactErrors = Partial<Record<ContactField, string>>;

export const contactLimits = {
  nameMin: 2,
  nameMax: 100,
  emailMax: 254,
  companyMax: 150,
  phoneMin: 7,
  phoneMax: 15,
  budgetMax: 100,
  messageMin: 20,
  messageMax: 4000,
  /** Submissions faster than this after the form appeared are treated as automated. */
  minFillMs: 3000,
} as const;

/** Approved microcopy first; the length messages follow the same plain voice. */
export const contactMessages = {
  required: "This field is required.",
  email: "Please enter a valid email address.",
  service: "Please select a service.",
  messageShort: "Your message is too short. Add a little more detail.",
  nameShort: `Please enter at least ${contactLimits.nameMin} characters.`,
  phone: "Please enter a valid phone number.",
  tooLong: (max: number) => `Please keep this under ${max.toLocaleString("en-US")} characters.`,
  sent: "Your inquiry has been sent successfully.",
  failed: "We couldn’t send your inquiry. Please try again.",
  rateLimited: "You have sent several inquiries in a short time. Please wait a little before trying again.",
} as const;

export interface ContactResponse {
  readonly ok: boolean;
  readonly message?: string;
  readonly errors?: ContactErrors;
}

export type ContactValidation =
  | { readonly ok: true; readonly value: ContactInput }
  | { readonly ok: false; readonly errors: ContactErrors };

const INVISIBLE_CHARACTERS = new RegExp("[\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u2064\\uFEFF]", "g");
const LINE_SEPARATORS = new RegExp("[\\u2028\\u2029]", "g");

// Removes ASCII control characters (and DEL) except the ones in `keep`. Done by code point rather than with a regular
// expression of control characters, which linters rightly flag.
function stripControls(value: string, keep: ReadonlySet<number>): string {
  let output = "";
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if ((code < 32 && !keep.has(code)) || code === 127) continue;
    output += character;
  }
  return output;
}

const NO_CONTROLS: ReadonlySet<number> = new Set();
const KEEP_NEWLINES: ReadonlySet<number> = new Set([9, 10]);

/** One-line fields: no line breaks (which also rules out email header injection), single spaces, trimmed. */
export function cleanSingleLine(value: string): string {
  const flattened = value
    .normalize("NFC")
    .replace(INVISIBLE_CHARACTERS, "")
    .replace(LINE_SEPARATORS, " ")
    .replace(/[\r\n\t]+/g, " ");
  return stripControls(flattened, NO_CONTROLS).replace(/\s+/g, " ").trim();
}

/** Multi-line text: keeps paragraphs and tabs, drops other control characters, limits blank runs. */
export function cleanMultiLine(value: string): string {
  const normalized = value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(LINE_SEPARATORS, "\n")
    .replace(INVISIBLE_CHARACTERS, "");
  return stripControls(normalized, KEEP_NEWLINES)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Optional phone number: digits with an optional leading +, spaces, dots, hyphens and brackets; 7 to 15 digits in total. */
export function isValidPhone(value: string): boolean {
  if (!/^\+?[\d\s().-]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length >= contactLimits.phoneMin && digits.length <= contactLimits.phoneMax;
}

/** Cleans and validates raw input (anything the browser or an API client sent). Returns clean values or field-level messages. */
export function validateContact(raw: unknown): ContactValidation {
  const source = isRecord(raw) ? raw : {};
  const value: ContactInput = {
    fullName: cleanSingleLine(asString(source.fullName)),
    email: cleanSingleLine(asString(source.email)),
    companyName: cleanSingleLine(asString(source.companyName)),
    phone: cleanSingleLine(asString(source.phone)),
    serviceRequired: cleanSingleLine(asString(source.serviceRequired)),
    estimatedBudget: cleanSingleLine(asString(source.estimatedBudget)),
    projectDescription: cleanMultiLine(asString(source.projectDescription)),
  };

  const errors: ContactErrors = {};

  if (!value.fullName) errors.fullName = contactMessages.required;
  else if (value.fullName.length < contactLimits.nameMin) errors.fullName = contactMessages.nameShort;
  else if (value.fullName.length > contactLimits.nameMax) errors.fullName = contactMessages.tooLong(contactLimits.nameMax);

  if (!value.email) errors.email = contactMessages.required;
  else if (value.email.length > contactLimits.emailMax || !isValidEmail(value.email)) errors.email = contactMessages.email;

  if (value.companyName.length > contactLimits.companyMax) errors.companyName = contactMessages.tooLong(contactLimits.companyMax);

  if (value.phone && !isValidPhone(value.phone)) errors.phone = contactMessages.phone;

  if (!value.serviceRequired || !getServiceSlugs().includes(value.serviceRequired)) errors.serviceRequired = contactMessages.service;

  if (value.estimatedBudget.length > contactLimits.budgetMax) errors.estimatedBudget = contactMessages.tooLong(contactLimits.budgetMax);

  if (!value.projectDescription) errors.projectDescription = contactMessages.required;
  else if (value.projectDescription.length < contactLimits.messageMin) errors.projectDescription = contactMessages.messageShort;
  else if (value.projectDescription.length > contactLimits.messageMax) {
    errors.projectDescription = contactMessages.tooLong(contactLimits.messageMax);
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value };
}

export type SubmissionCheck = "ok" | "honeypot" | "missing-timestamp" | "too-fast";

/**
 * Spam checks that do not depend on the visible fields. The form carries a hidden `honeypot` input that people never see or
 * fill, and a `submittedAt` timestamp taken when the form appeared.
 *
 * These are speed bumps for simple bots, not a guarantee. A timestamp in the future is accepted on purpose: it means the
 * visitor's clock runs ahead of the server's, and punishing that would block real people.
 */
export function checkSubmission(raw: unknown, now: number = Date.now()): SubmissionCheck {
  const source = isRecord(raw) ? raw : {};

  const trap = source.honeypot;
  if (trap !== undefined && trap !== null && trap !== "" && !(typeof trap === "string" && trap.trim() === "")) return "honeypot";

  const stamp = typeof source.submittedAt === "string" && source.submittedAt.trim() !== "" ? Number(source.submittedAt) : source.submittedAt;
  if (typeof stamp !== "number" || !Number.isFinite(stamp) || stamp <= 0) return "missing-timestamp";

  const elapsed = now - stamp;
  if (elapsed >= 0 && elapsed < contactLimits.minFillMs) return "too-fast";
  return "ok";
}
