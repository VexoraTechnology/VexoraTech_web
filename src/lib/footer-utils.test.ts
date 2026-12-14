import { describe, expect, it } from "vitest";
import type { CompanyConfig, DeveloperConfig } from "../config/company";
import type { FooterGroup } from "../config/footer";
import { enabledLinks, formatCopyrightYears, isValidEmail, resolveSocialLinks, visibleGroups } from "./footer-utils";

const emptyCompany: CompanyConfig = {
  name: "Acme",
  tagline: "",
  description: "",
  industry: "",
  website: "",
  email: "",
  location: "",
  social: { github: "", linkedin: "", instagram: "", youtube: "", facebook: "", x: "" },
};

const developer: DeveloperConfig = {
  name: "Dev",
  displayName: "D",
  role: "Lead",
  github: "https://github.com/dev",
  linkedin: "https://linkedin.com/in/dev",
};

describe("isValidEmail", () => {
  it.each(["jay@example.com", "  jay@example.com  ", "first.last+tag@sub.example.co.in", "a_b-c@x-y.io", "UPPER@EXAMPLE.COM"])(
    "accepts %j",
    (value) => expect(isValidEmail(value)).toBe(true),
  );

  it.each([
    "",
    "   ",
    "plainaddress",
    "@example.com",
    "jay@",
    "jay@example",
    "jay@example.c",
    "jay@@example.com",
    "jay example@example.com",
    "jay@exam ple.com",
    "jay@-example.com",
    "jay@example-.com",
    ".jay@example.com",
    "jay.@example.com",
    "ja..y@example.com",
    "jay@example..com",
  ])("rejects %j", (value) => expect(isValidEmail(value)).toBe(false));

  it("enforces the 64 character local-part and 254 character total limits", () => {
    expect(isValidEmail(`${"a".repeat(64)}@example.com`)).toBe(true);
    expect(isValidEmail(`${"a".repeat(65)}@example.com`)).toBe(false);
    expect(isValidEmail(`a@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(63)}.${"e".repeat(63)}.com`)).toBe(false);
  });
});

describe("formatCopyrightYears", () => {
  it("shows a single year during the start year", () => {
    expect(formatCopyrightYears(2026, new Date("2026-12-01T00:00:00Z"))).toBe("2026");
  });

  it("shows a range after the start year", () => {
    expect(formatCopyrightYears(2026, new Date("2028-06-15T00:00:00Z"))).toBe("2026–2028");
  });

  it("never shows a range ending before the start year", () => {
    expect(formatCopyrightYears(2026, new Date("2020-01-01T00:00:00Z"))).toBe("2026");
  });
});

describe("enabledLinks and visibleGroups", () => {
  const groups: FooterGroup[] = [
    { title: "Live", links: [{ label: "A", href: "/a" }, { label: "B", href: "/b", enabled: false }] },
    { title: "Hidden", links: [{ label: "C", href: "/c", enabled: false }] },
    { title: "Empty", links: [] },
  ];

  it("drops links that are explicitly disabled", () => {
    expect(enabledLinks(groups[0].links).map((link) => link.label)).toEqual(["A"]);
  });

  it("keeps only groups that still have a visible link", () => {
    const visible = visibleGroups(groups);
    expect(visible.map((group) => group.title)).toEqual(["Live"]);
    expect(visible[0].links).toHaveLength(1);
  });
});

describe("resolveSocialLinks", () => {
  it("falls back to the lead developer's GitHub and LinkedIn when company profiles are empty", () => {
    const links = resolveSocialLinks(emptyCompany, developer);
    expect(links.map((link) => [link.id, link.href])).toEqual([
      ["github", "https://github.com/dev"],
      ["linkedin", "https://linkedin.com/in/dev"],
    ]);
  });

  it("prefers a configured company profile over the developer fallback", () => {
    const company = { ...emptyCompany, social: { ...emptyCompany.social, github: "https://github.com/acme" } };
    expect(resolveSocialLinks(company, developer)[0]).toMatchObject({ id: "github", href: "https://github.com/acme" });
  });

  it("returns icons in a stable order and includes every configured profile", () => {
    const company: CompanyConfig = {
      ...emptyCompany,
      social: {
        github: "",
        linkedin: "",
        instagram: "https://instagram.com/acme",
        youtube: "https://youtube.com/@acme",
        facebook: "https://facebook.com/acme",
        x: "https://x.com/acme",
      },
    };
    expect(resolveSocialLinks(company, developer).map((link) => link.id)).toEqual([
      "github",
      "linkedin",
      "instagram",
      "youtube",
      "x",
      "facebook",
    ]);
  });

  it("hides a configured but unsafe URL instead of replacing it with the fallback", () => {
    const company = { ...emptyCompany, social: { ...emptyCompany.social, github: "javascript:alert(1)" } };
    expect(resolveSocialLinks(company, developer).map((link) => link.id)).toEqual(["linkedin"]);
  });

  it("returns nothing when nothing is configured", () => {
    expect(resolveSocialLinks(emptyCompany, { ...developer, github: "", linkedin: "" })).toEqual([]);
  });

  it("adds a mailto link only for a valid company email", () => {
    expect(resolveSocialLinks({ ...emptyCompany, email: "hello@acme.com" }, developer).at(-1)).toEqual({
      id: "email",
      label: "Email",
      href: "mailto:hello@acme.com",
    });
    expect(resolveSocialLinks({ ...emptyCompany, email: "not-an-email" }, developer).some((l) => l.id === "email")).toBe(false);
  });
});
