// Development only: mounts the real POST /api/contact handler (plus sitemap.xml, robots.txt and a mock /api/newsletter) inside
// `npm run dev`, so the submit path can be tried without a second process. The production server is server/index.ts.
import { resolve } from "node:path";
import { loadEnv, type Plugin } from "vite";
import { company } from "../src/config/company.ts";
import { isValidEmail } from "../src/lib/footer-utils.ts";
import { resolveSiteUrl } from "../src/lib/seo.ts";
import { handleContact } from "./contact.ts";
import { openInquiryStore, type InquiryStore } from "./db.ts";
import { readEnv } from "./env.ts";
import { readBody, requestOrigin, sendJson } from "./http.ts";
import { createResendSender } from "./mail.ts";
import { createRateLimiter } from "./rate-limit.ts";
import { injectSeo, renderRobots, renderSitemap } from "./seo.ts";

export function vexoraDevApi(): Plugin {
  let root = process.cwd();
  let mode = "development";

  return {
    name: "vexora-dev-api",

    configResolved(config) {
      root = config.root;
      mode = config.mode;
    },

    // Per-page head tags in development and a default set in the built index.html (the production server rewrites them per request).
    transformIndexHtml(html, context) {
      const path = (context.originalUrl ?? context.path ?? "/").split("?")[0] ?? "/";
      return injectSeo(html, path.endsWith("/index.html") ? "/" : path, resolveSiteUrl(company.website));
    },

    configureServer(server) {
      const source = { ...loadEnv(mode, root, ""), ...process.env };
      source.CONTACT_DB_PATH ||= "data/dev-inquiries.sqlite";
      const env = readEnv(source);
      const limiter = createRateLimiter({ limit: env.rateLimit, windowMs: env.rateWindowMs });
      const mail = createResendSender();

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
          if (req.method !== "POST") {
            sendJson(res, 405, { ok: false }, { Allow: "POST" });
            return;
          }
          readBody(req, 4096)
            .then((raw) => {
              const email = (JSON.parse(raw) as { email?: unknown }).email;
              const valid = typeof email === "string" && isValidEmail(email);
              setTimeout(() => {
                if (valid) {
                  res.writeHead(204);
                  res.end();
                } else sendJson(res, 400, { ok: false });
              }, 400);
            })
            .catch(() => sendJson(res, 400, { ok: false }));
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
