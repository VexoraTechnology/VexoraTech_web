// Primary navigation for the header and the mobile menu. Footer links live in footer.ts.
export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export const primaryNav: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Products", href: "/products" },
  { label: "Projects", href: "/projects" },
  { label: "Contact", href: "/contact" },
];

export const headerCta: NavItem = { label: "Let’s Talk", href: "/contact" };
