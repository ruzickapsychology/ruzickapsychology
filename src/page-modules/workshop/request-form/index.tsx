"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentProps, FormEvent } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { Button } from "@/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Select,
} from "@/components/form-field";
import { Heading, Text } from "@/components/typography";
import {
  EMAIL_PATTERN,
  HONEYPOT_FIELD,
  LEAD_ENDPOINT,
} from "@/config/lead-relay";
import { cn } from "@/lib/class-names";
import { readVisitSource } from "@/lib/lead-source";
import styles from "./styles.module.css";

/** Value sent when a couple has not picked a date yet. */
export const ANY_SESSION = "Not sure yet: the next one that works for us";

export const HEARD_OPTIONS = [
  "Online search",
  "Another therapist or health provider",
  "Friend or family",
  "Flyer, event listing or newsletter",
  "Social media",
  "Other",
] as const;

type RequestState = { status: "idle" | "success" | "error"; message?: string };

export function TextField({
  id,
  label,
  ...props
}: { id: string; label: string } & Omit<ComponentProps<typeof Input>, "id">) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {label}
        {props.required ? " (required)" : " (optional)"}
      </FieldLabel>
      <Input id={id} {...props} />
    </Field>
  );
}

/**
 * Stronger Together seat request. Asks only for contact details and a date:
 * screening, consent and payment happen privately through the client portal.
 */
export function WorkshopRequestForm({
  sessions,
}: {
  /** Upcoming dates as the couple should see them, e.g. "Friday, January 8: ...". */
  sessions: readonly string[];
}) {
  const [state, setState] = useState<RequestState>({ status: "idle" });
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const successRef = useRef<HTMLDivElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status === "success") {
      successRef.current?.focus({ preventScroll: true });
      successRef.current?.scrollIntoView({ block: "center" });
    }
    if (state.status === "error") errorRef.current?.focus();
  }, [state.status]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();

    // Bots that fill the trap get a quiet no-op, never a confirmation.
    if (value(HONEYPOT_FIELD) || data.get("botcheck")) return;

    const firstName = value("firstName");
    const partnerName = value("partnerName");
    const email = value("email");
    if (!firstName || !partnerName || !email) {
      setState({
        status: "error",
        message: "Please share both first names and your email.",
      });
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      setState({
        status: "error",
        message: "Please enter a valid email address.",
      });
      return;
    }

    inFlight.current = true;
    setPending(true);
    try {
      const res = await fetch(LEAD_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          site: "ruzickapsychology.com",
          form: "workshop",
          firstName,
          lastName: value("lastName"),
          partnerName,
          email,
          phone: value("phone"),
          session: value("session"),
          heard: value("heard"),
          page: window.location.pathname,
          src: readVisitSource(),
        }),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.ok) throw new Error("Lead relay refused");
      try {
        track("workshop_request_submitted");
      } catch {
        // Measurement must never change the result of a delivered request.
      }
      setState({ status: "success" });
      form.reset();
    } catch {
      console.error("[workshop] Request delivery failed");
      setState({
        status: "error",
        message:
          "Something went wrong sending your request. Please try again, or email or call the office.",
      });
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  if (state.status === "success") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className={styles.success}
      >
        <Heading as="h3" size="item">
          Thank you. Your request has been received.
        </Heading>
        <Text>
          Christina will reply within 2 business days with next steps. Each
          partner will receive a short consent and screening form through her
          secure client portal. Your place is confirmed once both of you have
          completed the forms and she has confirmed the workshop is a good fit.
        </Text>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(styles.form, pending && styles.pending)}
      aria-busy={pending}
      noValidate
    >
      <div aria-hidden className={styles.honeypot}>
        <label htmlFor={`workshop-${HONEYPOT_FIELD}`}>
          Leave this field empty
        </label>
        <input
          id={`workshop-${HONEYPOT_FIELD}`}
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          data-lpignore="true"
          data-1p-ignore="true"
          data-bwignore="true"
          data-form-type="other"
        />
        <label htmlFor="workshop-botcheck">Do not check this box</label>
        <input
          id="workshop-botcheck"
          type="checkbox"
          name="botcheck"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className={styles.pair}>
        <TextField
          id="workshop-first-name"
          name="firstName"
          autoComplete="given-name"
          required
          label="Your first name"
        />
        <TextField
          id="workshop-last-name"
          name="lastName"
          autoComplete="family-name"
          label="Your last name"
        />
      </div>
      <TextField
        id="workshop-partner-name"
        name="partnerName"
        autoComplete="off"
        required
        label="Your partner's first name"
      />
      <div className={styles.pair}>
        <TextField
          id="workshop-email"
          type="email"
          name="email"
          autoComplete="email"
          required
          label="Email address"
        />
        <TextField
          id="workshop-phone"
          type="tel"
          name="phone"
          autoComplete="tel"
          label="Phone number"
        />
      </div>
      <Field>
        <FieldLabel htmlFor="workshop-session">
          Which workshop? (required)
        </FieldLabel>
        <Select
          id="workshop-session"
          name="session"
          required
          defaultValue={sessions[0] ?? ANY_SESSION}
        >
          {sessions.map((session) => (
            <option key={session} value={session}>
              {session}
            </option>
          ))}
          <option value={ANY_SESSION}>{ANY_SESSION}</option>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="workshop-heard">
          How did you hear about Stronger Together? (optional)
        </FieldLabel>
        <Select id="workshop-heard" name="heard" defaultValue="">
          <option value="">Choose one</option>
          {HEARD_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      </Field>

      <FieldDescription className={styles.note}>
        Please don&rsquo;t include health or relationship details here. Fees,
        screening and consent are handled privately after you hear back.{" "}
        <Link href="/privacy">Read the privacy notice</Link>.
      </FieldDescription>

      {state.status === "error" ? (
        <FieldError ref={errorRef} tabIndex={-1}>
          {state.message}
        </FieldError>
      ) : null}

      <Button type="submit" disabled={pending} className={styles.submit}>
        {pending ? "Sending…" : "Request a place →"}
      </Button>
    </form>
  );
}
