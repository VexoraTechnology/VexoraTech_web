import { useId } from "react";
import type { FooterLink } from "../../config/footer.ts";
import type { FooterLinkComponent } from "./shared";

interface FooterLinksProps {
  readonly title: string;
  readonly links: readonly FooterLink[];
  readonly LinkComponent: FooterLinkComponent;
}

// One footer navigation column: a heading plus its links.
// The list is labelled by its heading so screen readers announce "Services, list, 4 items" instead of an anonymous list,
// and role="list" keeps that semantics in Safari, which drops it once list styling is removed.
export default function FooterLinks({ title, links, LinkComponent }: FooterLinksProps) {
  const headingId = useId();

  return (
    <div>
      <h2 id={headingId} className="vx-group-title">
        {title}
      </h2>
      <ul role="list" aria-labelledby={headingId} className="vx-group-list">
        {links.map((link) => (
          <li key={link.href}>
            <LinkComponent href={link.href} className="vx-link">
              {link.label}
            </LinkComponent>
          </li>
        ))}
      </ul>
    </div>
  );
}
