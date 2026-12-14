import type { ReactNode } from "react";

interface EmptyStateProps {
  readonly heading: string;
  readonly text: string;
  readonly children?: ReactNode;
}

/** Empty or missing content: says what is missing and, when there is one, what to do about it. */
export default function EmptyState({ heading, text, children }: EmptyStateProps) {
  return (
    <div className="surface mx-auto max-w-2xl px-6 py-14 text-center sm:px-10">
      <h2 className="h-card">{heading}</h2>
      <p className="copy mx-auto mt-3">{text}</p>
      {children ? <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div> : null}
    </div>
  );
}
