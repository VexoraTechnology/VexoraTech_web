import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ContactInput } from "../src/lib/validation.ts";
import { WEB3FORMS_ENDPOINT, WEB3FORMS_ORIGIN, buildWeb3FormsEmail, parseAccessKey } from "./web3forms.ts";

// A made-up value in the shape of an access key. It is not a working key and no request in these tests leaves the machine.
const KEY = "11111111-2222-4333-8444-555555555555";

const INQUIRY: ContactInput = {
  fullName: "Asha Verma",
  email: "asha@example.com",
  companyName: "Verma Traders",
  phone: "+91 98765 43210",
  serviceRequired: "web-development",
  estimatedBudget: "Not sure yet",
  projectDescription: "We need a website for our shop,\nwith a product catalogue and an enquiry form.",
};

describe("the Web3Forms address", () => {
  it("is the documented submit endpoint over HTTPS", () => {
    assert.equal(WEB3FORMS_ORIGIN, "https://api.web3forms.com");
    assert.equal(WEB3FORMS_ENDPOINT, "https://api.web3forms.com/submit");
  });
});

describe("parseAccessKey", () => {
  it("accepts a key in the usual 8-4-4-4-12 form, in either letter case", () => {
    assert.equal(parseAccessKey(KEY), KEY);
    assert.equal(parseAccessKey("ABCDEF12-3456-4789-ABCD-EF0123456789"), "ABCDEF12-3456-4789-ABCD-EF0123456789");
  });

  it("ignores spaces and quotes pasted around the key", () => {
    assert.equal(parseAccessKey(`  ${KEY}\n`), KEY);
    assert.equal(parseAccessKey(`"${KEY}"`), KEY);
    assert.equal(parseAccessKey(`'${KEY}'`), KEY);
    assert.equal(parseAccessKey(` " ${KEY} " `), KEY);
  });

  it("returns an empty string for anything that is not a key, so the feature stays off", () => {
    for (const value of [
      undefined,
      null,
      "",
      "   ",
      '""',
      "YOUR_ACCESS_KEY_HERE",
      "re_123456789",
      KEY.slice(1),
      `${KEY}0`,
      KEY.replace(/-/g, ""),
      `${KEY}-${KEY}`,
    ]) {
      assert.equal(parseAccessKey(value), "");
    }
    assert.equal(parseAccessKey("1111111g-2222-4333-8444-555555555555"), "");
    assert.equal(parseAccessKey(`key=${KEY}`), "");
  });
});

describe("buildWeb3FormsEmail", () => {
  it("maps the form to the fields Web3Forms understands", () => {
    assert.deepEqual(buildWeb3FormsEmail(INQUIRY, "Web Development", KEY), {
      access_key: KEY,
      subject: "New inquiry from Asha Verma (Web Development)",
      from_name: "Vexora Technology website",
      name: "Asha Verma",
      email: "asha@example.com",
      company: "Verma Traders",
      phone: "+91 98765 43210",
      service: "Web Development",
      budget: "Not sure yet",
      message: "We need a website for our shop,\nwith a product catalogue and an enquiry form.",
    });
  });

  it("leaves out optional answers that were not filled in", () => {
    const body = buildWeb3FormsEmail({ ...INQUIRY, companyName: "", phone: "", estimatedBudget: "" }, "Web Development", KEY);
    assert.deepEqual(Object.keys(body), ["access_key", "subject", "from_name", "name", "email", "service", "message"]);
  });

  it("never sends the spam traps, which are for this site's own server only", () => {
    const withTraps = { ...INQUIRY, honeypot: "", submittedAt: "1765540000000" } as ContactInput;
    const keys = Object.keys(buildWeb3FormsEmail(withTraps, "Web Development", KEY));
    assert.equal(keys.includes("honeypot"), false);
    assert.equal(keys.includes("submittedAt"), false);
    assert.equal(keys.includes("botcheck"), false);
  });

  it("keeps a long name from filling the subject line", () => {
    const body = buildWeb3FormsEmail({ ...INQUIRY, fullName: "A".repeat(100) }, "Web Development", KEY);
    assert.equal(body.subject, `New inquiry from ${"A".repeat(60)} (Web Development)`);
    assert.equal(body.name, "A".repeat(100));
  });

  it("puts single-line answers on one line but keeps the message's own line breaks", () => {
    const body = buildWeb3FormsEmail(
      { ...INQUIRY, fullName: "Asha\n  Verma", companyName: "Verma\tTraders", projectDescription: "  First line.\n\nSecond line.  " },
      "Web   Development",
      KEY,
    );
    assert.equal(body.name, "Asha Verma");
    assert.equal(body.company, "Verma Traders");
    assert.equal(body.service, "Web Development");
    assert.equal(body.subject, "New inquiry from Asha Verma (Web Development)");
    assert.equal(body.message, "First line.\n\nSecond line.");
  });

  it("falls back to the service code when no title is known", () => {
    const body = buildWeb3FormsEmail(INQUIRY, "  ", KEY);
    assert.equal(body.service, "web-development");
    assert.equal(body.subject, "New inquiry from Asha Verma (web-development)");
  });
});
