"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentProps, FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { track } from "@vercel/analytics";
import { Button, buttonVariants } from "@/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
} from "@/components/form-field";
import {
  PageHeaderDescription,
  PageHeaderEyebrow,
  PageHeaderTitle,
} from "@/components/page-header";
import { Text } from "@/components/typography";
import {
  BOOKING_GATE_DONE_KEY,
  BOOKING_GATE_MIN_FILL_MS,
  BOOKING_GATE_SEND_CAP_MS,
  DEFAULT_GATE_TARGET,
  GATE_TARGETS,
  gateTarget,
  splitName,
  type GateTarget,
} from "@/config/booking-gate";
import {
  EMAIL_PATTERN,
  HONEYPOT_FIELD,
  LEAD_ENDPOINT,
} from "@/config/lead-relay";
import { cn } from "@/lib/class-names";
import { readVisitSource } from "@/lib/lead-source";
import styles from "./styles.module.css";

type FieldName = "name" | "email" | "phone";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: readonly FieldName[] = ["name", "email", "phone"];

/** Leaving for the platform (a seam so tests need not navigate jsdom). */
export const gateNavigation = {
  go(url: string) {
    window.location.assign(url);
  },
};

/** What the visitor typed, checked before anything is sent. */
export function validateGateFields(values: Record<FieldName, string>) {
  const errors: FieldErrors = {};
  if (values.name.length < 2) errors.name = "Please enter your name.";
  if (!EMAIL_PATTERN.test(values.email))
    errors.email = "Please enter a valid email address.";
  if (values.phone.replace(/\D/g, "").length < 7)
    errors.phone =
      "Please enter a phone number where Dr. Ruzicka can reach you.";
  return errors;
}

/** Heading text for the platform the visitor is heading to (?to=). */
export function BookingGateHeaderText({ to }: { to: GateTarget }) {
  const target = GATE_TARGETS[to];
  return (
    <>
      <PageHeaderEyebrow>{target.eyebrow}</PageHeaderEyebrow>
      <PageHeaderTitle>{target.heading}</PageHeaderTitle>
      <PageHeaderDescription>{target.lede}</PageHeaderDescription>
    </>
  );
}

export function BookingGateHeader() {
  return <BookingGateHeaderText to={gateTarget(useSearchParams().get("to"))} />;
}

function GateField({
  id,
  label,
  error,
  ...props
}: {
  id: string;
  label: string;
  error?: string;
} & Omit<ComponentProps<typeof Input>, "id">) {
  const errorId = `${id}-error`;
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label} (required)</FieldLabel>
      <Input
        id={id}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  );
}

/**
 * The short form before Psychology Today (and any later gated platform).
 * Name, email and phone go to the practice through the lead relay; the
 * visitor is then sent on WHETHER OR NOT the email went out (the relay gets
 * at most 4 s), so a slow or failed send never stops someone reaching the
 * profile. A repeat visit in the same session skips the form.
 */
export function BookingGateForm({
  destinations,
}: {
  destinations: Partial<Record<GateTarget, string>>;
}) {
  const to = gateTarget(useSearchParams().get("to"));
  const target = GATE_TARGETS[to];
  const destination =
    destinations[to] ?? destinations[DEFAULT_GATE_TARGET] ?? "";
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const inFlight = useRef(false);
  const shownAt = useRef(0);

  useEffect(() => {
    shownAt.current = Date.now();
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage only exists in the browser.
      if (window.sessionStorage.getItem(BOOKING_GATE_DONE_KEY)) setDone(true);
    } catch {
      // Storage blocked: show the form.
    }
  }, []);

  function goOn() {
    try {
      window.sessionStorage.setItem(BOOKING_GATE_DONE_KEY, "1");
    } catch {
      // Storage blocked: the form simply shows again next time.
    }
    gateNavigation.go(destination);
  }

  async function deliver(values: Record<FieldName, string>) {
    const controller = new AbortController();
    const timer = window.setTimeout(
      () => controller.abort(),
      BOOKING_GATE_SEND_CAP_MS,
    );
    try {
      const res = await fetch(LEAD_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          site: "ruzickapsychology.com",
          form: "booking",
          ...splitName(values.name),
          email: values.email,
          phone: values.phone,
          page: `${window.location.pathname}${window.location.search}`,
          src: readVisitSource(),
        }),
        signal: controller.signal,
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.ok) {
        try {
          track("inquiry_submitted", { form: "booking" });
        } catch {
          // Measurement must never hold the visitor here.
        }
      }
    } catch {
      // Failed or slow delivery: the visitor still goes on.
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const values = {
      name: value("name"),
      email: value("email"),
      phone: value("phone"),
    };
    const nextErrors = validateGateFields(values);
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    inFlight.current = true;
    setPending(true);
    // A filled trap or a sub-second submit is automated: send nothing, but
    // never strand a real visitor whose browser filled the form instantly.
    const automated =
      Boolean(value(HONEYPOT_FIELD) || data.get("botcheck")) ||
      Date.now() - shownAt.current < BOOKING_GATE_MIN_FILL_MS;
    if (!automated) await deliver(values);
    goOn();
  }

  if (done) {
    return (
      <div className={styles.done} data-slot="booking-gate-done">
        <Text role="status">
          Thank you. Dr. Ruzicka already has your details from this visit.
        </Text>
        <a
          href={destination}
          data-gate-continue={to}
          className={buttonVariants({ className: styles.submit })}
        >
          {target.go} →
        </a>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(styles.form, pending && styles.pending)}
      aria-busy={pending}
      noValidate
      data-slot="booking-gate-form"
      data-gate={to}
    >
      <div aria-hidden className={styles.honeypot}>
        <label htmlFor={`book-${HONEYPOT_FIELD}`}>Leave this field empty</label>
        <input
          id={`book-${HONEYPOT_FIELD}`}
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          data-lpignore="true"
          data-1p-ignore="true"
          data-bwignore="true"
          data-form-type="other"
        />
        <label htmlFor="book-botcheck">Do not check this box</label>
        <input
          id="book-botcheck"
          type="checkbox"
          name="botcheck"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <GateField
        id="book-name"
        name="name"
        autoComplete="name"
        label="Your name"
        error={errors.name}
      />
      <div className={styles.pair}>
        <GateField
          id="book-email"
          type="email"
          name="email"
          autoComplete="email"
          label="Email address"
          error={errors.email}
        />
        <GateField
          id="book-phone"
          type="tel"
          name="phone"
          autoComplete="tel"
          label="Phone number"
          error={errors.phone}
        />
      </div>

      <FieldDescription className={styles.note}>
        Your details go to Dr. Ruzicka by email so she can follow up. Please
        don&rsquo;t include health details here. What you enter on{" "}
        {target.label} is handled under {target.label}&rsquo;s own policies.{" "}
        <Link href="/privacy">Read the privacy notice</Link>.
      </FieldDescription>

      <Button type="submit" disabled={pending} className={styles.submit}>
        {pending ? target.goingLabel : `${target.go} →`}
      </Button>
    </form>
  );
}
