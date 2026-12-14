// Server tests, run with `npm run test:server` (Node's built-in test runner, no extra packages).
// They start the real request handler on a random local port with an in-memory database, a fake clock and a fake mail sender,
// so nothing touches the network or leaves files behind.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, request, type IncomingHttpHeaders, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, afterEach, before, describe, it, mock } from "node:test";
import { gunzipSync } from "node:zlib";
import { company } from "../src/config/company.ts";
import { getProduct, getPublishedProducts } from "../src/config/products.ts";
import { getService } from "../src/config/services.ts";
import { getSiteRoutes } from "../src/lib/routes.ts";
import { OG_IMAGE_HEIGHT, OG_IMAGE_PATH, OG_IMAGE_WIDTH } from "../src/lib/seo.ts";
import { contactMessages, type ContactInput } from "../src/lib/validation.ts";
import { openInquiryStore, type InquiryStore } from "./db.ts";
import { isMailConfigured, isNewsletterConfigured, isWeb3FormsConfigured, loadEnvFiles, readEnv, type ServerEnv } from "./env.ts";
import { buildInquiryEmail, createMailSender, createResendSender, createWeb3FormsSender, type MailSender } from "./mail.ts";
import { clientAddress, isSameOrigin, isSecureRequest, requestOrigin, securityHeaders } from "./http.ts";
import { createApp } from "./index.ts";
import { createRateLimiter, type RateLimiter } from "./rate-limit.ts";
import { injectSeo, renderRobots, renderSitemap, SEO_END, SEO_START } from "./seo.ts";

const NOW = Date.UTC(2026, 11, 11, 12, 0, 0);
const SITE = "https://vexora.example";
const ASSET = `console.log(${JSON.stringify("x".repeat(4000))});\n`;
const MAIL_ENV = {
  RESEND_API_KEY: "re_test_key",
  CONTACT_TO_EMAIL: "owner@example.com",
  CONTACT_FROM_EMAIL: "inquiries@example.com",
} as const;

const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    ${SEO_START}
    <title>Default</title>
    ${SEO_END}
    <script type="module" src="/assets/app-abc123.js"></script>
  </head>
  <body><div id="root"></div></body>
</html>
`;

// ---------------------------------------------------------------------------------------------------------------------------
// Test plumbing
// ---------------------------------------------------------------------------------------------------------------------------

let workDir = "";
let distDir = "";

before(() => {
  workDir = mkdtempSync(join(tmpdir(), "vexora-server-test-"));
  distDir = join(workDir, "dist");
  mkdirSync(join(distDir, "assets"), { recursive: true });
  mkdirSync(join(distDir, "brand"), { recursive: true });
  writeFileSync(join(distDir, "index.html"), INDEX_HTML);
  writeFileSync(join(distDir, "assets", "app-abc123.js"), ASSET);
  writeFileSync(join(distDir, "brand", "logo.webp"), Buffer.from("RIFF....WEBPVP8 "));
  writeFileSync(join(distDir, ".env"), "SECRET_INSIDE_DIST=1\n");
  writeFileSync(join(workDir, "secret.txt"), "TOP-SECRET-OUTSIDE-DIST\n");
});

after(() => {
  rmSync(workDir, { recursive: true, force: true });
});

const cleanups: Array<() => Promise<void> | void> = [];

afterEach(async () => {
  mock.restoreAll();
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

type HeaderMap = Readonly<Record<string, string | null>>;

interface Reply {
  readonly status: number;
  readonly headers: IncomingHttpHeaders;
  readonly body: Buffer;
  readonly text: string;
  json(): unknown;
}

interface SendOptions {
  readonly method?: string;
  readonly path: string;
  readonly headers?: HeaderMap;
  readonly body?: string | Buffer;
  /** Stream the body without a Content-Length header. */
  readonly chunked?: boolean;
}

function send(port: number, options: SendOptions): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string | number> = { connection: "close" };
    for (const [name, value] of Object.entries(options.headers ?? {})) {
      if (value === null) delete headers[name.toLowerCase()];
      else headers[name.toLowerCase()] = value;
    }
    const body = typeof options.body === "string" ? Buffer.from(options.body) : options.body;
    if (body && !options.chunked) headers["content-length"] = body.length;

    let settled = false;
    const req = request(
      { host: "127.0.0.1", port, method: options.method ?? "GET", path: options.path, headers, agent: false },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("error", (error) => {
          if (!settled) reject(error);
        });
        res.on("end", () => {
          settled = true;
          const buffer = Buffer.concat(chunks);
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: buffer,
            text: buffer.toString("utf8"),
            json: () => JSON.parse(buffer.toString("utf8")) as unknown,
          });
        });
      },
    );
    // After the answer has arrived a reset (a server that stops reading an oversized body) is not a failure of the test.
    req.on("error", (error) => {
      if (!settled) reject(error);
    });
    if (body) {
      if (options.chunked) for (let offset = 0; offset < body.length; offset += 8192) req.write(body.subarray(offset, offset + 8192));
      else req.write(body);
    }
    req.end();
  });
}

async function waitFor(condition: () => boolean, timeoutMs = 2000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > deadline) assert.fail("Timed out waiting for the condition to become true.");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

interface HarnessOptions {
  readonly env?: Record<string, string | undefined>;
  readonly store?: InquiryStore;
  readonly mail?: MailSender;
  readonly newsletterFetch?: typeof fetch;
  readonly distDir?: string;
}

interface Harness {
  readonly origin: string;
  readonly clock: { now: number };
  readonly store: InquiryStore;
  /** Every inquiry the default fake mail sender was asked to send. */
  readonly mailCalls: Array<{ readonly env: ServerEnv; readonly inquiry: ContactInput }>;
  /** Every address the rate limiter was told about. */
  readonly recorded: string[];
  request(options: SendOptions): Promise<Reply>;
  get(path: string, headers?: HeaderMap): Promise<Reply>;
  post(body: unknown, headers?: HeaderMap): Promise<Reply>;
}

async function startHarness(options: HarnessOptions = {}): Promise<Harness> {
  const clock = { now: NOW };
  const env = readEnv(options.env ?? {});
  const store = options.store ?? openInquiryStore(":memory:");
  const real = createRateLimiter({ limit: env.rateLimit, windowMs: env.rateWindowMs, now: () => clock.now });
  const recorded: string[] = [];
  const limiter: RateLimiter = {
    retryAfter: (key) => real.retryAfter(key),
    record: (key) => {
      recorded.push(key);
      real.record(key);
    },
  };
  const mailCalls: Harness["mailCalls"] = [];
  const mail: MailSender =
    options.mail ??
    (async (mailEnv, inquiry) => {
      mailCalls.push({ env: mailEnv, inquiry });
      return "sent";
    });

  const app = createApp({
    env,
    distDir: options.distDir ?? distDir,
    store,
    limiter,
    mail,
    ...(options.newsletterFetch ? { newsletterFetch: options.newsletterFetch } : {}),
    now: () => clock.now,
  });
  const server = createServer(app.listener);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as AddressInfo).port;
  const origin = `http://127.0.0.1:${port}`;

  if (!options.store) cleanups.push(() => store.close());
  cleanups.push(
    () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  );

  return {
    origin,
    clock,
    store,
    mailCalls,
    recorded,
    request: (sendOptions) => send(port, sendOptions),
    get: (path, headers) => send(port, { path, ...(headers ? { headers } : {}) }),
    post: (body, headers) =>
      send(port, {
        method: "POST",
        path: "/api/contact",
        headers: { "content-type": "application/json", origin, ...headers },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
  };
}

function contactBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    fullName: "Asha Verma",
    email: "asha@example.com",
    companyName: "Verma Traders",
    phone: "+91 98765 43210",
    serviceRequired: "web-development",
    estimatedBudget: "Not sure yet",
    projectDescription: "We need a website for our shop, with a product catalogue and an enquiry form.",
    honeypot: "",
    submittedAt: NOW - 10_000,
    ...overrides,
  };
}

function fakeRequest(options: { remote?: string; headers?: IncomingHttpHeaders; encrypted?: boolean } = {}): IncomingMessage {
  return {
    socket: { remoteAddress: options.remote ?? "10.0.0.1", encrypted: options.encrypted },
    headers: options.headers ?? {},
  } as unknown as IncomingMessage;
}

interface FetchCall {
  readonly url: string;
  readonly init: RequestInit;
}

function fakeFetch(respond: () => Response | Promise<Response>): { impl: typeof fetch; calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), init: init ?? {} });
    return respond();
  }) as typeof fetch;
  return { impl, calls };
}

// ---------------------------------------------------------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------------------------------------------------------

describe("readEnv", () => {
  it("falls back to safe defaults", () => {
    assert.deepEqual(readEnv({}), {
      port: 3000,
      siteUrl: "",
      trustedProxyHops: 0,
      dbPath: "data/inquiries.sqlite",
      resendApiKey: "",
      contactToEmail: "",
      contactFromEmail: "",
      web3formsAccessKey: "",
      rateLimit: 5,
      rateWindowMs: 900_000,
      newsletterEndpoint: "",
    });
  });

  it("reads every setting and reduces SITE_URL to its origin", () => {
    const env = readEnv({
      PORT: "8080",
      SITE_URL: " https://vexora.example/about/ ",
      TRUST_PROXY: "2",
      CONTACT_DB_PATH: "/var/lib/vexora/inquiries.sqlite",
      ...MAIL_ENV,
      CONTACT_RATE_LIMIT: "3",
      CONTACT_RATE_WINDOW_MS: "60000",
      NEWSLETTER_ENDPOINT: "https://news.example.com/api/subscribe",
    });
    assert.equal(env.port, 8080);
    assert.equal(env.siteUrl, "https://vexora.example");
    assert.equal(env.trustedProxyHops, 2);
    assert.equal(env.dbPath, "/var/lib/vexora/inquiries.sqlite");
    assert.equal(env.rateLimit, 3);
    assert.equal(env.rateWindowMs, 60_000);
    assert.equal(env.newsletterEndpoint, "https://news.example.com/api/subscribe");
    assert.equal(isMailConfigured(env), true);
    assert.equal(isNewsletterConfigured(env), true);
  });

  it("reads TRUST_PROXY as a number of proxies", () => {
    const cases: ReadonlyArray<readonly [string | undefined, number]> = [
      [undefined, 0],
      ["", 0],
      ["false", 0],
      ["0", 0],
      ["true", 1],
      ["TRUE", 1],
      ["1", 1],
      ["2", 2],
      ["5", 5],
    ];
    for (const [raw, hops] of cases) assert.equal(readEnv({ TRUST_PROXY: raw }).trustedProxyHops, hops, String(raw));
  });

  it("rejects values that would only fail later", () => {
    const bad: ReadonlyArray<readonly [string, string]> = [
      ["PORT", "0"],
      ["PORT", "70000"],
      ["PORT", "80.5"],
      ["PORT", "abc"],
      ["SITE_URL", "example.com"],
      ["SITE_URL", "ftp://example.com"],
      ["TRUST_PROXY", "yes"],
      ["TRUST_PROXY", "9"],
      ["CONTACT_RATE_LIMIT", "0"],
      ["CONTACT_RATE_WINDOW_MS", "10"],
    ];
    for (const [name, value] of bad) assert.throws(() => readEnv({ [name]: value }), new RegExp(name), `${name}=${value}`);
  });

  it("needs all three mail settings or none, and valid addresses", () => {
    assert.equal(isMailConfigured(readEnv({})), false);
    assert.throws(() => readEnv({ RESEND_API_KEY: "re_123" }), /all of RESEND_API_KEY, CONTACT_TO_EMAIL and CONTACT_FROM_EMAIL/);
    assert.throws(() => readEnv({ RESEND_API_KEY: "re_123", CONTACT_TO_EMAIL: "owner@example.com" }), /CONTACT_FROM_EMAIL/);
    assert.throws(() => readEnv({ ...MAIL_ENV, CONTACT_TO_EMAIL: "not-an-address" }), /CONTACT_TO_EMAIL/);
    assert.throws(() => readEnv({ ...MAIL_ENV, CONTACT_FROM_EMAIL: "nope" }), /CONTACT_FROM_EMAIL/);
  });

  it("accepts a relative path or absolute http(s) URL for NEWSLETTER_ENDPOINT and rejects invalid values", () => {
    assert.equal(readEnv({}).newsletterEndpoint, "");
    assert.equal(readEnv({ NEWSLETTER_ENDPOINT: "/api/newsletter" }).newsletterEndpoint, "/api/newsletter");
    assert.equal(readEnv({ NEWSLETTER_ENDPOINT: "https://news.example.com/hook?x=1" }).newsletterEndpoint, "https://news.example.com/hook?x=1");
    assert.throws(() => readEnv({ NEWSLETTER_ENDPOINT: "//evil.example/hook" }), /NEWSLETTER_ENDPOINT/);
    assert.throws(() => readEnv({ NEWSLETTER_ENDPOINT: "ftp://news.example.com" }), /NEWSLETTER_ENDPOINT/);
    assert.throws(() => readEnv({ NEWSLETTER_ENDPOINT: "not-a-url" }), /NEWSLETTER_ENDPOINT/);
  });

  describe("Web3Forms", () => {
    // Made-up value in the shape of a real access key. It is not a working key.
    const KEY = "11111111-2222-4333-8444-555555555555";

    it("is off unless an access key is set", () => {
      assert.equal(isWeb3FormsConfigured(readEnv({})), false);
      assert.equal(isWeb3FormsConfigured(readEnv({ WEB3FORMS_ACCESS_KEY: "" })), false);
      assert.equal(isWeb3FormsConfigured(readEnv({ WEB3FORMS_ACCESS_KEY: "   " })), false);
    });

    it("keeps the key on the server once set, without turning on Resend", () => {
      const env = readEnv({ WEB3FORMS_ACCESS_KEY: KEY });
      assert.equal(isWeb3FormsConfigured(env), true);
      assert.equal(env.web3formsAccessKey, KEY);
      assert.equal(isMailConfigured(env), false);
    });

    it("accepts the key with spaces or quotes around it, as it is easy to paste that way", () => {
      assert.equal(readEnv({ WEB3FORMS_ACCESS_KEY: `  ${KEY}  ` }).web3formsAccessKey, KEY);
      assert.equal(readEnv({ WEB3FORMS_ACCESS_KEY: `"${KEY}"` }).web3formsAccessKey, KEY);
      assert.equal(readEnv({ WEB3FORMS_ACCESS_KEY: `'${KEY}'` }).web3formsAccessKey, KEY);
    });

    it("refuses a value that is not an access key, without echoing it back", () => {
      const bad = ["not-a-key", "re_123456789", KEY.slice(1), `${KEY}0`, KEY.replace(/-/g, ""), "11111111-2222-4333-8444-55555555555g"];
      for (const value of bad) {
        assert.throws(
          () => readEnv({ WEB3FORMS_ACCESS_KEY: value }),
          (error: unknown) => {
            assert.ok(error instanceof Error);
            assert.match(error.message, /WEB3FORMS_ACCESS_KEY/);
            assert.equal(error.message.includes(value), false, "a mistyped secret should not be printed into logs");
            return true;
          },
          value,
        );
      }
    });

    it("refuses to run together with Resend, so no inquiry is emailed twice", () => {
      assert.throws(() => readEnv({ ...MAIL_ENV, WEB3FORMS_ACCESS_KEY: KEY }), /either Resend .* or Web3Forms .* not both/);
      // A half-filled Resend setup is still reported as that mistake first.
      assert.throws(() => readEnv({ RESEND_API_KEY: "re_123", WEB3FORMS_ACCESS_KEY: KEY }), /CONTACT_TO_EMAIL/);
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Rate limiter
// ---------------------------------------------------------------------------------------------------------------------------

describe("loadEnvFiles", () => {
  // Each test gets its own folder, so files from one cannot leak into another.
  function projectWith(files: Record<string, string>): string {
    const dir = mkdtempSync(join(workDir, "env-files-"));
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    return dir;
  }

  it("does nothing when there are no .env files", () => {
    const target: Record<string, string | undefined> = { PORT: "3000" };
    assert.deepEqual(loadEnvFiles(projectWith({}), target), []);
    assert.deepEqual(target, { PORT: "3000" });
  });

  it("reads plain, quoted and commented lines, and returns only the names it added", () => {
    const dir = projectWith({
      ".env": [
        "# Server values",
        "WEB3FORMS_ACCESS_KEY=11111111-2222-4333-8444-555555555555",
        'SITE_URL="https://vexora.example"',
        "TRUST_PROXY='1'",
        "export PORT=8080",
        "RESEND_API_KEY=",
        "",
      ].join("\n"),
    });
    const target: Record<string, string | undefined> = {};
    const added = loadEnvFiles(dir, target);
    assert.deepEqual(added.sort(), ["PORT", "RESEND_API_KEY", "SITE_URL", "TRUST_PROXY", "WEB3FORMS_ACCESS_KEY"]);
    assert.equal(added.join(" ").includes("11111111"), false, "values are never returned");
    assert.deepEqual(target, {
      WEB3FORMS_ACCESS_KEY: "11111111-2222-4333-8444-555555555555",
      SITE_URL: "https://vexora.example",
      TRUST_PROXY: "1",
      PORT: "8080",
      RESEND_API_KEY: "",
    });
  });

  it("never replaces a setting that is already there, even an empty one", () => {
    const dir = projectWith({ ".env": "SITE_URL=https://from-file.example\nPORT=9000\nTRUST_PROXY=2\n" });
    const target: Record<string, string | undefined> = { SITE_URL: "https://from-host.example", PORT: "" };
    assert.deepEqual(loadEnvFiles(dir, target), ["TRUST_PROXY"]);
    assert.equal(target.SITE_URL, "https://from-host.example");
    assert.equal(target.PORT, "");
    assert.equal(target.TRUST_PROXY, "2");
  });

  it("lets the more specific file win, in production and development modes", () => {
    const dir = projectWith({
      ".env": "A=env\nB=env\nC=env\nD=env\n",
      ".env.local": "B=local\nC=local\nD=local\n",
      ".env.production": "C=production\nD=production\n",
      ".env.production.local": "D=production-local\n",
      ".env.development": "E=development-only\n",
    });
    const prodTarget: Record<string, string | undefined> = {};
    loadEnvFiles(dir, prodTarget, "production");
    assert.deepEqual(prodTarget, { A: "env", B: "local", C: "production", D: "production-local" });

    const devTarget: Record<string, string | undefined> = {};
    loadEnvFiles(dir, devTarget, "development");
    assert.deepEqual(devTarget, { A: "env", B: "local", C: "local", D: "local", E: "development-only" });
  });

  it("feeds readEnv, so a key saved only in server/.env reaches readEnv", () => {
    const dir = projectWith({ ".env": "WEB3FORMS_ACCESS_KEY=11111111-2222-4333-8444-555555555555\n" });
    const target: Record<string, string | undefined> = {};
    assert.equal(isWeb3FormsConfigured(readEnv(target)), false);
    loadEnvFiles(dir, target);
    assert.equal(isWeb3FormsConfigured(readEnv(target)), true);
  });

  it("does not read the file the development server uses in production mode", () => {
    const dir = projectWith({ ".env.development": "NEWSLETTER_ENDPOINT=/api/newsletter\n" });
    const target: Record<string, string | undefined> = {};
    assert.deepEqual(loadEnvFiles(dir, target), []);
  });
});

describe("createRateLimiter", () => {
  it("allows up to the limit, then reports how many seconds to wait", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000, now: () => now });
    assert.equal(limiter.retryAfter("a"), 0);
    limiter.record("a");
    now = 10_000;
    limiter.record("a");
    now = 20_000;
    assert.equal(limiter.retryAfter("a"), 40);
    now = 59_999;
    assert.equal(limiter.retryAfter("a"), 1);
    now = 60_000;
    assert.equal(limiter.retryAfter("a"), 0, "the first hit has left the window");
  });

  it("checking does not count, and each key has its own allowance", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => 0 });
    for (let i = 0; i < 5; i += 1) assert.equal(limiter.retryAfter("a"), 0);
    limiter.record("a");
    assert.ok(limiter.retryAfter("a") > 0);
    assert.equal(limiter.retryAfter("b"), 0);
  });

  it("forgets the oldest addresses instead of growing without limit", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: () => 0, maxKeys: 3 });
    for (const key of ["k0", "k1", "k2", "k3", "k4"]) limiter.record(key);
    assert.equal(limiter.retryAfter("k0"), 0);
    assert.equal(limiter.retryAfter("k1"), 0);
    for (const key of ["k2", "k3", "k4"]) assert.ok(limiter.retryAfter(key) > 0, key);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------------------------------------------------------

describe("clientAddress", () => {
  it("ignores forwarding headers when no proxy is trusted", () => {
    const req = fakeRequest({ remote: "::ffff:10.0.0.7", headers: { "x-forwarded-for": "203.0.113.5" } });
    assert.equal(clientAddress(req, 0), "10.0.0.7");
  });

  it("counts from the right, so entries a visitor made up are never used", () => {
    const req = fakeRequest({ headers: { "x-forwarded-for": "1.2.3.4, 198.51.100.9, 203.0.113.5" } });
    assert.equal(clientAddress(req, 1), "203.0.113.5");
    assert.equal(clientAddress(req, 2), "198.51.100.9");
    assert.equal(clientAddress(req, 3), "1.2.3.4");
  });

  it("falls back to the connection when the header is missing, too short or not an address", () => {
    assert.equal(clientAddress(fakeRequest({ remote: "10.0.0.1" }), 1), "10.0.0.1");
    assert.equal(clientAddress(fakeRequest({ remote: "10.0.0.1", headers: { "x-forwarded-for": "203.0.113.5" } }), 2), "10.0.0.1");
    assert.equal(clientAddress(fakeRequest({ remote: "10.0.0.1", headers: { "x-forwarded-for": "not-an-ip" } }), 1), "10.0.0.1");
  });

  it("understands IPv6 entries", () => {
    const req = fakeRequest({ headers: { "x-forwarded-for": "2001:db8::1" } });
    assert.equal(clientAddress(req, 1), "2001:db8::1");
  });
});

describe("isSecureRequest and requestOrigin", () => {
  it("trusts X-Forwarded-Proto only when a proxy is configured", () => {
    const forwarded = fakeRequest({ headers: { "x-forwarded-proto": "https" } });
    assert.equal(isSecureRequest(forwarded, 0), false);
    assert.equal(isSecureRequest(forwarded, 1), true);
    assert.equal(isSecureRequest(fakeRequest({ headers: { "x-forwarded-proto": "http" } }), 1), false);
    assert.equal(isSecureRequest(fakeRequest({ encrypted: true }), 0), true);
  });

  it("builds the request's own origin from a valid Host header only", () => {
    assert.equal(requestOrigin(fakeRequest({ headers: { host: "example.com" } }), 0), "http://example.com");
    assert.equal(requestOrigin(fakeRequest({ headers: { host: "example.com:8080" } }), 0), "http://example.com:8080");
    assert.equal(requestOrigin(fakeRequest({ headers: { host: "[::1]:3000" } }), 0), "http://[::1]:3000");
    assert.equal(
      requestOrigin(fakeRequest({ headers: { host: "example.com", "x-forwarded-proto": "https" } }), 1),
      "https://example.com",
    );
    assert.equal(requestOrigin(fakeRequest({ headers: { host: 'x"><script>' } }), 0), "http://localhost");
    assert.equal(requestOrigin(fakeRequest(), 0), "http://localhost");
  });
});

describe("isSameOrigin", () => {
  const host = "vexora.example";

  it("accepts the site's own origin and requests that carry no origin at all", () => {
    assert.equal(isSameOrigin(fakeRequest({ headers: { host, origin: `https://${host}` } }), ""), true);
    assert.equal(isSameOrigin(fakeRequest({ headers: { host } }), ""), true);
    assert.equal(isSameOrigin(fakeRequest({ headers: { host, "sec-fetch-site": "same-origin" } }), ""), true);
    assert.equal(isSameOrigin(fakeRequest({ headers: { host, "sec-fetch-site": "none" } }), ""), true);
  });

  it("accepts the configured site address even when a proxy rewrites Host", () => {
    const req = fakeRequest({ headers: { host: "app:3000", origin: SITE } });
    assert.equal(isSameOrigin(req, SITE), true);
    assert.equal(isSameOrigin(req, ""), false);
  });

  it("refuses other origins, look-alikes, unparsable origins and cross-site fetches", () => {
    const refused: IncomingHttpHeaders[] = [
      { host, origin: "https://evil.example" },
      { host, origin: `https://${host}.evil.example` },
      { host, origin: "null" },
      { host, origin: "not a url" },
      { host, "sec-fetch-site": "cross-site" },
      { host, "sec-fetch-site": "same-site" },
    ];
    for (const headers of refused) assert.equal(isSameOrigin(fakeRequest({ headers }), SITE), false, JSON.stringify(headers));
  });
});

describe("securityHeaders", () => {
  it("sets a strict policy without framing, sniffing or inline scripts", () => {
    const headers = securityHeaders({ secure: false, connectOrigins: [] });
    const policy = headers["Content-Security-Policy"] ?? "";
    assert.match(policy, /default-src 'self'/);
    assert.match(policy, /script-src 'self'(;|$)/);
    assert.doesNotMatch(policy, /script-src[^;]*unsafe-inline/);
    assert.match(policy, /connect-src 'self'(;|$)/);
    assert.match(policy, /object-src 'none'/);
    assert.match(policy, /frame-ancestors 'none'/);
    assert.equal(headers["X-Content-Type-Options"], "nosniff");
    assert.equal(headers["X-Frame-Options"], "DENY");
    assert.equal(headers["Referrer-Policy"], "strict-origin-when-cross-origin");
    assert.equal(headers["Strict-Transport-Security"], undefined);
  });

  it("adds HSTS only over HTTPS and allows only the configured newsletter origin", () => {
    const headers = securityHeaders({ secure: true, connectOrigins: ["https://news.example.com"] });
    assert.match(headers["Strict-Transport-Security"] ?? "", /^max-age=\d+/);
    assert.match(headers["Content-Security-Policy"] ?? "", /connect-src 'self' https:\/\/news\.example\.com(;|$)/);
  });

  it("lists every extra connect origin it is given, and nothing else is loosened", () => {
    const headers = securityHeaders({ secure: false, connectOrigins: ["https://news.example.com", "https://api.web3forms.com"] });
    const policy = headers["Content-Security-Policy"] ?? "";
    assert.match(policy, /connect-src 'self' https:\/\/news\.example\.com https:\/\/api\.web3forms\.com(;|$)/);
    assert.match(policy, /script-src 'self'(;|$)/);
    assert.match(policy, /form-action 'self'/);
    assert.match(policy, /default-src 'self'/);
    assert.equal(policy.split("web3forms").length - 1, 1, "the origin appears once");
    // Only connect-src mentions it: scripts, frames, forms and images must not be able to reach the service.
    const others = policy.split(";").filter((part) => !part.trim().startsWith("connect-src"));
    assert.equal(others.some((part) => part.includes("web3forms")), false);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Storage and email
// ---------------------------------------------------------------------------------------------------------------------------

describe("inquiry store", () => {
  const input: ContactInput = {
    fullName: "Asha Verma",
    email: "asha@example.com",
    companyName: "",
    phone: "",
    serviceRequired: "web-development",
    estimatedBudget: "",
    projectDescription: "A website for a small shop, with a catalogue.",
  };

  it("keeps what the visitor typed and nothing that identifies their device", () => {
    const file = join(workDir, "nested", "folder", `${randomUUID()}.sqlite`);
    const store = openInquiryStore(file);
    const id = store.save(input, new Date("2026-12-11T10:00:00.000Z"));
    store.setMailStatus(id, "sent");
    assert.equal(store.count(), 1);
    store.close();

    const db = new DatabaseSync(file, { readOnly: true });
    try {
      const columns = (db.prepare("PRAGMA table_info(inquiries)").all() as Array<{ name: string }>).map((column) => column.name);
      assert.deepEqual(columns, [
        "id",
        "created_at",
        "full_name",
        "email",
        "company_name",
        "phone",
        "service_required",
        "estimated_budget",
        "project_description",
        "mail_status",
      ]);
      const row = db.prepare("SELECT * FROM inquiries").get() as Record<string, unknown>;
      assert.equal(row.created_at, "2026-12-11T10:00:00.000Z");
      assert.equal(row.full_name, "Asha Verma");
      assert.equal(row.mail_status, "sent");
    } finally {
      db.close();
    }
    if (process.platform !== "win32") assert.equal(statSync(file).mode & 0o777, 0o600);
  });

  it("stores hostile text as plain data", () => {
    const store = openInquiryStore(":memory:");
    try {
      store.save({ ...input, fullName: "Robert'); DROP TABLE inquiries;--" });
      store.save(input);
      assert.equal(store.count(), 2);
    } finally {
      store.close();
    }
  });
});

describe("inquiry email", () => {
  const inquiry: ContactInput = {
    fullName: "Asha Verma",
    email: "asha@example.com",
    companyName: "",
    phone: "",
    serviceRequired: "web-development",
    estimatedBudget: "",
    projectDescription: "A website for a small shop.\nWith a catalogue.",
  };

  it("is plain text that names the service and says what was left blank", () => {
    const { subject, text } = buildInquiryEmail(inquiry);
    assert.equal(subject, `New inquiry from Asha Verma: ${getService("web-development")?.title}`);
    assert.match(text, /^Name: Asha Verma$/m);
    assert.match(text, /^Company: Not provided$/m);
    assert.match(text, /^Phone: Not provided$/m);
    assert.match(text, /A website for a small shop\.\nWith a catalogue\./);
    assert.doesNotMatch(text, /<[a-z]/i);
  });

  it("sends through Resend with the key, a reply-to for the visitor and nothing else configured", async () => {
    const { impl, calls } = fakeFetch(() => new Response("{}", { status: 200 }));
    const status = await createResendSender(impl)(readEnv(MAIL_ENV), inquiry);
    assert.equal(status, "sent");
    assert.equal(calls.length, 1);
    const call = calls[0];
    assert.ok(call);
    assert.equal(call.url, "https://api.resend.com/emails");
    assert.equal(call.init.method, "POST");
    const headers = call.init.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer re_test_key");
    const payload = JSON.parse(String(call.init.body)) as Record<string, unknown>;
    assert.equal(payload.from, "inquiries@example.com");
    assert.deepEqual(payload.to, ["owner@example.com"]);
    assert.equal(payload.reply_to, "asha@example.com");
    assert.equal(typeof payload.text, "string");
    assert.equal("html" in payload, false);
  });

  it("does nothing when email is not configured", async () => {
    const { impl, calls } = fakeFetch(() => new Response("{}"));
    assert.equal(await createResendSender(impl)(readEnv({}), inquiry), "not-configured");
    assert.equal(calls.length, 0);
  });

  it("reports failures without writing the message to the log", async () => {
    const log = mock.method(console, "error", () => {});
    const rejected = fakeFetch(() => new Response("nope", { status: 422 }));
    assert.equal(await createResendSender(rejected.impl)(readEnv(MAIL_ENV), inquiry), "failed");
    const unreachable = fakeFetch(() => {
      throw new Error("connect ECONNREFUSED asha@example.com");
    });
    assert.equal(await createResendSender(unreachable.impl)(readEnv(MAIL_ENV), inquiry), "failed");

    const logged = log.mock.calls.map((call) => call.arguments.join(" ")).join("\n");
    assert.match(logged, /422/);
    assert.doesNotMatch(logged, /asha@example\.com|catalogue|re_test_key/);
  });

  it("sends through Web3Forms from the server when WEB3FORMS_ACCESS_KEY is configured, without leaking the key", async () => {
    const WEB3FORMS_KEY = "11111111-2222-4333-8444-555555555555";
    const { impl, calls } = fakeFetch(() => new Response(JSON.stringify({ success: true }), { status: 200 }));
    const status = await createMailSender(impl)(readEnv({ WEB3FORMS_ACCESS_KEY: WEB3FORMS_KEY }), inquiry);
    assert.equal(status, "sent");
    assert.equal(calls.length, 1);
    const call = calls[0];
    assert.ok(call);
    assert.equal(call.url, "https://api.web3forms.com/submit");
    assert.equal(call.init.method, "POST");
    const payload = JSON.parse(String(call.init.body)) as Record<string, unknown>;
    assert.equal(payload.access_key, WEB3FORMS_KEY);
    assert.equal(payload.email, "asha@example.com");

    const log = mock.method(console, "error", () => {});
    const failed = fakeFetch(() => new Response("forbidden", { status: 403 }));
    assert.equal(await createWeb3FormsSender(failed.impl)(readEnv({ WEB3FORMS_ACCESS_KEY: WEB3FORMS_KEY }), inquiry), "failed");
    const logged = log.mock.calls.map((c) => c.arguments.join(" ")).join("\n");
    assert.match(logged, /403/);
    assert.doesNotMatch(logged, /11111111-2222|asha@example\.com/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// POST /api/contact
// ---------------------------------------------------------------------------------------------------------------------------

describe("POST /api/contact", () => {
  it("saves a valid inquiry, answers 200 and then sends the email", async () => {
    const h = await startHarness();
    const reply = await h.post(contactBody());
    assert.equal(reply.status, 200);
    assert.equal(reply.headers["cache-control"], "no-store");
    assert.match(reply.headers["content-type"] ?? "", /^application\/json/);
    assert.deepEqual(reply.json(), { ok: true, message: contactMessages.sent });
    assert.doesNotMatch(reply.text, /asha@example\.com/, "the answer never echoes the visitor's data");
    assert.equal(h.store.count(), 1);
    await waitFor(() => h.mailCalls.length === 1);
    assert.equal(h.mailCalls[0]?.inquiry.email, "asha@example.com");
    assert.equal(h.mailCalls[0]?.inquiry.serviceRequired, "web-development");
  });

  it("accepts a charset on the JSON content type and an inquiry without the optional fields", async () => {
    const h = await startHarness();
    const reply = await h.post(contactBody({ companyName: "", phone: "", estimatedBudget: "" }), {
      "content-type": "application/json; charset=utf-8",
    });
    assert.equal(reply.status, 200);
  });

  it("cleans the fields, so a name cannot smuggle a header into the email", async () => {
    const h = await startHarness();
    const reply = await h.post(contactBody({ fullName: "  Asha   Verma \r\nBcc: attacker@example.com " }));
    assert.equal(reply.status, 200);
    await waitFor(() => h.mailCalls.length === 1);
    const inquiry = h.mailCalls[0]?.inquiry;
    assert.ok(inquiry);
    assert.equal(inquiry.fullName, "Asha Verma Bcc: attacker@example.com");
    assert.doesNotMatch(buildInquiryEmail(inquiry).subject, /[\r\n]/);
  });

  it("still answers 200, with the inquiry saved, when the email cannot be sent", async () => {
    for (const mail of [
      async () => "failed" as const,
      async (): Promise<"sent"> => {
        throw new Error("mail exploded");
      },
    ]) {
      const h = await startHarness({ mail });
      const reply = await h.post(contactBody());
      assert.equal(reply.status, 200);
      assert.equal(h.store.count(), 1);
    }
  });

  it("records the email outcome next to the inquiry", async () => {
    const cases: ReadonlyArray<readonly [string, () => Response, Record<string, string>]> = [
      ["sent", () => new Response("{}", { status: 200 }), MAIL_ENV],
      ["failed", () => new Response("{}", { status: 500 }), MAIL_ENV],
      ["not-configured", () => new Response("{}", { status: 200 }), {}],
    ];
    mock.method(console, "error", () => {});
    for (const [expected, respond, env] of cases) {
      const file = join(workDir, `status-${randomUUID()}.sqlite`);
      const store = openInquiryStore(file);
      const { impl } = fakeFetch(respond);
      const h = await startHarness({ store, env, mail: createResendSender(impl) });
      assert.equal((await h.post(contactBody())).status, 200);

      const reader = new DatabaseSync(file, { readOnly: true });
      try {
        const read = (): string => (reader.prepare("SELECT mail_status AS s FROM inquiries").get() as { s: string }).s;
        await waitFor(() => read() === expected);
        assert.equal(read(), expected);
      } finally {
        reader.close();
        await cleanups.pop()?.(); // close this harness's server before its store
        store.close();
      }
    }
  });

  it("never stores the visitor's address or browser", async () => {
    const file = join(workDir, `private-${randomUUID()}.sqlite`);
    const store = openInquiryStore(file);
    const h = await startHarness({ store, env: { TRUST_PROXY: "1" } });
    const reply = await h.post(contactBody(), { "x-forwarded-for": "203.0.113.9", "user-agent": "TestAgent/1.0" });
    assert.equal(reply.status, 200);
    store.close();

    const db = new DatabaseSync(file, { readOnly: true });
    try {
      const stored = JSON.stringify(db.prepare("SELECT * FROM inquiries").all());
      assert.doesNotMatch(stored, /203\.0\.113\.9|127\.0\.0\.1|TestAgent/);
    } finally {
      db.close();
    }
  });

  it("explains which fields are wrong, and a mistake does not use up an attempt", async () => {
    const h = await startHarness({ env: { CONTACT_RATE_LIMIT: "1" } });
    const bad = await h.post(contactBody({ email: "nope", projectDescription: "short", serviceRequired: "teleportation" }));
    assert.equal(bad.status, 400);
    const body = bad.json() as { ok: boolean; message: string; errors: Record<string, string> };
    assert.equal(body.ok, false);
    assert.equal(body.message, "Please check the highlighted fields and try again.");
    assert.deepEqual(Object.keys(body.errors).sort(), ["email", "projectDescription", "serviceRequired"]);
    assert.equal(h.store.count(), 0);
    assert.deepEqual(h.recorded, []);
    assert.equal((await h.post(contactBody())).status, 200);
  });

  it("gives bots one generic answer whichever trap caught them, and saves nothing", async () => {
    const traps: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
      ["a filled hidden field", { honeypot: "https://spam.example" }],
      ["no timestamp", { submittedAt: undefined }],
      ["a timestamp that is not a number", { submittedAt: "yesterday" }],
      ["a form sent half a second after it appeared", { submittedAt: NOW - 500 }],
    ];
    const h = await startHarness();
    for (const [name, overrides] of traps) {
      const reply = await h.post(contactBody(overrides));
      assert.equal(reply.status, 400, name);
      assert.deepEqual(reply.json(), { ok: false, message: contactMessages.failed }, name);
    }
    assert.equal(h.store.count(), 0);
    assert.deepEqual(h.recorded, []);
    assert.equal(h.mailCalls.length, 0);
  });

  it("only takes POST", async () => {
    const h = await startHarness();
    for (const method of ["GET", "PUT", "DELETE"]) {
      const reply = await h.request({ method, path: "/api/contact" });
      assert.equal(reply.status, 405, method);
      assert.equal(reply.headers.allow, "POST", method);
    }
  });

  it("refuses requests that come from another site", async () => {
    const h = await startHarness();
    const refused: HeaderMap[] = [
      { origin: "https://evil.example" },
      { origin: "null" },
      { origin: null, "sec-fetch-site": "cross-site" },
    ];
    for (const headers of refused) {
      const reply = await h.post(contactBody(), headers);
      assert.equal(reply.status, 403, JSON.stringify(headers));
    }
    assert.equal(h.store.count(), 0);
  });

  it("accepts its own origin, a script with no origin, and the configured site address behind a proxy", async () => {
    const h = await startHarness({ env: { SITE_URL: SITE } });
    assert.equal((await h.post(contactBody())).status, 200);
    assert.equal((await h.post(contactBody(), { origin: null })).status, 200);
    assert.equal((await h.post(contactBody(), { origin: SITE, host: "app.internal:3000" })).status, 200);
    assert.equal((await h.post(contactBody(), { origin: `${SITE}.evil.example` })).status, 403);
  });

  it("wants JSON", async () => {
    const h = await startHarness();
    const wrong: Array<string | null> = ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data; boundary=x", null];
    for (const type of wrong) {
      const reply = await h.post(JSON.stringify(contactBody()), { "content-type": type });
      assert.equal(reply.status, 415, String(type));
    }
  });

  it("refuses an oversized body, whether or not it announces its length", async () => {
    const h = await startHarness();
    const huge = JSON.stringify(contactBody({ projectDescription: "x".repeat(40_000) }));
    const declared = await h.post(huge);
    assert.equal(declared.status, 413);
    assert.equal(declared.headers.connection, "close");

    const streamed = await h.request({
      method: "POST",
      path: "/api/contact",
      headers: { "content-type": "application/json", origin: h.origin },
      body: huge,
      chunked: true,
    });
    assert.equal(streamed.status, 413);
    assert.equal(h.store.count(), 0);
  });

  it("answers 400 to bodies that are not a JSON object with the expected fields", async () => {
    const h = await startHarness();
    for (const body of ["{not json", "", "null", "[]", '"text"', "42"]) {
      const reply = await h.post(body);
      assert.equal(reply.status, 400, body);
      assert.deepEqual(reply.json(), { ok: false, message: contactMessages.failed }, body);
    }
  });

  it("limits each address and says when to try again", async () => {
    const h = await startHarness({ env: { CONTACT_RATE_LIMIT: "2", CONTACT_RATE_WINDOW_MS: "60000" } });
    assert.equal((await h.post(contactBody())).status, 200);
    assert.equal((await h.post(contactBody())).status, 200);

    const limited = await h.post(contactBody());
    assert.equal(limited.status, 429);
    assert.equal(limited.headers["retry-after"], "60");
    assert.deepEqual(limited.json(), { ok: false, message: contactMessages.rateLimited });
    assert.equal(h.store.count(), 2);

    h.clock.now += 59_000;
    const almost = await h.post(contactBody());
    assert.equal(almost.status, 429);
    assert.equal(almost.headers["retry-after"], "1");

    h.clock.now += 1_000;
    assert.equal((await h.post(contactBody())).status, 200);
  });

  it("counts visitors behind a trusted proxy separately and ignores forged forwarding entries", async () => {
    const h = await startHarness({ env: { CONTACT_RATE_LIMIT: "1", TRUST_PROXY: "1" } });
    const as = (forwarded: string): Promise<Reply> => h.post(contactBody(), { "x-forwarded-for": forwarded });
    assert.equal((await as("203.0.113.5")).status, 200);
    assert.equal((await as("203.0.113.6")).status, 200);
    assert.equal((await as("198.51.100.1, 203.0.113.5")).status, 429);
    assert.deepEqual(h.recorded, ["203.0.113.5", "203.0.113.6"]);
  });

  it("does not believe X-Forwarded-For when no proxy is configured", async () => {
    const h = await startHarness({ env: { CONTACT_RATE_LIMIT: "1" } });
    assert.equal((await h.post(contactBody(), { "x-forwarded-for": "203.0.113.5" })).status, 200);
    assert.equal((await h.post(contactBody(), { "x-forwarded-for": "203.0.113.6" })).status, 429);
    assert.deepEqual(h.recorded, ["127.0.0.1"]);
  });

  it("lets only one of several simultaneous submissions through a limit of one", async () => {
    const h = await startHarness({ env: { CONTACT_RATE_LIMIT: "1" } });
    const replies = await Promise.all([h.post(contactBody()), h.post(contactBody()), h.post(contactBody())]);
    assert.deepEqual(replies.map((reply) => reply.status).sort(), [200, 429, 429]);
    assert.equal(h.store.count(), 1);
  });

  it("answers 500 without claiming success, and keeps the attempt, when the database fails", async () => {
    const log = mock.method(console, "error", () => {});
    const broken: InquiryStore = {
      save() {
        throw new Error("disk full");
      },
      setMailStatus() {},
      count: () => 0,
      close() {},
    };
    const h = await startHarness({ store: broken, env: { CONTACT_RATE_LIMIT: "1" } });
    const reply = await h.post(contactBody());
    assert.equal(reply.status, 500);
    assert.deepEqual(reply.json(), { ok: false, message: contactMessages.failed });
    assert.deepEqual(h.recorded, []);
    assert.equal(h.mailCalls.length, 0);

    const logged = log.mock.calls.map((call) => call.arguments.join(" ")).join("\n");
    assert.match(logged, /could not save/);
    assert.doesNotMatch(logged, /asha@example\.com|catalogue/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// Pages, SEO and static files
// ---------------------------------------------------------------------------------------------------------------------------

describe("SEO helpers", () => {
  it("replaces only the region between the markers, and does so repeatably", () => {
    const once = injectSeo(INDEX_HTML, "/about", SITE);
    assert.match(once, /<title>About Vexora Technology — Our Mission and Vision<\/title>/);
    assert.equal(once.match(/<title>/g)?.length, 1);
    assert.ok(once.includes(`<meta charset="UTF-8" />`));
    assert.ok(once.includes(`<script type="module" src="/assets/app-abc123.js"></script>`));
    assert.equal(injectSeo(once, "/about", SITE), once);
    assert.notEqual(injectSeo(once, "/contact", SITE), once);
  });

  it("leaves HTML without markers untouched", () => {
    const plain = "<html><head><title>x</title></head></html>";
    assert.equal(injectSeo(plain, "/", SITE), plain);
  });

  it("escapes everything it writes into the page", () => {
    const html = injectSeo(INDEX_HTML, "/", `https://x.example/"><script>alert(1)</script>`);
    assert.doesNotMatch(html, /<script>alert\(1\)/);
  });

  it("renders the sitemap and robots.txt for the configured address", () => {
    const sitemap = renderSitemap(`${SITE}/`);
    assert.ok(sitemap.startsWith(`<?xml version="1.0" encoding="UTF-8"?>`));
    assert.ok(sitemap.includes(`<loc>${SITE}/</loc>`));
    assert.ok(sitemap.includes(`<loc>${SITE}/services/web-development</loc>`));
    assert.equal(renderRobots(SITE), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
  });
});

describe("pages", () => {
  it("serves each page with its own title, description and canonical address", async () => {
    const h = await startHarness({ env: { SITE_URL: SITE } });

    const home = await h.get("/");
    assert.equal(home.status, 200);
    assert.match(home.headers["content-type"] ?? "", /^text\/html/);
    assert.equal(home.headers["cache-control"], "no-cache");
    assert.match(home.text, /<title>Vexora Technology — Software Development &amp; Technology Solutions<\/title>/);
    assert.ok(home.text.includes(`<link rel="canonical" href="${SITE}/" />`));
    assert.doesNotMatch(home.text, /Default/);
    assert.equal(home.text.match(/<title>/g)?.length, 1);

    const serviceTitle = getService("web-development")?.title;
    assert.ok(serviceTitle);
    const service = await h.get("/services/web-development");
    assert.equal(service.status, 200);
    assert.ok(service.text.includes(`<title>${serviceTitle} — Vexora Technology</title>`));
    assert.ok(service.text.includes(`<link rel="canonical" href="${SITE}/services/web-development" />`));
    assert.ok(service.text.includes(`<meta property="og:url" content="${SITE}/services/web-development" />`));
    assert.ok(service.text.includes(`<meta property="og:image" content="${SITE}/images/og/vexora-og.png" />`));
    assert.ok(service.text.includes(`<meta name="robots" content="index, follow" />`));

    const slug = getPublishedProducts()[0]?.slug;
    assert.ok(slug);
    const productName = getProduct(slug)?.name;
    assert.ok(productName);
    const product = await h.get(`/products/${slug}`);
    assert.equal(product.status, 200);
    assert.match(product.text, new RegExp(`<title>${productName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} — `));

    const legal = await h.get("/privacy-policy");
    assert.equal(legal.status, 200);
    assert.ok(legal.text.includes(`href="${SITE}/privacy-policy"`));
  });

  it("answers 404, with noindex and the app's own page, for anything that is not a route", async () => {
    const h = await startHarness({ env: { SITE_URL: SITE } });
    for (const path of [
      "/no-such-page",
      "/services/not-a-service",
      "/services/web-development/extra",
      "/products/nothing",
      "//evil.example/path",
      "/about.php",
    ]) {
      const reply = await h.get(path);
      assert.equal(reply.status, 404, path);
      if (path === "/about.php") continue; // looks like a file, so it gets the plain-text 404
      assert.match(reply.text, /<meta name="robots" content="noindex, follow" \/>/, path);
      assert.doesNotMatch(reply.text, /rel="canonical"/, path);
      assert.match(reply.text, /<div id="root">/, path);
    }
  });

  it("treats a trailing slash and capital letters as the same page", async () => {
    const h = await startHarness();
    assert.equal((await h.get("/About/")).status, 200);
    assert.equal((await h.get("/services/Web-Development/")).status, 200);
    assert.equal((await h.get("/about?utm_source=newsletter")).status, 200);
  });

  it("falls back to the request's own address without SITE_URL, and does not trust a forged Host", async () => {
    const h = await startHarness();
    const base = company.website ? company.website.replace(/\/+$/, "") : "";
    const own = await h.get("/about");
    assert.ok(own.text.includes(`href="${base || h.origin}/about"`));

    const forged = await h.get("/", { host: 'x"><script>alert(1)</script>' });
    assert.equal(forged.status, 200);
    assert.doesNotMatch(forged.text, /<script>alert/);
    assert.ok(forged.text.includes(`href="${base || "http://localhost"}/"`));
  });

  it("serves 503 until the site has been built", async () => {
    const empty = join(workDir, "empty-dist");
    mkdirSync(empty, { recursive: true });
    const h = await startHarness({ distDir: empty });
    const reply = await h.get("/");
    assert.equal(reply.status, 503);
    assert.match(reply.text, /npm run build/);
  });
});

describe("sitemap.xml and robots.txt", () => {
  it("lists every public page once, with absolute addresses", async () => {
    const h = await startHarness({ env: { SITE_URL: SITE } });
    const reply = await h.get("/sitemap.xml");
    assert.equal(reply.status, 200);
    assert.match(reply.headers["content-type"] ?? "", /^application\/xml/);
    const locations = [...reply.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    assert.deepEqual(
      locations,
      getSiteRoutes().map((route) => `${SITE}${route.path}`),
    );
    assert.equal(new Set(locations).size, locations.length);
    for (const wanted of ["/about", "/services", "/services/web-development", "/products", "/projects", "/contact", "/privacy-policy"]) {
      assert.ok(locations.includes(`${SITE}${wanted}`), wanted);
    }
    assert.ok(!locations.some((location) => location?.includes("/api")));
  });

  it("serves robots.txt that points to the sitemap and keeps crawlers off the API", async () => {
    const h = await startHarness({ env: { SITE_URL: SITE } });
    const reply = await h.get("/robots.txt");
    assert.equal(reply.status, 200);
    assert.match(reply.headers["content-type"] ?? "", /^text\/plain/);
    assert.match(reply.text, /^Disallow: \/api\/$/m);
    assert.match(reply.text, new RegExp(`^Sitemap: ${SITE}/sitemap\\.xml$`, "m"));
  });
});

describe("static files and routing", () => {
  it("caches fingerprinted assets for a year and compresses text when the browser accepts gzip", async () => {
    const h = await startHarness();
    const plain = await h.get("/assets/app-abc123.js");
    assert.equal(plain.status, 200);
    assert.equal(plain.headers["cache-control"], "public, max-age=31536000, immutable");
    assert.equal(plain.headers["content-type"], "text/javascript; charset=utf-8");
    assert.equal(plain.headers["content-encoding"], undefined);
    assert.equal(plain.text, ASSET);

    const zipped = await h.get("/assets/app-abc123.js", { "accept-encoding": "gzip, deflate" });
    assert.equal(zipped.headers["content-encoding"], "gzip");
    assert.equal(zipped.headers.vary, "Accept-Encoding");
    assert.ok(zipped.body.length < ASSET.length);
    assert.equal(gunzipSync(zipped.body).toString("utf8"), ASSET);
  });

  it("answers conditional and HEAD requests without a body", async () => {
    const h = await startHarness();
    const first = await h.get("/assets/app-abc123.js");
    const etag = first.headers.etag;
    assert.ok(etag);
    const revalidated = await h.get("/assets/app-abc123.js", { "if-none-match": etag });
    assert.equal(revalidated.status, 304);
    assert.equal(revalidated.body.length, 0);

    const head = await h.request({ method: "HEAD", path: "/assets/app-abc123.js" });
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    assert.equal(head.headers["content-length"], String(Buffer.byteLength(ASSET)));
  });

  it("serves images with the right type and a day of caching", async () => {
    const h = await startHarness();
    const reply = await h.get("/brand/logo.webp");
    assert.equal(reply.status, 200);
    assert.equal(reply.headers["content-type"], "image/webp");
    assert.equal(reply.headers["cache-control"], "public, max-age=86400");
  });

  it("never serves anything outside the build folder or any hidden file", async () => {
    const h = await startHarness();
    const attempts = [
      "/../secret.txt",
      "/%2e%2e/secret.txt",
      "/..%2fsecret.txt",
      "/%2e%2e%2fsecret.txt",
      "/assets/../../secret.txt",
      "/assets/%2e%2e/%2e%2e/secret.txt",
      "//..//secret.txt",
      "/.env",
      "/%2eenv",
      "/assets/%00.js",
      "/%E0%A4%A",
    ];
    for (const path of attempts) {
      const reply = await h.get(path);
      assert.equal(reply.status, 404, path);
      assert.doesNotMatch(reply.text, /TOP-SECRET|SECRET_INSIDE_DIST/, path);
    }
  });

  it("gives a missing file a plain 404 rather than the app", async () => {
    const h = await startHarness();
    const reply = await h.get("/assets/missing-123.js");
    assert.equal(reply.status, 404);
    assert.match(reply.headers["content-type"] ?? "", /^text\/plain/);
    assert.equal(reply.headers["cache-control"], "no-store");
  });

  it("only takes GET and HEAD for pages", async () => {
    const h = await startHarness();
    const reply = await h.request({ method: "POST", path: "/about", body: "x" });
    assert.equal(reply.status, 405);
    assert.equal(reply.headers.allow, "GET, HEAD");
  });

  it("has a health check and a JSON 404 for the rest of the API", async () => {
    const h = await startHarness();
    assert.deepEqual((await h.get("/api/health")).json(), { ok: true });
    const unknown = await h.get("/api/anything");
    assert.equal(unknown.status, 404);
    assert.deepEqual(unknown.json(), { ok: false });
  });

  it("sends the security headers on every kind of answer and keeps connect-src strict to self", async () => {
    const h = await startHarness({ env: { NEWSLETTER_ENDPOINT: "https://news.example.com/subscribe" } });
    for (const path of ["/", "/no-such-page", "/assets/app-abc123.js", "/assets/missing.js", "/sitemap.xml", "/api/health", "/api/contact"]) {
      const reply = await h.get(path);
      const policy = String(reply.headers["content-security-policy"] ?? "");
      assert.match(policy, /frame-ancestors 'none'/, path);
      assert.match(policy, /connect-src 'self'(;|$)/, path);
      assert.equal(policy.includes("news.example.com"), false, path);
      assert.equal(reply.headers["x-content-type-options"], "nosniff", path);
      assert.equal(reply.headers["x-frame-options"], "DENY", path);
      assert.equal(reply.headers["strict-transport-security"], undefined, path);
    }
  });

  it("injects only non-secret feature flags and never leaks keys or endpoints in HTML or headers", async () => {
    const WEB3FORMS_KEY = "11111111-2222-4333-8444-555555555555";
    const NEWSLETTER_URL = "https://news.example.com/hook?token=secret-token";
    const on = await startHarness({ env: { WEB3FORMS_ACCESS_KEY: WEB3FORMS_KEY, NEWSLETTER_ENDPOINT: NEWSLETTER_URL } });
    const page = await on.get("/contact");
    assert.match(page.text, /<meta name="vexora-features" content="newsletter=1&amp;web3forms=1" \/>/);
    assert.equal(page.text.includes(WEB3FORMS_KEY), false);
    assert.equal(page.text.includes("news.example.com"), false);
    assert.equal(page.text.includes("secret-token"), false);
    assert.equal(JSON.stringify(page.headers).includes(WEB3FORMS_KEY), false);
    assert.equal(JSON.stringify(page.headers).includes("news.example.com"), false);

    const policy = String(page.headers["content-security-policy"] ?? "");
    assert.match(policy, /connect-src 'self'(;|$)/);
    assert.equal(policy.includes("web3forms"), false);

    const off = await startHarness();
    const offPage = await off.get("/");
    assert.match(offPage.text, /<meta name="vexora-features" content="newsletter=0&amp;web3forms=0" \/>/);
  });

  it("handles POST /api/newsletter on the server without exposing the upstream endpoint", async () => {
    const off = await startHarness();
    const disabled = await off.request({
      method: "POST",
      path: "/api/newsletter",
      headers: { "content-type": "application/json", origin: off.origin },
      body: JSON.stringify({ email: "asha@example.com" }),
    });
    assert.equal(disabled.status, 404);

    const { impl, calls } = fakeFetch(() => new Response(null, { status: 204 }));
    const on = await startHarness({
      env: { NEWSLETTER_ENDPOINT: "https://news.example.com/hook?token=secret" },
      newsletterFetch: impl,
    });
    const okReply = await on.request({
      method: "POST",
      path: "/api/newsletter",
      headers: { "content-type": "application/json", origin: on.origin },
      body: JSON.stringify({ email: "asha@example.com" }),
    });
    assert.equal(okReply.status, 204);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.url, "https://news.example.com/hook?token=secret");
    assert.deepEqual(JSON.parse(String(calls[0]?.init.body)), { email: "asha@example.com" });

    const badEmail = await on.request({
      method: "POST",
      path: "/api/newsletter",
      headers: { "content-type": "application/json", origin: on.origin },
      body: JSON.stringify({ email: "not-an-email" }),
    });
    assert.equal(badEmail.status, 400);

    mock.method(console, "error", () => {});
    const failing = fakeFetch(() => new Response("bad upstream token", { status: 500 }));
    const errHarness = await startHarness({
      env: { NEWSLETTER_ENDPOINT: "https://news.example.com/hook?token=secret" },
      newsletterFetch: failing.impl,
    });
    const errReply = await errHarness.request({
      method: "POST",
      path: "/api/newsletter",
      headers: { "content-type": "application/json", origin: errHarness.origin },
      body: JSON.stringify({ email: "asha@example.com" }),
    });
    assert.equal(errReply.status, 502);
    assert.equal(errReply.text.includes("news.example.com"), false);
    assert.equal(errReply.text.includes("secret"), false);
  });

  it("adds HSTS only when a trusted proxy says the visit was over HTTPS", async () => {
    const trusting = await startHarness({ env: { TRUST_PROXY: "1" } });
    const secure = await trusting.get("/", { "x-forwarded-proto": "https" });
    assert.match(secure.headers["strict-transport-security"] ?? "", /max-age=\d+/);
    assert.equal((await trusting.get("/")).headers["strict-transport-security"], undefined);

    const open = await startHarness();
    assert.equal((await open.get("/", { "x-forwarded-proto": "https" })).headers["strict-transport-security"], undefined);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------
// The real index.html and the files it points to
// ---------------------------------------------------------------------------------------------------------------------------

describe("index.html", () => {
  const root = resolve(import.meta.dirname, "..");
  const html = readFileSync(join(root, "index.html"), "utf8");

  it("has exactly one pair of SEO markers around the only title, so the server can rewrite them per page", () => {
    assert.equal(html.split(SEO_START).length - 1, 1);
    assert.equal(html.split(SEO_END).length - 1, 1);
    assert.equal(html.match(/<title>/g)?.length, 1);
    const start = html.indexOf(SEO_START);
    const end = html.indexOf(SEO_END);
    const title = html.indexOf("<title>");
    assert.ok(start < title && title < end, "the title must sit between the markers");
    assert.equal(html.match(/<div id="root">/g)?.length, 1);
    assert.match(html, /<script type="module" src="\/src\/main\.tsx"><\/script>/);
  });

  it("can be rewritten for every page without losing anything outside the markers", () => {
    for (const route of getSiteRoutes()) {
      const page = injectSeo(html, route.path, SITE);
      assert.equal(page.match(/<title>/g)?.length, 1, route.path);
      assert.ok(page.includes('<div id="root">'), route.path);
      assert.ok(page.includes(`<link rel="canonical" href="${SITE}${route.path}" />`), route.path);
    }
  });

  it("links only to icons and images that exist in public/", () => {
    const references = [...html.matchAll(/(?:href|src)="(\/[^"]+)"/g)].map((match) => match[1] ?? "");
    const assets = references.filter((path) => path !== "/src/main.tsx");
    assert.ok(assets.length >= 5, "expected the favicon set, the touch icon and the loading logo");
    for (const path of assets) assert.ok(existsSync(join(root, "public", path)), `${path} is missing from public/`);
  });

  it("ships the share image at the size the meta tags promise", () => {
    const file = join(root, "public", OG_IMAGE_PATH);
    assert.ok(existsSync(file), `${OG_IMAGE_PATH} is missing`);
    const png = readFileSync(file);
    assert.equal(png.subarray(1, 4).toString("ascii"), "PNG");
    assert.equal(png.readUInt32BE(16), OG_IMAGE_WIDTH);
    assert.equal(png.readUInt32BE(20), OG_IMAGE_HEIGHT);
    assert.ok(png.length < 600 * 1024, "keep the share image light");
  });
});
