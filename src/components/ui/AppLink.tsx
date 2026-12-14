import type { AnchorHTMLAttributes } from "react";
import { Link } from "react-router";
import { isExternalUrl } from "../../lib/utils";

interface AppLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  readonly href: string;
}

/** One link component for the whole site: router links for internal paths, safe new-tab anchors for external URLs. */
export default function AppLink({ href, children, ...rest }: AppLinkProps) {
  if (isExternalUrl(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  if (href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("#")) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} {...rest}>
      {children}
    </Link>
  );
}
