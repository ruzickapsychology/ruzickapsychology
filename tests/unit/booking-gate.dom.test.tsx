// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../setup/dom";
import { track } from "@vercel/analytics";
import { BOOKING_GATE_DONE_KEY } from "@/config/booking-gate";
import { HONEYPOT_FIELD, LEAD_ENDPOINT } from "@/config/lead-relay";
import {
  BookingGateForm,
  gateNavigation,
} from "@/page-modules/book/booking-gate-form";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("to=psychologytoday"),
}));

const PT =
  "https://www.psychologytoday.com/us/therapists/christina-ruzicka-rochester-ny/912736";

function renderGate() {
  return render(<BookingGateForm destinations={{ psychologytoday: PT }} />);
}

function fill() {
  fireEvent.change(screen.getByLabelText("Your name (required)"), {
    target: { value: "Jane Doe" },
  });
  fireEvent.change(screen.getByLabelText("Email address (required)"), {
    target: { value: "jane@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Phone number (required)"), {
    target: { value: "(585) 555-0100" },
  });
}

function submit() {
  fireEvent.submit(
    screen
      .getByRole("button", { name: "Continue to Psychology Today →" })
      .closest("form")!,
  );
}

/** Pretend the visitor took a few seconds to fill the form. */
function later() {
  const now = Date.now();
  vi.spyOn(Date, "now").mockReturnValue(now + 5000);
}

describe("booking gate form", () => {
  let go: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    go = vi.spyOn(gateNavigation, "go").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("asks for name, email and phone and sends nothing when they are missing", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderGate();
    submit();
    expect(screen.getAllByRole("alert")).toHaveLength(3);
    expect(screen.getByLabelText("Your name (required)")).toHaveFocus();
    expect(screen.getByLabelText("Your name (required)")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(go).not.toHaveBeenCalled();
  });

  it("sends the details as a booking lead, tracks it and goes on to the profile", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal("fetch", fetchMock);
    renderGate();
    fill();
    later();
    submit();
    await waitFor(() => expect(go).toHaveBeenCalledWith(PT));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(LEAD_ENDPOINT);
    expect(JSON.parse(init.body)).toMatchObject({
      site: "ruzickapsychology.com",
      form: "booking",
      firstName: "Jane",
      lastName: "Doe",
      email: "jane@example.com",
      phone: "(585) 555-0100",
    });
    expect(track).toHaveBeenCalledExactlyOnceWith("inquiry_submitted", {
      form: "booking",
    });
    expect(window.sessionStorage.getItem(BOOKING_GATE_DONE_KEY)).toBe("1");
  });

  it("still goes on to the profile when delivery fails, without tracking", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    renderGate();
    fill();
    later();
    submit();
    await waitFor(() => expect(go).toHaveBeenCalledWith(PT));
    expect(track).not.toHaveBeenCalled();
  });

  it("sends nothing for a filled trap or an instant submit, but still goes on", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { container } = renderGate();
    fill();
    // Instant submit (no time has passed since the form appeared).
    submit();
    await waitFor(() => expect(go).toHaveBeenCalledTimes(1));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(
      container.querySelector(`input[name="${HONEYPOT_FIELD}"]`),
    ).not.toBeNull();
  });

  it("skips the form on a repeat visit in the same session", async () => {
    window.sessionStorage.setItem(BOOKING_GATE_DONE_KEY, "1");
    renderGate();
    const link = await screen.findByRole("link", {
      name: "Continue to Psychology Today →",
    });
    expect(link).toHaveAttribute("href", PT);
    expect(screen.queryByLabelText("Your name (required)")).toBeNull();
  });
});
