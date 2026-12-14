import { getRuntimeFeatures } from "./runtime-config.ts";

const REQUEST_TIMEOUT_MS = 10_000;

// Submits an email and resolves on success. It rejects on any failure, and must stop work when `signal` aborts.
export type NewsletterHandler = (email: string, signal: AbortSignal) => Promise<void>;

// Builds a handler that POSTs { email } as JSON and rejects on a non-2xx status, a network error or a 10 s timeout.
// Returns undefined for an empty endpoint so the footer can fall back to the project call-to-action instead of a dead form.
export function createNewsletterHandler(endpoint: string | undefined): NewsletterHandler | undefined {
  const url = endpoint?.trim();
  if (!url) return undefined;

  return async (email, signal) => {
    if (signal.aborted) throw new DOMException("Request aborted", "AbortError");

    const controller = new AbortController();
    const abort = () => controller.abort();
    signal.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Newsletter endpoint responded with status ${response.status}`);
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    }
  };
}

/**
 * Returns the newsletter submit handler when enabled by the server (`NEWSLETTER_ENDPOINT`), posting only to same-origin
 * `/api/newsletter` so upstream endpoints and credentials remain strictly on the server.
 */
export function getNewsletterHandler(): NewsletterHandler | undefined {
  return getRuntimeFeatures().newsletter ? createNewsletterHandler("/api/newsletter") : undefined;
}
