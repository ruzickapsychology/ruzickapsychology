// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../setup/dom";
import { track } from "@vercel/analytics";
import { HONEYPOT_FIELD, LEAD_ENDPOINT } from "@/config/lead-relay";
import {
  ANY_SESSION,
  WorkshopRequestForm,
} from "@/page-modules/workshop/request-form";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));

const SESSIONS = [
  "Friday, January 8: Seen, Supported, and on the Same Team",
  "Friday, February 5",
];

function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values))
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
function submit() {
  fireEvent.submit(
    screen.getByRole("button", { name: "Request a place →" }).closest("form")!,
  );
}
const required = {
  "Your first name (required)": "Sam",
  "Your partner's first name (required)": "Alex",
  "Email address (required)": "sam@example.com",
};

describe("Stronger Together request form", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("asks only for names, contact details, a date and how they heard", () => {
    render(<WorkshopRequestForm sessions={SESSIONS} />);
    expect(screen.getByLabelText("Which workshop? (required)")).toHaveValue(
      SESSIONS[0],
    );
    expect(
      screen.getByRole("option", { name: ANY_SESSION }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /message|details/i })).toBe(
      null,
    );
    expect(
      screen.getByRole("link", { name: "Read the privacy notice" }),
    ).toHaveAttribute("href", "/privacy");
  });

  it("sends a workshop request to the relay once, then confirms next steps", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<WorkshopRequestForm sessions={SESSIONS} />);
    fill(required);
    fireEvent.change(screen.getByLabelText("Which workshop? (required)"), {
      target: { value: SESSIONS[1] },
    });
    fireEvent.change(
      screen.getByLabelText(
        "How did you hear about Stronger Together? (optional)",
      ),
      { target: { value: "Another therapist or health provider" } },
    );
    const form = screen
      .getByRole("button", { name: "Request a place →" })
      .closest("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    const done = await screen.findByRole("status");
    expect(done).toHaveTextContent("within 2 business days");
    await waitFor(() => expect(done).toHaveFocus());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(LEAD_ENDPOINT);
    expect(JSON.parse(init.body)).toMatchObject({
      site: "ruzickapsychology.com",
      form: "workshop",
      firstName: "Sam",
      partnerName: "Alex",
      email: "sam@example.com",
      session: SESSIONS[1],
      heard: "Another therapist or health provider",
    });
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("workshop_request_submitted");
  });

  it("needs both first names before sending", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<WorkshopRequestForm sessions={SESSIONS} />);
    fill({
      "Your first name (required)": "Sam",
      "Email address (required)": "sam@example.com",
    });
    submit();
    expect(screen.getByText(/both first names/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("quietly drops a filled honeypot", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<WorkshopRequestForm sessions={SESSIONS} />);
    fill(required);
    fireEvent.change(
      container.querySelector(`input[name="${HONEYPOT_FIELD}"]`)!,
      { target: { value: "bot" } },
    );
    submit();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("status")).toBe(null);
  });

  it("offers the open choice when no dates are scheduled", () => {
    render(<WorkshopRequestForm sessions={[]} />);
    expect(screen.getByLabelText("Which workshop? (required)")).toHaveValue(
      ANY_SESSION,
    );
  });
});
