// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../setup/dom";
import { track } from "@vercel/analytics";
import {
  ContactForm,
  HONEYPOT_FIELD,
  LEAD_ENDPOINT,
} from "@/page-modules/contact/contact-form";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));

function fillRequired() {
  fireEvent.change(screen.getByLabelText("First name (required)"), {
    target: { value: "Test" },
  });
  fireEvent.change(screen.getByLabelText("Email address (required)"), {
    target: { value: "test@example.com" },
  });
}
function submit() {
  fireEvent.submit(
    screen.getByRole("button", { name: "Submit →" }).closest("form")!,
  );
}

describe("contact form delivery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps labels and privacy guidance available, and asks only for contact details", () => {
    render(<ContactForm note="Keep your message brief." />);
    expect(screen.getByLabelText("First name (required)")).toHaveAttribute(
      "autocomplete",
      "given-name",
    );
    expect(
      screen.queryByLabelText(/therapy interest/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Read the privacy notice" }),
    ).toHaveAttribute("href", "/privacy");
    expect(screen.getByText(/Keep your message brief/)).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: /question/i }),
    ).not.toBeInTheDocument();
  });

  it("tracks once after successful delivery and preserves a focused success confirmation", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactForm />);
    fillRequired();
    const form = screen
      .getByRole("button", { name: "Submit →" })
      .closest("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    const confirmation = await screen.findByText(
      "Your message has been received. Thank you for getting in touch.",
    );
    await waitFor(() => expect(confirmation).toHaveFocus());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(LEAD_ENDPOINT);
    const sent = JSON.parse(init.body);
    expect(sent).toMatchObject({
      site: "ruzickapsychology.com",
      firstName: "Test",
      email: "test@example.com",
    });
    expect(sent).not.toHaveProperty("access_key");
    expect(track).toHaveBeenCalledExactlyOnceWith("inquiry_submitted");
    // A sent inquiry also lets the booking gate (/book) skip its form.
    expect(window.sessionStorage.getItem("rp_book_details")).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss message" }));
    expect(confirmation).toBeInTheDocument();
    expect(track).toHaveBeenCalledTimes(1);
  });

  it("confirms delivery even when analytics throws", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.mocked(track).mockImplementationOnce(() => {
      throw new Error("Analytics unavailable");
    });
    render(<ContactForm />);
    fillRequired();
    const form = screen
      .getByRole("button", { name: "Submit →" })
      .closest("form")!;
    const reset = vi.spyOn(form, "reset");
    submit();
    const confirmation = await screen.findByText(
      "Your message has been received. Thank you for getting in touch.",
    );
    await waitFor(() => expect(confirmation).toHaveFocus());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(reset).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("preserves entered fields and focuses a safe error after failed delivery", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ message: "private vendor response" }),
      }),
    );
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ContactForm />);
    fillRequired();
    submit();
    const error = await screen.findByRole("alert");
    await waitFor(() => expect(error).toHaveFocus());
    expect(screen.getByLabelText("First name (required)")).toHaveValue("Test");
    expect(track).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledExactlyOnceWith(
      "[contact] Inquiry delivery failed",
    );
  });

  it.each([HONEYPOT_FIELD, "botcheck"])(
    "does not deliver or track when %s is filled",
    async (field) => {
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);
      const { container } = render(<ContactForm />);
      fillRequired();
      const input = container.querySelector(`input[name="${field}"]`)!;
      if (field === "botcheck") fireEvent.click(input);
      else fireEvent.change(input, { target: { value: "bot" } });
      submit();
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Submit →" })).toBeEnabled(),
      );
      expect(fetchMock).not.toHaveBeenCalled();
      expect(track).not.toHaveBeenCalled();
    },
  );

  it("keeps honeypot names and labels clear of autofill keywords", () => {
    const { container } = render(<ContactForm />);
    const autofillWords =
      /company|organi[sz]ation|org\b|address|street|city|zip|postal|url|website|name|email|phone|tel/i;
    const trap = container.querySelector(`input[name="${HONEYPOT_FIELD}"]`)!;
    expect(trap).not.toBeNull();
    expect(trap.getAttribute("name")).not.toMatch(autofillWords);
    expect(trap.id).not.toMatch(autofillWords);
    expect(trap.getAttribute("autocomplete")).toBe("off");
    const label = container.querySelector(`label[for="${trap.id}"]`)!;
    expect(label.textContent).not.toMatch(autofillWords);
    expect(container.querySelector('input[name="company"]')).toBeNull();
  });
});
