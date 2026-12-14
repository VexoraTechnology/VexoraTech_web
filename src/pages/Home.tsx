import type { CSSProperties } from "react";
import ProductCard from "../components/cards/ProductCard";
import TiltedCard from "../components/reactbits/TiltedCard";
import CTASection from "../components/sections/CTASection";
import HeroTrace from "../components/sections/HeroTrace";
import PrincipleList from "../components/sections/PrincipleList";
import ProcessTimeline from "../components/sections/ProcessTimeline";
import ServiceIndex from "../components/sections/ServiceIndex";
import AppLink from "../components/ui/AppLink";
import { ButtonLink } from "../components/ui/Button";
import Icon from "../components/ui/Icon";
import SectionHeading from "../components/ui/SectionHeading";
import { homeContent, processSteps } from "../config/content";
import { getPublishedProducts } from "../config/products";
import { getService } from "../config/services";

// The four capabilities under the hero are links to the real service pages, matched by label.
const CAPABILITY_SERVICE: Readonly<Record<string, string>> = {
  Websites: "web-development",
  "Mobile Apps": "mobile-app-development",
  "AI Solutions": "ai-solutions",
  "Custom Software": "custom-software",
};

// First-screen stagger: --i is read by the .rise class in index.css.
const step = (index: number): CSSProperties => ({ "--i": index }) as CSSProperties;

export default function Home() {
  const { hero, intro, services, products: productsCopy, why, process, cta } = homeContent;
  const products = getPublishedProducts();

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(52rem_30rem_at_82%_6%,rgb(214_163_68/0.12),transparent_70%)]"
        />
        {/* The fade to the left is a mask on this wrapper: Chromium paints nothing when the mask sits on the <svg> itself. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-[4%] bottom-[6.5rem] -z-10 hidden w-[min(44rem,50vw)] [mask-image:linear-gradient(to_right,transparent,#000_30%)] sm:block"
        >
          <HeroTrace className="block h-auto w-full" />
        </div>

        <div className="container-page pb-16 pt-36 sm:pt-40 lg:pb-24 lg:pt-52">
          <p className="eyebrow rise" style={step(0)}>
            {hero.eyebrow}
          </p>
          <h1 className="h-display mt-6 rise" style={step(1)}>
            <span className="block">{hero.heading[0]}</span>
            <span className="block lg:ml-[1.1em]">{hero.heading[1]}</span>
          </h1>
          <p className="lede mt-8 rise" style={step(2)}>
            {hero.text}
          </p>
          <div className="mt-10 flex flex-wrap gap-3 rise" style={step(3)}>
            <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
            <ButtonLink href={hero.secondary.href} variant="secondary">
              {hero.secondary.label}
            </ButtonLink>
          </div>
        </div>

        <div className="container-page rise" style={step(5)}>
          <ul className="grid grid-cols-2 border-t border-white/10 lg:grid-cols-4">
            {hero.trust.map((label) => {
              const service = getService(CAPABILITY_SERVICE[label] ?? "");
              const content = (
                <>
                  {service ? <Icon name={service.icon} className="size-5 text-gold" /> : null}
                  <span>{label}</span>
                </>
              );
              return (
                <li key={label} className="border-b border-white/10 lg:border-b-0 lg:border-l lg:first:border-l-0">
                  {service ? (
                    <AppLink
                      href={`/services/${service.slug}`}
                      className="flex items-center gap-3 px-1 py-6 text-[0.9375rem] font-semibold transition-colors hover:text-gold-light lg:px-6 lg:first:pl-0"
                    >
                      {content}
                    </AppLink>
                  ) : (
                    <span className="flex items-center gap-3 px-1 py-6 text-[0.9375rem] font-semibold lg:px-6 lg:first:pl-0">
                      {content}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="intro-heading" className="section">
        <div className="container-page grid grid-cols-[minmax(0,1fr)] items-center gap-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-24">
          <div>
            <p className="eyebrow">{intro.eyebrow}</p>
            <h2 id="intro-heading" className="h-section mt-5 max-w-2xl">
              {intro.heading}
            </h2>
            <p className="copy mt-6 text-[1.0625rem]">{intro.body}</p>
            <p className="mt-6 max-w-xl border-l-2 border-gold/60 pl-5 font-heading text-xl font-semibold leading-snug tracking-tight">
              {intro.supporting}
            </p>
            <p className="mt-8">
              <AppLink href={intro.link.href} className="link-line inline-flex items-center gap-1.5 font-semibold text-gold-light">
                {intro.link.label}
                <Icon name="chevron" className="size-4" />
              </AppLink>
            </p>
          </div>

          {/* The card sizes itself from this box (cqw), so on a very narrow phone it shrinks instead of pushing the page wider. */}
          <div className="mx-auto w-full max-w-[22rem] [container-type:inline-size]">
            <TiltedCard
              imageSrc="/brand/vexora-logo-512.webp"
              altText="Vexora Technology logo"
              containerHeight="min(22rem, 100cqw)"
              containerWidth="100%"
              imageHeight="min(20rem, calc(100cqw - 2rem))"
              imageWidth="min(20rem, calc(100cqw - 2rem))"
              radius={68}
              scaleOnHover={1.03}
              rotateAmplitude={9}
              glare={0.32}
              glareColor="#f1c875"
              shadow={0.35}
              showTooltip={false}
              intro={false}
              gyroscope={false}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="services-heading" className="section section-alt">
        <div className="container-page">
          <SectionHeading id="services-heading" eyebrow={services.eyebrow} heading={services.heading} text={services.text} />
          <ServiceIndex />
        </div>
      </section>

      {products.length > 0 ? (
        <section aria-labelledby="products-heading" className="section">
          <div className="container-page">
            <SectionHeading
              id="products-heading"
              eyebrow={productsCopy.eyebrow}
              heading={productsCopy.heading}
              text={productsCopy.text}
            />
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
            <p className="mt-14">
              <AppLink href="/products" className="link-line inline-flex items-center gap-1.5 font-semibold text-gold-light">
                View All Products
                <Icon name="chevron" className="size-4" />
              </AppLink>
            </p>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="why-heading" className="section section-alt">
        <div className="container-page">
          <SectionHeading id="why-heading" eyebrow={why.eyebrow} heading={why.heading} text={why.text} />
          <PrincipleList />
        </div>
      </section>

      <section aria-labelledby="process-heading" className="section">
        <div className="container-page">
          <SectionHeading id="process-heading" eyebrow={process.eyebrow} heading={process.heading} text={process.text} />
          <ProcessTimeline steps={processSteps} />
        </div>
      </section>

      <div className="border-t border-white/10">
        <CTASection heading={cta.heading} text={cta.text} primary={cta.primary} secondary={cta.secondary} />
      </div>
    </>
  );
}
