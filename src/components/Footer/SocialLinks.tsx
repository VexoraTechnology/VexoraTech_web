import type { SocialLink } from "../../lib/footer-utils.ts";
import { SOCIAL_ICON_PATHS } from "./icons";

interface SocialLinksProps {
  readonly links: readonly SocialLink[];
}

// Row of monochrome social icons. On hover each one lifts 3px, grows slightly and gets a soft shadow.
// Renders nothing when no profile is configured, so the footer never shows dead icons.
// Each target is 48px square, and external links open safely in a new tab.
export default function SocialLinks({ links }: SocialLinksProps) {
  if (links.length === 0) return null;

  return (
    <nav aria-label="Social media">
      <ul role="list" className="vx-social">
        {links.map(({ id, label, href }) => {
          const isExternal = id !== "email";
          return (
            <li key={id}>
              <a
                href={href}
                aria-label={isExternal ? `${label} (opens in a new tab)` : label}
                {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
                  <path d={SOCIAL_ICON_PATHS[id]} />
                </svg>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
