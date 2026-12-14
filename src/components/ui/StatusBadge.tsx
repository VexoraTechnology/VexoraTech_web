import { cn } from "../../lib/utils";

interface StatusBadgeProps {
  readonly label: string;
  /** Gold is reserved for "Available", so it keeps its meaning next to the quieter in-development and coming-soon labels. */
  readonly highlight?: boolean;
  readonly className?: string;
}

/** A product or project status: a plain label with a small dot, never a claim about availability that the data does not make. */
export default function StatusBadge({ label, highlight = false, className }: StatusBadgeProps) {
  return <span className={cn("badge", highlight && "badge-gold", className)}>{label}</span>;
}
