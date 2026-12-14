import { describe, expect, it } from "vitest";
import { isKnownPath } from "../lib/routes.ts";
import { company, developer } from "./company.ts";
import { aboutContent, contactPageContent, globalLabels, homeContent, notFoundContent, principles, processSteps, productsPageContent, projectsPageContent, servicesPageContent } from "./content.ts";
import { footerContent, footerGroups, legalLinks } from "./footer.ts";
import { headerCta, primaryNav } from "./navigation.ts";
import { productStatusLabels, products } from "./products.ts";
import { projectCategories, projects } from "./projects.ts";
import { getServiceSlugs, getVisibleServices, services } from "./services.ts";

// Every string value anywhere inside a configuration object.
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

const pathOf = (href: string): string => href.split(/[?#]/)[0] ?? "";

describe("content", () => {
  const everything = {
    company,
    developer,
    homeContent,
    principles,
    processSteps,
    servicesPageContent,
    productsPageContent,
    aboutContent,
    projectsPageContent,
    contactPageContent,
    notFoundContent,
    globalLabels,
    primaryNav,
    headerCta,
    footerGroups,
    legalLinks,
    footerContent,
    services,
    products,
    projects,
  };
  const text = strings(everything);

  it("holds no placeholder or template text", () => {
    for (const value of text) {
      expect(value, value).not.toMatch(/lorem|ipsum|\bTODO\b|\bTBD\b|\bFIXME\b|example\.(com|org|net)|\[(your|insert|company)|\bxxx+\b|\{\{|\}\}/i);
    }
  });

  it("holds no statistics, client counts or awards that nobody has verified", () => {
    for (const value of text) {
      expect(value, value).not.toMatch(/\b\d[\d,.]*\s?(\+|%|x\b)/i);
      expect(value, value).not.toMatch(/\b\d+\s*(years?|clients?|customers?|users?|downloads?|awards?|projects? (delivered|completed))\b/i);
      expect(value, value).not.toMatch(/\b(award[- ]winning|trusted by|rated|five-star|5-star|#1|number one|industry[- ]leading|best in class)\b/i);
    }
  });

  it("links only to pages that exist, or to https addresses", () => {
    const hrefs = [
      ...primaryNav.map((item) => item.href),
      headerCta.href,
      ...footerGroups.flatMap((group) => group.links.filter((link) => link.enabled !== false).map((link) => link.href)),
      ...legalLinks.map((link) => link.href),
      footerContent.cta.href,
      footerContent.privacyHref,
      homeContent.hero.primary.href,
      homeContent.hero.secondary.href,
      homeContent.intro.link.href,
      homeContent.cta.primary.href,
      homeContent.cta.secondary.href,
      notFoundContent.primary.href,
      notFoundContent.secondary.href,
      ...projects.flatMap((project) => (project.detailsUrl ? [project.detailsUrl] : [])),
    ];
    expect(hrefs.length).toBeGreaterThan(20);
    for (const href of hrefs) {
      if (href.startsWith("https://")) continue;
      expect(isKnownPath(pathOf(href)), href).toBe(true);
    }
  });

  it("keeps footer links that point at pages that do not exist switched off", () => {
    for (const group of footerGroups) {
      for (const link of group.links) {
        if (link.enabled === false) expect(isKnownPath(pathOf(link.href)), link.href).toBe(false);
      }
    }
  });

  it("links the footer's legal list to the four legal pages", () => {
    expect(legalLinks.map((link) => link.href)).toEqual(["/privacy-policy", "/terms-and-conditions", "/disclaimer", "/cookie-policy"]);
  });

  it("only lists social profiles that are real https addresses", () => {
    for (const url of [...Object.values(company.social), developer.github, developer.linkedin]) {
      if (url) expect(url).toMatch(/^https:\/\/[^\s]+$/);
    }
    if (company.website) expect(company.website).toMatch(/^https:\/\/[^\s/]+\/?$/);
    if (company.email) expect(company.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  });
});

describe("services", () => {
  it("have unique, URL-safe slugs", () => {
    const slugs = services.map((service) => service.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(getServiceSlugs()).toEqual(getVisibleServices().map((service) => service.slug));
  });

  it("are complete, and follow the same five-step approach as the home page", () => {
    for (const service of getVisibleServices()) {
      expect(service.title.length, service.slug).toBeGreaterThan(3);
      expect(service.shortDescription.length, service.slug).toBeGreaterThan(30);
      expect(service.valueStatement.length, service.slug).toBeGreaterThan(20);
      expect(service.intro.length, service.slug).toBeGreaterThan(0);
      expect(service.features.length, service.slug).toBeGreaterThan(0);
      expect(service.problems.length, service.slug).toBeGreaterThan(0);
      expect(service.offerings.length, service.slug).toBeGreaterThan(0);
      expect(service.faqs.length, service.slug).toBeGreaterThan(0);
      expect(service.approach, service.slug).toHaveLength(processSteps.length);
      for (const item of [...service.intro, ...service.features, ...service.problems, ...service.approach, ...service.technologies]) {
        expect(item.trim().length, `${service.slug}: ${item}`).toBeGreaterThan(0);
      }
    }
  });

  it("are the four named in the footer and on the About page", () => {
    const footerServices = footerGroups.find((group) => group.title === "Services")?.links.map((link) => link.href) ?? [];
    expect(footerServices).toEqual(getVisibleServices().map((service) => `/services/${service.slug}`));
    for (const item of aboutContent.whatWeDo.items) {
      if (item.service) expect(getServiceSlugs()).toContain(item.service);
    }
  });
});

describe("products", () => {
  it("have unique, URL-safe slugs and a known status", () => {
    const slugs = products.map((product) => product.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const product of products) {
      expect(product.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(Object.keys(productStatusLabels)).toContain(product.status);
    }
  });

  it("only call a product available when there is a real way to get it", () => {
    for (const product of products) {
      if (product.status === "available") expect(Boolean(product.website || product.downloadUrl), product.slug).toBe(true);
      for (const url of [product.website, product.downloadUrl]) if (url) expect(url, product.slug).toMatch(/^https:\/\//);
    }
  });

  it("point at services that exist and show only real screenshots with a description", () => {
    for (const product of products) {
      for (const slug of product.relatedServices) expect(getServiceSlugs(), product.slug).toContain(slug);
      if (product.image) expect(product.image, product.slug).toMatch(/^\/images\//);
      for (const shot of product.gallery) {
        expect(shot.src, product.slug).toMatch(/^\/images\//);
        expect(shot.alt.trim().length, product.slug).toBeGreaterThan(10);
        expect(shot.width, product.slug).toBeGreaterThan(0);
        expect(shot.height, product.slug).toBeGreaterThan(0);
      }
    }
  });

  it("appear in the footer under Products", () => {
    const footerProducts = footerGroups.find((group) => group.title === "Products")?.links.map((link) => link.href) ?? [];
    expect(footerProducts).toEqual(products.filter((product) => product.published).map((product) => `/products/${product.slug}`));
  });
});

describe("projects", () => {
  it("use a known category and show only what is approved", () => {
    const categories = projectCategories.map((category) => category.id);
    for (const project of projects) {
      expect(categories, project.slug).toContain(project.category);
      expect(project.description.trim().length, project.slug).toBeGreaterThan(20);
      if (project.image) expect(project.image, project.slug).toMatch(/^\/images\//);
    }
  });

  it("keep the in-house projects in step with their products", () => {
    for (const project of projects) {
      const product = products.find((candidate) => candidate.slug === project.slug);
      if (product) {
        expect(project.name).toBe(product.name);
        expect(project.approvedForPublicDisplay).toBe(product.published);
      }
    }
  });
});

describe("the contact page", () => {
  it("describes every field the form sends", () => {
    expect(Object.keys(contactPageContent.fields).sort()).toEqual(
      ["companyName", "email", "estimatedBudget", "fullName", "phone", "projectDescription", "serviceRequired"],
    );
  });
});
