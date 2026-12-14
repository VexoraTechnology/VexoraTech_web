// Contact details shown on the Contact page. Nothing here is invented: an empty string means "not configured" and the row is
// hidden. The email address comes from company.ts; add a phone number or location there or below once they are verified.
import { company } from "./company.ts";

export interface ContactDetail {
  readonly id: "email" | "phone" | "location";
  readonly label: string;
  readonly value: string;
  /** Present when the value can be opened directly (mailto: or tel:). */
  readonly href?: string;
}

export const contactSettings = {
  /** Verified phone number, e.g. "+1 555 0100". Leave empty to hide it. */
  phone: "",
  responseNote: "We review every inquiry and respond using the contact details you provide.",
} as const;

export function getContactDetails(): ContactDetail[] {
  const details: ContactDetail[] = [];
  const email = company.email.trim();
  const phone = contactSettings.phone.trim();
  const location = company.location.trim();

  if (email) details.push({ id: "email", label: "Email", value: email, href: `mailto:${email}` });
  if (phone) details.push({ id: "phone", label: "Phone", value: phone, href: `tel:${phone.replace(/[^+\d]/g, "")}` });
  if (location) details.push({ id: "location", label: "Location", value: location });
  return details;
}
