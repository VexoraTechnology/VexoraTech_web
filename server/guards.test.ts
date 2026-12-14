// Guards that keep the written promises true to the code. The Cookie Policy and Privacy Policy say the site sets no cookies, uses no
// browser storage and loads nothing from other sites. If the code starts to, one of these fails, and the policies in
// src/config/legal.ts have to be updated in the same change. Run with `npm run test:server`.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, it } from "node:test";

const root = resolve(import.meta.dirname, "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|css)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

// Everything that is sent to the browser: the app's source and the page that loads it.
const shipped = [...sourceFiles(join(root, "src")), join(root, "index.html")].map((file) => ({
  file: relative(root, file).split("\\").join("/"),
  text: readFileSync(file, "utf8"),
}));

describe("the legal pages stay true to the code", () => {
  it("finds the code to check", () => {
    assert.ok(shipped.length > 40, `only found ${shipped.length} files`);
  });

  it("never touches cookies or browser storage", () => {
    for (const { file, text } of shipped) {
      assert.doesNotMatch(text, /document\.cookie|localStorage|sessionStorage|indexedDB|caches\.open/, file);
    }
  });

  it("never loads a script, font, stylesheet or image from another site, or an analytics tool", () => {
    for (const { file, text } of shipped) {
      assert.doesNotMatch(text, /\b(src|srcset)=["'{`\s]*https?:/i, `${file}: external src`);
      assert.doesNotMatch(text, /<link[^>]+href=["']https?:/i, `${file}: external link tag`);
      assert.doesNotMatch(text, /@import\s+(url\()?["']?https?:/i, `${file}: external @import`);
      assert.doesNotMatch(text, /url\(\s*["']?https?:/i, `${file}: external url()`);
      assert.doesNotMatch(
        text,
        /googletagmanager|google-analytics|\bgtag\(|plausible\.io|hotjar|connect\.facebook\.net|fonts\.googleapis|fonts\.gstatic/i,
        `${file}: analytics or third-party font`,
      );
    }
  });

  it("only sends data to its own server, apart from the newsletter address the owner configures and Web3Forms", () => {
    for (const { file, text } of shipped) {
      assert.doesNotMatch(text, /\bfetch\(\s*["'`]https?:/, `${file}: fetch to another site`);
      assert.doesNotMatch(text, /\bnew\s+(XMLHttpRequest|WebSocket|EventSource)\b|navigator\.sendBeacon/, `${file}: other network call`);
    }
  });

  // The Privacy Policy names every outside service that receives visitor details. Web3Forms is the only one in the code, and only
  // when the owner has set an access key. Any other web address in the shipped code has to be listed here on purpose.
  it("mentions no web address other than the ones it is known to need", () => {
    const allowed: Readonly<Record<string, readonly string[]>> = {
      "api.web3forms.com": ["src/lib/web3forms.ts"], // the email request, see the privacy policy
      "github.com": ["src/config/company.ts"], // plain links to the developer's profile
      "linkedin.com": ["src/config/company.ts"], // plain links to the developer's profile
      "www.w3.org": ["src/index.css"], // the SVG namespace inside an inline image, not a request
    };
    for (const { file, text } of shipped) {
      for (const match of withoutComments(text).matchAll(/\b(?:https?|wss?):\/\/([a-z0-9.-]+)/gi)) {
        const host = (match[1] ?? "").toLowerCase();
        const where = allowed[host];
        assert.ok(where, `${file} mentions ${host}. If the site really needs it, add it here and describe it in src/config/legal.ts.`);
        assert.ok(where.includes(file), `${host} may only appear in ${where.join(", ")}, not in ${file}`);
      }
    }
  });

  it("keeps the Web3Forms request inside its own module, and calls it only from the contact form", () => {
    for (const { file, text } of shipped) {
      const code = withoutComments(text);
      if (file !== "src/lib/web3forms.ts") {
        assert.doesNotMatch(code, /\bWEB3FORMS_(ENDPOINT|ORIGIN)\b/, `${file}: uses the Web3Forms address directly`);
      }
      if (!["src/lib/web3forms.ts", "src/components/forms/ContactForm.tsx"].includes(file)) {
        assert.doesNotMatch(code, /\bsendInquiryEmail\b/, `${file}: sends inquiry details to Web3Forms`);
      }
    }
  });

  it("never writes an access key into the code", () => {
    // Keys are UUIDs. The only UUID-shaped text allowed in the shipped code would be a real key by mistake.
    for (const { file, text } of shipped) {
      assert.doesNotMatch(text, /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i, `${file}: looks like an access key`);
    }
  });
});

/** The text with block comments, HTML comments, whole-line comments and trailing `// …` comments removed. */
function withoutComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("//"))
    .map((line) => line.replace(/\s\/\/.*$/, ""))
    .join("\n");
}
