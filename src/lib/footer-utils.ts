import type { CompanyConfig, DeveloperConfig } from "../config/company.ts";
import type { FooterGroup, FooterLink } from "../config/footer.ts";

export type SocialId = "github" | "linkedin" | "instagram" | "youtube" | "x" | "facebook" | "email";

export interface SocialLink {
  readonly id: SocialId;
  readonly label: string;
  readonly href: string;
}

const SOCIAL_LABELS: Record<SocialId, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X",
  facebook: "Facebook",
  email: "Email",
};

const PROFILE_ORDER = ["github", "linkedin", "instagram", "youtube", "x", "facebook"] as const;

// WHATWG-style local part, dot-separated domain labels of at most 63 characters, and at least one dot.
const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

// Validates an email with the shape rules that matter in practice plus RFC length limits.
// Deliberately stricter than the browser's own check (it rejects "a@b" and "a..b@c.com") while still accepting "+" tags.
export function isValidEmail(value: string): boolean {
  const email = value.trim();
  if (email.length === 0 || email.length > 254 || !EMAIL_PATTERN.test(email)) return false;

  const at = email.lastIndexOf("@");
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const topLevelDomain = domain.slice(domain.lastIndexOf(".") + 1);

  return (
    local.length <= 64 &&
    !local.startsWith(".") &&
    !local.endsWith(".") &&
    !local.includes("..") &&
    topLevelDomain.length >= 2
  );
}

// Formats the copyright span: "2026" in the first year, "2026–2027" afterwards.
// Computing it from the clock means the notice never goes stale and never needs a manual edit.
export function formatCopyrightYears(startYear: number, now: Date = new Date()): string {
  const currentYear = now.getFullYear();
  return currentYear > startYear ? `${startYear}–${currentYear}` : String(startYear);
}

// Drops disabled links so unfinished pages are never advertised.
export function enabledLinks(links: readonly FooterLink[]): FooterLink[] {
  return links.filter((link) => link.enabled !== false);
}

// Returns only groups that still have at least one enabled link, keeping the footer free of empty columns.
export function visibleGroups(groups: readonly FooterGroup[]): FooterGroup[] {
  return groups
    .map((group) => ({ ...group, links: enabledLinks(group.links) }))
    .filter((group) => group.links.length > 0);
}

// Accepts only absolute http(s) URLs. Rejects javascript:, data: and malformed values coming from configuration.
function toSafeExternalUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

// Builds the "Connect" icons from configuration. A company profile wins; when it is empty, GitHub and LinkedIn fall back
// to the lead developer's profiles. A configured-but-invalid URL is hidden rather than replaced by the fallback.
export function resolveSocialLinks(company: CompanyConfig, developer: DeveloperConfig): SocialLink[] {
  const fallbacks: Partial<Record<(typeof PROFILE_ORDER)[number], string>> = {
    github: developer.github,
    linkedin: developer.linkedin,
  };
  const links: SocialLink[] = [];

  for (const id of PROFILE_ORDER) {
    const configured = company.social[id].trim();
    const href = toSafeExternalUrl(configured !== "" ? configured : (fallbacks[id] ?? ""));
    if (href) links.push({ id, label: SOCIAL_LABELS[id], href });
  }

  const email = company.email.trim();
  if (isValidEmail(email)) links.push({ id: "email", label: SOCIAL_LABELS.email, href: `mailto:${email}` });

  return links;
}
