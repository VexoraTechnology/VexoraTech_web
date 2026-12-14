// Production server: `npm run build` first, then `npm start`. One dependency-free Node process that serves the built site from
// dist/, answers POST /api/contact and POST /api/newsletter, writes per-page SEO tags into the HTML, and sends security headers.
import { createReadStream, existsSync, readFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type RequestListener, type Server, type ServerResponse } from "node:http";
import { extname, isAbsolute, join, normalize, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { company } from "../src/config/company.ts";
import { isKnownPath } from "../src/lib/routes.ts";
import { resolveSiteUrl } from "../src/lib/seo.ts";
import { handleContact } from "./contact.ts";
import { openInquiryStore, type InquiryStore } from "./db.ts";
import { isMailConfigured, isNewsletterConfigured, isWeb3FormsConfigured, loadEnvFiles, readEnv, type ServerEnv } from "./env.ts";
import { isSecureRequest, requestOrigin, securityHeaders, sendJson } from "./http.ts";
import { createMailSender, type MailSender } from "./mail.ts";
import { handleNewsletter } from "./newsletter.ts";
import { createRateLimiter, type RateLimiter } from "./rate-limit.ts";
import { injectRuntimeFeatures, injectSeo, renderRobots, renderSitemap, SEO_START } from "./seo.ts";

const gzipAsync = promisify(gzip);

const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};
const COMPRESSIBLE = new Set([".html", ".js", ".mjs", ".css", ".json", ".webmanifest", ".txt", ".xml", ".svg"]);

export interface AppOptions {
  readonly env: ServerEnv;
  /** Folder that holds the built site (the output of `npm run build`). */
  readonly distDir: string;
  readonly store: InquiryStore;
  readonly limiter: RateLimiter;
  readonly mail: MailSender;
  readonly newsletterLimiter?: RateLimiter;
  readonly newsletterFetch?: typeof fetch;
  readonly now?: () => number;
}

/** Maps a URL path to a file inside distDir, or null when it would leave the folder or point at a hidden file. */
function resolveFile(distDir: string, pathname: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;
  const segments = decoded.split("/").filter(Boolean);
  if (segments.some((segment) => segment.startsWith(".") && segment !== ".well-known")) return null;
  const target = resolve(distDir, `.${normalize(`/${decoded}`)}`);
  return target === distDir || target.startsWith(distDir + sep) ? target : null;
}

export function createApp(options: AppOptions): { readonly listener: RequestListener } {
  const { env, distDir, store, limiter, mail, newsletterFetch, now } = options;
  const newsletterLimiter = options.newsletterLimiter ?? createRateLimiter({ limit: env.rateLimit, windowMs: env.rateWindowMs, ...(now ? { now } : {}) });
  const root = resolve(distDir);
  const indexFile = join(root, "index.html");
  const features = { newsletter: isNewsletterConfigured(env), web3forms: isWeb3FormsConfigured(env) };

  let html: { mtimeMs: number; text: string } | undefined;
  const loadHtml = async (): Promise<string | null> => {
    try {
      const info = await stat(indexFile);
      if (!html || html.mtimeMs !== info.mtimeMs) html = { mtimeMs: info.mtimeMs, text: await readFile(indexFile, "utf8") };
      return html.text;
    } catch {
      return null;
    }
  };

  const compressed = new Map<string, Buffer>();
  const siteUrlFor = (req: IncomingMessage): string =>
    resolveSiteUrl(env.siteUrl || company.website, requestOrigin(req, env.trustedProxyHops));

  const sendText = (req: IncomingMessage, res: ServerResponse, status: number, type: string, body: string, cache: string): void => {
    res.writeHead(status, { "Content-Type": type, "Content-Length": Buffer.byteLength(body), "Cache-Control": cache });
    res.end(req.method === "HEAD" ? undefined : body);
  };

  const serveFile = async (req: IncomingMessage, res: ServerResponse, file: string, pathname: string): Promise<boolean> => {
    let info;
    try {
      info = await stat(file);
    } catch {
      return false;
    }
    if (!info.isFile()) return false;

    const extension = extname(file).toLowerCase();
    const etag = `W/"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`;
    const headers: Record<string, string> = {
      "Content-Type": TYPES[extension] ?? "application/octet-stream",
      ETag: etag,
      "Cache-Control": pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : extension === ".html"
          ? "no-cache"
          : "public, max-age=86400",
    };

    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304, headers);
      res.end();
      return true;
    }

    const wantsGzip = COMPRESSIBLE.has(extension) && info.size >= 1024 && /\bgzip\b/.test(String(req.headers["accept-encoding"] ?? ""));
    if (wantsGzip) {
      const key = `${file}:${info.mtimeMs}`;
      let body = compressed.get(key);
      if (!body) {
        body = await gzipAsync(await readFile(file));
        compressed.set(key, body);
      }
      res.writeHead(200, { ...headers, "Content-Encoding": "gzip", Vary: "Accept-Encoding", "Content-Length": body.length });
      res.end(req.method === "HEAD" ? undefined : body);
      return true;
    }

    res.writeHead(200, { ...headers, "Content-Length": info.size });
    if (req.method === "HEAD") res.end();
    else createReadStream(file).on("error", () => res.destroy()).pipe(res);
    return true;
  };

  const route = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const target = req.url ?? "/";
    if (!target.startsWith("/")) {
      sendText(req, res, 400, "text/plain; charset=utf-8", "Bad request", "no-store");
      return;
    }
    const query = target.indexOf("?");
    const pathname = query === -1 ? target : target.slice(0, query);

    if (pathname === "/api/contact") {
      await handleContact(req, res, { env, store, limiter, mail, ...(now ? { now } : {}) });
      return;
    }
    if (pathname === "/api/newsletter") {
      await handleNewsletter(req, res, { env, limiter: newsletterLimiter, ...(newsletterFetch ? { fetchImpl: newsletterFetch } : {}) });
      return;
    }
    if (pathname === "/api/health") {
      sendJson(res, 200, { ok: true });
      return;
    }
    if (pathname.startsWith("/api/")) {
      sendJson(res, 404, { ok: false });
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" });
      res.end("Method not allowed");
      return;
    }

    if (pathname === "/sitemap.xml") {
      sendText(req, res, 200, TYPES[".xml"] ?? "application/xml", renderSitemap(siteUrlFor(req)), "public, max-age=3600");
      return;
    }
    if (pathname === "/robots.txt") {
      sendText(req, res, 200, TYPES[".txt"] ?? "text/plain", renderRobots(siteUrlFor(req)), "public, max-age=3600");
      return;
    }

    const file = resolveFile(root, pathname);
    if (file === null) {
      sendText(req, res, 404, "text/plain; charset=utf-8", "Not found", "no-store");
      return;
    }
    if (file !== root && file !== indexFile && (await serveFile(req, res, file, pathname))) return;

    // A path that looks like a file (it has an extension) but does not exist is a real 404, not a page for the app to render.
    if (extname(pathname) !== "" && !isKnownPath(pathname)) {
      sendText(req, res, 404, "text/plain; charset=utf-8", "Not found", "no-store");
      return;
    }

    const shell = await loadHtml();
    if (shell === null) {
      sendText(req, res, 503, "text/plain; charset=utf-8", "The site has not been built yet. Run `npm run build`.", "no-store");
      return;
    }
    // Known pages answer 200; anything else gets the app's own 404 page, with a real 404 status so search engines drop it.
    const pageHtml = injectRuntimeFeatures(injectSeo(shell, pathname, siteUrlFor(req)), features);
    sendText(req, res, isKnownPath(pathname) ? 200 : 404, TYPES[".html"] ?? "text/html", pageHtml, "no-cache");
  };

  const listener: RequestListener = (req, res) => {
    for (const [name, value] of Object.entries(
      securityHeaders({ secure: isSecureRequest(req, env.trustedProxyHops), connectOrigins: [] }),
    )) {
      res.setHeader(name, value);
    }
    route(req, res).catch(() => {
      // Never echo internals or the request back to the visitor, and keep visitors' addresses out of the log (the privacy policy
      // says the server does not log them).
      console.error(`server: unexpected error while handling a ${req.method ?? "?"} request`);
      if (!res.headersSent) sendJson(res, 500, { ok: false });
      else res.destroy();
    });
  };

  return { listener };
}

const serverDir = import.meta.dirname;
const projectRoot = resolve(serverDir, "..");

export function start(env: ServerEnv = readEnv()): Server {
  const distDir = join(projectRoot, "dist");
  if (!existsSync(join(distDir, "index.html"))) {
    throw new Error("The site has not been built yet: dist/index.html is missing. Run `npm run build` first.");
  }
  if (!readFileSync(join(distDir, "index.html"), "utf8").includes(SEO_START)) {
    console.warn("dist/index.html has no SEO markers, so every page will share the same title and description. Check index.html.");
  }

  const dbFile = env.dbPath === ":memory:" || isAbsolute(env.dbPath) ? env.dbPath : resolve(projectRoot, env.dbPath);
  const store = openInquiryStore(dbFile);
  const app = createApp({
    env,
    distDir,
    store,
    limiter: createRateLimiter({ limit: env.rateLimit, windowMs: env.rateWindowMs }),
    mail: createMailSender(),
  });

  const server = createServer(app.listener);
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  server.keepAliveTimeout = 5_000;
  server.listen(env.port, () => {
    console.log(`Vexora Technology is running on port ${env.port}.`);
    const notifications = isMailConfigured(env)
      ? "on, sent by this server through Resend"
      : isWeb3FormsConfigured(env)
        ? "on, sent by this server through Web3Forms"
        : "off";
    console.log(`Inquiries are stored in ${dbFile}. Email notifications: ${notifications}.`);
    if (!env.siteUrl && !company.website) console.log("SITE_URL is not set: canonical links and the sitemap use each request's own host.");
  });

  const shutdown = (): void => {
    server.close(() => {
      store.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const fromFiles = loadEnvFiles(serverDir);
    if (fromFiles.length > 0) console.log(`Settings read from server/.env files: ${fromFiles.join(", ")}.`);
    start();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "The server could not start.");
    process.exit(1);
  }
}
