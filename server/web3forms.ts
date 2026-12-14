// Server-side Web3Forms integration (https://web3forms.com).
// Kept strictly on the server so WEB3FORMS_ACCESS_KEY never reaches the browser bundle or client responses.
import { company } from "../src/config/company.ts";
import type { ContactInput } from "../src/lib/validation.ts";

export const WEB3FORMS_ORIGIN = "https://api.web3forms.com";
export const WEB3FORMS_ENDPOINT = `${WEB3FORMS_ORIGIN}/submit`;

/** Web3Forms access keys are UUIDs (its documentation says the access key and the form ID are the same value). */
const ACCESS_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The access key as copied from the Web3Forms dashboard, or "" when the value is empty or does not look like one.
 * Spaces and quotes around it are ignored, since both are easy to paste into a settings screen by accident.
 */
export function parseAccessKey(raw: string | undefined | null): string {
  const value = (raw ?? "").trim().replace(/^["']+|["']+$/g, "").trim();
  return ACCESS_KEY.test(value) ? value : "";
}

function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * The JSON body Web3Forms expects. `access_key`, `subject` and `from_name` are its own fields; `email` becomes the reply-to address;
 * every other field is listed in the email as written. Empty optional answers are left out so the email stays short.
 * The honeypot and timer fields are for our own server only and are not sent.
 */
export function buildWeb3FormsEmail(input: ContactInput, serviceTitle: string, accessKey: string): Record<string, string> {
  const name = oneLine(input.fullName);
  const service = oneLine(serviceTitle) || oneLine(input.serviceRequired);
  const body: Record<string, string> = {
    access_key: accessKey,
    subject: `New inquiry from ${name.slice(0, 60)} (${service})`,
    from_name: `${company.name} website`,
    name,
    email: input.email.trim(),
  };
  const company_ = oneLine(input.companyName);
  const phone = oneLine(input.phone);
  const budget = oneLine(input.estimatedBudget);
  if (company_) body.company = company_;
  if (phone) body.phone = phone;
  body.service = service;
  if (budget) body.budget = budget;
  body.message = input.projectDescription.trim();
  return body;
}
