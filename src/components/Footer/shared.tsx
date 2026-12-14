import type { AnchorHTMLAttributes, ComponentType } from "react";

// Any anchor-like component: a plain <a>, Next.js <Link>, or a one-line React Router adapter.
export type FooterLinkComponent = ComponentType<AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }>;

// Default link renderer, so the footer has no routing dependency until you pass your own.
export const DefaultLink: FooterLinkComponent = ({ href, ...rest }) => <a href={href} {...rest} />;
