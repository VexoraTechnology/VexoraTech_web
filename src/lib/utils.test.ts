import { describe, expect, it } from "vitest";
import { cn, escapeHtml, isExternalUrl, joinUrl, truncate } from "./utils.ts";

describe("cn", () => {
  it("joins class names and skips anything falsy", () => {
    expect(cn("a", false, null, undefined, "", "b")).toBe("a b");
    expect(cn()).toBe("");
  });
});

describe("escapeHtml", () => {
  it("escapes the five characters that matter in HTML text and quoted attributes", () => {
    expect(escapeHtml(`<a href="x" title='y'>&</a>`)).toBe("&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
  });

  it("leaves ordinary text alone", () => {
    expect(escapeHtml("Vexora Technology — Software")).toBe("Vexora Technology — Software");
  });
});

describe("truncate", () => {
  it("returns short text unchanged", () => {
    expect(truncate("short text", 40)).toBe("short text");
  });

  it("cuts on a word boundary, never beyond the limit, and adds an ellipsis", () => {
    const text = "Vexora Technology builds web applications, mobile apps and AI-powered software for modern businesses.";
    const result = truncate(text, 60);
    expect(result.length).toBeLessThanOrEqual(60);
    expect(result.endsWith("…")).toBe(true);
    expect(text.startsWith(result.slice(0, -1))).toBe(true);
    expect(result).not.toMatch(/[\s,;:.-]…$/);
  });
});

describe("isExternalUrl", () => {
  it("is true only for absolute http(s) addresses", () => {
    expect(isExternalUrl("https://example.com")).toBe(true);
    expect(isExternalUrl("HTTP://example.com")).toBe(true);
    for (const href of ["/about", "mailto:a@b.co", "//example.com", "javascript:alert(1)", "example.com", ""]) {
      expect(isExternalUrl(href)).toBe(false);
    }
  });
});

describe("joinUrl", () => {
  it("joins an origin and a path with exactly one slash", () => {
    expect(joinUrl("https://a.com", "/about")).toBe("https://a.com/about");
    expect(joinUrl("https://a.com/", "about")).toBe("https://a.com/about");
    expect(joinUrl("https://a.com//", "/")).toBe("https://a.com/");
    expect(joinUrl("https://a.com", "")).toBe("https://a.com/");
  });
});
