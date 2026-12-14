// Optional email notifications sent strictly from the server through the Resend HTTP API (plain text, no tracking).
// The inquiry is already saved in SQLite before this runs, so a mail outage can never lose one. Message contents and keys are never logged.
import { getService } from "../src/config/services.ts";
import type { ContactInput } from "../src/lib/validation.ts";
import type { MailStatus } from "./db.ts";
import { isMailConfigured, type ServerEnv } from "./env.ts";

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

export function mailModeSummary(env: ServerEnv): string {
  return isMailConfigured(env) ? "on, sent by this server through Resend" : "off";
}

export function createResendSender(fetchImpl: typeof fetch = fetch): MailSender {
  return async (env, inquiry) => {
    if (!isMailConfigured(env)) return "not-configured";
    const { subject, text } = buildInquiryEmail(inquiry);
    try {
      const response = await fetchImpl(RESEND_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.resendApiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "vexora-technology-website/1.0",
        },
        body: JSON.stringify({
          from: env.contactFromEmail,
          to: [env.contactToEmail],
          reply_to: inquiry.email,
          subject,
          text,
        }),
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
  };
}
