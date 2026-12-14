// Page titles, descriptions and the head tags built from them. The Node server calls this to put the right tags into the HTML it
// serves (crawlers and link previews do not run JavaScript), and the browser calls it to keep them current while people navigate.
import { company } from "../config/company.ts";
import { getLegalPage } from "../config/legal.ts";
import { getProduct } from "../config/products.ts";
import { getService } from "../config/services.ts";
import { normalizePathname } from "./routes.ts";
import { escapeHtml, joinUrl, truncate } from "./utils.ts";

export const SITE_NAME = company.name;
export const OG_IMAGE_PATH = "/images/og/vexora-og.png";
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_ALT = `${company.name}. ${company.tagline}`;
const DESCRIPTION_MAX = 160;

export interface PageMeta {
  readonly title: string;
  readonly description: string;
  /** Normalized pathname the tags describe, e.g. "/services/web-development". */
  readonly path: string;
  /** True for pages that should stay out of search results (the 404 page). */
  readonly noindex: boolean;
}

// Approved titles and descriptions for the top-level pages.
const STATIC_META: Readonly<Record<string, Pick<PageMeta, "title" | "description">>> = {
  "/": {
    title: "Vexora Technology — Software Development & Technology Solutions",
    description:
      "Vexora Technology builds web applications, mobile apps, AI-powered software, and custom digital products for modern businesses.",
  },
  "/about": {
    title: "About Vexora Technology — Our Mission and Vision",
    description:
      "Learn about Vexora Technology, our mission, our vision, and the principles behind the digital products and software solutions we build.",
  },
  "/services": {
    title: "Software Development Services — Vexora Technology",
    description:
      "Explore Vexora Technology’s web development, mobile app development, AI solutions, and custom software services.",
  },
  "/products": {
    title: "Software Products — Vexora Technology",
    description:
      "Discover software products developed under Vexora Technology, including F.R.I.D.A.Y., Flowra, and File Converter.",
  },
  "/projects": {
    title: "Projects and Digital Products — Vexora Technology",
    description:
      "Explore selected web, mobile, AI, desktop, and custom software projects developed by Vexora Technology.",
  },
  "/contact": {
    title: "Contact Vexora Technology — Start a Project",
    description:
      "Tell Vexora Technology about your website, mobile app, AI, or custom software project and start a conversation.",
  },
};

export const NOT_FOUND_META: Omit<PageMeta, "path"> = {
  title: "Page Not Found — Vexora Technology",
  description: "The page you’re looking for may have moved, been removed, or never existed.",
  noindex: true,
};

export function getPageMeta(pathname: string): PageMeta {
  const path = normalizePathname(pathname);

  const fixed = STATIC_META[path];
  if (fixed) return { ...fixed, path, noindex: false };

  const segments = path.split("/").filter(Boolean);
  const [section, slug] = segments;

  if (segments.length === 2 && section === "services" && slug) {
    const service = getService(slug);
    if (service) {
      return {
        title: `${service.title} — Vexora Technology`,
        description: truncate(`${service.shortDescription} Request a quote from Vexora Technology.`, DESCRIPTION_MAX),
        path,
        noindex: false,
      };
    }
  }

  if (segments.length === 2 && section === "products" && slug) {
    const product = getProduct(slug);
    if (product) {
      return {
        title: `${product.name} — Software Product by Vexora Technology`,
        description: truncate(`${product.tagline} A software product developed under Vexora Technology.`, DESCRIPTION_MAX),
        path,
        noindex: false,
      };
    }
  }

  if (segments.length === 1 && section) {
    const legal = getLegalPage(section);
    if (legal) return { title: legal.metaTitle, description: truncate(legal.metaDescription, DESCRIPTION_MAX), path, noindex: false };
  }

  return { ...NOT_FOUND_META, path };
}

/** Picks the public origin: the configured address if there is one, otherwise the fallback (the visitor's own origin). */
export function resolveSiteUrl(configured: string | undefined, fallbackOrigin = ""): string {
  const candidate = (configured ?? "").trim() || fallbackOrigin;
  return candidate.replace(/\/+$/, "");
}

export interface HeadTag {
  readonly kind: "meta" | "link";
  /** Attribute that identifies the tag, e.g. { name: "description" } or { property: "og:title" }. */
  readonly key: Readonly<Record<string, string>>;
  readonly attributes: Readonly<Record<string, string>>;
}

/** Every head tag for a page, as data. The server renders it to a string and the browser applies it to the document. */
export function getHeadTags(meta: PageMeta, siteUrl: string): HeadTag[] {
  const origin = siteUrl.replace(/\/+$/, "");
  const url = origin ? joinUrl(origin, meta.path === "/" ? "/" : meta.path) : "";
  const image = origin ? joinUrl(origin, OG_IMAGE_PATH) : OG_IMAGE_PATH;

  const tags: HeadTag[] = [
    { kind: "meta", key: { name: "description" }, attributes: { name: "description", content: meta.description } },
    {
      kind: "meta",
      key: { name: "robots" },
      attributes: { name: "robots", content: meta.noindex ? "noindex, follow" : "index, follow" },
    },
    { kind: "meta", key: { property: "og:type" }, attributes: { property: "og:type", content: "website" } },
    { kind: "meta", key: { property: "og:site_name" }, attributes: { property: "og:site_name", content: SITE_NAME } },
    { kind: "meta", key: { property: "og:title" }, attributes: { property: "og:title", content: meta.title } },
    { kind: "meta", key: { property: "og:description" }, attributes: { property: "og:description", content: meta.description } },
    { kind: "meta", key: { property: "og:image" }, attributes: { property: "og:image", content: image } },
    { kind: "meta", key: { property: "og:image:width" }, attributes: { property: "og:image:width", content: String(OG_IMAGE_WIDTH) } },
    { kind: "meta", key: { property: "og:image:height" }, attributes: { property: "og:image:height", content: String(OG_IMAGE_HEIGHT) } },
    { kind: "meta", key: { property: "og:image:alt" }, attributes: { property: "og:image:alt", content: OG_IMAGE_ALT } },
    { kind: "meta", key: { name: "twitter:card" }, attributes: { name: "twitter:card", content: "summary_large_image" } },
    { kind: "meta", key: { name: "twitter:title" }, attributes: { name: "twitter:title", content: meta.title } },
    { kind: "meta", key: { name: "twitter:description" }, attributes: { name: "twitter:description", content: meta.description } },
    { kind: "meta", key: { name: "twitter:image" }, attributes: { name: "twitter:image", content: image } },
    { kind: "meta", key: { name: "twitter:image:alt" }, attributes: { name: "twitter:image:alt", content: OG_IMAGE_ALT } },
  ];

  if (url) {
    // A canonical address is only meaningful for pages that should be indexed.
    if (!meta.noindex) tags.push({ kind: "link", key: { rel: "canonical" }, attributes: { rel: "canonical", href: url } });
    tags.push({ kind: "meta", key: { property: "og:url" }, attributes: { property: "og:url", content: url } });
  }

  return tags;
}

/** The head markup the server injects: title plus every tag from `getHeadTags`, with all values escaped. */
export function renderHeadTags(meta: PageMeta, siteUrl: string): string {
  const lines = [`<title>${escapeHtml(meta.title)}</title>`];
  for (const tag of getHeadTags(meta, siteUrl)) {
    const attributes = Object.entries(tag.attributes)
      .map(([name, value]) => `${name}="${escapeHtml(value)}"`)
      .join(" ");
    lines.push(`<${tag.kind} ${attributes} />`);
  }
  return lines.join("\n    ");
}
