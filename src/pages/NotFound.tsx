import { ButtonLink } from "../components/ui/Button";
import { notFoundContent } from "../config/content";

/** The custom 404. The picture is a trace that ends in an open ring, a small nod to the Vexora mark. */
export default function NotFound() {
  return (
    <section className="relative isolate overflow-hidden pb-24 pt-36 sm:pt-40 lg:pb-32 lg:pt-52">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(48rem_26rem_at_80%_0%,rgb(214_163_68/0.1),transparent_70%)]"
      />
      <div className="container-page grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div>
          <p className="eyebrow">Error 404</p>
          <h1 className="h-page mt-5 max-w-3xl">{notFoundContent.heading}</h1>
          <p className="lede mt-6">{notFoundContent.text}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href={notFoundContent.primary.href}>{notFoundContent.primary.label}</ButtonLink>
            <ButtonLink href={notFoundContent.secondary.href} variant="secondary">
              {notFoundContent.secondary.label}
            </ButtonLink>
          </div>
        </div>

        <svg viewBox="0 0 420 160" aria-hidden="true" focusable="false" className="w-full max-w-md justify-self-end text-white/30">
          <path
            d="M0 100 H130 l34 -34 H236"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="248" cy="66" r="8" fill="none" stroke="var(--color-gold)" strokeWidth="1.25" strokeDasharray="3 4" />
          <path d="M280 66 H420" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeDasharray="1 9" />
        </svg>
      </div>
    </section>
  );
}
