import { useParams } from "react-router";
import { ButtonLink } from "../components/ui/Button";
import AppLink from "../components/ui/AppLink";
import Icon from "../components/ui/Icon";
import PageHero from "../components/ui/PageHero";
import SectionHeading from "../components/ui/SectionHeading";
import StatusBadge from "../components/ui/StatusBadge";
import { globalLabels } from "../config/content";
import { getProduct, productStatusLabels } from "../config/products";
import { getService, type Service } from "../config/services";
import NotFound from "./NotFound";

export default function ProductDetail() {
  const { slug = "" } = useParams();
  const product = getProduct(slug);
  if (!product) return <NotFound />;

  const related = product.relatedServices
    .map((serviceSlug) => getService(serviceSlug))
    .filter((service): service is Service => service !== undefined);
  const [lead, ...rest] = product.overview;
  const status = productStatusLabels[product.status];

  const details: { readonly label: string; readonly value: string }[] = [
    { label: "Category", value: product.category },
    { label: "Status", value: status },
  ];
  if (product.platforms.length > 0) details.push({ label: "Platforms", value: product.platforms.join(", ") });
  if (product.technologies && product.technologies.length > 0) {
    details.push({ label: "Technologies", value: product.technologies.join(", ") });
  }

  return (
    <>
      <PageHero
        eyebrow={product.category}
        heading={product.name}
        text={product.tagline}
        badge={<StatusBadge label={status} highlight={product.status === "available"} />}
        crumbs={[{ label: "Home", href: "/" }, { label: "Products", href: "/products" }, { label: product.shortName }]}
      >
        {product.website ? <ButtonLink href={product.website}>Visit Product</ButtonLink> : null}
        {product.downloadUrl ? (
          <ButtonLink href={product.downloadUrl} variant={product.website ? "secondary" : "primary"}>
            Download
          </ButtonLink>
        ) : null}
        <ButtonLink href="/products" variant="secondary">
          {globalLabels.backToProducts}
        </ButtonLink>
      </PageHero>

      <section aria-labelledby="overview-heading" className="pb-[clamp(4.5rem,9vw,8rem)] pt-4 lg:pt-8">
        <div className="container-page grid gap-12 lg:grid-cols-[13.5rem_minmax(0,1fr)_minmax(0,19rem)] lg:gap-12">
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
            {product.note ? (
              <p className="mt-8 max-w-xl border-l-2 border-gold/60 pl-5 text-[0.9375rem] leading-relaxed text-muted">{product.note}</p>
            ) : null}
          </div>
          <dl className="grid content-start gap-y-5 border-t border-white/10 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-1">
            {details.map((detail) => (
              <div key={detail.label}>
                <dt className="text-sm text-muted">{detail.label}</dt>
                <dd className="mt-1 font-medium">{detail.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {product.features.length > 0 ? (
        <section aria-labelledby="features-heading" className="section section-alt">
          <div className="container-page">
            <SectionHeading id="features-heading" eyebrow="Features" heading="What it is designed to do." />
            <ul className="grid gap-x-16 border-b border-white/10 md:grid-cols-2">
              {product.features.map((feature) => (
                <li key={feature} className="border-t border-white/10 py-5 text-[1.0625rem] leading-snug">
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="preview-heading" className="section">
        <div className="container-page">
          <SectionHeading id="preview-heading" eyebrow="Preview" heading="Screenshots." />
          {product.gallery.length > 0 ? (
            <ul className="grid gap-6 md:grid-cols-2">
              {product.gallery.map((shot) => (
                <li key={shot.src}>
                  <img
                    src={shot.src}
                    alt={shot.alt}
                    width={shot.width}
                    height={shot.height}
                    loading="lazy"
                    decoding="async"
                    className="w-full rounded-2xl border border-white/10"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 px-6 py-12 text-center">
              <Icon name="image" className="size-8 text-gold" />
              <p className="mt-4 font-heading text-lg font-semibold">Screenshots coming soon.</p>
              <p className="copy mx-auto mt-2 max-w-md">Real screenshots will appear here once {product.shortName} is ready to be shown.</p>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="related-heading" className="section section-alt">
        <div className="container-page">
          <SectionHeading
            id="related-heading"
            eyebrow="Related information"
            heading="Need something like this built for you?"
            text="Vexora also builds software for other businesses. These services are the closest match."
          />
          {related.length > 0 ? (
            <ul className="mb-10 divide-y divide-white/10 border-y border-white/10">
              {related.map((service) => (
                <li key={service.slug}>
                  <AppLink
                    href={`/services/${service.slug}`}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-5 transition-colors hover:text-gold-light md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)_auto] md:gap-10"
                  >
                    {/* On a phone the arrow sits beside the title and the description gets its own full-width row. */}
                    <span className="h-card">{service.title}</span>
                    <span className="copy col-span-2 transition-colors group-hover:text-fg/90 md:col-span-1 md:col-start-2 md:row-start-1">
                      {service.shortDescription}
                    </span>
                    <Icon
                      name="chevron"
                      className="col-start-2 row-start-1 size-4 text-gold-light transition-transform duration-300 motion-reduce:transition-none md:col-start-3 hoverable:group-hover:translate-x-1"
                    />
                  </AppLink>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={related[0] ? `/contact?service=${related[0].slug}` : "/contact"}>{globalLabels.requestQuote}</ButtonLink>
            <ButtonLink href="/products" variant="secondary">
              {globalLabels.backToProducts}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
