// Legal pages: Privacy Policy, Terms & Conditions, Disclaimer and Cookie Policy.
//
// These describe what this website actually does today (see the notes beside each claim), so they stay short and specific:
//   - the only data collected is what a visitor types into the inquiry form, stored in the site's own database;
//   - no cookies, local storage, analytics, advertising, accounts, or third-party scripts, fonts or embeds;
//   - the server briefly remembers an address in memory to rate-limit the form, and writes it nowhere;
//   - an optional email notification goes out either from the server through Resend, or from the visitor's browser through Web3Forms
//     (the two are never both on, so each page names only the one in use).
// If you change any of that (add analytics, accounts, a CRM, a newsletter service, cookies), update these pages in the same change.
//
// They also state no certification, no compliance status and no retention period that nobody has verified.
//
// This is a good-faith starting point written for this site, not legal advice. Have a qualified professional review it before
// you rely on it, especially "Governing law", "Data retention" and "User rights" for the places your visitors are in.
//
// Keep this file free of `import.meta` and DOM types: the Node server reads it for the sitemap and page titles.
import { company } from "./company.ts";

export type LegalSlug = "privacy-policy" | "terms-and-conditions" | "disclaimer" | "cookie-policy";

export interface LegalSection {
  readonly id: string;
  readonly heading: string;
  readonly paragraphs: readonly string[];
  /** A bulleted list shown after the paragraphs. */
  readonly items?: readonly string[];
  /** Paragraphs shown after the list. */
  readonly closing?: readonly string[];
}

export interface LegalPage {
  readonly slug: LegalSlug;
  readonly title: string;
  readonly navLabel: string;
  readonly metaTitle: string;
  readonly metaDescription: string;
  readonly summary: string;
  readonly sections: readonly LegalSection[];
}

export interface LegalSettings {
  /** ISO date (YYYY-MM-DD) shown as "Last updated". Change it whenever the wording changes. */
  readonly lastUpdated: string;
  /** The registered business name, if it differs from the brand name. Leave empty to use the brand name alone. */
  readonly entityName: string;
  /** Where the terms are governed, e.g. "India". Leave empty until the owner has chosen; the page then says so generally. */
  readonly governingLaw: string;
}

export const legalSettings: LegalSettings = {
  lastUpdated: "2026-12-12",
  entityName: "",
  governingLaw: "",
};

export interface LegalOptions {
  /**
   * True when the footer shows a newsletter sign-up (VITE_NEWSLETTER_ENDPOINT is set). Without one, the footer email box only
   * carries the typed address to the contact form, and the privacy policy says exactly that.
   */
  readonly newsletter?: boolean;
  /**
   * True when the contact form also asks Web3Forms to email each saved inquiry (VITE_WEB3FORMS_ACCESS_KEY is set). The browser sends
   * that request, so the privacy and cookie pages must name Web3Forms. Without it they describe the optional server-side email instead.
   */
  readonly web3forms?: boolean;
}

const brand = company.name;

function idFor(heading: string): string {
  return heading
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function section(heading: string, paragraphs: readonly string[], extra: { items?: readonly string[]; closing?: readonly string[] } = {}): LegalSection {
  return { id: idFor(heading), heading, paragraphs, ...extra };
}

/** "Vexora Technology", or "Vexora Technology (operated by …)" when a registered name has been configured. */
function operatorName(): string {
  const entity = legalSettings.entityName.trim();
  return entity ? `${brand} (operated by ${entity})` : brand;
}

/** The last section of every page. It uses the configured email address when there is one and never invents one. */
function contactSection(): LegalSection {
  const email = company.email.trim();
  return section("Contact information", [
    email
      ? `If you have a question about this page, email us at [${email}](mailto:${email}) or use the [contact form](/contact).`
      : "If you have a question about this page, use the [contact form](/contact). We reply using the contact details you give us.",
  ]);
}

const CHANGES_TO_POLICY = (what: string): LegalSection =>
  section("Changes to the policy", [
    `We will update this page if ${what}, and we will change the “Last updated” date when we do. Please check back from time to time.`,
  ]);

// ---------------------------------------------------------------------------------------------------------------------------
// Privacy Policy
// ---------------------------------------------------------------------------------------------------------------------------

function privacyPolicy({ newsletter = false, web3forms = false }: LegalOptions): LegalPage {
  const footerEmail = newsletter
    ? "If you use the email sign-up in the page footer, we receive the address you enter and nothing else."
    : "The email box in the page footer does not send anything by itself. It carries the address you typed over to the contact form so you do not have to type it again, and nothing is stored or sent until you submit that form.";

  const sharing = [
    "Hosting: the website and the database that holds inquiries run on a server supplied by our hosting provider.",
    web3forms
      ? "Email delivery: after the website has saved your inquiry, your browser also sends it to Web3Forms (web3forms.com), a form-to-email service, which emails it to us. Web3Forms receives what you typed into the form and, as with any web request, your IP address and browser details, and it handles them under its own privacy policy."
      : "Email delivery: when notifications are switched on, each inquiry is also sent to our inbox through Resend, an email delivery service, which handles the message under its own privacy policy.",
    ...(newsletter
      ? ["Newsletter sign-up: addresses entered in the footer sign-up are passed to the email service we use to manage the newsletter."]
      : []),
  ];

  return {
    slug: "privacy-policy",
    title: "Privacy Policy",
    navLabel: "Privacy Policy",
    metaTitle: `Privacy Policy — ${brand}`,
    metaDescription: `How ${brand} handles the information you send through its website: what we collect, why, who can see it, and how to ask us about it.`,
    summary:
      "This website collects only what you type into the inquiry form. This page explains what we do with it, who can see it and how to ask us about it.",
    sections: [
      section("Introduction", [
        `This Privacy Policy explains how ${operatorName()} (“we”, “us”) handles information when you visit this website or send us an inquiry through it.`,
        "The website is a company profile. It has no accounts, no sign-in, no online shop and no advertising. The only way it collects information from you is the inquiry form, and this page describes what that involves.",
      ]),
      section("Information we collect", ["When you send an inquiry through the contact form, we receive what you type into it:"], {
        items: [
          "your full name and email address;",
          "your company name and phone number, if you choose to give them;",
          "the service you are asking about and, if you choose to give it, your estimated budget;",
          "your description of the project.",
        ],
        closing: [
          "We also record the date and time we received your inquiry. We do not store your IP address or browser details with it.",
          "To slow down spam and repeated submissions, the website’s server briefly remembers the network (IP) address behind recent inquiries. That record is held in the server’s memory only. It is never written to the database or to a file, and it is forgotten after a short time and whenever the server restarts.",
          ...(web3forms
            ? ["The same details are also passed to Web3Forms so that it can email them to us. See “Data sharing and third-party services” below."]
            : []),
          "The website sets no cookies and uses no analytics or tracking tools. Like any website, the servers and network services that deliver it can see technical details of a visit, such as your IP address and browser type, and our hosting provider may keep its own logs under its own policies. The website does not use that information to identify you and does not store it with your inquiry.",
          footerEmail,
        ],
      }),
      section("How information is used", ["We use the details in your inquiry to read it, reply to you and discuss the work you asked about. That means:"], {
        items: [
          "replying by email or phone, using the details you gave us;",
          "understanding your requirements and preparing a response or quote;",
          "keeping a record of that conversation.",
        ],
        closing: [
          "We do not use inquiry details for advertising, we do not sell them, and we will not add you to a mailing list because you sent an inquiry.",
          ...(newsletter ? ["Addresses given through the footer sign-up are used only to send the newsletter you signed up for."] : []),
        ],
      }),
      section("Legal basis or consent", [
        "You decide whether to contact us. By sending the form you ask us to respond, and you agree that we may use the details you provide for that purpose.",
        "Where the law where you live requires a legal basis for handling personal information, ours is your request and consent as described here. You can withdraw your consent at any time by asking us to delete your inquiry (see User rights).",
      ]),
      section("Data sharing and third-party services", [
        "We do not sell your information or share it for advertising. A few services help us run the website, and they handle your information only for that purpose:",
      ], {
        items: sharing,
        closing: [
          "The website loads no third-party scripts, fonts, maps, videos or trackers. Its fonts and images come from the website itself.",
          "We may disclose information if the law requires it, or to protect our rights or the safety of others. We do not otherwise share it.",
        ],
      }),
      section("Data retention", [
        "We keep an inquiry for as long as we need it to reply to you, to do any work that follows, and to keep a record of that correspondence. We have not set a fixed deletion date.",
        "If you ask us to delete your inquiry, we will, unless the law requires us to keep it. The address held in memory for spam limiting is forgotten after a short time and whenever the server restarts.",
        web3forms
          ? "Each inquiry is also emailed to us through Web3Forms, which keeps its own copy for as long as its own policy says; we do not control that period. We delete the copy in our inbox when we delete an inquiry."
          : "If email notifications are switched on, a copy of each inquiry also sits in the inbox that receives them, and we delete it there when we delete an inquiry.",
      ]),
      section("User rights", ["You can ask us at any time to:"], {
        items: ["tell you whether we hold an inquiry from you, and what it says;", "correct anything in it that is wrong;", "delete it."],
        closing: [
          "To make a request, contact us (see Contact information below) from the email address you used in the inquiry, so that we can find it. We will reply as soon as we reasonably can.",
          "Depending on where you live, the law may give you further rights, such as objecting to certain uses of your information or complaining to a data protection authority. Nothing in this policy limits them.",
        ],
      }),
      section("Security practices", ["We have kept the website simple on purpose: the less it collects, the less there is to protect. These measures are in place:"], {
        items: [
          "The contact form checks and cleans what is sent before anything is stored, and the server repeats those checks because a browser cannot be trusted to do them.",
          "Inquiries are kept in a database on the server, outside the folders that are served to visitors. Where the system allows it, the database file is restricted to the account that runs the website.",
          "The server limits how many inquiries one address can send in a short time and turns away submissions that look automated.",
          "The website tells browsers to load only its own scripts and styles and not to be shown inside other sites, and it is built to be served over an encrypted (HTTPS) connection.",
        ],
        closing: [
          "No website, network or storage system is completely secure, so we cannot guarantee absolute security. Please do not put passwords, payment card numbers or other sensitive details in the inquiry form.",
        ],
      }),
      section("Children’s privacy", [
        "This website is for businesses and adults. It is not directed at children and we do not knowingly collect information from them. If you believe a child has sent us an inquiry, contact us and we will delete it.",
      ]),
      CHANGES_TO_POLICY("the website starts to collect or share information in a new way"),
      contactSection(),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------------------
// Terms & Conditions
// ---------------------------------------------------------------------------------------------------------------------------

function termsAndConditions(): LegalPage {
  const law = legalSettings.governingLaw.trim();

  return {
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    navLabel: "Terms & Conditions",
    metaTitle: `Terms & Conditions — ${brand}`,
    metaDescription: `The terms for using the ${brand} website, including acceptable use, intellectual property, third-party links and limits on liability.`,
    summary: "The rules for using this website. They cover the website only; any project we do for you is agreed separately, in writing.",
    sections: [
      section("Acceptance of terms", [
        "By using this website you agree to these terms. If you do not agree with them, please do not use the website.",
        "These terms cover your use of the website only. Any work we do for you is covered by a separate written agreement or quote that we agree with you.",
      ]),
      section("Use of the website", ["You may browse the website and send us an inquiry for lawful, genuine purposes. You must not:"], {
        items: [
          "break the law or anyone’s rights when you use the website;",
          "try to reach the website’s server, database or other people’s information without permission;",
          "send spam, automated or deliberately misleading inquiries, or try to get around the limits on the contact form;",
          "interfere with how the website works, for example by sending excessive requests or malicious code.",
        ],
      }),
      section("Intellectual property", [
        `The text, design, graphics, logos and original code on this website belong to ${brand} or its licensors. Some parts of the website are built with open-source components, which stay under their own licences.`,
        "You may view and print pages for your own use, for example to consider working with us. You may not copy, republish, sell or build on the content without our written permission.",
        `The ${brand} name and logo identify our business. Please do not use them in a way that suggests we have endorsed you, or are connected with you, without our written permission.`,
        "You keep ownership of what you send us in an inquiry. By sending it, you allow us to use it to respond to you.",
      ]),
      section("User responsibilities", [
        "You are responsible for making sure the details you give us are accurate and that you have the right to share them.",
        "Please do not put passwords, payment card numbers, government ID numbers or similar sensitive details in the inquiry form. If we need anything like that for a project, we will agree a safer way to share it.",
        "You are responsible for your own device, browser and internet connection.",
      ]),
      section("Service descriptions and limitations", [
        "The Services and Products pages describe the kinds of work we do and the products we build. They are general descriptions, not an offer, a quote, or a promise about availability, price, timeline or results.",
        "Scope, price, timeline and deliverables for any project are agreed in writing before work starts. Sending an inquiry does not create a contract or oblige either of us to anything, and we may decline an inquiry.",
        "Products are at different stages. The status shown on each product page says whether it is available, in development or coming soon, and descriptions may change as a product develops.",
      ]),
      section("Third-party links", [
        "The website may link to other websites, such as social media or code-hosting profiles. We do not control those sites and are not responsible for their content or for how they handle your information. A link is not an endorsement.",
      ]),
      section("Limitation of liability", [
        "The website is provided “as is” and “as available”. We do not promise that it will always be available, secure or free of errors.",
        `To the extent the law allows, ${brand} is not liable for any loss or damage, including indirect or consequential loss, that arises from using the website, being unable to use it, or relying on its content.`,
        "Nothing in these terms limits any liability that cannot be limited by law.",
      ]),
      section("Termination", [
        "We may restrict or block access to the website, or decline an inquiry, if someone breaks these terms or misuses the website. You can stop using the website at any time.",
        "Terms that by their nature should continue after your use ends, such as those on intellectual property, limitation of liability and governing law, do so.",
      ]),
      section("Governing law", [
        law
          ? `These terms are governed by the laws of ${law}.`
          : "These terms are governed by the laws that apply to our business where we operate.",
        "A written agreement for a specific project may name a different jurisdiction. If it does, that agreement decides for that project.",
      ]),
      section("Changes to terms", [
        "We may change these terms from time to time. The current version is always on this page, with its “Last updated” date. If you keep using the website after a change, you accept the updated terms.",
      ]),
      contactSection(),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------------------
// Disclaimer
// ---------------------------------------------------------------------------------------------------------------------------

function disclaimer(): LegalPage {
  return {
    slug: "disclaimer",
    title: "Disclaimer",
    navLabel: "Disclaimer",
    metaTitle: `Disclaimer — ${brand}`,
    metaDescription: `What the information on the ${brand} website can and cannot be relied on for, including links to other sites and limits on liability.`,
    summary: "What the information on this website can and cannot be relied on for.",
    sections: [
      section("General information disclaimer", [
        `The information on this website is for general information only. It describes ${brand}, its services, its products and its projects in general terms. It is not an offer, a quote, a contract or a guarantee of any result.`,
      ]),
      section("No professional advice", [
        "Nothing on this website is legal, financial, tax, security or other professional advice. If you need advice of that kind, please ask a qualified professional. Descriptions of technologies and ways of working are general and may not suit your situation.",
      ]),
      section("External links", [
        "Links to other websites are there for convenience. We do not control or review those sites and are not responsible for their content, accuracy, availability or privacy practices. A link does not mean we endorse the site or its owner.",
      ]),
      section("Accuracy of information", [
        "We try to keep this website accurate and up to date, but we cannot promise that it is always complete, current or free of errors.",
        "Descriptions of products and projects are summaries. They can leave out detail, and features, availability and results may differ from what is described. A product page shows its current status; use that as your guide to whether the product is available.",
      ]),
      section("Forward-looking statements", [
        "Some pages describe products that are still in development, or things we plan to build. Plans are intentions, not promises: features, timing and availability may change or may not happen, so please do not rely on them when making decisions.",
      ]),
      section("Limitation of liability", [
        "To the extent the law allows, we are not responsible for any loss or damage that results from relying on the information on this website, from the website being unavailable, or from errors in it. The [Terms & Conditions](/terms-and-conditions) set out the full limitation of liability.",
      ]),
      contactSection(),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------------------
// Cookie Policy
// ---------------------------------------------------------------------------------------------------------------------------

function cookiePolicy({ web3forms = false }: LegalOptions): LegalPage {
  return {
    slug: "cookie-policy",
    title: "Cookie Policy",
    navLabel: "Cookie Policy",
    metaTitle: `Cookie Policy — ${brand}`,
    metaDescription: `${brand}’s Cookie Policy: what cookies are, which types this website uses (none at present), and how to manage cookies in your browser.`,
    summary: "This website sets no cookies. This page explains what that means and what to check if that ever changes.",
    sections: [
      section("What cookies are", [
        "Cookies are small text files that a website asks your browser to store. Websites use them to remember things about a visit, such as a sign-in, a preference or which pages were viewed. Similar technologies, such as local storage, do the same job.",
      ]),
      section("Types of cookies used", [
        "This website does not set any cookies, its own or anyone else’s, and does not use local storage or similar technologies. Because there is nothing to choose between, there is no cookie banner or settings panel.",
      ], {
        items: ["Essential cookies: none.", "Analytics cookies: none.", "Preference cookies: none.", "Third-party cookies: none."],
      }),
      section("Essential cookies", [
        "Essential cookies are the ones a website needs in order to work, for example to keep you signed in or to remember what is in a basket. This website has no sign-in, accounts or basket, and its contact form works without cookies, so it sets none.",
      ]),
      section("Analytics cookies", [
        "We do not use analytics cookies or analytics services such as page-view counters, session recordings or heat maps, so we do not measure which pages you visit. If that changes, we will update this page first and, where the law requires it, ask for your consent before setting any analytics cookies.",
      ]),
      section("Preference cookies", [
        "The website does not remember your preferences in cookies or local storage. It does follow your device’s reduced-motion setting, which your browser tells the page each time it loads; nothing is stored.",
      ]),
      section("Managing cookies", [
        "Because the website sets no cookies, there is nothing to manage here. To control cookies from other websites, use your browser’s settings: look for “Privacy”, “Cookies” or “Site data” in its settings or help pages, where you can block or delete them.",
      ]),
      section("Third-party cookies", [
        "No third party sets cookies through this website. It loads no advertising, social media widgets, embedded videos, maps or analytics services, and its fonts and images are served from the website itself. Links to other websites, such as social media profiles, lead away from this site, and those sites have their own cookie policies.",
        ...(web3forms
          ? ["When you send an inquiry, your browser also contacts Web3Forms to have it emailed to us. That request is sent without cookies, and the browser is told not to keep any that come back."]
          : []),
      ]),
      CHANGES_TO_POLICY("the website starts to use cookies or similar technologies"),
      contactSection(),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------------------------------------------------------

const cache = new Map<string, readonly LegalPage[]>();

/** All four pages. The text depends on the newsletter and Web3Forms settings, so each variant is built once and reused. */
export function getLegalPages(options: LegalOptions = {}): LegalPage[] {
  const variant = { newsletter: options.newsletter === true, web3forms: options.web3forms === true };
  const key = `${variant.newsletter}/${variant.web3forms}`;
  let pages = cache.get(key);
  if (!pages) {
    pages = [privacyPolicy(variant), termsAndConditions(), disclaimer(), cookiePolicy(variant)];
    cache.set(key, pages);
  }
  return [...pages];
}

export function getLegalPage(slug: string, options: LegalOptions = {}): LegalPage | undefined {
  return getLegalPages(options).find((page) => page.slug === slug);
}
