import type { CSSProperties, ReactNode } from "react";
import Breadcrumbs, { type Crumb } from "./Breadcrumbs";

interface PageHeroProps {
  readonly eyebrow?: string;
  readonly heading: string;
  readonly text?: string;
  readonly crumbs?: readonly Crumb[];
  readonly badge?: ReactNode;
  readonly children?: ReactNode;
}

// Staggers the first screen of every inner page in one pass; --i is read by the .rise class in index.css.
const step = (index: number): CSSProperties => ({ "--i": index }) as CSSProperties;

/** Opening block shared by every inner page. */
export default function PageHero({ eyebrow, heading, text, crumbs, badge, children }: PageHeroProps) {
  return (
    <section className="relative isolate overflow-hidden pb-14 pt-32 sm:pt-36 lg:pb-20 lg:pt-44">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_26rem_at_88%_-6%,rgb(214_163_68/0.11),transparent_70%)]"
      />
      <div className="container-page">
        {crumbs ? <Breadcrumbs items={crumbs} /> : null}
        {eyebrow ? (
          <p className="eyebrow rise" style={step(0)}>
            {eyebrow}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap items-center gap-3 empty:hidden rise" style={step(1)}>
          {badge}
        </div>
        <h1 className="h-page mt-5 max-w-4xl rise" style={step(2)}>
          {heading}
        </h1>
        {text ? (
          <p className="lede mt-6 rise" style={step(3)}>
            {text}
          </p>
        ) : null}
        {children ? (
          <div className="mt-9 flex flex-wrap gap-3 rise" style={step(4)}>
            {children}
          </div>
        ) : null}
      </div>
    </section>
  );
}
