// Optional email notifications sent strictly from the server through Resend or Web3Forms (plain text, no tracking).
// The inquiry is already saved in SQLite before this runs, so a mail outage can never lose one. Message contents and keys are never logged.
import { getService } from "../src/config/services.ts";
import type { ContactInput } from "../src/lib/validation.ts";
import type { MailStatus } from "./db.ts";
import { isMailConfigured, isWeb3FormsConfigured, type ServerEnv } from "./env.ts";
import { WEB3FORMS_ENDPOINT, buildWeb3FormsEmail } from "./web3forms.ts";

export type MailSender = (env: ServerEnv, inquiry: ContactInput) => Promise<MailStatus>;

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const TIMEOUT_MS = 8000;

export function buildInquiryEmail(inquiry: ContactInput): { subject: string; text: string } {
  const service = getService(inquiry.serviceRequired)?.title ?? inquiry.serviceRequired;
  const text = [
    "A new inquiry was sent from the Vexora Technology website.",
    "",
    `Name: ${inquiry.fullName}`,
    `Email: ${inquiry.email}`,
    `Company: ${inquiry.companyName || "Not provided"}`,
    `Phone: ${inquiry.phone || "Not provided"}`,
    `Service: ${service}`,
    `Estimated budget: ${inquiry.estimatedBudget || "Not provided"}`,
    "",
    "Project description:",
    inquiry.projectDescription,
    "",
    "Reply to this email to answer the sender directly.",
  ].join("\n");
  return { subject: `New inquiry from ${inquiry.fullName}: ${service}`, text };
}

async function postMailJson(
  fetchImpl: typeof fetch,
  url: string,
  headers: Record<string, string>,
  payload: unknown,
): Promise<MailStatus> {
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`contact: email provider answered ${response.status}`);
      return "failed";
    }
    return "sent";
  } catch {
    console.error("contact: email provider could not be reached");
    return "failed";
  }
}

export function createResendSender(fetchImpl: typeof fetch = fetch): MailSender {
  return async (env, inquiry) => {
    if (!isMailConfigured(env)) return "not-configured";
    const { subject, text } = buildInquiryEmail(inquiry);
    return postMailJson(
      fetchImpl,
      RESEND_ENDPOINT,
      { Authorization: `Bearer ${env.resendApiKey}` },
      { from: env.contactFromEmail, to: [env.contactToEmail], reply_to: inquiry.email, subject, text },
    );
  };
}

export function createWeb3FormsSender(fetchImpl: typeof fetch = fetch): MailSender {
  return async (env, inquiry) => {
    if (!isWeb3FormsConfigured(env)) return "not-configured";
    const serviceTitle = getService(inquiry.serviceRequired)?.title ?? inquiry.serviceRequired;
    return postMailJson(
      fetchImpl,
      WEB3FORMS_ENDPOINT,
      {},
      buildWeb3FormsEmail(inquiry, serviceTitle, env.web3formsAccessKey),
    );
  };
}

export function createMailSender(fetchImpl: typeof fetch = fetch): MailSender {
  const sendResend = createResendSender(fetchImpl);
  const sendWeb3Forms = createWeb3FormsSender(fetchImpl);
  return async (env, inquiry) => {
    if (isMailConfigured(env)) return sendResend(env, inquiry);
    if (isWeb3FormsConfigured(env)) return sendWeb3Forms(env, inquiry);
    return "not-configured";
  };
}
