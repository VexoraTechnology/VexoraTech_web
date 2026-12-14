// Service content for the Services pages and the home page cards. Edit the text here and every page follows.
//
// `technologies` lists only tools this website and its backend genuinely use. An empty list hides the section on the page,
// so nothing implies experience with tools that nobody has confirmed. Add a tool here once it is part of the real stack.
export type ServiceIcon = "web" | "mobile" | "ai" | "software";

export interface ServiceOffering {
  readonly title: string;
  readonly description: string;
}

export interface ServiceFaq {
  readonly question: string;
  readonly answer: string;
}

export interface Service {
  readonly slug: string;
  readonly title: string;
  readonly shortDescription: string;
  readonly valueStatement: string;
  readonly icon: ServiceIcon;
  readonly intro: readonly string[];
  readonly features: readonly string[];
  readonly problems: readonly string[];
  readonly offerings: readonly ServiceOffering[];
  /** One line per step of the shared five-step process (Discover, Plan, Design, Develop, Deliver), in that order. */
  readonly approach: readonly string[];
  readonly technologies: readonly string[];
  readonly faqs: readonly ServiceFaq[];
  readonly status: "active" | "hidden";
}

const TIMELINE_FAQ: ServiceFaq = {
  question: "How long does a typical project take?",
  answer:
    "It depends on the scope, the complexity and how quickly decisions and content come together. We agree a timeline with you once the requirements are clear, not before.",
};

const START_FAQ: ServiceFaq = {
  question: "How do we begin?",
  answer:
    "Send an inquiry through the form on this page with your idea and requirements. We review it and reply using the contact details you provide.",
};

const SUPPORT_FAQ: ServiceFaq = {
  question: "Do you provide support after launch?",
  answer: "Support is agreed for each project before delivery, so you know what is covered and for how long.",
};

export const services: readonly Service[] = [
  {
    slug: "web-development",
    title: "Web Development",
    shortDescription:
      "Building modern, responsive, and powerful websites and web applications tailored to business requirements.",
    valueStatement: "Websites and web applications built around how your business actually works.",
    icon: "web",
    intro: [
      "We design and build websites and web applications for businesses that need something more specific than a template: company websites, online stores, customer portals and internal dashboards.",
      "The aim is software that is clear to use, quick to load and straightforward for your team to run, so it keeps working for the business long after launch.",
    ],
    features: ["Business websites", "E-commerce platforms", "Web applications", "Admin dashboards", "Custom web solutions"],
    problems: [
      "Outdated or difficult-to-use interfaces",
      "A website that is slow, hard to update or awkward on a phone",
      "Manual workflows that waste time",
      "Systems that cannot scale with business growth",
      "Disconnected tools and missing integrations",
      "Ideas that need a reliable technical foundation",
    ],
    offerings: [
      {
        title: "Business websites",
        description: "Clear, fast company sites that explain what you do and make it easy to get in touch.",
      },
      {
        title: "E-commerce platforms",
        description: "Online stores with product catalogues, carts and checkout flows shaped around how you sell.",
      },
      {
        title: "Web applications",
        description: "Browser-based software for customers or staff, from account areas to complete products.",
      },
      {
        title: "Admin dashboards",
        description: "Back-office views for managing content, orders, users and day-to-day operations.",
      },
      {
        title: "Custom web solutions",
        description: "Purpose-built features and integrations for the cases where off-the-shelf tools do not fit.",
      },
    ],
    approach: [
      "We learn what the site or application needs to achieve and who will use it.",
      "We agree the pages, features, content needs and the technology to use.",
      "We shape the layout and interface so it works on phones, tablets and desktops.",
      "We build, connect integrations, test across devices and refine with your feedback.",
      "We deploy the site and provide the support that was agreed for your project.",
    ],
    technologies: ["React", "TypeScript", "Tailwind CSS", "Vite", "Node.js"],
    faqs: [
      {
        question: "What types of projects do you take on?",
        answer:
          "Business websites, online stores, web applications and admin dashboards. If your idea sits somewhere between those, tell us about it and we will say honestly whether we are the right fit.",
      },
      TIMELINE_FAQ,
      {
        question: "Do you work with existing codebases?",
        answer:
          "Yes, where it makes sense. We review what exists first, then agree with you whether to extend it, improve parts of it or rebuild.",
      },
      {
        question: "Can you integrate with third-party services?",
        answer:
          "Yes. Payments, email, CRM and other services that offer an API can usually be connected. We confirm what is possible for your specific service during planning.",
      },
      START_FAQ,
      SUPPORT_FAQ,
    ],
    status: "active",
  },
  {
    slug: "mobile-app-development",
    title: "Mobile App Development",
    shortDescription: "Creating user-friendly mobile applications with modern interfaces and reliable functionality.",
    valueStatement: "Mobile applications that are easy to use and dependable in everyday life.",
    icon: "mobile",
    intro: [
      "We build mobile applications with clear interfaces and reliable behavior: Android apps, cross-platform apps, mobile dashboards and apps that connect to your existing systems through APIs.",
      "We help you decide what the first version needs to do, so it can be released, used and improved from real feedback.",
    ],
    features: ["Android applications", "Cross-platform applications", "Mobile dashboards", "API integrations"],
    problems: [
      "An idea that has not yet become a usable app",
      "Customers or staff who need to work from their phones",
      "Apps that feel slow, confusing or unfinished",
      "Business data locked in systems with no mobile access",
      "Separate apps for each platform that are costly to maintain",
      "No clear plan for what the first release should include",
    ],
    offerings: [
      {
        title: "Android applications",
        description: "Apps for Android devices, designed around the screens and tasks your users need.",
      },
      {
        title: "Cross-platform applications",
        description: "Apps that reach more than one platform from a shared codebase, where that suits the project.",
      },
      {
        title: "Mobile dashboards",
        description: "Compact views of your key information, so people can check and act from a phone.",
      },
      {
        title: "API integrations",
        description: "Connections to your backend or third-party services, so the app works with the data you already have.",
      },
    ],
    approach: [
      "We learn who the app is for, what they need to do and what the first release must cover.",
      "We agree the features, the platforms, the integrations and the order of delivery.",
      "We design the screens and flows so common tasks take as few steps as possible.",
      "We build, connect the APIs, test on real devices and refine with your feedback.",
      "We prepare the release and provide the support that was agreed for your project.",
    ],
    technologies: [],
    faqs: [
      {
        question: "What types of projects do you take on?",
        answer:
          "Android applications, cross-platform applications, mobile dashboards and apps that connect to existing systems through APIs.",
      },
      TIMELINE_FAQ,
      {
        question: "Do you work with existing codebases?",
        answer:
          "Yes, where it makes sense. We review the current app first, then agree with you whether to extend it, improve parts of it or rebuild.",
      },
      {
        question: "Can you integrate with third-party services?",
        answer:
          "Yes. An app can connect to your own backend or to third-party services that offer an API. We confirm the details during planning.",
      },
      START_FAQ,
      SUPPORT_FAQ,
    ],
    status: "active",
  },
  {
    slug: "ai-solutions",
    title: "AI-Powered Solutions",
    shortDescription:
      "Developing intelligent software solutions using artificial intelligence and automation technologies.",
    valueStatement: "Practical AI features and automation, added where they genuinely help.",
    icon: "ai",
    intro: [
      "We develop software that uses artificial intelligence and automation: adding AI to a product you already have, building intelligent applications, designing AI agent systems and automating repetitive workflows.",
      "We start from the task you want to improve, and we are upfront about what AI can and cannot do reliably for it.",
    ],
    features: ["AI integrations", "Intelligent applications", "AI agent systems", "Workflow automation"],
    problems: [
      "Repetitive tasks that take up skilled people’s time",
      "Information scattered across tools and documents",
      "Interest in AI, but no clear first use case",
      "Prototypes that do not hold up in real use",
      "Processes that need consistent, reviewable steps",
      "Existing software that could be smarter but is hard to extend",
    ],
    offerings: [
      {
        title: "AI integrations",
        description: "Add AI capabilities to a product or workflow you already use.",
      },
      {
        title: "Intelligent applications",
        description: "Applications where AI is central to how the product works.",
      },
      {
        title: "AI agent systems",
        description: "Systems in which agents work through multi-step tasks, with checks and human review where it matters.",
      },
      {
        title: "Workflow automation",
        description: "Automating repetitive steps between tools, so people can spend their time on decisions.",
      },
    ],
    approach: [
      "We learn which task you want to improve and what a good result looks like.",
      "We agree whether AI is the right tool, which services to use and how your data is handled.",
      "We design how people interact with the system and where they review its work.",
      "We build, test against realistic cases and refine until the behavior is dependable.",
      "We deploy the solution and provide the support that was agreed for your project.",
    ],
    technologies: [],
    faqs: [
      {
        question: "What types of projects do you take on?",
        answer:
          "AI integrations, intelligent applications, AI agent systems and workflow automation. We will tell you honestly if a simpler solution would serve you better.",
      },
      TIMELINE_FAQ,
      {
        question: "Do you work with existing codebases?",
        answer:
          "Yes, where it makes sense. We review the current system first, then agree with you how AI features can be added to it.",
      },
      {
        question: "Can you integrate with third-party services?",
        answer:
          "Yes. AI services and other tools that offer an API can be connected. We agree which services are used, and how your data is handled by each of them, before building.",
      },
      START_FAQ,
      SUPPORT_FAQ,
    ],
    status: "active",
  },
  {
    slug: "custom-software",
    title: "Custom Software Development",
    shortDescription: "Turning specific business requirements into practical, scalable software solutions.",
    valueStatement: "Software shaped around your requirements, from internal tools to desktop applications.",
    icon: "software",
    intro: [
      "We turn specific business requirements into practical software: business applications, desktop applications, management systems and digital tools that fit the way your team works.",
      "We solve the real problem first, then build something that can keep up as your needs change.",
    ],
    features: ["Business software", "Desktop applications", "Custom management systems", "Digital tools"],
    problems: [
      "Spreadsheets and manual processes that no longer keep up",
      "Off-the-shelf tools that almost, but not quite, fit",
      "Systems that cannot scale with business growth",
      "Disconnected tools and missing integrations",
      "Desktop software that needs replacing or extending",
      "Requirements that are clear to you but not yet written down",
    ],
    offerings: [
      {
        title: "Business software",
        description: "Applications built around your processes, rules and reporting needs.",
      },
      {
        title: "Desktop applications",
        description: "Software that runs on a computer, for work that needs more than a browser tab.",
      },
      {
        title: "Custom management systems",
        description: "Systems to track and manage records, orders, inventory, clients or tasks.",
      },
      {
        title: "Digital tools",
        description: "Focused utilities that do one job well and save your team repeated effort.",
      },
    ],
    approach: [
      "We learn how the work is done today and where it hurts.",
      "We turn the requirements into a clear scope, a technology choice and a plan.",
      "We design the interface around the people who will use the software every day.",
      "We build in stages, test with your real cases and refine with your feedback.",
      "We deploy the software and provide the support that was agreed for your project.",
    ],
    technologies: [],
    faqs: [
      {
        question: "What types of projects do you take on?",
        answer:
          "Business software, desktop applications, custom management systems and focused digital tools. If you are unsure what category your idea falls into, describe the problem and we will help shape it.",
      },
      TIMELINE_FAQ,
      {
        question: "Do you work with existing codebases?",
        answer:
          "Yes, where it makes sense. We review what exists first, then agree with you whether to extend it, improve parts of it or rebuild.",
      },
      {
        question: "Can you integrate with third-party services?",
        answer:
          "Yes. Systems and services that offer an API or a data export can usually be connected. We confirm what is possible during planning.",
      },
      START_FAQ,
      SUPPORT_FAQ,
    ],
    status: "active",
  },
];

/** Services that are published. A service marked `hidden` disappears from every page, link, form option and the sitemap. */
export function getVisibleServices(): Service[] {
  return services.filter((service) => service.status === "active");
}

export function getService(slug: string): Service | undefined {
  return getVisibleServices().find((service) => service.slug === slug);
}

/** Slugs accepted by the contact form, on the client and on the server. */
export function getServiceSlugs(): string[] {
  return getVisibleServices().map((service) => service.slug);
}
