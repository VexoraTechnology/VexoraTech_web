import { globalLabels } from "../../config/content";
import { getVisibleServices } from "../../config/services";
import AppLink from "../ui/AppLink";
import Icon from "../ui/Icon";

interface ServiceIndexProps {
  /** Heading level of each row's title, so the outline stays correct on the page that uses it. */
  readonly headingLevel?: 2 | 3;
  /** Adds the value statement and the feature list, for the Services page. */
  readonly detailed?: boolean;
}

/**
 * The services as an index rather than a grid of identical cards: one full-width link per service, separated by hairlines. A soft
 * light follows the cursor across the list on devices that have one.
 */
export default function ServiceIndex({ headingLevel = 3, detailed = false }: ServiceIndexProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const services = getVisibleServices();

  return (
    <ul className="spotlight relative divide-y divide-white/10 border-y border-white/10">
      {services.map((service) => (
        <li key={service.slug}>
          <AppLink
            href={`/services/${service.slug}`}
            className="group grid items-start gap-5 px-1 py-9 outline-offset-[-3px] transition-colors hover:bg-white/[0.025] md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)_auto] md:gap-10 md:px-3"
          >
            <span className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-gold/30 bg-gold/[0.07] text-gold-light">
                <Icon name={service.icon} className="size-6" />
              </span>
              <Heading className="h-card transition-colors group-hover:text-gold-light">{service.title}</Heading>
            </span>

            <span className="block">
              <span className="copy block">{detailed ? service.valueStatement : service.shortDescription}</span>
              {detailed ? (
                <span className="mt-4 block text-[0.95rem] leading-relaxed text-muted/90">{service.features.join(", ")}.</span>
              ) : null}
            </span>

            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-light md:pt-3">
              {globalLabels.viewDetails}
              <Icon
                name="chevron"
                className="size-4 transition-transform duration-300 motion-reduce:transition-none hoverable:group-hover:translate-x-1"
              />
            </span>
          </AppLink>
        </li>
      ))}
    </ul>
  );
}
