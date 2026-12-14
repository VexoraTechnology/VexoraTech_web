// Email notification through Web3Forms (https://web3forms.com), a form-to-email service.
//
// Why the browser sends it: Web3Forms is built to be called from the visitor's browser. Its documentation says a call from a server
// is refused ("403 This method is not allowed") unless the account is on a paid plan and the server's IP address has been added to
// its safelist, and it asks people not to proxy the API. So this site's own server checks, rate-limits and saves each inquiry first,
// and only when it has accepted one does the browser send the email request. Spam, over-limit and invalid submissions never get here.
//
// The access key is public by design: Web3Forms says it can only send mail to the address it was created for. It is still supplied
// through an environment variable (VITE_WEB3FORMS_ACCESS_KEY) rather than written into the source. Anyone who reads the site's
// JavaScript can see it, which is why the privacy policy names Web3Forms and why the key should be restricted to your domain in the
// Web3Forms dashboard if your plan allows it.
//
// A failed request never changes what the visitor sees: the inquiry is already saved on our server. Form contents are never logged.
//
// Keep this file free of `import.meta` and DOM-only types: the Node server and the tests load it too.
import { company } from "../config/company.ts";
import type { ContactInput } from "./validation.ts";

export const WEB3FORMS_ORIGIN = "https://api.web3forms.com";
export const WEB3FORMS_ENDPOINT = `${WEB3FORMS_ORIGIN}/submit`;

/**
 * What the browser console says when the email request did not go through. It is for whoever is testing the site, so it says where to
 * look: a refused key or the monthly limit (Web3Forms's side), or the server not knowing about the key (its security policy then stops
 * the request, and the browser reports that itself as a Content-Security-Policy error).
 */
export const EMAIL_FAILED_NOTE =
  "The email notification through Web3Forms did not go through; the inquiry itself was saved. Check the access key and the monthly limit in your Web3Forms dashboard. If the console also reports a Content-Security-Policy error, set VITE_WEB3FORMS_ACCESS_KEY for the running server as well.";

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
export function buildInquiryEmail(input: ContactInput, serviceTitle: string, accessKey: string): Record<string, string> {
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

/**
 * Asks Web3Forms to email the inquiry. Resolves to true when it accepted the request and to false for anything else (a refused key,
 * its monthly limit, a network failure, a timeout). It never throws, and it sends no cookies and no referrer.
 */
export async function sendInquiryEmail(
  input: ContactInput,
  serviceTitle: string,
  accessKey: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 10_000,
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(WEB3FORMS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(buildInquiryEmail(input, serviceTitle, accessKey)),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
