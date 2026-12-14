import { useId } from "react";
import { ButtonLink } from "../ui/Button";

interface Action {
  readonly label: string;
  readonly href: string;
}

interface CTASectionProps {
  readonly heading: string;
  readonly text: string;
  readonly primary: Action;
  readonly secondary?: Action;
}

/** Closing call to action. One heading, one paragraph and the buttons, set against a faint gold light from the lower left. */
export default function CTASection({ heading, text, primary, secondary }: CTASectionProps) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="section relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(46rem_20rem_at_10%_100%,rgb(214_163_68/0.14),transparent_70%)]"
      />
      <div className="container-page grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <h2 id={headingId} className="h-section max-w-3xl">
            {heading}
          </h2>
          <p className="lede mt-5">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={primary.href}>{primary.label}</ButtonLink>
          {secondary ? (
            <ButtonLink href={secondary.href} variant="secondary">
              {secondary.label}
            </ButtonLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}
