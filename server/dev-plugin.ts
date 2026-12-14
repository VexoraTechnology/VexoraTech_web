// Development only: mounts the real POST /api/contact and POST /api/newsletter handlers (plus sitemap.xml and robots.txt)
// inside `npm run dev`, loading server/.env* files strictly on the server side. The production server is server/index.ts.
import { basename, resolve } from "node:path";
import type { Plugin } from "vite";
import { company } from "../src/config/company.ts";
import { resolveSiteUrl } from "../src/lib/seo.ts";
import { handleContact } from "./contact.ts";
import { openInquiryStore, type InquiryStore } from "./db.ts";
import { isNewsletterConfigured, loadEnvFiles, readEnv, type ServerEnv } from "./env.ts";
import { requestOrigin, sendJson } from "./http.ts";
import { createResendSender, mailModeSummary } from "./mail.ts";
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
      });
    },

    configureServer(server) {
      if (mode === "test") return;
      const serverDir = resolve(root, "server");
      const loadDevEnv = (): ServerEnv => {
        const source: Record<string, string | undefined> = { ...process.env };
        loadEnvFiles(serverDir, source, mode === "development" ? "development" : "production");
        source.CONTACT_DB_PATH ||= "data/dev-inquiries.sqlite";
        return readEnv(source);
      };

      let env = loadDevEnv();
      devEnv = env;
      let limiter = createRateLimiter({ limit: env.rateLimit, windowMs: env.rateWindowMs });
      let newsletterLimiter = createRateLimiter({ limit: env.rateLimit, windowMs: env.rateWindowMs });
      const mail = createResendSender();
      console.log(`[vexora-dev-api] Email notifications: ${mailModeSummary(env)}.`);

      // The database file is created on the first inquiry, not when the dev server starts.
      let store: InquiryStore | undefined;
      let storePath = resolve(root, env.dbPath);
      const getStore = (): InquiryStore => {
        const target = resolve(root, env.dbPath);
        if (store && storePath !== target) {
          store.close();
          store = undefined;
        }
        storePath = target;
        return (store ??= openInquiryStore(target));
      };
      server.httpServer?.once("close", () => store?.close());

      // Watch server/.env* files so saving Resend credentials in server/.env applies immediately without a manual restart.
      server.watcher.add(serverDir);
      const onEnvChange = (changedPath: string) => {
        if (!basename(changedPath).startsWith(".env")) return;
        try {
          const next = loadDevEnv();
          if (next.rateLimit !== env.rateLimit || next.rateWindowMs !== env.rateWindowMs) {
            limiter = createRateLimiter({ limit: next.rateLimit, windowMs: next.rateWindowMs });
            newsletterLimiter = createRateLimiter({ limit: next.rateLimit, windowMs: next.rateWindowMs });
          }
          env = next;
          devEnv = next;
          console.log(`[vexora-dev-api] Reloaded server/.env*. Email notifications: ${mailModeSummary(env)}.`);
        } catch (error) {
          console.error(`[vexora-dev-api] ${error instanceof Error ? error.message : "Invalid server/.env configuration."}`);
        }
      };
      server.watcher.on("change", onEnvChange);
      server.watcher.on("add", onEnvChange);
      server.watcher.on("unlink", onEnvChange);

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
