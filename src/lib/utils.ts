// Small helpers shared by the browser and the Node server, so keep this file free of DOM types and `import.meta`.

/** Joins class names and skips anything falsy, so conditional classes stay readable. */
export function cn(...parts: ReadonlyArray<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escapes text for use inside HTML text or a quoted attribute value. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character);
}

/** Shortens text to `max` characters on a word boundary and adds an ellipsis. */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, Math.max(0, max - 1));
  const lastSpace = slice.lastIndexOf(" ");
  const trimmed = lastSpace > max * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[\s,;:.-]+$/, "")}…`;
}

/** True for absolute http(s) URLs, which should open as external links. */
export function isExternalUrl(href: string): boolean {
  return /^https?:\/\//i.test(href);
}

/** Joins a site origin and a path without doubling or dropping slashes. */
export function joinUrl(origin: string, path: string): string {
  const base = origin.replace(/\/+$/, "");
  if (!path || path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
