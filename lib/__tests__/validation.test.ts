import { describe, expect, it } from "vitest";
import { computeTotals } from "@/lib/rsvp-store";
import { normalizeName, validateRsvpPayload, ValidationError } from "@/lib/validation";

describe("validateRsvpPayload", () => {
  it("accepts a valid confirmation", () => {
    const result = validateRsvpPayload({
      name: "  Henrik & Friends  ",
      status: "yes",
      adults: 2,
      children: 1,
    });

    expect(result.payload).toEqual({
      name: "Henrik & Friends",
      status: "yes",
      adults: 2,
      children: 1,
    });
    expect(result.normalizedName).toBe("henrik & friends");
  });

  it("forces at least one guest for confirmations", () => {
    expect(() =>
      validateRsvpPayload({
        name: "Test",
        status: "yes",
        adults: 0,
        children: 0,
      }),
    ).toThrow(ValidationError);
  });

  it("resets counters for declines", () => {
    const result = validateRsvpPayload({
      name: "Crew",
      status: "no",
      adults: 4,
      children: 3,
    });

    expect(result.payload).toEqual({
      name: "Crew",
      status: "no",
      adults: 0,
      children: 0,
    });
  });
});

describe("normalizeName", () => {
  it("collapses multiple spaces and trims", () => {
    expect(normalizeName("  Henrik    Party  ")).toBe("henrik party");
  });

  it("removes diacritics to match similar spellings", () => {
    expect(normalizeName(" ÁnDré   Søren ")).toBe("andre soren");
  });
});

describe("computeTotals", () => {
  it("aggregates counts", () => {
    const totals = computeTotals([
      {
        id: "1",
        name: "A",
        status: "yes",
        adults: 2,
        children: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "2",
        name: "B",
        status: "no",
        adults: 0,
        children: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    expect(totals).toEqual({
      confirmedAdults: 2,
      confirmedChildren: 1,
      confirmedGuests: 3,
      declinedResponses: 1,
    });
  });
});
