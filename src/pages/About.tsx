import CTASection from "../components/sections/CTASection";
import AppLink from "../components/ui/AppLink";
import Icon from "../components/ui/Icon";
import PageHero from "../components/ui/PageHero";
import SectionHeading from "../components/ui/SectionHeading";
import { developer } from "../config/company";
import { aboutContent, homeContent } from "../config/content";
import { getService } from "../config/services";

export default function About() {
  const { hero, who, mission, vision, philosophy, whatWeDo, developer: dev } = aboutContent;
  const profileLinks = [
    { label: "GitHub", href: developer.github },
    { label: "LinkedIn", href: developer.linkedin },
  ].filter((link) => link.href);

  return (
    <>
      <PageHero eyebrow={hero.eyebrow} heading={hero.heading} text={hero.text} />

      <section aria-label={who.eyebrow} className="section pt-4 lg:pt-8">
        <div className="container-page grid gap-8 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-12">
          <p className="eyebrow self-start lg:pt-3">{who.eyebrow}</p>
          <p className="max-w-3xl font-heading text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">{who.body}</p>
        </div>
      </section>

      <section aria-label="Mission and vision" className="section-alt py-[clamp(3.5rem,7vw,6rem)]">
        <div className="container-page grid gap-12 md:grid-cols-2 md:gap-0">
          {[mission, vision].map((item, index) => (
            <div key={item.title} className={index === 0 ? "md:pr-14" : "md:border-l md:border-white/10 md:pl-14"}>
              <h2 className="h-card text-gold-light">{item.title}</h2>
              <p className="mt-4 max-w-md font-heading text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="philosophy-label" className="section">
        <div className="container-page">
          <p id="philosophy-label" className="eyebrow">
            {philosophy.eyebrow}
          </p>
          <p className="h-section mt-6 max-w-4xl">{philosophy.text}</p>
        </div>
      </section>

      <section aria-labelledby="what-we-do-heading" className="section section-alt">
        <div className="container-page">
          <SectionHeading id="what-we-do-heading" eyebrow={whatWeDo.eyebrow} heading={whatWeDo.heading} />
          <ul className="divide-y divide-white/10 border-y border-white/10">
            {whatWeDo.items.map((item) => {
              const service = item.service ? getService(item.service) : undefined;
              return (
                <li
                  key={item.title}
                  className="grid items-start gap-3 py-7 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)_auto] md:gap-10"
                >
                  <h3 className="h-card">{item.title}</h3>
                  <p className="copy">{item.text}</p>
                  {service ? (
                    <AppLink
                      href={`/services/${service.slug}`}
                      aria-label={`View details: ${service.title}`}
                      className="link-line inline-flex items-center gap-1.5 self-start text-sm font-semibold text-gold-light md:pt-1"
                    >
                      View Details
                      <Icon name="chevron" className="size-4" />
                    </AppLink>
                  ) : (
                    <span aria-hidden="true" />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="developer-heading" className="section">
        <div className="container-page">
          <SectionHeading id="developer-heading" eyebrow={dev.eyebrow} heading={dev.heading} />
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-20">
            <div>
              <p className="copy text-[1.0625rem]">{dev.body}</p>
              <p className="mt-8 font-heading text-lg font-semibold tracking-tight">{developer.name}</p>
              <p className="text-muted">{developer.role}</p>
              {profileLinks.length > 0 ? (
                <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                  {profileLinks.map((link) => (
                    <li key={link.label}>
                      <AppLink
                        href={link.href}
                        aria-label={`${developer.name} on ${link.label} (opens in a new tab)`}
                        className="link-line inline-flex items-center gap-1.5 text-sm font-semibold text-gold-light"
                      >
                        {link.label}
                        <Icon name="external" className="size-4" />
                      </AppLink>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div>
              <h3 className="h-card">Focus areas</h3>
              <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
                {dev.interests.map((interest) => (
                  <li key={interest} className="py-3.5 text-muted">
                    {interest}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="border-t border-white/10">
        <CTASection
          heading={homeContent.cta.heading}
          text={homeContent.cta.text}
          primary={homeContent.cta.primary}
          secondary={homeContent.cta.secondary}
        />
      </div>
    </>
  );
}
