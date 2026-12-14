import AppLink from "./AppLink";
import Icon from "./Icon";

export interface Crumb {
  readonly label: string;
  readonly href?: string;
}

/** Breadcrumb trail for detail pages. The last item is the current page and is not a link. */
export default function Breadcrumbs({ items }: { readonly items: readonly Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-8">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.label} className="flex items-center gap-2">
              {item.href && !last ? (
                <AppLink href={item.href} className="link-line hover:text-fg">
                  {item.label}
                </AppLink>
              ) : (
                <span aria-current={last ? "page" : undefined} className={last ? "text-fg" : undefined}>
                  {item.label}
                </span>
              )}
              {!last && <Icon name="chevron" className="size-3.5 text-muted/70" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
