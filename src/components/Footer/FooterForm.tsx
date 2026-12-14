import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { isValidEmail } from "../../lib/footer-utils.ts";
import { DefaultLink, type FooterLinkComponent } from "./shared";

export interface FooterFormCopy {
  readonly heading: string;
  readonly description: string;
  readonly inputLabel: string;
  readonly placeholder: string;
  readonly submitLabel: string;
  /** Newsletter mode only: button text while the request is running and after it succeeded. */
  readonly pendingLabel?: string;
  readonly successLabel?: string;
}

interface FooterFormProps {
  readonly copy: FooterFormCopy;
  /**
   * "inquiry" hands a valid address to the inquiry form (nothing is sent anywhere by the footer itself).
   * "newsletter" sends it to a subscribe endpoint, shows progress and confirms the result.
   */
  readonly mode: "inquiry" | "newsletter";
  readonly onSubmit: (email: string, signal: AbortSignal) => void | Promise<void>;
  readonly privacyHref?: string;
  readonly LinkComponent?: FooterLinkComponent;
}

type FormState =
  | { readonly status: "idle" | "loading" | "success" }
  | { readonly status: "error"; readonly reason: "invalid-email" | "request-failed" };

const IDLE: FormState = { status: "idle" };

const MESSAGES = {
  "invalid-email": "Enter a valid email address.",
  "request-failed": "We couldn’t subscribe you right now. Please try again.",
  success: "Thanks, you’re subscribed.",
} as const;

// Controlled email form driven by a typed idle / loading / success / error state machine.
// It validates before doing anything, blocks double submits, aborts in-flight work on unmount, and announces every
// outcome through one polite live region that is positioned so it never moves the layout.
export default function FooterForm({ copy, mode, onSubmit, privacyHref, LinkComponent = DefaultLink }: FooterFormProps) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<FormState>(IDLE);
  const inputRef = useRef<HTMLInputElement>(null);
  const trapRef = useRef<HTMLInputElement>(null);
  const inFlight = useRef<AbortController | null>(null);
  const headingId = useId();
  const inputId = useId();
  const feedbackId = useId();

  // Abort a pending request on unmount so a late response can never touch an unmounted form.
  useEffect(() => {
    const pending = inFlight;
    return () => pending.current?.abort();
  }, []);

  const isLoading = state.status === "loading";
  const isInvalid = state.status === "error" && state.reason === "invalid-email";
  const message = state.status === "error" ? MESSAGES[state.reason] : state.status === "success" ? MESSAGES.success : "";
  const tone = state.status === "error" ? "error" : state.status === "success" ? "ok" : "idle";
  const buttonLabel = isLoading
    ? (copy.pendingLabel ?? copy.submitLabel)
    : state.status === "success"
      ? (copy.successLabel ?? copy.submitLabel)
      : copy.submitLabel;

  // Editing after an error or a success returns the form to idle so stale feedback never lingers.
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    if (state.status === "error" || state.status === "success") setState(IDLE);
  };

  // The in-flight guard reads a ref, not state, so two submits fired in the same tick cannot both pass before React re-renders.
  // A filled honeypot field means a bot: it gets a silent no-op that looks like success.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;

    const value = email.trim();
    if (!isValidEmail(value)) {
      setState({ status: "error", reason: "invalid-email" });
      inputRef.current?.focus();
      return;
    }

    if (mode === "inquiry") {
      setEmail("");
      setState(IDLE);
      await onSubmit(value, new AbortController().signal);
      return;
    }

    if (trapRef.current?.value) {
      setState({ status: "success" });
      setEmail("");
      return;
    }

    const controller = new AbortController();
    inFlight.current = controller;
    setState({ status: "loading" });

    try {
      await onSubmit(value, controller.signal);
      if (controller.signal.aborted) return;
      setState({ status: "success" });
      setEmail("");
    } catch {
      if (controller.signal.aborted) return;
      setState({ status: "error", reason: "request-failed" });
    } finally {
      if (inFlight.current === controller) inFlight.current = null;
    }
  };

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="vx-cta-title">
        {copy.heading}
      </h2>
      <p className="vx-cta-text">{copy.description}</p>

      <form noValidate onSubmit={handleSubmit} className="vx-form">
        <div className="vx-pill">
          <label htmlFor={inputId} className="vx-sr">
            {copy.inputLabel}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="email"
            name="email"
            value={email}
            onChange={handleChange}
            placeholder={copy.placeholder}
            autoComplete="email"
            inputMode="email"
            enterKeyHint={mode === "inquiry" ? "go" : "send"}
            maxLength={254}
            readOnly={isLoading}
            aria-invalid={isInvalid}
            aria-describedby={feedbackId}
            className="vx-input"
          />
          {mode === "newsletter" && (
            <input
              ref={trapRef}
              type="text"
              name="vx_trap"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="vx-sr"
            />
          )}
          <button type="submit" disabled={isLoading} aria-busy={isLoading} className="vx-submit">
            {isLoading && <span aria-hidden="true" className="vx-spin" />}
            {state.status === "success" && (
              <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M3 8.5 6.5 12 13 4.5" />
              </svg>
            )}
            <span>{buttonLabel}</span>
          </button>
        </div>
        <p id={feedbackId} aria-live="polite" data-tone={tone} className="vx-feedback">
          {message}
        </p>
      </form>

      {mode === "newsletter" && privacyHref && (
        <p className="vx-note">
          By subscribing you agree to the{" "}
          <LinkComponent href={privacyHref} className="vx-link-inline">
            Privacy Policy
          </LinkComponent>
          .
        </p>
      )}
    </section>
  );
}
