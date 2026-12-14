// Server-side SEO: per-page head tags written into the HTML (crawlers and link previews do not run JavaScript), plus the
// sitemap and robots.txt, all generated from the same content configuration the pages use.
import { getSiteRoutes } from "../src/lib/routes.ts";
import { getPageMeta, renderHeadTags } from "../src/lib/seo.ts";
import { escapeHtml } from "../src/lib/utils.ts";

export const SEO_START = "<!--seo:start-->";
export const SEO_END = "<!--seo:end-->";
export const FEATURES_META_NAME = "vexora-features";

export interface RuntimeFeatures {
  readonly newsletter: boolean;
  readonly web3forms: boolean;
}

/** Replaces everything between the SEO markers in index.html with the tags for `pathname`. Without markers, the HTML is returned as is. */
export function injectSeo(html: string, pathname: string, siteUrl: string): string {
  const start = html.indexOf(SEO_START);
  const end = html.indexOf(SEO_END);
  if (start === -1 || end === -1 || end < start) return html;
  const tags = renderHeadTags(getPageMeta(pathname), siteUrl);
  return `${html.slice(0, start)}${SEO_START}\n    ${tags}\n    ${SEO_END}${html.slice(end + SEO_END.length)}`;
}

/** Injects non-secret boolean runtime feature flags (never keys or URLs) so the client UI matches server configuration. */
export function injectRuntimeFeatures(html: string, features: RuntimeFeatures): string {
  const headClose = html.indexOf("</head>");
  if (headClose === -1) return html;
  const value = `newsletter=${features.newsletter ? "1" : "0"}&web3forms=${features.web3forms ? "1" : "0"}`;
  const tag = `<meta name="${FEATURES_META_NAME}" content="${escapeHtml(value)}" />`;
  return `${html.slice(0, headClose)}  ${tag}\n  ${html.slice(headClose)}`;
}

export function renderSitemap(siteUrl: string): string {
  const origin = siteUrl.replace(/\/+$/, "");
  const urls = getSiteRoutes()
    .map((route) => {
      const loc = escapeHtml(`${origin}${route.path === "/" ? "/" : route.path}`);
      return `  <url>\n    <loc>${loc}</loc>\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${route.priority.toFixed(1)}</priority>\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function renderRobots(siteUrl: string): string {
  const origin = siteUrl.replace(/\/+$/, "");
  return ["User-agent: *", "Allow: /", "Disallow: /api/", "", `Sitemap: ${origin}/sitemap.xml`, ""].join("\n");
}
