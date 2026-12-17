"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { Button } from "@/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Select,
} from "@/components/form-field";
import { Heading, Text } from "@/components/typography";
import {
  EMAIL_PATTERN,
  HONEYPOT_FIELD,
  LEAD_ENDPOINT,
} from "@/config/lead-relay";
import { GIFT_QUANTITIES, giftQuantityLabel } from "@/config/workshop-gift";
import { cn } from "@/lib/class-names";
import { readVisitSource } from "@/lib/lead-source";
import { HEARD_OPTIONS, TextField } from "../request-form";
import styles from "./styles.module.css";

type RequestState = { status: "idle" | "success" | "error"; message?: string };

/**
 * Stronger Together gift certificate request. Contact details and how many
 * workshops only: payment is arranged privately after Christina replies.
 */
export function GiftRequestForm() {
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
    const email = value("email");
    if (!firstName || !email) {
      setState({
        status: "error",
        message: "Please share your first name and your email.",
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
          form: "gift",
          firstName,
          lastName: value("lastName"),
          email,
          phone: value("phone"),
          giftFor: value("giftFor"),
          quantity: value("quantity"),
          heard: value("heard"),
          page: window.location.pathname,
          src: readVisitSource(),
        }),
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.ok) throw new Error("Lead relay refused");
      try {
        track("workshop_gift_request_submitted");
      } catch {
        // Measurement must never change the result of a delivered request.
      }
      setState({ status: "success" });
      form.reset();
    } catch {
      console.error("[workshop] Gift request delivery failed");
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
          Thank you. Your gift request has been received.
        </Heading>
        <Text>
          Christina will reply within 2 business days to arrange payment
          privately. You will then receive a printable certificate with its own
          number to give.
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
        <label htmlFor={`gift-${HONEYPOT_FIELD}`}>Leave this field empty</label>
        <input
          id={`gift-${HONEYPOT_FIELD}`}
          name={HONEYPOT_FIELD}
          tabIndex={-1}
          autoComplete="off"
          data-lpignore="true"
          data-1p-ignore="true"
          data-bwignore="true"
          data-form-type="other"
        />
        <label htmlFor="gift-botcheck">Do not check this box</label>
        <input
          id="gift-botcheck"
          type="checkbox"
          name="botcheck"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className={styles.pair}>
        <TextField
          id="gift-first-name"
          name="firstName"
          autoComplete="given-name"
          required
          label="Your first name"
        />
        <TextField
          id="gift-last-name"
          name="lastName"
          autoComplete="family-name"
          label="Your last name"
        />
      </div>
      <div className={styles.pair}>
        <TextField
          id="gift-email"
          type="email"
          name="email"
          autoComplete="email"
          required
          label="Email address"
        />
        <TextField
          id="gift-phone"
          type="tel"
          name="phone"
          autoComplete="tel"
          label="Phone number"
        />
      </div>
      <TextField
        id="gift-for"
        name="giftFor"
        autoComplete="off"
        label="First names of the couple receiving the gift"
      />
      <Field>
        <FieldLabel htmlFor="gift-quantity">
          How many workshops? (required)
        </FieldLabel>
        <Select
          id="gift-quantity"
          name="quantity"
          required
          defaultValue={giftQuantityLabel(GIFT_QUANTITIES[0])}
        >
          {GIFT_QUANTITIES.map((count) => (
            <option key={count} value={giftQuantityLabel(count)}>
              {giftQuantityLabel(count)}
            </option>
          ))}
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="gift-heard">
          How did you hear about Stronger Together? (optional)
        </FieldLabel>
        <Select id="gift-heard" name="heard" defaultValue="">
          <option value="">Choose one</option>
          {HEARD_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      </Field>

      <FieldDescription className={styles.note}>
        Nothing is charged here: payment is arranged privately after you hear
        back. <Link href="/privacy">Read the privacy notice</Link>.
      </FieldDescription>

      {state.status === "error" ? (
        <FieldError ref={errorRef} tabIndex={-1}>
          {state.message}
        </FieldError>
      ) : null}

      <Button type="submit" disabled={pending} className={styles.submit}>
        {pending ? "Sending…" : "Request a gift certificate →"}
      </Button>
    </form>
  );
}
