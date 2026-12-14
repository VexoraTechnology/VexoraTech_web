// Product content for the Products pages, the home page and the footer.
//
// Only verified facts belong here. Everything in this file comes from the approved product descriptions; nothing else has been
// confirmed. Leave a field empty (or an array empty) and the page hides that section instead of showing a placeholder:
//
//   image / gallery   real screenshots only, saved under public/images/products/. Without them the page shows a
//                     "screenshots coming soon" panel rather than an invented interface.
//   platforms         add a platform once it is confirmed to be supported.
//   technologies      add a technology once it is confirmed to be used.
//   website           a verified URL. The "Visit product" button appears only when this exists.
//   downloadUrl       a verified download URL. The "Download" button appears only when this exists.
//   status            "available" needs a real way to get the product (website or download link). The pages show
//                     "In Development" until the owner confirms otherwise.
export type ProductStatus = "available" | "in-development" | "coming-soon";

export interface ProductScreenshot {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

export interface Product {
  readonly slug: string;
  readonly name: string;
  /** Compact name for tight spaces, such as footer links and breadcrumbs. */
  readonly shortName: string;
  readonly tagline: string;
  readonly description: string;
  readonly category: string;
  readonly status: ProductStatus;
  /** Product logo or hero image path. Empty means "not provided": a typographic plate is shown instead. */
  readonly image: string;
  readonly gallery: readonly ProductScreenshot[];
  /** Paragraphs for the Overview section. */
  readonly overview: readonly string[];
  readonly features: readonly string[];
  readonly platforms: readonly string[];
  readonly technologies?: readonly string[];
  readonly website?: string;
  readonly downloadUrl?: string;
  /** Slugs from services.ts that apply to this kind of product, shown under "Related information". */
  readonly relatedServices: readonly string[];
  readonly note?: string;
  readonly published: boolean;
}

export const productStatusLabels: Record<ProductStatus | "archived", string> = {
  available: "Available",
  "in-development": "In Development",
  "coming-soon": "Coming Soon",
  archived: "Archived",
};

export const products: readonly Product[] = [
  {
    slug: "friday",
    name: "F.R.I.D.A.Y. – The Trading Desk",
    shortName: "F.R.I.D.A.Y.",
    tagline: "A voice-driven trading desk for research and paper trading.",
    description:
      "A voice-driven, multi-agent trading research and paper-trading desktop application designed to help users research markets, plan trades, risk-check decisions, and review trading activity.",
    category: "Trading Research",
    status: "in-development",
    image: "",
    gallery: [],
    overview: [
      "F.R.I.D.A.Y. is a desktop application for people who want to research markets, plan trades, risk-check their decisions and review what they did afterwards.",
      "It is voice-driven and built around multiple agents, and it is designed for paper trading: decisions are practised in a simulated environment rather than with real money.",
    ],
    features: [
      "Voice-driven interaction",
      "Multi-agent research workflow",
      "Market research",
      "Trade planning",
      "Risk checks on decisions",
      "Paper trading",
      "Review of trading activity",
    ],
    platforms: ["Desktop"],
    relatedServices: ["ai-solutions", "custom-software"],
    note: "F.R.I.D.A.Y. is a research and paper-trading tool. Nothing it shows is financial advice.",
    published: true,
  },
  {
    slug: "flowra",
    name: "Flowra",
    shortName: "Flowra",
    tagline: "Routines, focus and expenses in one offline-first app.",
    description:
      "An offline-first productivity and personal finance application designed to help users organize routines, manage focus sessions, and track expenses.",
    category: "Productivity & Finance",
    status: "in-development",
    image: "",
    gallery: [],
    overview: [
      "Flowra is an application for organizing your day and keeping an eye on your spending. It is designed to help you organize routines, manage focus sessions and track expenses.",
      "It is offline-first, which means it is designed to keep working without a connection.",
    ],
    features: ["Offline-first", "Organize routines", "Manage focus sessions", "Track expenses"],
    platforms: [],
    relatedServices: ["custom-software"],
    published: true,
  },
  {
    slug: "file-converter",
    name: "File Converter",
    shortName: "File Converter",
    tagline: "Simple, accessible file conversion.",
    description:
      "A convenient file conversion platform designed to make converting supported file formats simple and accessible.",
    category: "Utilities",
    status: "in-development",
    image: "",
    gallery: [],
    overview: [
      "File Converter is a conversion platform for the everyday task of turning a file from one supported format into another.",
      "It is designed to make that task simple and accessible, so you can get the file you need without learning a new tool.",
    ],
    features: ["Converts supported file formats", "Designed to be simple and accessible"],
    platforms: [],
    relatedServices: ["custom-software"],
    published: true,
  },
];

/** Products approved for public display, in display order. */
export function getPublishedProducts(): Product[] {
  return products.filter((product) => product.published);
}

export function getProduct(slug: string): Product | undefined {
  return getPublishedProducts().find((product) => product.slug === slug);
}
