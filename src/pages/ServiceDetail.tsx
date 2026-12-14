import { useParams } from "react-router";
import ContactForm from "../components/forms/ContactForm";
import ProcessTimeline from "../components/sections/ProcessTimeline";
import AppLink from "../components/ui/AppLink";
import { ButtonLink } from "../components/ui/Button";
import FAQAccordion from "../components/ui/FAQAccordion";
import Icon from "../components/ui/Icon";
import PageHero from "../components/ui/PageHero";
import SectionHeading from "../components/ui/SectionHeading";
import { globalLabels, processSteps, servicesPageContent } from "../config/content";
import { getService, getVisibleServices } from "../config/services";
import NotFound from "./NotFound";

export default function ServiceDetail() {
  const { slug = "" } = useParams();
  const service = getService(slug);
  if (!service) return <NotFound />;

  const others = getVisibleServices().filter((candidate) => candidate.slug !== service.slug);
  // The five steps are shared across services; each service supplies its own sentence for every step.
  const steps = processSteps.map((entry, index) => ({ title: entry.title, text: service.approach[index] ?? entry.text }));
  const [lead, ...rest] = service.intro;

  return (
    <>
      <PageHero
        eyebrow={servicesPageContent.eyebrow}
        heading={service.title}
        text={service.valueStatement}
        crumbs={[{ label: "Home", href: "/" }, { label: "Services", href: "/services" }, { label: service.title }]}
      >
        <ButtonLink href="#quote">{globalLabels.requestQuote}</ButtonLink>
        <ButtonLink href="/services" variant="secondary">
          {globalLabels.backToServices}
        </ButtonLink>
      </PageHero>

      <section aria-labelledby="overview-heading" className="pb-[clamp(4.5rem,9vw,8rem)] pt-4 lg:pt-8">
        <div className="container-page grid gap-8 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-12">
          <h2 id="overview-heading" className="eyebrow self-start lg:pt-3">
            Overview
          </h2>
          <div className="max-w-3xl">
            {lead ? <p className="font-heading text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">{lead}</p> : null}
            {rest.map((paragraph) => (
              <p key={paragraph} className="copy mt-6 text-[1.0625rem]">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="offer-heading" className="section section-alt">
        <div className="container-page">
          <SectionHeading id="offer-heading" eyebrow="What we offer" heading="What we can build for you." />
          <ul className="divide-y divide-white/10 border-y border-white/10">
            {service.offerings.map((offering) => (
              <li key={offering.title} className="grid gap-2 py-7 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:gap-10">
                <h3 className="h-card">{offering.title}</h3>
                <p className="copy">{offering.description}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="problems-heading" className="section">
        <div className="container-page">
          <SectionHeading id="problems-heading" eyebrow="Problems we solve" heading="Where we can help." />
          <ul className="grid gap-x-16 border-b border-white/10 md:grid-cols-2">
            {service.problems.map((problem) => (
              <li key={problem} className="border-t border-white/10 py-5 text-[1.0625rem] leading-snug">
                {problem}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="approach-heading" className="section section-alt">
        <div className="container-page">
          <SectionHeading id="approach-heading" eyebrow="Our approach" heading="How the work runs." />
          <ProcessTimeline steps={steps} />
        </div>
      </section>

      {service.technologies.length > 0 ? (
        <section aria-labelledby="tech-heading" className="section">
          <div className="container-page">
            <SectionHeading id="tech-heading" eyebrow="Technologies" heading="Technologies we work with." />
            <ul className="flex flex-wrap gap-3">
              {service.technologies.map((technology) => (
                <li key={technology} className="rounded-full border border-white/15 px-4 py-2 text-[0.9375rem] font-medium">
                  {technology}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {service.faqs.length > 0 ? (
        <section aria-labelledby="faq-heading" className="section section-alt">
          <div className="container-page">
            <SectionHeading id="faq-heading" eyebrow="FAQs" heading="Common questions." />
            <FAQAccordion items={service.faqs} />
          </div>
        </section>
      ) : null}

      <section id="quote" aria-labelledby="quote-heading" className="section">
        <div className="container-page grid gap-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-20">
          <div>
            <h2 id="quote-heading" className="h-section">
              {globalLabels.requestQuote}
            </h2>
            <p className="copy mt-5">
              Describe your project and we’ll reply using the contact details you provide. Nothing is agreed until the scope is
              confirmed with you in writing.
            </p>
            {others.length > 0 ? (
              <div className="mt-10">
                <h3 className="h-card">Other services</h3>
                <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
                  {others.map((other) => (
                    <li key={other.slug}>
                      <AppLink
                        href={`/services/${other.slug}`}
                        className="group flex items-center justify-between gap-4 py-3.5 text-muted transition-colors hover:text-gold-light"
                      >
                        {other.title}
                        <Icon
                          name="chevron"
                          className="size-4 transition-transform duration-300 motion-reduce:transition-none hoverable:group-hover:translate-x-1"
                        />
                      </AppLink>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <ContactForm initialService={service.slug} />
        </div>
      </section>
    </>
  );
}
