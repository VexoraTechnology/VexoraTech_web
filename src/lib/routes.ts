// The list of public pages, derived from the content configuration. The sitemap, the server's 404 decision and the tests all read
// from here, so adding a service, product or legal page in its config file is enough to publish a route for it.
import { getLegalPages } from "../config/legal.ts";
import { getPublishedProducts } from "../config/products.ts";
import { getVisibleServices } from "../config/services.ts";

export type ChangeFrequency = "weekly" | "monthly" | "yearly";

export interface SiteRoute {
  readonly path: string;
  readonly priority: number;
  readonly changefreq: ChangeFrequency;
}

/** Lower-cases, makes sure there is a leading slash and removes trailing slashes. React Router matches case-insensitively, so we do too. */
export function normalizePathname(pathname: string): string {
  const path = pathname.split(/[?#]/)[0] ?? "";
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  const collapsed = withSlash.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  return (collapsed || "/").toLowerCase();
}

export function getSiteRoutes(): SiteRoute[] {
  return [
    { path: "/", priority: 1, changefreq: "weekly" },
    { path: "/about", priority: 0.7, changefreq: "monthly" },
    { path: "/services", priority: 0.9, changefreq: "monthly" },
    ...getVisibleServices().map((service) => ({
      path: `/services/${service.slug}`,
      priority: 0.8,
      changefreq: "monthly" as const,
    })),
    { path: "/products", priority: 0.9, changefreq: "weekly" },
    ...getPublishedProducts().map((product) => ({
      path: `/products/${product.slug}`,
      priority: 0.8,
      changefreq: "weekly" as const,
    })),
    { path: "/projects", priority: 0.7, changefreq: "weekly" },
    { path: "/contact", priority: 0.8, changefreq: "yearly" },
    ...getLegalPages().map((page) => ({
      path: `/${page.slug}`,
      priority: 0.3,
      changefreq: "yearly" as const,
    })),
  ];
}

/** True when the path belongs to a real page. Anything else gets the custom 404 page and a 404 status from the server. */
export function isKnownPath(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return getSiteRoutes().some((route) => route.path === normalized);
}
