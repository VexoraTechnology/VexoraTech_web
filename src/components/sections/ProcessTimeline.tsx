interface Step {
  readonly title: string;
  readonly text: string;
}

/**
 * The delivery process as a real sequence, so the numerals mean something. Horizontal on wide screens, a vertical rail on small
 * ones. The list element already numbers the steps for assistive technology, so the visible numerals are hidden from it.
 */
export default function ProcessTimeline({ steps }: { readonly steps: readonly Step[] }) {
  return (
    <ol className="grid gap-10 lg:grid-cols-5 lg:gap-8">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="relative pl-16 after:absolute after:-bottom-8 after:left-5 after:top-12 after:w-px after:bg-white/12 last:after:hidden lg:pl-0 lg:pt-16 lg:after:-right-6 lg:after:bottom-auto lg:after:left-12 lg:after:top-5 lg:after:h-px lg:after:w-auto"
        >
          <span
            aria-hidden="true"
            className="absolute left-0 top-0 grid size-10 place-items-center rounded-full border border-gold/55 bg-ink font-heading text-sm font-bold text-gold-light"
          >
            {index + 1}
          </span>
          <h3 className="h-card">{step.title}</h3>
          <p className="copy mt-2 text-[0.95rem] leading-relaxed">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
