import CTASection from "../components/sections/CTASection";
import ProcessTimeline from "../components/sections/ProcessTimeline";
import ServiceIndex from "../components/sections/ServiceIndex";
import PageHero from "../components/ui/PageHero";
import SectionHeading from "../components/ui/SectionHeading";
import { homeContent, processSteps, servicesPageContent } from "../config/content";

export default function Services() {
  const { process, cta } = homeContent;

  return (
    <>
      <PageHero eyebrow={servicesPageContent.eyebrow} heading={servicesPageContent.heading} text={servicesPageContent.text} />

      <section aria-label="Services" className="pb-[clamp(4.5rem,9vw,8rem)]">
        <div className="container-page">
          <ServiceIndex headingLevel={2} detailed />
        </div>
      </section>

      <section aria-labelledby="process-heading" className="section section-alt">
        <div className="container-page">
          <SectionHeading id="process-heading" eyebrow={process.eyebrow} heading={process.heading} text={process.text} />
          <ProcessTimeline steps={processSteps} />
        </div>
      </section>

      <CTASection heading={cta.heading} text={cta.text} primary={cta.primary} secondary={cta.secondary} />
    </>
  );
}
