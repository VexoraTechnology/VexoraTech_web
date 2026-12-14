// Development only: mounts the real POST /api/contact and POST /api/newsletter handlers (plus sitemap.xml and robots.txt)
// inside `npm run dev`, loading server/.env* files strictly on the server side. The production server is server/index.ts.
import { resolve } from "node:path";
import type { Plugin } from "vite";
import { company } from "../src/config/company.ts";
import { resolveSiteUrl } from "../src/lib/seo.ts";
import { handleContact } from "./contact.ts";
import { openInquiryStore, type InquiryStore } from "./db.ts";
import { isNewsletterConfigured, isWeb3FormsConfigured, loadEnvFiles, readEnv, type ServerEnv } from "./env.ts";
import { requestOrigin, sendJson } from "./http.ts";
import { createMailSender } from "./mail.ts";
import { handleNewsletter } from "./newsletter.ts";
import { createRateLimiter } from "./rate-limit.ts";
import { injectRuntimeFeatures, injectSeo, renderRobots, renderSitemap } from "./seo.ts";

export function vexoraDevApi(): Plugin {
  let root = process.cwd();
  let mode = "development";
  let devEnv: ServerEnv | undefined;

  return {
    name: "vexora-dev-api",

    configResolved(config) {
      root = config.root;
      mode = config.mode;
    },

    // Per-page head tags in development and a default set in the built index.html (the production server rewrites them per request).
    transformIndexHtml(html, context) {
      const path = (context.originalUrl ?? context.path ?? "/").split("?")[0] ?? "/";
      const withSeo = injectSeo(html, path.endsWith("/index.html") ? "/" : path, resolveSiteUrl(company.website));
      if (!devEnv) return withSeo;
      return injectRuntimeFeatures(withSeo, {
        newsletter: isNewsletterConfigured(devEnv),
        web3forms: isWeb3FormsConfigured(devEnv),
      });
    },

    configureServer(server) {
      const source: Record<string, string | undefined> = { ...process.env };
      loadEnvFiles(resolve(root, "server"), source, mode === "development" ? "development" : "production");
      source.CONTACT_DB_PATH ||= "data/dev-inquiries.sqlite";
      const env = readEnv(source);
      devEnv = env;
      const limiter = createRateLimiter({ limit: env.rateLimit, windowMs: env.rateWindowMs });
      const newsletterLimiter = createRateLimiter({ limit: env.rateLimit, windowMs: env.rateWindowMs });
      const mail = createMailSender();

      // The database file is created on the first inquiry, not when the dev server starts.
      let store: InquiryStore | undefined;
      const getStore = (): InquiryStore => (store ??= openInquiryStore(resolve(root, env.dbPath)));
      server.httpServer?.once("close", () => store?.close());

      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? "/").split("?")[0];

        if (path === "/api/contact") {
          let deps;
          try {
            deps = { env, store: getStore(), limiter, mail };
          } catch {
            sendJson(res, 500, { ok: false });
            return;
          }
          handleContact(req, res, deps).catch(() => {
            if (!res.headersSent) sendJson(res, 500, { ok: false });
          });
          return;
        }

        if (path === "/api/newsletter") {
          handleNewsletter(req, res, { env, limiter: newsletterLimiter, mockDelayMs: 400 }).catch(() => {
            if (!res.headersSent) sendJson(res, 500, { ok: false });
          });
          return;
        }

        if (path === "/sitemap.xml" || path === "/robots.txt") {
          const siteUrl = resolveSiteUrl(env.siteUrl || company.website, requestOrigin(req, 0));
          const body = path === "/sitemap.xml" ? renderSitemap(siteUrl) : renderRobots(siteUrl);
          res.setHeader("Content-Type", path === "/sitemap.xml" ? "application/xml; charset=utf-8" : "text/plain; charset=utf-8");
          res.end(body);
          return;
        }

        next();
      });
    },
  };
}
