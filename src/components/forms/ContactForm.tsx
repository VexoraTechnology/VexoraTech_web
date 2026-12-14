import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { contactPageContent } from "../../config/content";
import { getVisibleServices } from "../../config/services";
import {
  contactLimits,
  contactMessages,
  validateContact,
  type ContactErrors,
  type ContactField,
  type ContactInput,
  type ContactResponse,
} from "../../lib/validation";
import { EMAIL_FAILED_NOTE, sendInquiryEmail } from "../../lib/web3forms";
import { web3formsAccessKey } from "../../lib/web3forms-env";
import Icon from "../ui/Icon";

type Status = "idle" | "loading" | "success" | "error";

const EMPTY: ContactInput = {
  fullName: "",
  email: "",
  companyName: "",
  phone: "",
  serviceRequired: "",
  estimatedBudget: "",
  projectDescription: "",
};

const FIELD_ORDER: readonly ContactField[] = [
  "fullName",
  "email",
  "companyName",
  "phone",
  "serviceRequired",
  "estimatedBudget",
  "projectDescription",
];

const SUMMARY = "Please check the highlighted fields and try again.";

interface ContactFormProps {
  /** Pre-fills the email address, for visitors who started in the footer. */
  readonly initialEmail?: string;
  /** Pre-selects a service, for the quote form on a service page. Ignored unless it is a published service. */
  readonly initialService?: string;
}

// Reads the server's JSON answer without ever throwing: a proxy error page or an empty body simply means "no details".
async function readAnswer(response: Response): Promise<ContactResponse | null> {
  try {
    const data: unknown = await response.json();
    return typeof data === "object" && data !== null ? (data as ContactResponse) : null;
  } catch {
    return null;
  }
}

/** Keeps only messages for fields this form knows, so an unexpected server reply cannot add text anywhere else. */
function pickErrors(source: ContactErrors | undefined): ContactErrors {
  const picked: ContactErrors = {};
  if (!source) return picked;
  for (const field of FIELD_ORDER) {
    const message = source[field];
    if (typeof message === "string" && message) picked[field] = message;
  }
  return picked;
}

interface FieldProps {
  readonly id: string;
  readonly name: ContactField;
  readonly error: string | undefined;
  readonly wide?: boolean;
  readonly children: (aria: { readonly id: string; readonly "aria-describedby": string; readonly "aria-invalid": true | undefined }) => ReactNode;
}

function Field({ id, name, error, wide, children }: FieldProps) {
  const copy = contactPageContent.fields[name];
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {copy.label}
      </label>
      {children({ id, "aria-describedby": error ? `${helpId} ${errorId}` : helpId, "aria-invalid": error ? true : undefined })}
      <p id={helpId} className="mt-1.5 text-[0.8125rem] leading-snug text-muted">
        {copy.helper}
      </p>
      {error ? (
        <p id={errorId} className="mt-1 text-sm font-medium text-red-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The inquiry form. It validates with the same function the server runs, posts JSON to /api/contact and shows an honest state for
 * every outcome. Nothing the visitor types is logged or stored in the browser.
 */
export default function ContactForm({ initialEmail = "", initialService = "" }: ContactFormProps) {
  const base = useId();
  const services = getVisibleServices();
  const preselected = services.some((service) => service.slug === initialService) ? initialService : "";

  const [values, setValues] = useState<ContactInput>({ ...EMPTY, email: initialEmail, serviceRequired: preselected });
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<ContactErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(Date.now());
  const inFlight = useRef(false);
  const controller = useRef<AbortController | null>(null);

  // A footer hand-off can arrive after this form first rendered (the route changes, the page stays mounted).
  useEffect(() => {
    if (initialEmail) setValues((current) => (current.email ? current : { ...current, email: initialEmail }));
  }, [initialEmail]);

  useEffect(() => () => controller.current?.abort(), []);

  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  const update =
    (field: ContactField) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const next = event.target.value;
      setValues((current) => ({ ...current, [field]: next }));
      // Clear a field's message as soon as the visitor starts fixing it.
      setErrors((current) => {
        if (!current[field]) return current;
        const { [field]: _removed, ...rest } = current;
        return rest;
      });
    };

  const focusFirstInvalid = (found: ContactErrors) => {
    const first = FIELD_ORDER.find((field) => found[field]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;

    const result = validateContact(values);
    if (!result.ok) {
      setErrors(result.errors);
      setProblem(SUMMARY);
      setStatus("idle");
      focusFirstInvalid(result.errors);
      return;
    }

    inFlight.current = true;
    setErrors({});
    setProblem("");
    setStatus("loading");
    const abort = new AbortController();
    controller.current = abort;

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...result.value, honeypot, submittedAt: startedAt.current }),
        signal: abort.signal,
        credentials: "same-origin",
      });
      const answer = await readAnswer(response);

      if (response.ok && answer?.ok === true) {
        // Our server has saved the inquiry. When Web3Forms is set up, the browser now asks it to email the same details (see
        // lib/web3forms.ts for why this is done from here). The visitor does not wait for it, and its failure changes nothing for them.
        if (web3formsAccessKey) {
          const service = getVisibleServices().find((item) => item.slug === result.value.serviceRequired);
          void sendInquiryEmail(result.value, service?.title ?? result.value.serviceRequired, web3formsAccessKey).then((sent) => {
            if (!sent) console.warn(EMAIL_FAILED_NOTE);
          });
        }
        setValues(EMPTY);
        setStatus("success");
        return;
      }

      const fieldErrors = pickErrors(answer?.errors);
      if (response.status === 400 && Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        setProblem(SUMMARY);
        setStatus("idle");
        focusFirstInvalid(fieldErrors);
        return;
      }

      setProblem(response.status === 429 ? contactMessages.rateLimited : contactPageContent.error.text);
      setStatus("error");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setProblem(contactPageContent.error.text);
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  };

  const sendAnother = () => {
    startedAt.current = Date.now();
    setErrors({});
    setProblem("");
    setStatus("idle");
  };

  if (status === "success") {
    return (
      <div role="status" className="surface p-7 sm:p-10">
        <span className="badge badge-gold">{contactPageContent.button.success}</span>
        <h2 ref={successRef} tabIndex={-1} className="h-section mt-5 scroll-mt-32 outline-none">
          {contactPageContent.success.heading}
        </h2>
        <p className="copy mt-4">{contactPageContent.success.text}</p>
        <button type="button" onClick={sendAnother} className="btn btn-secondary mt-8">
          Send Another Inquiry
        </button>
      </div>
    );
  }

  const loading = status === "loading";
  const buttonLabel = loading
    ? contactPageContent.button.loading
    : status === "error"
      ? contactPageContent.button.error
      : contactPageContent.button.idle;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate aria-busy={loading} className="surface relative p-6 sm:p-9">
      <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
        <Field id={`${base}-fullName`} name="fullName" error={errors.fullName}>
          {(aria) => (
            <input
              {...aria}
              name="fullName"
              type="text"
              autoComplete="name"
              maxLength={contactLimits.nameMax}
              value={values.fullName}
              onChange={update("fullName")}
              aria-required="true"
              className="field-input"
            />
          )}
        </Field>

        <Field id={`${base}-email`} name="email" error={errors.email}>
          {(aria) => (
            <input
              {...aria}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={contactLimits.emailMax}
              value={values.email}
              onChange={update("email")}
              aria-required="true"
              className="field-input"
            />
          )}
        </Field>

        <Field id={`${base}-companyName`} name="companyName" error={errors.companyName}>
          {(aria) => (
            <input
              {...aria}
              name="companyName"
              type="text"
              autoComplete="organization"
              maxLength={contactLimits.companyMax}
              value={values.companyName}
              onChange={update("companyName")}
              className="field-input"
            />
          )}
        </Field>

        <Field id={`${base}-phone`} name="phone" error={errors.phone}>
          {(aria) => (
            <input
              {...aria}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={30}
              value={values.phone}
              onChange={update("phone")}
              className="field-input"
            />
          )}
        </Field>

        <Field id={`${base}-serviceRequired`} name="serviceRequired" error={errors.serviceRequired}>
          {(aria) => (
            <select
              {...aria}
              name="serviceRequired"
              value={values.serviceRequired}
              onChange={update("serviceRequired")}
              aria-required="true"
              className="field-input"
            >
              <option value="" disabled>
                Select a service
              </option>
              {services.map((service) => (
                <option key={service.slug} value={service.slug}>
                  {service.title}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field id={`${base}-estimatedBudget`} name="estimatedBudget" error={errors.estimatedBudget}>
          {(aria) => (
            <input
              {...aria}
              name="estimatedBudget"
              type="text"
              autoComplete="off"
              maxLength={contactLimits.budgetMax}
              value={values.estimatedBudget}
              onChange={update("estimatedBudget")}
              className="field-input"
            />
          )}
        </Field>

        <Field id={`${base}-projectDescription`} name="projectDescription" error={errors.projectDescription} wide>
          {(aria) => (
            <textarea
              {...aria}
              name="projectDescription"
              rows={6}
              maxLength={contactLimits.messageMax}
              value={values.projectDescription}
              onChange={update("projectDescription")}
              aria-required="true"
              className="field-input"
            />
          )}
        </Field>
      </div>

      {/* Honeypot: people never see or reach this field, so anything typed into it marks the request as automated. */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
        <label>
          Leave this field empty
          <input
            type="text"
            name="company_website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </label>
      </div>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
        <button type="submit" disabled={loading} className="btn btn-primary min-w-48">
          {loading ? <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-ink/30 border-t-ink" /> : null}
          {buttonLabel}
        </button>
        <div aria-live="polite" className="min-h-6 text-sm">
          {problem && status !== "error" ? (
            <p className="flex items-start gap-2 text-red-300">
              <Icon name="close" className="mt-0.5 size-4 shrink-0" />
              <span>{problem}</span>
            </p>
          ) : null}
        </div>
      </div>

      {status === "error" ? (
        <div role="alert" className="mt-6 rounded-xl border border-red-400/35 bg-red-400/[0.07] p-5">
          <p className="font-heading text-lg font-semibold">{contactPageContent.error.heading}</p>
          <p className="mt-1.5 text-[0.95rem] leading-relaxed text-red-100/90">{problem}</p>
        </div>
      ) : null}
    </form>
  );
}
