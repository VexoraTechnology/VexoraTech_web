import { useEffect } from "react";
import { company } from "../config/company";
import { getHeadTags, getPageMeta, resolveSiteUrl, type HeadTag } from "../lib/seo";

// Finds the existing tag that matches `key` (e.g. meta[name="description"]) or creates it, then updates its attributes.
function upsert(tag: HeadTag): void {
  const selector = `${tag.kind}${Object.entries(tag.key)
    .map(([name, value]) => `[${name}="${value}"]`)
    .join("")}`;
  let element = document.head.querySelector<HTMLElement>(selector);
  if (!element) {
    element = document.createElement(tag.kind);
    document.head.appendChild(element);
  }
  for (const [name, value] of Object.entries(tag.attributes)) element.setAttribute(name, value);
}

/**
 * Keeps the title and the SEO tags in step with the current route. The server already writes the right tags into the HTML it
 * serves, so this only matters for navigation inside the page (and for the development server).
 */
export function useSeo(pathname: string): void {
  useEffect(() => {
    const meta = getPageMeta(pathname);
    const siteUrl = resolveSiteUrl(company.website, window.location.origin);
    document.title = meta.title;
    const tags = getHeadTags(meta, siteUrl);
    tags.forEach(upsert);
    if (!tags.some((tag) => tag.key.rel === "canonical")) document.head.querySelector('link[rel="canonical"]')?.remove();
  }, [pathname]);
}
