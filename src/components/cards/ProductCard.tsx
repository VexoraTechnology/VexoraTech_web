import { globalLabels } from "../../config/content";
import { productStatusLabels, type Product } from "../../config/products";
import AppLink from "../ui/AppLink";
import Icon from "../ui/Icon";
import StatusBadge from "../ui/StatusBadge";
import ProductPlate from "./ProductPlate";

/**
 * One product: a typographic plate (or the real screenshot), its status, name and one-line description. The heading link is
 * stretched over the whole card so the entire area is clickable while keyboard and screen-reader users meet a single link.
 */
export default function ProductCard({ product, headingLevel = 3 }: { readonly product: Product; readonly headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <article className="group relative">
      <ProductPlate name={product.shortName} image={product.image} className="group-hover:border-gold/45" />
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <StatusBadge label={productStatusLabels[product.status]} highlight={product.status === "available"} />
        <span className="text-sm text-muted">{product.category}</span>
      </div>
      <Heading className="h-card mt-3">
        <AppLink
          href={`/products/${product.slug}`}
          aria-label={`${globalLabels.viewProduct}: ${product.name}`}
          className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-gold-light"
        >
          {product.name}
        </AppLink>
      </Heading>
      <p className="copy mt-2 text-[0.95rem]">{product.tagline}</p>
      <span
        aria-hidden="true"
        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-light"
      >
        {globalLabels.viewProduct}
        <Icon
          name="chevron"
          className="size-4 transition-transform duration-300 motion-reduce:transition-none hoverable:group-hover:translate-x-1"
        />
      </span>
    </article>
  );
}
