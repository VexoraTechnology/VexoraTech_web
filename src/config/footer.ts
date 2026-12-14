// Footer navigation and copy, kept apart from the components so links and wording change in one place.
// A link with `enabled: false` is hidden, and a group left with no visible links disappears entirely.
export interface FooterLink {
  readonly label: string;
  readonly href: string;
  readonly enabled?: boolean;
}

export interface FooterGroup {
  readonly title: string;
  readonly links: readonly FooterLink[];
}

export interface FooterContent {
  readonly copyrightStartYear: number;
  readonly privacyHref: string;
  /** Default variant of the email field: it passes the address on to the inquiry form. No data is collected by the footer itself. */
  readonly cta: {
    readonly heading: string;
    readonly description: string;
    readonly inputLabel: string;
    readonly placeholder: string;
    readonly submitLabel: string;
    readonly href: string;
  };
  /** Used instead of `cta` only when NEWSLETTER_ENDPOINT is configured on the server. */
  readonly newsletter: {
    readonly heading: string;
    readonly description: string;
    readonly inputLabel: string;
    readonly placeholder: string;
    readonly submitLabel: string;
    readonly pendingLabel: string;
    readonly successLabel: string;
  };
}

// Three columns sit between the brand and the call-to-action. Enabling a fourth (Resources) needs a layout change in Footer.tsx.
export const footerGroups: readonly FooterGroup[] = [
  {
    title: "Services",
    links: [
      { label: "Web Development", href: "/services/web-development" },
      { label: "Mobile App Development", href: "/services/mobile-app-development" },
      { label: "AI Solutions", href: "/services/ai-solutions" },
      { label: "Custom Software", href: "/services/custom-software" },
    ],
  },
  {
    title: "Products",
    links: [
      { label: "F.R.I.D.A.Y.", href: "/products/friday" },
      { label: "Flowra", href: "/products/flowra" },
      { label: "File Converter", href: "/products/file-converter" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Our Services", href: "/services" },
      { label: "Our Products", href: "/products" },
      { label: "Our Projects", href: "/projects" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    // Hidden until these pages exist, so the footer never links to something that is not there.
    title: "Resources",
    links: [
      { label: "FAQ", href: "/faq", enabled: false },
      { label: "Documentation", href: "/docs", enabled: false },
      { label: "Support", href: "/support", enabled: false },
    ],
  },
];

export const legalLinks: readonly FooterLink[] = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
  { label: "Disclaimer", href: "/disclaimer" },
  { label: "Cookie Policy", href: "/cookie-policy" },
];

export const footerContent: FooterContent = {
  copyrightStartYear: 2026,
  privacyHref: "/privacy-policy",
  cta: {
    heading: "Start a project with us.",
    description:
      "Tell us about your website, app, AI or software idea. Add your email and we’ll continue on the inquiry form.",
    inputLabel: "Email address",
    placeholder: "Enter your email",
    submitLabel: "Start a Project",
    href: "/contact",
  },
  newsletter: {
    heading: "Follow what we ship.",
    description: "Release notes, product news, and the occasional engineering note from Vexora Technology.",
    inputLabel: "Email address",
    placeholder: "Enter your email",
    submitLabel: "Subscribe",
    pendingLabel: "Sending",
    successLabel: "Subscribed",
  },
};
