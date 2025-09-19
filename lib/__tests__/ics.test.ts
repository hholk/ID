import { describe, expect, it, vi } from "vitest";

vi.mock("node:crypto", () => ({
  randomUUID: () => "test-uid",
}));

import { createCalendarEvent, createCalendarEventDataUrl } from "@/lib/ics";

describe("createCalendarEvent", () => {
  it("renders a valid ICS payload", () => {
    const start = new Date("2025-06-21T17:00:00.000Z");
    const end = new Date("2025-06-21T23:00:00.000Z");

    const ics = createCalendarEvent({
      title: "Henriks Neon Night",
      description: "Glow, Drinks & Beats",
      location: "Secret Loft, Hamburg",
      start,
      end,
      url: "https://henriks-neon-night.vercel.app",
    });

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("SUMMARY:Henriks Neon Night");
    expect(ics).toContain("DESCRIPTION:Glow\\, Drinks & Beats");
    expect(ics).toContain("LOCATION:Secret Loft\\, Hamburg");
    expect(ics).toContain("UID:test-uid@henriks-neon-night");
    expect(ics).toContain("DTSTART:20250621T170000Z");
    expect(ics).toContain("DTEND:20250621T230000Z");
    expect(ics.trim().endsWith("END:VCALENDAR")).toBe(true);
  });
});

describe("createCalendarEventDataUrl", () => {
  it("wraps the payload in a data url", () => {
    const start = new Date("2025-06-21T17:00:00.000Z");
    const end = new Date("2025-06-21T23:00:00.000Z");

    const url = createCalendarEventDataUrl({
      title: "Henriks Neon Night",
      description: "Glow, Drinks & Beats",
      location: "Secret Loft, Hamburg",
      start,
      end,
      url: "https://henriks-neon-night.vercel.app",
    });

    expect(url.startsWith("data:text/calendar;charset=utf-8,")).toBe(true);
    const decoded = decodeURIComponent(url.split(",")[1] ?? "");
    expect(decoded).toContain("BEGIN:VCALENDAR");
    expect(decoded).toContain("END:VCALENDAR");
  });
});
