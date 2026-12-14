import { describe, expect, it } from "vitest";
import { isKnownPath } from "../lib/routes.ts";
import { company } from "./company.ts";
import { getLegalPage, getLegalPages, legalSettings, type LegalPage, type LegalSlug } from "./legal.ts";

// The section headings the brief asks for, in order. Qualifiers such as ", only if used" are guidance for the writer, not headings.
const BRIEF_HEADINGS: Record<LegalSlug, readonly string[]> = {
  "privacy-policy": [
    "Introduction",
    "Information we collect",
    "How information is used",
    "Legal basis or consent",
    "Data sharing and third-party services",
    "Data retention",
    "User rights",
    "Security practices",
    "Children’s privacy",
    "Changes to the policy",
    "Contact information",
  ],
  "terms-and-conditions": [
    "Acceptance of terms",
    "Use of the website",
    "Intellectual property",
    "User responsibilities",
    "Service descriptions and limitations",
    "Third-party links",
    "Limitation of liability",
    "Termination",
    "Governing law",
    "Changes to terms",
    "Contact information",
  ],
  disclaimer: [
    "General information disclaimer",
    "No professional advice",
    "External links",
    "Accuracy of information",
    "Forward-looking statements",
    "Limitation of liability",
    "Contact information",
  ],
  "cookie-policy": [
    "What cookies are",
    "Types of cookies used",
    "Essential cookies",
    "Analytics cookies",
    "Preference cookies",
    "Managing cookies",
    "Third-party cookies",
    "Changes to the policy",
    "Contact information",
  ],
};

function allText(page: LegalPage): string[] {
  return [
    page.title,
    page.summary,
    page.metaTitle,
    page.metaDescription,
    ...page.sections.flatMap((section) => [section.heading, ...section.paragraphs, ...(section.items ?? []), ...(section.closing ?? [])]),
  ];
}

describe("legal pages", () => {
  const pages = getLegalPages();

  it("are the four pages the footer links to, in order", () => {
    expect(pages.map((page) => page.slug)).toEqual(["privacy-policy", "terms-and-conditions", "disclaimer", "cookie-policy"]);
    expect(pages.map((page) => page.title)).toEqual(["Privacy Policy", "Terms & Conditions", "Disclaimer", "Cookie Policy"]);
  });

  it("have the sections the brief lists, in that order", () => {
    for (const page of pages) expect(page.sections.map((section) => section.heading)).toEqual(BRIEF_HEADINGS[page.slug]);
  });

  it("have anchors that are unique and valid within each page", () => {
    for (const page of pages) {
      const ids = page.sections.map((section) => section.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
    }
  });

  it("have a summary, search metadata and no empty text", () => {
    for (const page of pages) {
      expect(page.summary.length).toBeGreaterThan(20);
      expect(page.metaTitle).toBe(`${page.title} — Vexora Technology`);
      expect(page.metaDescription.length).toBeGreaterThan(50);
      expect(page.metaDescription.length).toBeLessThanOrEqual(170);
      for (const section of page.sections) expect(section.paragraphs.length).toBeGreaterThan(0);
      for (const text of allText(page)) expect(text.trim()).toBe(text);
      for (const text of allText(page)) expect(text.length).toBeGreaterThan(0);
    }
  });

  it("end with contact information that never invents a way to reach the company", () => {
    for (const page of pages) {
      const last = page.sections.at(-1);
      expect(last?.heading).toBe("Contact information");
      const text = last?.paragraphs.join(" ") ?? "";
      expect(text).toContain("/contact");
      if (company.email.trim()) expect(text).toContain(company.email.trim());
    }
    const everything = pages.flatMap(allText).join("\n");
    const addresses = everything.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? [];
    for (const address of addresses) expect(address).toBe(company.email.trim());
    expect(everything).not.toMatch(/\+?\d[\d\s().-]{8,}\d/);
  });

  it("leave no template leftovers behind", () => {
    const everything = pages.flatMap(allText).join("\n");
    expect(everything).not.toMatch(/[{}]|undefined|\bnull\b|\bTODO\b|\bTBD\b|lorem|ipsum|example\.(com|org)|\[(your|insert|company)/i);
  });

  it("link only to pages and addresses that exist", () => {
    for (const page of pages) {
      for (const text of allText(page)) {
        for (const match of text.matchAll(/\]\(([^)]*)\)/g)) {
          const href = match[1] ?? "";
          if (href.startsWith("mailto:") || href.startsWith("https://")) continue;
          expect(isKnownPath(href), `${page.slug} links to ${href}`).toBe(true);
        }
      }
    }
  });

  it("claim no certification, compliance status or guarantee that nobody has verified", () => {
    const everything = pages.flatMap(allText).join("\n");
    expect(everything).not.toMatch(/\b(ISO|SOC ?2|HIPAA|GDPR|CCPA|PCI|DPDP)\b|certified|\bcompliant\b|\bcompliance with\b/i);
    expect(everything).not.toMatch(/\b\d+\s*(days?|weeks?|months?|years?)\b/i);
    expect(everything).not.toMatch(/we guarantee|100% secure|fully secure/i);
  });

  it("say plainly that the site sets no cookies and uses no analytics", () => {
    const cookie = getLegalPage("cookie-policy");
    expect(cookie?.summary).toContain("sets no cookies");
    const types = cookie?.sections.find((section) => section.heading === "Types of cookies used");
    expect(types?.items).toEqual(["Essential cookies: none.", "Analytics cookies: none.", "Preference cookies: none.", "Third-party cookies: none."]);
    const privacy = getLegalPage("privacy-policy");
    expect(privacy?.sections.flatMap((section) => section.closing ?? []).join(" ")).toContain("sets no cookies");
  });

  it("have a valid last-updated date", () => {
    expect(legalSettings.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(new Date(`${legalSettings.lastUpdated}T00:00:00Z`).getTime())).toBe(false);
  });

  it("find a page by slug and nothing for an unknown one", () => {
    expect(getLegalPage("privacy-policy")?.title).toBe("Privacy Policy");
    expect(getLegalPage("privacy")).toBeUndefined();
  });
});

describe("the privacy policy and the footer's email box", () => {
  const text = (newsletter: boolean): string =>
    (getLegalPage("privacy-policy", { newsletter })?.sections ?? [])
      .flatMap((section) => [...section.paragraphs, ...(section.items ?? []), ...(section.closing ?? [])])
      .join("\n");

  it("says the box only hands the address to the contact form when no newsletter is connected", () => {
    expect(text(false)).toContain("does not send anything by itself");
    expect(text(false)).not.toMatch(/newsletter/i);
  });

  it("describes the newsletter sign-up, and where the address goes, when one is connected", () => {
    expect(text(true)).toContain("email sign-up in the page footer");
    expect(text(true)).toMatch(/newsletter/i);
    expect(text(true)).not.toContain("does not send anything by itself");
  });

  it("changes nothing on the other pages", () => {
    for (const slug of ["terms-and-conditions", "disclaimer", "cookie-policy"] as const) {
      expect(getLegalPage(slug, { newsletter: true })).toEqual(getLegalPage(slug, { newsletter: false }));
    }
  });
});

// Every combination of the two optional services the owner can switch on.
const VARIANTS = [
  { newsletter: false, web3forms: false },
  { newsletter: true, web3forms: false },
  { newsletter: false, web3forms: true },
  { newsletter: true, web3forms: true },
] as const;

function sectionText(page: LegalPage | undefined, heading: string): string {
  const found = page?.sections.find((section) => section.heading === heading);
  return [...(found?.paragraphs ?? []), ...(found?.items ?? []), ...(found?.closing ?? [])].join("\n");
}

describe("the legal pages and Web3Forms email delivery", () => {
  const withWeb3forms = (slug: string): LegalPage | undefined => getLegalPage(slug, { web3forms: true });
  const withoutWeb3forms = (slug: string): LegalPage | undefined => getLegalPage(slug);

  it("do not mention Web3Forms unless it is switched on", () => {
    for (const newsletter of [false, true]) {
      for (const page of getLegalPages({ newsletter })) expect(allText(page).join("\n")).not.toMatch(/web3forms/i);
    }
  });

  it("name Web3Forms as a service that receives inquiries, in the Privacy Policy, when it is on", () => {
    const sharing = sectionText(withWeb3forms("privacy-policy"), "Data sharing and third-party services");
    expect(sharing).toContain("Web3Forms");
    expect(sharing).toContain("sent to our inbox through Web3Forms");
    expect(sharing).toContain("receives what you typed into the form");
    expect(sharing).toContain("its own privacy policy");
    expect(sharing).not.toContain("your browser");
    expect(sharing).not.toContain("IP address");
    // Only one email service is described, so the page never claims Resend sends the email as well.
    expect(sharing).not.toContain("Resend");

    expect(sectionText(withWeb3forms("privacy-policy"), "Information we collect")).toContain("also passed to Web3Forms");
    expect(sectionText(withWeb3forms("privacy-policy"), "Data retention")).toContain("Web3Forms, which keeps its own copy");
  });

  it("keep describing the server-side email as before when Web3Forms is off", () => {
    const sharing = sectionText(withoutWeb3forms("privacy-policy"), "Data sharing and third-party services");
    expect(sharing).toContain("through Resend");
    expect(sectionText(withoutWeb3forms("privacy-policy"), "Data retention")).toContain("If email notifications are switched on");
  });

  it("keep the cookie page free of third-party Web3Forms requests because delivery stays on the server", () => {
    const cookie = withWeb3forms("cookie-policy");
    expect(cookie).toEqual(withoutWeb3forms("cookie-policy"));
    expect(allText(cookie!).join("\n")).not.toMatch(/web3forms/i);
    expect(cookie?.summary).toContain("sets no cookies");
    const types = cookie?.sections.find((section) => section.heading === "Types of cookies used");
    expect(types?.items).toEqual(["Essential cookies: none.", "Analytics cookies: none.", "Preference cookies: none.", "Third-party cookies: none."]);
  });

  it("leave the Terms and the Disclaimer alone", () => {
    for (const slug of ["terms-and-conditions", "disclaimer"] as const) {
      expect(withWeb3forms(slug)).toEqual(withoutWeb3forms(slug));
    }
  });

  it("keep the same sections, in the same order, whichever services are on", () => {
    for (const variant of VARIANTS) {
      for (const page of getLegalPages(variant)) {
        expect(page.sections.map((section) => section.heading), `${page.slug} ${JSON.stringify(variant)}`).toEqual(BRIEF_HEADINGS[page.slug]);
      }
    }
  });

  it("stay free of placeholders, unverifiable claims and invented contact details in every variant", () => {
    for (const variant of VARIANTS) {
      const pages = getLegalPages(variant);
      const everything = pages.flatMap(allText).join("\n");
      const label = JSON.stringify(variant);
      expect(everything, label).not.toMatch(/[{}]|undefined|\bnull\b|\bTODO\b|\bTBD\b|lorem|ipsum|example\.(com|org)|\[(your|insert|company)/i);
      expect(everything, label).not.toMatch(/\b(ISO|SOC ?2|HIPAA|GDPR|CCPA|PCI|DPDP)\b|certified|\bcompliant\b|\bcompliance with\b/i);
      expect(everything, label).not.toMatch(/\b\d+\s*(days?|weeks?|months?|years?)\b/i);
      expect(everything, label).not.toMatch(/we guarantee|100% secure|fully secure/i);
      expect(everything, label).not.toMatch(/\+?\d[\d\s().-]{8,}\d/);
      for (const address of everything.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? []) expect(address, label).toBe(company.email.trim());
      for (const page of pages) {
        for (const text of allText(page)) {
          expect(text.trim(), label).toBe(text);
          expect(text.length, label).toBeGreaterThan(0);
        }
      }
    }
  });

  it("promise nothing the code does not do: no cookies, no scripts from other sites, no analytics", () => {
    for (const variant of VARIANTS) {
      const everything = getLegalPages(variant).flatMap(allText).join("\n");
      expect(everything).toContain("sets no cookies");
      expect(everything).toContain("loads no third-party scripts");
      expect(everything).toMatch(/no analytics/i);
    }
  });

  it("are built once per combination and handed out as separate lists", () => {
    const first = getLegalPages({ web3forms: true });
    const second = getLegalPages({ web3forms: true });
    expect(first).not.toBe(second);
    expect(first[0]).toBe(second[0]);
    expect(getLegalPages({ web3forms: true })[0]).not.toBe(getLegalPages()[0]);
  });
});
