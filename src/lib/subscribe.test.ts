import { afterEach, describe, expect, it, vi } from "vitest";
import { createNewsletterHandler } from "./subscribe";

// A fetch that never answers on its own and rejects the way the browser does when its signal aborts.
function hangingFetch() {
  return vi.spyOn(globalThis, "fetch").mockImplementation(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
  );
}

afterEach(() => vi.useRealTimers());

describe("createNewsletterHandler", () => {
  it.each([undefined, "", "   "])("returns no handler for endpoint %j", (endpoint) => {
    expect(createNewsletterHandler(endpoint)).toBeUndefined();
  });

  it("POSTs the email as JSON and resolves on a 2xx response", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 204 }));
    const handler = createNewsletterHandler(" /api/newsletter ");

    await expect(handler?.("jay@example.com", new AbortController().signal)).resolves.toBeUndefined();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("/api/newsletter");
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ email: "jay@example.com" }) });
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json" });
  });

  it("rejects on a non-2xx response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("nope", { status: 500 }));
    await expect(createNewsletterHandler("/api")?.("a@b.co", new AbortController().signal)).rejects.toThrow("status 500");
  });

  it("rejects on a network error", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(createNewsletterHandler("/api")?.("a@b.co", new AbortController().signal)).rejects.toThrow("Failed to fetch");
  });

  it("does not send anything when the caller's signal is already aborted", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const controller = new AbortController();
    controller.abort();

    await expect(createNewsletterHandler("/api")?.("a@b.co", controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("aborts the request when the caller's signal aborts mid-flight", async () => {
    hangingFetch();
    const controller = new AbortController();
    const pending = createNewsletterHandler("/api")?.("a@b.co", controller.signal);

    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("gives up after the 10 second timeout", async () => {
    vi.useFakeTimers();
    hangingFetch();
    const pending = createNewsletterHandler("/api")?.("a@b.co", new AbortController().signal);
    const assertion = expect(pending).rejects.toMatchObject({ name: "AbortError" });

    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;
  });
});
