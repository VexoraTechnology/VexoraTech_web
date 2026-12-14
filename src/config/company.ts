// Single source of truth for brand identity, shaped like the spec's company configuration.
// An empty string means "not configured": the UI hides it instead of rendering a placeholder.
export interface SocialConfig {
  readonly github: string;
  readonly linkedin: string;
  readonly instagram: string;
  readonly youtube: string;
  readonly facebook: string;
  readonly x: string;
}

export interface CompanyConfig {
  readonly name: string;
  readonly tagline: string;
  readonly description: string;
  readonly industry: string;
  readonly website: string;
  readonly email: string;
  readonly location: string;
  readonly social: SocialConfig;
}

export interface DeveloperConfig {
  readonly name: string;
  readonly displayName: string;
  readonly role: string;
  readonly github: string;
  readonly linkedin: string;
}

export const company: CompanyConfig = {
  name: "Vexora Technology",
  tagline: "Innovating Today. Building Tomorrow.",
  description:
    "A technology-driven software development company focused on innovative digital products and software solutions.",
  industry: "Software Development & Technology Solutions",
  website: "",
  email: "",
  location: "",
  social: { github: "", linkedin: "", instagram: "", youtube: "", facebook: "", x: "" },
};

export const developer: DeveloperConfig = {
  name: "Jaykishan Das",
  displayName: "Jay",
  role: "Lead Software Developer",
  github: "https://github.com/Itzjay169",
  linkedin: "https://linkedin.com/in/jaykishandas",
};
