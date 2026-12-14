import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import AppLink from "./AppLink";

interface ButtonLinkProps {
  readonly href: string;
  readonly variant?: "primary" | "secondary";
  readonly className?: string;
  readonly children: ReactNode;
}

/** A link that looks like a button. Use a real <button class="btn …"> for actions that do not navigate. */
export function ButtonLink({ href, variant = "primary", className, children }: ButtonLinkProps) {
  return (
    <AppLink href={href} className={cn("btn", variant === "primary" ? "btn-primary" : "btn-secondary", className)}>
      {children}
    </AppLink>
  );
}
