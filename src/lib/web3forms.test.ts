import { describe, expect, it } from "vitest";
import { buildInquiryEmail, EMAIL_FAILED_NOTE, parseAccessKey, sendInquiryEmail, WEB3FORMS_ENDPOINT, WEB3FORMS_ORIGIN } from "./web3forms.ts";
import type { ContactInput } from "./validation.ts";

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

interface Call {
  readonly url: string;
  readonly init: RequestInit;
}

/** A stand-in for fetch that records each call and answers with whatever `respond` returns. */
function fakeFetch(respond: (call: Call) => Response | Promise<Response>): { impl: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => {
    const call = { url: String(input), init: init ?? {} };
    calls.push(call);
    return respond(call);
  }) as typeof fetch;
  return { impl, calls };
}

function ok(): Response {
  return new Response(JSON.stringify({ success: true, message: "Email sent successfully!" }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("the Web3Forms address", () => {
  it("is the documented submit endpoint over HTTPS", () => {
    expect(WEB3FORMS_ORIGIN).toBe("https://api.web3forms.com");
    expect(WEB3FORMS_ENDPOINT).toBe("https://api.web3forms.com/submit");
  });
});

describe("the console note for a failed email request", () => {
  it("says the inquiry was saved and points at the three likely causes", () => {
    expect(EMAIL_FAILED_NOTE).toContain("the inquiry itself was saved");
    expect(EMAIL_FAILED_NOTE).toContain("access key");
    expect(EMAIL_FAILED_NOTE).toContain("monthly limit");
    expect(EMAIL_FAILED_NOTE).toContain("Content-Security-Policy");
    expect(EMAIL_FAILED_NOTE).toContain("VITE_WEB3FORMS_ACCESS_KEY");
  });

  it("contains no key and nothing a visitor typed, since it goes to the browser console", () => {
    expect(EMAIL_FAILED_NOTE).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    expect(EMAIL_FAILED_NOTE).not.toContain("@");
  });
});

describe("parseAccessKey", () => {
  it("accepts a key in the usual 8-4-4-4-12 form, in either letter case", () => {
    expect(parseAccessKey(KEY)).toBe(KEY);
    expect(parseAccessKey("ABCDEF12-3456-4789-ABCD-EF0123456789")).toBe("ABCDEF12-3456-4789-ABCD-EF0123456789");
  });

  it("ignores spaces and quotes pasted around the key", () => {
    expect(parseAccessKey(`  ${KEY}\n`)).toBe(KEY);
    expect(parseAccessKey(`"${KEY}"`)).toBe(KEY);
    expect(parseAccessKey(`'${KEY}'`)).toBe(KEY);
    expect(parseAccessKey(` " ${KEY} " `)).toBe(KEY);
  });

  it("returns an empty string for anything that is not a key, so the feature stays off", () => {
    for (const value of [undefined, null, "", "   ", '""', "YOUR_ACCESS_KEY_HERE", "re_123456789", KEY.slice(1), `${KEY}0`, KEY.replace(/-/g, ""), `${KEY}-${KEY}`]) {
      expect(parseAccessKey(value)).toBe("");
    }
    // Not hexadecimal.
    expect(parseAccessKey("1111111g-2222-4333-8444-555555555555")).toBe("");
    // Something extra in the middle of a pasted line.
    expect(parseAccessKey(`key=${KEY}`)).toBe("");
  });
});

describe("buildInquiryEmail", () => {
  it("maps the form to the fields Web3Forms understands", () => {
    expect(buildInquiryEmail(INQUIRY, "Web Development", KEY)).toEqual({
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
    const body = buildInquiryEmail({ ...INQUIRY, companyName: "", phone: "", estimatedBudget: "" }, "Web Development", KEY);
    expect(Object.keys(body)).toEqual(["access_key", "subject", "from_name", "name", "email", "service", "message"]);
  });

  it("never sends the spam traps, which are for this site's own server only", () => {
    const withTraps = { ...INQUIRY, honeypot: "", submittedAt: "1765540000000" } as ContactInput;
    const keys = Object.keys(buildInquiryEmail(withTraps, "Web Development", KEY));
    expect(keys).not.toContain("honeypot");
    expect(keys).not.toContain("submittedAt");
    expect(keys).not.toContain("botcheck");
  });

  it("keeps a long name from filling the subject line", () => {
    const body = buildInquiryEmail({ ...INQUIRY, fullName: "A".repeat(100) }, "Web Development", KEY);
    expect(body.subject).toBe(`New inquiry from ${"A".repeat(60)} (Web Development)`);
    expect(body.name).toBe("A".repeat(100));
  });

  it("puts single-line answers on one line but keeps the message's own line breaks", () => {
    const body = buildInquiryEmail(
      { ...INQUIRY, fullName: "Asha\n  Verma", companyName: "Verma\tTraders", projectDescription: "  First line.\n\nSecond line.  " },
      "Web   Development",
      KEY,
    );
    expect(body.name).toBe("Asha Verma");
    expect(body.company).toBe("Verma Traders");
    expect(body.service).toBe("Web Development");
    expect(body.subject).toBe("New inquiry from Asha Verma (Web Development)");
    expect(body.message).toBe("First line.\n\nSecond line.");
  });

  it("falls back to the service code when no title is known", () => {
    const body = buildInquiryEmail(INQUIRY, "  ", KEY);
    expect(body.service).toBe("web-development");
    expect(body.subject).toBe("New inquiry from Asha Verma (web-development)");
  });

  it("does not change what it was given, and sends only text values", () => {
    const copy = { ...INQUIRY };
    const body = buildInquiryEmail(INQUIRY, "Web Development", KEY);
    expect(INQUIRY).toEqual(copy);
    for (const value of Object.values(body)) expect(typeof value).toBe("string");
  });
});

describe("sendInquiryEmail", () => {
  it("posts the inquiry as JSON to the Web3Forms endpoint, with no cookies and no referrer", async () => {
    const { impl, calls } = fakeFetch(ok);
    expect(await sendInquiryEmail(INQUIRY, "Web Development", KEY, impl)).toBe(true);

    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call?.url).toBe("https://api.web3forms.com/submit");
    expect(call?.init.method).toBe("POST");
    expect(call?.init.headers).toEqual({ "Content-Type": "application/json", Accept: "application/json" });
    expect(call?.init.credentials).toBe("omit");
    expect(call?.init.referrerPolicy).toBe("no-referrer");
    expect(typeof call?.init.signal?.aborted).toBe("boolean");
    expect(JSON.parse(String(call?.init.body))).toEqual(buildInquiryEmail(INQUIRY, "Web Development", KEY));
  });

  it("answers false, not an error, when Web3Forms refuses the request", async () => {
    const refusals: Array<[number, unknown]> = [
      [400, { success: false, message: "Invalid Access Key" }],
      [403, { success: false, message: "This method is not allowed" }],
      [429, { success: false, message: "Rate limit exceeded" }],
      [500, { success: false, message: "Server error" }],
    ];
    for (const [status, body] of refusals) {
      const { impl } = fakeFetch(() => new Response(JSON.stringify(body), { status }));
      expect(await sendInquiryEmail(INQUIRY, "Web Development", KEY, impl)).toBe(false);
    }
  });

  it("answers false when the network fails, whether the request rejects or throws at once", async () => {
    const rejecting = fakeFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    expect(await sendInquiryEmail(INQUIRY, "Web Development", KEY, rejecting.impl)).toBe(false);

    const throwing = (() => {
      throw new Error("blocked by a browser extension");
    }) as unknown as typeof fetch;
    expect(await sendInquiryEmail(INQUIRY, "Web Development", KEY, throwing)).toBe(false);
  });

  it("gives up after the time limit instead of waiting forever", async () => {
    let aborted = false;
    const hanging = ((_input: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          aborted = true;
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      })) as typeof fetch;

    const started = Date.now();
    expect(await sendInquiryEmail(INQUIRY, "Web Development", KEY, hanging, 25)).toBe(false);
    expect(aborted).toBe(true);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it("does not put the access key anywhere except the request body", async () => {
    const { impl, calls } = fakeFetch(ok);
    await sendInquiryEmail(INQUIRY, "Web Development", KEY, impl);
    expect(calls[0]?.url).not.toContain(KEY);
    expect(JSON.stringify(calls[0]?.init.headers)).not.toContain(KEY);
  });
});
