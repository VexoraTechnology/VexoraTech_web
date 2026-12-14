// Page copy for the Vexora Technology website, kept in one place so wording changes never touch a component.
// Everything here is the approved copy. Do not add statistics, client names, awards, testimonials or claims that cannot be verified.

export const homeContent = {
  hero: {
    eyebrow: "Software Development & Technology Solutions",
    heading: ["Building Technology.", "Creating Possibilities."],
    text: "We transform ideas into innovative digital products, intelligent software, and powerful technology solutions that help businesses move forward.",
    primary: { label: "Explore Our Services", href: "/services" },
    secondary: { label: "View Our Products", href: "/products" },
    trust: ["Websites", "Mobile Apps", "AI Solutions", "Custom Software"],
  },
  intro: {
    eyebrow: "Who We Are",
    heading: "Technology That Turns Ideas Into Reality.",
    body: "Vexora Technology is a technology-driven software development company focused on building innovative digital products and practical software solutions. We combine creativity, engineering, and modern technologies to create meaningful digital experiences.",
    supporting: "From early ideas to finished products, we focus on clarity, usability, and long-term reliability.",
    link: { label: "Learn More About Us", href: "/about" },
  },
  services: {
    eyebrow: "What We Do",
    heading: "Software Solutions Built Around Real Needs.",
    text: "We design and develop digital products that solve practical problems, support business goals, and deliver a dependable user experience.",
  },
  products: {
    eyebrow: "Our Products",
    heading: "Technology Products Built Under Vexora.",
    text: "Alongside client work, we develop our own software products focused on productivity, research, and everyday digital tasks.",
  },
  why: {
    eyebrow: "Our Approach",
    heading: "Why Work With Us?",
    text: "We combine thoughtful design, modern engineering, and practical problem-solving to build software that is useful, maintainable, and built around the people who use it.",
  },
  process: {
    eyebrow: "How We Work",
    heading: "A Clear Process From Idea to Delivery.",
    text: "Every project follows a structured path designed to reduce uncertainty and keep development focused on the outcome.",
  },
  cta: {
    heading: "Have an Idea? Let’s Build Something Great.",
    text: "Whether you need a website, mobile application, AI solution, or custom software, let’s discuss how we can bring your idea to life.",
    primary: { label: "Start a Project", href: "/contact" },
    secondary: { label: "Contact Us", href: "/contact" },
  },
} as const;

/** The six approved principles. The one-line explanations are plain descriptions of how we work, with no claims or figures. */
export const principles = [
  { title: "Innovation-focused development", text: "We look for better ways to solve a problem, not only familiar ones." },
  { title: "User-centered design", text: "Interfaces are shaped around the people who will use them every day." },
  { title: "Modern technologies", text: "We choose current tools that suit the project and stay maintainable." },
  { title: "Practical problem-solving", text: "We start from the problem you have and keep the solution proportionate to it." },
  { title: "Custom solutions", text: "Software built around your requirements rather than a generic template." },
  { title: "Continuous improvement", text: "Releases are refined through testing and real feedback." },
] as const;

/** The five-step process. It is a real sequence, so the numbers carry meaning. */
export const processSteps = [
  { title: "Discover", text: "Understand the client’s idea and requirements." },
  { title: "Plan", text: "Define features, technology, scope, and development strategy." },
  { title: "Design", text: "Create the user experience and interface." },
  { title: "Develop", text: "Build, integrate, test, and refine the solution." },
  { title: "Deliver", text: "Deploy the product and provide agreed support." },
] as const;

export const servicesPageContent = {
  eyebrow: "Our Services",
  heading: "Software Built Around Your Requirements.",
  text: "Four ways we work with businesses, from a first website to custom systems and AI-powered tools. Each page explains what we do, how we work and how to start.",
} as const;

export const productsPageContent = {
  eyebrow: "Our Products",
  heading: "Technology Products Built Under Vexora.",
  text: "Alongside client work, we develop our own software products focused on productivity, research, and everyday digital tasks.",
  empty: "No products are available yet.",
} as const;

export const aboutContent = {
  hero: {
    eyebrow: "About Vexora Technology",
    heading: "Building Meaningful Technology With Purpose.",
    text: "We are a software development company focused on turning clear ideas into practical digital products and reliable technology solutions.",
  },
  who: {
    eyebrow: "Who We Are",
    body: "Vexora Technology is a technology-driven software development company focused on creating innovative digital products and smart software solutions. We aim to transform ideas into practical, reliable, and user-friendly digital experiences.",
  },
  mission: {
    title: "Our Mission",
    text: "To transform ideas into useful technology solutions that make businesses smarter and people’s lives easier.",
  },
  vision: {
    title: "Our Vision",
    text: "To build meaningful digital products, deliver impactful technological experiences, and grow into a trusted name in software innovation.",
  },
  philosophy: {
    eyebrow: "Our Philosophy",
    text: "We believe every great product starts with an idea, grows through innovation, and succeeds through dedication.",
  },
  whatWeDo: {
    eyebrow: "What We Do",
    heading: "Five areas we focus on.",
    items: [
      { title: "Web Development", text: "Websites and web applications shaped around how a business works.", service: "web-development" },
      { title: "Mobile Application Development", text: "Mobile apps with clear interfaces and dependable behavior.", service: "mobile-app-development" },
      { title: "AI-Powered Solutions", text: "Intelligent software and automation, added where it genuinely helps.", service: "ai-solutions" },
      { title: "Custom Software Development", text: "Software built from specific business requirements.", service: "custom-software" },
      { title: "Digital Product Development", text: "Taking an idea from first concept to a finished, usable product.", service: "" },
    ],
  },
  developer: {
    eyebrow: "Behind Vexora",
    heading: "Meet the Developer Behind Vexora Technology.",
    body: "Vexora Technology is led by Jaykishan Das, a software developer focused on full-stack development, AI-powered applications, desktop software, and modern digital products.",
    interests: ["Full-Stack Development", "AI-Powered Applications", "Desktop Software", "Modern Digital Products"],
  },
} as const;

export const projectsPageContent = {
  eyebrow: "Our Work",
  heading: "Projects Built With Purpose and Precision.",
  text: "A selection of digital products and software systems developed under Vexora Technology. Only projects approved for public display appear here.",
  filterAll: "All Projects",
  emptyHeading: "No Projects Found in This Category.",
  emptyText: "Try another category or view all projects to explore the full portfolio.",
  emptyAction: "View All Projects",
} as const;

export const contactPageContent = {
  hero: {
    eyebrow: "Start a Conversation",
    heading: "Let’s Discuss Your Next Project.",
    text: "Have an idea or business requirement? Tell us about your project and let’s explore how Vexora Technology can help.",
  },
  fields: {
    fullName: { label: "Full Name", helper: "Tell us who we’re speaking with." },
    email: { label: "Email Address", helper: "We’ll use this to reply to your inquiry." },
    companyName: { label: "Company Name", helper: "Optional." },
    phone: { label: "Phone Number", helper: "Optional." },
    serviceRequired: { label: "Service Required", helper: "Select the service that best matches your project." },
    estimatedBudget: { label: "Estimated Budget", helper: "Optional. Share a range if you have one in mind." },
    projectDescription: { label: "Project Description", helper: "Describe your idea, requirements, and expected outcome." },
  },
  button: { idle: "Send Inquiry", loading: "Sending Inquiry…", success: "Inquiry Sent", error: "Try Again" },
  success: {
    heading: "Thank You for Reaching Out.",
    text: "Your inquiry has been received. We’ll review your message and respond using the contact details you provided.",
  },
  error: {
    heading: "Something Went Wrong.",
    text: "Your inquiry could not be sent. Please check your details and try again.",
  },
  next: {
    heading: "What happens next",
    steps: [
      "We read your inquiry and the details you share.",
      "We reply using the contact details you provide.",
      "If it looks like a good fit, we agree the scope, approach and timeline with you in writing before any work begins.",
    ],
  },
} as const;

export const notFoundContent = {
  heading: "This Page Could Not Be Found.",
  text: "The page you’re looking for may have moved, been removed, or never existed.",
  primary: { label: "Return Home", href: "/" },
  secondary: { label: "Explore Our Services", href: "/services" },
} as const;

export const globalLabels = {
  letsTalk: "Let’s Talk",
  viewDetails: "View Details",
  viewProduct: "View Product",
  requestQuote: "Request a Quote",
  backToProducts: "Back to Products",
  backToServices: "Back to Services",
  viewOurWork: "View Our Work",
} as const;
