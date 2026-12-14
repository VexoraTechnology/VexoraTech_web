import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { NavLink, useLocation } from "react-router";
import { headerCta, primaryNav } from "../../config/navigation";
import { cn } from "../../lib/utils";
import AppLink from "../ui/AppLink";
import Icon from "../ui/Icon";
import Logo from "./Logo";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Fixed header. It starts transparent over the hero and gains a blurred backdrop once the page scrolls, with a constant height
// so nothing jumps. On small screens the links move into a full-height menu that traps focus, closes on Escape and locks scroll.
export default function Navbar() {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => desktop.matches && setOpen(false);
    desktop.addEventListener("change", closeOnDesktop);
    headerRef.current?.querySelector<HTMLElement>("#mobile-menu a")?.focus();
    return () => {
      document.body.style.overflow = previous;
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  // Escape closes the menu and returns focus to its button; Tab wraps inside the header while the menu is open.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!open) return;
    if (event.key === "Escape") {
      setOpen(false);
      toggleRef.current?.focus();
      return;
    }
    if (event.key !== "Tab") return;
    const items = Array.from(headerRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
      (element) => element.offsetParent !== null,
    );
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <header
      ref={headerRef}
      onKeyDown={onKeyDown}
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-300 motion-reduce:transition-none",
        scrolled || open ? "border-white/10 bg-ink/85 backdrop-blur-xl" : "border-transparent bg-transparent",
      )}
    >
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-6">
        <Logo />

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <NavLink
                  to={item.href}
                  end={item.href === "/"}
                  className={({ isActive }) =>
                    cn(
                      "relative block rounded-lg px-3.5 py-2 text-[0.9375rem] font-medium transition-colors after:absolute after:inset-x-3.5 after:-bottom-0.5 after:h-px after:origin-left after:bg-gold after:transition-transform after:duration-300 motion-reduce:transition-none",
                      isActive
                        ? "text-fg after:scale-x-100"
                        : "text-muted after:scale-x-0 hover:text-fg hover:after:scale-x-100",
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <AppLink href={headerCta.href} className="btn btn-primary hidden !min-h-10 !px-5 !py-2 lg:inline-flex">
            {headerCta.label}
          </AppLink>
          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
            className="grid size-11 cursor-pointer place-items-center rounded-xl border border-white/15 text-fg transition-colors hover:border-gold/60 lg:hidden"
          >
            <Icon name={open ? "close" : "menu"} className="size-6" />
          </button>
        </div>
      </div>

      {open ? (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 bottom-0 top-[4.5rem] overflow-y-auto border-t border-white/10 bg-ink/97 px-5 pb-10 pt-6 backdrop-blur-2xl lg:hidden"
        >
          <nav aria-label="Mobile">
            <ul className="divide-y divide-white/10">
              {primaryNav.map((item) => (
                <li key={item.href}>
                  <NavLink
                    to={item.href}
                    end={item.href === "/"}
                    className={({ isActive }) =>
                      cn(
                        "flex min-h-14 items-center justify-between font-heading text-2xl font-semibold tracking-tight",
                        isActive ? "text-gold-light" : "text-fg",
                      )
                    }
                  >
                    {item.label}
                    <Icon name="chevron" className="size-5 text-muted" />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <AppLink href={headerCta.href} className="btn btn-primary mt-8 w-full">
            {headerCta.label}
          </AppLink>
        </div>
      ) : null}
    </header>
  );
}
