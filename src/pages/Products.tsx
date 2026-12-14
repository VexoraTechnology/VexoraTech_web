import ProductCard from "../components/cards/ProductCard";
import CTASection from "../components/sections/CTASection";
import EmptyState from "../components/ui/EmptyState";
import PageHero from "../components/ui/PageHero";
import { homeContent, productsPageContent } from "../config/content";
import { getPublishedProducts } from "../config/products";

export default function Products() {
  const products = getPublishedProducts();
  const { cta } = homeContent;

  return (
    <>
      <PageHero eyebrow={productsPageContent.eyebrow} heading={productsPageContent.heading} text={productsPageContent.text} />

      <section aria-label="Products" className="pb-[clamp(4.5rem,9vw,8rem)]">
        <div className="container-page">
          {products.length > 0 ? (
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.slug} product={product} headingLevel={2} />
              ))}
            </div>
          ) : (
            <EmptyState heading={productsPageContent.empty} text="Check back soon, or tell us about the software you need." />
          )}
        </div>
      </section>

      <div className="section-alt">
        <CTASection heading={cta.heading} text={cta.text} primary={cta.primary} secondary={cta.secondary} />
      </div>
    </>
  );
}
