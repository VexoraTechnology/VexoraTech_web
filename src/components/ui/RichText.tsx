import type { ReactNode } from "react";
import AppLink from "./AppLink";

// Inline links written as [label](/path) in the content files. Only site paths, https links and mailto links are turned into
// anchors; anything else is shown as its plain label, so a typo in a content file can never produce a javascript: link.
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const SAFE_HREF = /^(\/(?!\/)[^\s]*|https:\/\/[^\s]+|mailto:[^\s]+)$/;

export default function RichText({ text }: { readonly text: string }) {
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;

  for (const match of text.matchAll(LINK)) {
    const whole = match[0];
    const label = match[1] ?? "";
    const href = match[2] ?? "";
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    if (SAFE_HREF.test(href)) {
      nodes.push(
        <AppLink
          key={key++}
          href={href}
          className="text-gold-light underline decoration-gold/40 underline-offset-4 transition-colors hover:decoration-gold-light"
        >
          {label}
        </AppLink>,
      );
    } else {
      nodes.push(label);
    }
    last = index + whole.length;
  }
  if (last < text.length) nodes.push(text.slice(last));

  return <>{nodes}</>;
}
