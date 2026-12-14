import { domAnimation, LazyMotion, m, useReducedMotion } from "motion/react";
import { company, developer } from "../../config/company.ts";
import { footerContent, footerGroups, legalLinks } from "../../config/footer.ts";
import { enabledLinks, formatCopyrightYears, resolveSocialLinks, visibleGroups } from "../../lib/footer-utils.ts";
import type { NewsletterHandler } from "../../lib/subscribe.ts";
import ClickSpark from "../reactbits/ClickSpark";
import FooterForm from "./FooterForm";
import FooterLinks from "./FooterLinks";
import { DefaultLink, type FooterLinkComponent } from "./shared";
import SocialLinks from "./SocialLinks";
import VexoraScene from "./VexoraScene";
import "./footer.css";

export interface FooterProps {
  /** Router-aware anchor (Next.js Link, or a small React Router adapter). Defaults to a plain <a>. */
  readonly LinkComponent?: FooterLinkComponent;
  /** Newsletter submit handler. When omitted, the email field opens the inquiry form instead. */
  readonly onSubscribe?: NewsletterHandler;
  /** Receives a valid address from the "Start a Project" field. Defaults to a full page load of the inquiry page with ?email=. */
  readonly onStartProject?: (email: string) => void;
}

const GROUPS = visibleGroups(footerGroups);
const LEGAL_LINKS = enabledLinks(legalLinks);
const SOCIAL_LINKS = resolveSocialLinks(company, developer);
const [BRAND_LEAD = company.name, ...BRAND_REST] = company.name.split(" ");

function openInquiryPage(email: string) {
  window.location.assign(`${footerContent.cta.href}?email=${encodeURIComponent(email)}`);
}

// Site footer on warm paper: logo and name, tagline, three link columns, a "Start a Project" email field, social icons,
// the animated illustration and the legal bar. Content comes from configuration, so empty settings hide themselves.
// The one entrance animation (fade and rise on first view) is skipped for reduced motion. From 1200px the layout is a
// proportional copy of the design reference; below that it stacks, with the illustration in the flow above the legal bar.
export default function Footer({ LinkComponent = DefaultLink, onSubscribe, onStartProject = openInquiryPage }: FooterProps) {
  const reduceMotion = useReducedMotion();
  const copyrightYears = formatCopyrightYears(footerContent.copyrightStartYear);

  return (
    <LazyMotion features={domAnimation} strict>
      <m.footer
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="vx-footer"
      >
        <div aria-hidden="true" className="vx-bg" />

        <div className="vx-inner">
          <div className="vx-top">
            <div>
              <LinkComponent href="/" className="vx-lockup">
                <img src="/brand/vexora-logo-256.webp" alt="" width={56} height={56} className="vx-tile" />
                <span className="vx-wordmark">
                  <span>{BRAND_LEAD}</span>{" "}
                  {BRAND_REST.length > 0 && <span>{BRAND_REST.join(" ")}</span>}
                </span>
              </LinkComponent>
              <p className="vx-tagline">{company.tagline}</p>
            </div>

            <nav aria-label="Footer" className="vx-links">
              {GROUPS.map((group) => (
                <FooterLinks key={group.title} title={group.title} links={group.links} LinkComponent={LinkComponent} />
              ))}
            </nav>

            <div className="vx-cta">
              {onSubscribe ? (
                <FooterForm
                  mode="newsletter"
                  copy={footerContent.newsletter}
                  onSubmit={onSubscribe}
                  privacyHref={footerContent.privacyHref}
                  LinkComponent={LinkComponent}
                />
              ) : (
                <FooterForm mode="inquiry" copy={footerContent.cta} onSubmit={(email) => onStartProject(email)} />
              )}
              <SocialLinks links={SOCIAL_LINKS} />
            </div>
          </div>

          <div className="vx-scene">
            <ClickSpark
              sparkColor={["#e5ae2a", "#5b78ad"]}
              sparkSize={11}
              sparkRadius={30}
              sparkCount={8}
              duration={650}
              disabled={Boolean(reduceMotion)}
            >
              <VexoraScene />
            </ClickSpark>
          </div>

          <div className="vx-bottom">
            <p className="vx-copyright">
              © {copyrightYears} {company.name}. All Rights Reserved.
            </p>
            <nav aria-label="Legal">
              <ul role="list" className="vx-legal">
                {LEGAL_LINKS.map((link) => (
                  <li key={link.href}>
                    <LinkComponent href={link.href} className="vx-link">
                      {link.label}
                    </LinkComponent>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </m.footer>
    </LazyMotion>
  );
}
