import { describe, expect, it } from "vitest";
import { getProduct, getPublishedProducts } from "../config/products.ts";
import { getService, getVisibleServices } from "../config/services.ts";
import { getSiteRoutes, isKnownPath, normalizePathname } from "./routes.ts";
import { NOT_FOUND_META, OG_IMAGE_PATH, getHeadTags, getPageMeta, renderHeadTags, resolveSiteUrl } from "./seo.ts";

const SITE = "https://vexora.example";

describe("normalizePathname", () => {
  it("lower-cases, adds a leading slash and drops trailing slashes, queries and fragments", () => {
    const cases: ReadonlyArray<readonly [string, string]> = [
      ["", "/"],
      ["/", "/"],
      ["about", "/about"],
      ["/About/", "/about"],
      ["//services///web-development/", "/services/web-development"],
      ["/Services/Web-Development", "/services/web-development"],
      ["/about?utm_source=x#top", "/about"],
    ];
    for (const [input, expected] of cases) expect(normalizePathname(input)).toBe(expected);
  });
});

describe("site routes", () => {
  const routes = getSiteRoutes();
  const paths = routes.map((route) => route.path);

  it("lists each public page once, home first", () => {
    expect(paths[0]).toBe("/");
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("includes every visible service, every published product and the four legal pages", () => {
    for (const service of getVisibleServices()) expect(paths).toContain(`/services/${service.slug}`);
    for (const product of getPublishedProducts()) expect(paths).toContain(`/products/${product.slug}`);
    for (const path of ["/about", "/services", "/products", "/projects", "/contact"]) expect(paths).toContain(path);
    for (const path of ["/privacy-policy", "/terms-and-conditions", "/disclaimer", "/cookie-policy"]) expect(paths).toContain(path);
  });

  it("gives every route a sensible priority", () => {
    for (const route of routes) {
      expect(route.priority).toBeGreaterThan(0);
      expect(route.priority).toBeLessThanOrEqual(1);
    }
    expect(routes[0]?.priority).toBe(1);
  });

  it("recognizes real pages in any letter case, with or without a trailing slash, and nothing else", () => {
    for (const path of paths) {
      expect(isKnownPath(path)).toBe(true);
      expect(isKnownPath(`${path.toUpperCase()}/`)).toBe(true);
    }
    for (const path of ["/nope", "/services/teleportation", "/services/web-development/extra", "/api/contact", "/index.html", "/privacy"]) {
      expect(isKnownPath(path)).toBe(false);
    }
  });
});

describe("getPageMeta", () => {
  it("uses the approved titles for the top-level pages", () => {
    expect(getPageMeta("/").title).toBe("Vexora Technology — Software Development & Technology Solutions");
    expect(getPageMeta("/contact").title).toBe("Contact Vexora Technology — Start a Project");
  });

  it("describes every route, with a title and a description of a good length", () => {
    const titles = new Set<string>();
    for (const route of getSiteRoutes()) {
      const meta = getPageMeta(route.path);
      expect(meta.noindex).toBe(false);
      expect(meta.path).toBe(route.path);
      expect(meta.title).toContain("Vexora Technology");
      expect(meta.title.length).toBeLessThanOrEqual(75);
      expect(meta.description.length).toBeGreaterThanOrEqual(50);
      expect(meta.description.length).toBeLessThanOrEqual(160);
      titles.add(meta.title);
    }
    expect(titles.size).toBe(getSiteRoutes().length);
  });

  it("builds service and product titles from their own content", () => {
    const service = getService("web-development");
    expect(service).toBeDefined();
    expect(getPageMeta("/services/web-development").title).toBe(`${service?.title} — Vexora Technology`);

    const slug = getPublishedProducts()[0]?.slug ?? "";
    expect(getPageMeta(`/products/${slug}`).title).toContain(getProduct(slug)?.name ?? "missing");
  });

  it("ignores letter case and trailing slashes", () => {
    expect(getPageMeta("/ABOUT/")).toEqual(getPageMeta("/about"));
  });

  it("marks everything else as a page to keep out of search results", () => {
    for (const path of ["/nope", "/services/teleportation", "/products/missing", "/privacy-policy/extra"]) {
      const meta = getPageMeta(path);
      expect(meta.noindex).toBe(true);
      expect(meta.title).toBe(NOT_FOUND_META.title);
    }
  });
});

describe("resolveSiteUrl", () => {
  it("prefers the configured address, without a trailing slash", () => {
    expect(resolveSiteUrl("https://a.com/", "http://localhost:3000")).toBe("https://a.com");
    expect(resolveSiteUrl("  https://a.com  ", "")).toBe("https://a.com");
  });

  it("falls back to the visitor's own origin, or to nothing", () => {
    expect(resolveSiteUrl("", "http://localhost:3000/")).toBe("http://localhost:3000");
    expect(resolveSiteUrl(undefined, "")).toBe("");
  });
});

describe("head tags", () => {
  const find = (tags: ReturnType<typeof getHeadTags>, name: string): string | undefined =>
    tags.find((tag) => tag.attributes.name === name || tag.attributes.property === name || tag.attributes.rel === name)?.attributes.content ??
    tags.find((tag) => tag.attributes.rel === name)?.attributes.href;

  it("gives an indexable page a canonical address, absolute share image and card tags", () => {
    const tags = getHeadTags(getPageMeta("/about"), SITE);
    expect(find(tags, "canonical")).toBe(`${SITE}/about`);
    expect(find(tags, "og:url")).toBe(`${SITE}/about`);
    expect(find(tags, "og:image")).toBe(`${SITE}${OG_IMAGE_PATH}`);
    expect(find(tags, "twitter:image")).toBe(`${SITE}${OG_IMAGE_PATH}`);
    expect(find(tags, "twitter:card")).toBe("summary_large_image");
    expect(find(tags, "robots")).toBe("index, follow");
    expect(find(tags, "og:title")).toBe(getPageMeta("/about").title);
    expect(find(tags, "og:image:width")).toBe("1200");
    expect(find(tags, "og:image:height")).toBe("630");
  });

  it("uses a root canonical address for the home page", () => {
    expect(find(getHeadTags(getPageMeta("/"), SITE), "canonical")).toBe(`${SITE}/`);
  });

  it("gives the 404 page noindex and no canonical address", () => {
    const tags = getHeadTags(getPageMeta("/nope"), SITE);
    expect(find(tags, "robots")).toBe("noindex, follow");
    expect(find(tags, "canonical")).toBeUndefined();
  });

  it("writes no address tags at all when the site address is unknown", () => {
    const tags = getHeadTags(getPageMeta("/about"), "");
    expect(find(tags, "canonical")).toBeUndefined();
    expect(find(tags, "og:url")).toBeUndefined();
    expect(find(tags, "og:image")).toBe(OG_IMAGE_PATH);
  });

  it("renders one title and self-closed tags, with every value escaped", () => {
    const html = renderHeadTags(getPageMeta("/"), `${SITE}/"><script>alert(1)</script>`);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain("<title>Vexora Technology — Software Development &amp; Technology Solutions</title>");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain(`"><`);
    for (const line of html.split("\n").filter((entry) => entry.trim().startsWith("<meta") || entry.trim().startsWith("<link"))) {
      expect(line.trim().endsWith("/>")).toBe(true);
    }
  });
});
