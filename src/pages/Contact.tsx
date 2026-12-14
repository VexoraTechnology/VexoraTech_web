import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import ContactForm from "../components/forms/ContactForm";
import Icon, { type IconName } from "../components/ui/Icon";
import AppLink from "../components/ui/AppLink";
import PageHero from "../components/ui/PageHero";
import { contactSettings, getContactDetails, type ContactDetail } from "../config/contact";
import { contactPageContent } from "../config/content";
import { isValidEmail } from "../lib/footer-utils";
import { contactLimits } from "../lib/validation";

const DETAIL_ICONS: Record<ContactDetail["id"], IconName> = { email: "mail", phone: "phone", location: "pin" };

interface Prefill {
  readonly email: string;
  readonly service: string;
}

function emailFromState(state: unknown): string | undefined {
  if (typeof state !== "object" || state === null || !("email" in state)) return undefined;
  const value = (state as { email: unknown }).email;
  return typeof value === "string" ? value : undefined;
}

// The footer hands an email over in the router state; a plain link may carry ?email= instead. Either way the value is checked
// like any other input before it reaches a field, and it is never sent anywhere until the visitor submits the form.
function readPrefill(state: unknown, params: URLSearchParams): Prefill {
  const raw = (emailFromState(state) ?? params.get("email") ?? "").trim();
  const email = raw.length <= contactLimits.emailMax && isValidEmail(raw) ? raw : "";
  return { email, service: params.get("service") ?? "" };
}

export default function Contact() {
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Read once on arrival. The hand-off is then removed from the address bar and the history entry, so a typed email is not
  // left in the URL, in a shared link or in the back-button history.
  const [prefill] = useState(() => readPrefill(location.state, params));

  useEffect(() => {
    if (!params.has("email") && emailFromState(location.state) === undefined) return;
    const next = new URLSearchParams(params);
    next.delete("email");
    const search = next.toString();
    navigate({ pathname: location.pathname, search: search ? `?${search}` : "" }, { replace: true, state: null });
  }, [location.pathname, location.state, navigate, params]);

  const details = getContactDetails();

  return (
    <>
      <PageHero
        eyebrow={contactPageContent.hero.eyebrow}
        heading={contactPageContent.hero.heading}
        text={contactPageContent.hero.text}
      />

      <section aria-label="Inquiry" className="pb-[clamp(4.5rem,9vw,8rem)]">
        <div className="container-page grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] lg:gap-16">
          <ContactForm initialEmail={prefill.email} initialService={prefill.service} />

          <aside aria-label="Contact information" className="space-y-10 lg:sticky lg:top-28">
            {details.length > 0 ? (
              <div>
                <h2 className="h-card">Contact details</h2>
                <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
                  {details.map((detail) => (
                    <li key={detail.id} className="flex items-start gap-4 py-4">
                      <Icon name={DETAIL_ICONS[detail.id]} className="mt-0.5 size-5 shrink-0 text-gold" />
                      <div className="min-w-0">
                        <p className="text-sm text-muted">{detail.label}</p>
                        {detail.href ? (
                          <AppLink href={detail.href} className="link-line break-words font-medium hover:text-gold-light">
                            {detail.value}
                          </AppLink>
                        ) : (
                          <p className="break-words font-medium">{detail.value}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div>
              <h2 className="h-card">{contactPageContent.next.heading}</h2>
              <ol className="mt-5 space-y-5">
                {contactPageContent.next.steps.map((text, index) => (
                  <li key={text} className="flex gap-4">
                    <span
                      aria-hidden="true"
                      className="grid size-7 shrink-0 place-items-center rounded-full border border-gold/50 text-xs font-bold text-gold-light"
                    >
                      {index + 1}
                    </span>
                    <span className="copy text-[0.95rem] leading-relaxed">{text}</span>
                  </li>
                ))}
              </ol>
            </div>

            <p className="border-l-2 border-gold/60 pl-5 text-[0.9375rem] leading-relaxed text-muted">{contactSettings.responseNote}</p>
          </aside>
        </div>
      </section>
    </>
  );
}
