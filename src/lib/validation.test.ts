import { describe, expect, it } from "vitest";
import {
  CONTACT_FIELDS,
  checkSubmission,
  cleanMultiLine,
  cleanSingleLine,
  contactLimits,
  contactMessages,
  isValidPhone,
  validateContact,
} from "./validation.ts";

// Characters are built from code points so this file stays free of invisible characters.
const chars = (...codes: number[]): string => String.fromCodePoint(...codes);

const valid = {
  fullName: "Asha Verma",
  email: "asha@example.com",
  companyName: "Verma Traders",
  phone: "+91 98765 43210",
  serviceRequired: "web-development",
  estimatedBudget: "Not sure yet",
  projectDescription: "We need a website for our shop, with a product catalogue and an enquiry form.",
};

function errorsFor(overrides: Record<string, unknown>): Record<string, string | undefined> {
  const result = validateContact({ ...valid, ...overrides });
  return result.ok ? {} : { ...result.errors };
}

describe("cleanSingleLine", () => {
  it("trims and collapses whitespace", () => {
    expect(cleanSingleLine("  Asha \t  Verma  ")).toBe("Asha Verma");
  });

  it("turns line breaks into spaces, so a value can never start a new email header", () => {
    expect(cleanSingleLine("Asha\r\nBcc: x@y.co")).toBe("Asha Bcc: x@y.co");
    expect(cleanSingleLine("a" + chars(0x2028) + "b" + chars(0x2029) + "c")).toBe("a b c");
  });

  it("removes control, zero-width and byte-order characters", () => {
    expect(cleanSingleLine("A" + chars(0x200b) + "s" + chars(0) + "h" + chars(7) + "a" + chars(0xfeff) + chars(0x7f))).toBe("Asha");
    expect(cleanSingleLine("a" + chars(0x202e) + "b")).toBe("ab");
  });

  it("normalizes composed characters", () => {
    expect(cleanSingleLine("Rene" + chars(0x301))).toBe("Ren" + chars(0xe9));
  });
});

describe("cleanMultiLine", () => {
  it("keeps paragraphs and tabs", () => {
    expect(cleanMultiLine("One\n\nTwo\tthree")).toBe("One\n\nTwo\tthree");
  });

  it("normalizes line endings and limits blank runs", () => {
    expect(cleanMultiLine("a\r\nb\rc")).toBe("a\nb\nc");
    expect(cleanMultiLine("a\n\n\n\n\nb")).toBe("a\n\nb");
    expect(cleanMultiLine("  a  \n  b  ")).toBe("a\n  b");
  });

  it("drops control and invisible characters but not newlines", () => {
    expect(cleanMultiLine("a" + chars(0) + "b" + chars(0x200b) + "\nc" + chars(0x1b))).toBe("ab\nc");
  });
});

describe("isValidPhone", () => {
  it("accepts common formats with 7 to 15 digits", () => {
    for (const phone of ["+91 98765 43210", "(555) 010-0199", "555.010.0199", "1234567", "+442071838750"]) {
      expect(isValidPhone(phone)).toBe(true);
    }
  });

  it("rejects letters, short and long numbers", () => {
    for (const phone of ["abc", "12345", "1234567890123456", "555-010-0199 ext 5", "+91 98765 4321O", ""]) {
      expect(isValidPhone(phone)).toBe(false);
    }
  });
});

describe("validateContact", () => {
  it("accepts a complete inquiry and returns exactly the known fields", () => {
    const result = validateContact(valid);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toEqual(valid);
    expect(Object.keys(result.value).sort()).toEqual([...CONTACT_FIELDS].sort());
  });

  it("does not need the optional fields", () => {
    expect(validateContact({ ...valid, companyName: "", phone: "", estimatedBudget: "" }).ok).toBe(true);
    const { companyName: _a, phone: _b, estimatedBudget: _c, ...required } = valid;
    expect(validateContact(required).ok).toBe(true);
  });

  it("cleans values before checking them, and ignores fields it does not know", () => {
    const result = validateContact({ ...valid, fullName: "  Asha   Verma ", isAdmin: true, __proto__: { polluted: true } });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.fullName).toBe("Asha Verma");
    expect("isAdmin" in result.value).toBe(false);
  });

  it("asks for the four required fields and nothing else when everything is empty", () => {
    const result = validateContact({});
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["email", "fullName", "projectDescription", "serviceRequired"]);
    expect(result.errors.fullName).toBe(contactMessages.required);
    expect(result.errors.serviceRequired).toBe(contactMessages.service);
  });

  it("checks the name length", () => {
    expect(errorsFor({ fullName: "A" }).fullName).toBe(contactMessages.nameShort);
    expect(errorsFor({ fullName: "A".repeat(contactLimits.nameMax) }).fullName).toBeUndefined();
    expect(errorsFor({ fullName: "A".repeat(contactLimits.nameMax + 1) }).fullName).toBe(contactMessages.tooLong(contactLimits.nameMax));
  });

  it("rejects malformed email addresses, including ones that smuggle a second line", () => {
    for (const email of ["plain", "a@b", "a b@c.de", "@example.com", "a@@example.com", "asha@example.com\nBcc: x@y.co"]) {
      expect(errorsFor({ email }).email).toBe(contactMessages.email);
    }
    expect(errorsFor({ email: `${"a".repeat(250)}@example.com` }).email).toBe(contactMessages.email);
  });

  it("only takes a phone number that is plausible", () => {
    expect(errorsFor({ phone: "call me" }).phone).toBe(contactMessages.phone);
    expect(errorsFor({ phone: "12345" }).phone).toBe(contactMessages.phone);
    expect(errorsFor({ phone: "" }).phone).toBeUndefined();
  });

  it("limits the optional text fields", () => {
    expect(errorsFor({ companyName: "C".repeat(contactLimits.companyMax + 1) }).companyName).toBe(
      contactMessages.tooLong(contactLimits.companyMax),
    );
    expect(errorsFor({ estimatedBudget: "B".repeat(contactLimits.budgetMax + 1) }).estimatedBudget).toBe(
      contactMessages.tooLong(contactLimits.budgetMax),
    );
  });

  it("only accepts a service that exists", () => {
    expect(errorsFor({ serviceRequired: "teleportation" }).serviceRequired).toBe(contactMessages.service);
    expect(errorsFor({ serviceRequired: "" }).serviceRequired).toBe(contactMessages.service);
    for (const slug of ["web-development", "mobile-app-development", "ai-solutions", "custom-software"]) {
      expect(errorsFor({ serviceRequired: slug }).serviceRequired).toBeUndefined();
    }
  });

  it("checks the description length at both ends", () => {
    expect(errorsFor({ projectDescription: "x".repeat(contactLimits.messageMin - 1) }).projectDescription).toBe(contactMessages.messageShort);
    expect(errorsFor({ projectDescription: "x".repeat(contactLimits.messageMin) }).projectDescription).toBeUndefined();
    expect(errorsFor({ projectDescription: "x".repeat(contactLimits.messageMax) }).projectDescription).toBeUndefined();
    expect(errorsFor({ projectDescription: "x".repeat(contactLimits.messageMax + 1) }).projectDescription).toBe(
      contactMessages.tooLong(contactLimits.messageMax),
    );
  });

  it("treats anything that is not a string as empty", () => {
    expect(errorsFor({ fullName: 42 }).fullName).toBe(contactMessages.required);
    expect(errorsFor({ email: { value: "a@b.co" } }).email).toBe(contactMessages.required);
    expect(errorsFor({ projectDescription: ["a long enough description for the check"] }).projectDescription).toBe(contactMessages.required);
  });

  it("copes with a body that is not an object", () => {
    for (const body of [null, undefined, "text", 42, [], true]) {
      const result = validateContact(body);
      expect(result.ok).toBe(false);
    }
  });
});

describe("checkSubmission", () => {
  const now = 1_800_000_000_000;
  const good = { honeypot: "", submittedAt: now - 10_000 };

  it("passes a person who filled the form in", () => {
    expect(checkSubmission(good, now)).toBe("ok");
    expect(checkSubmission({ submittedAt: String(now - 10_000) }, now)).toBe("ok");
  });

  it("catches a filled hidden field, but not one that only holds spaces", () => {
    expect(checkSubmission({ ...good, honeypot: "https://spam.example" }, now)).toBe("honeypot");
    expect(checkSubmission({ ...good, honeypot: 1 }, now)).toBe("honeypot");
    expect(checkSubmission({ ...good, honeypot: true }, now)).toBe("honeypot");
    expect(checkSubmission({ ...good, honeypot: "   " }, now)).toBe("ok");
    expect(checkSubmission({ ...good, honeypot: null }, now)).toBe("ok");
  });

  it("needs a usable timestamp", () => {
    for (const submittedAt of [undefined, null, "", "abc", 0, -5, Number.NaN, Number.POSITIVE_INFINITY, {}]) {
      expect(checkSubmission({ honeypot: "", submittedAt }, now)).toBe("missing-timestamp");
    }
    expect(checkSubmission(null, now)).toBe("missing-timestamp");
  });

  it("flags a form sent within three seconds of appearing", () => {
    expect(checkSubmission({ submittedAt: now - (contactLimits.minFillMs - 1) }, now)).toBe("too-fast");
    expect(checkSubmission({ submittedAt: now - contactLimits.minFillMs }, now)).toBe("ok");
  });

  it("does not punish a visitor whose clock runs ahead of the server's", () => {
    expect(checkSubmission({ submittedAt: now + 60_000 }, now)).toBe("ok");
  });
});
