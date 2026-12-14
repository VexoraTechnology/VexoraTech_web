interface SectionHeadingProps {
  readonly eyebrow?: string;
  readonly heading: string;
  readonly text?: string;
  readonly id?: string;
}

/** Section opener: a small label in the left gutter, then the heading and one supporting paragraph. */
export default function SectionHeading({ eyebrow, heading, text, id }: SectionHeadingProps) {
  return (
    <header className="section-head">
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : <span aria-hidden="true" />}
      <div>
        <h2 id={id} className="h-section max-w-3xl">
          {heading}
        </h2>
        {text ? <p className="lede mt-5">{text}</p> : null}
      </div>
    </header>
  );
}
