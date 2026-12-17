// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../setup/dom";
import { track } from "@vercel/analytics";
import { HONEYPOT_FIELD, LEAD_ENDPOINT } from "@/config/lead-relay";
import { GiftRequestForm } from "@/page-modules/workshop/gift-form";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));

const BUTTON = "Request a gift certificate →";

function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values))
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function form() {
  return screen.getByRole("button", { name: BUTTON }).closest("form")!;
}

describe("Stronger Together gift request form", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("asks for contact details and how many workshops, with no payment fields", () => {
    const { container } = render(<GiftRequestForm />);
    expect(screen.getByLabelText("How many workshops? (required)")).toHaveValue(
      "1 workshop ($175)",
    );
    expect(
      screen.getByRole("option", { name: "3 workshops ($525)" }),
    ).toBeInTheDocument();
    expect(
      container.querySelector(
        'input[autocomplete^="cc-"], input[name*="card"]',
      ),
    ).toBe(null);
    expect(screen.getByText(/Nothing is charged here/)).toBeInTheDocument();
  });

  it("sends a gift request to the relay once, then explains what happens next", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<GiftRequestForm />);
    fill({
      "Your first name (required)": "Pat",
      "Email address (required)": "pat@example.com",
      "First names of the couple receiving the gift (optional)": "Sam and Alex",
      "How many workshops? (required)": "2 workshops ($350)",
    });
    const element = form();
    fireEvent.submit(element);
    fireEvent.submit(element);
    const done = await screen.findByRole("status");
    expect(done).toHaveTextContent("arrange payment privately");
    await waitFor(() => expect(done).toHaveFocus());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(LEAD_ENDPOINT);
    expect(JSON.parse(init.body)).toMatchObject({
      site: "ruzickapsychology.com",
      form: "gift",
      firstName: "Pat",
      email: "pat@example.com",
      giftFor: "Sam and Alex",
      quantity: "2 workshops ($350)",
    });
    expect(track).toHaveBeenCalledWith("workshop_gift_request_submitted");
  });

  it("needs a first name and a valid email before sending", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<GiftRequestForm />);
    fill({
      "Your first name (required)": "Pat",
      "Email address (required)": "pat@",
    });
    fireEvent.submit(form());
    expect(screen.getByText(/valid email/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("quietly drops a filled honeypot", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<GiftRequestForm />);
    fill({
      "Your first name (required)": "Pat",
      "Email address (required)": "pat@example.com",
    });
    fireEvent.change(
      container.querySelector(`input[name="${HONEYPOT_FIELD}"]`)!,
      { target: { value: "bot" } },
    );
    fireEvent.submit(form());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).toBe(null);
  });
});
