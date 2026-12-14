// Portfolio entries for the Projects page. Only entries with `approvedForPublicDisplay: true` are ever rendered, so a draft or a
// confidential client project can sit here safely until it is approved.
//
// The three Vexora products are listed because they are developed in-house and already shown on the site. Add client work
// by appending an entry; use real screenshots (public/images/projects/) and list only technologies that were actually used.
import { products } from "./products.ts";

export type ProjectCategory =
  | "web-applications"
  | "mobile-applications"
  | "ai-projects"
  | "desktop-applications"
  | "other-software";

export interface Project {
  readonly slug: string;
  readonly name: string;
  readonly category: ProjectCategory;
  readonly description: string;
  /** Screenshot path. Empty means "not provided": a typographic plate is shown instead. */
  readonly image: string;
  /** Verified technologies only. An empty list hides the stack on the card. */
  readonly technologies: readonly string[];
  readonly status: string;
  /** Internal path or verified URL of the details page. */
  readonly detailsUrl?: string;
  readonly approvedForPublicDisplay: boolean;
}

export const projectCategories: readonly { readonly id: ProjectCategory; readonly label: string }[] = [
  { id: "web-applications", label: "Web Applications" },
  { id: "mobile-applications", label: "Mobile Applications" },
  { id: "ai-projects", label: "AI Projects" },
  { id: "desktop-applications", label: "Desktop Applications" },
  { id: "other-software", label: "Other Software" },
];

export const projectCategoryLabels: Record<ProjectCategory, string> = Object.fromEntries(
  projectCategories.map((category) => [category.id, category.label]),
) as Record<ProjectCategory, string>;

// Builds an in-house project from its product entry, so the wording and status never drift apart.
function fromProduct(slug: string, category: ProjectCategory): Project {
  const product = products.find((candidate) => candidate.slug === slug);
  if (!product) throw new Error(`projects.ts: no product with slug "${slug}"`);
  const statusLabels = { available: "Available", "in-development": "In Development", "coming-soon": "Coming Soon" } as const;
  return {
    slug: product.slug,
    name: product.name,
    category,
    description: product.description,
    image: product.image,
    technologies: product.technologies ?? [],
    status: statusLabels[product.status],
    detailsUrl: `/products/${product.slug}`,
    approvedForPublicDisplay: product.published,
  };
}

export const projects: readonly Project[] = [
  fromProduct("friday", "desktop-applications"),
  fromProduct("flowra", "other-software"),
  fromProduct("file-converter", "other-software"),
];

/** Projects approved for public display, in display order. */
export function getPublicProjects(): Project[] {
  return projects.filter((project) => project.approvedForPublicDisplay);
}

/** Filters by category id. Any unknown value (including "all" or an empty string) returns every public project. */
export function filterProjects(list: readonly Project[], category: string | null | undefined): Project[] {
  if (!category) return [...list];
  const known = projectCategories.some((candidate) => candidate.id === category);
  return known ? list.filter((project) => project.category === category) : [...list];
}
