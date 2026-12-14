import PageHero from "../components/ui/PageHero";
import RichText from "../components/ui/RichText";
import { getLegalPage, legalSettings } from "../config/legal";
import { newsletterHandlerFromEnv } from "../lib/subscribe";
import { web3formsAccessKey } from "../lib/web3forms-env";
import NotFound from "./NotFound";

// "2026-12-06" -> "December 6, 2026". Parsed as UTC and formatted as UTC so the day never shifts with the visitor's time zone.
function formatDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? iso : new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(date);
}

/** One template for all four legal pages: a table of contents beside long-form sections, set in a comfortable reading width. */
export default function Legal({ slug }: { readonly slug: string }) {
  // The text follows the site's real behavior: the footer's email box changes when a newsletter service is connected, and the
  // privacy and cookie pages name Web3Forms when the contact form sends its email notification through it.
  const page = getLegalPage(slug, { newsletter: newsletterHandlerFromEnv !== undefined, web3forms: web3formsAccessKey !== "" });
  if (!page) return <NotFound />;

  return (
    <>
      <PageHero eyebrow="Legal" heading={page.title} text={page.summary || undefined} />

      <div className="container-page pb-[clamp(4.5rem,9vw,8rem)]">
        <div className="grid gap-12 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
            <p className="mb-3 text-sm font-semibold">On this page</p>
            <ul className="border-l border-white/10 text-sm">
              {page.sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="-ml-px block border-l border-transparent py-1.5 pl-4 leading-snug text-muted transition-colors hover:border-gold hover:text-fg"
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="max-w-3xl">
            <p className="text-sm text-muted">Last updated: {formatDate(legalSettings.lastUpdated)}</p>
            {page.sections.map((section) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="mt-12 scroll-mt-24">
                <h2 id={`${section.id}-heading`} className="h-card text-[1.5rem]">
                  {section.heading}
                </h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="copy mt-4">
                    <RichText text={paragraph} />
                  </p>
                ))}
                {section.items && section.items.length > 0 ? (
                  <ul className="mt-4 list-disc space-y-2 pl-6 text-muted marker:text-gold/70">
                    {section.items.map((item) => (
                      <li key={item} className="max-w-[42rem] leading-relaxed">
                        <RichText text={item} />
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.closing?.map((paragraph) => (
                  <p key={paragraph} className="copy mt-4">
                    <RichText text={paragraph} />
                  </p>
                ))}
              </section>
            ))}
          </article>
        </div>
      </div>
    </>
  );
}
