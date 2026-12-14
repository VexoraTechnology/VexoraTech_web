import { useId, useState } from "react";
import { cn } from "../../lib/utils";
import Icon from "./Icon";

interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

/**
 * Accessible disclosure list. Each question is a button that reports aria-expanded and controls its answer region. Items open
 * independently, so a reader can compare answers, and the height change is a CSS transition that reduced-motion users never see.
 */
export default function FAQAccordion({ items }: { readonly items: readonly FaqItem[] }) {
  const base = useId();
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());

  const toggle = (index: number) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  return (
    <div className="divide-y divide-white/10 border-y border-white/10">
      {items.map((item, index) => {
        const expanded = open.has(index);
        const buttonId = `${base}-q${index}`;
        const panelId = `${base}-a${index}`;
        return (
          <div key={item.question}>
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(index)}
                className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-6 py-5 text-left font-heading text-lg font-semibold tracking-tight transition-colors hover:text-gold-light"
              >
                <span>{item.question}</span>
                <Icon
                  name="plus"
                  className={cn(
                    "size-5 shrink-0 text-gold transition-transform duration-300 motion-reduce:transition-none",
                    expanded && "rotate-45",
                  )}
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={cn(
                "grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
                expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="overflow-hidden">
                <p className="copy pb-6">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
