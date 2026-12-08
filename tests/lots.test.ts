import { describe, expect, it } from "vitest";
import { DECK_PLACES, LOTS, deckDirectionsUrl, directionsUrl, lotsForList, mapLinkForDeck } from "@/lib/lots";
import { DECK_ORDER } from "@/lib/colors";

describe("lot data (public/lots.json)", () => {
  it("has unique, URL-safe ids", () => {
    const ids = LOTS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]{1,60}$/);
  });

  it("gives every lot the basic info and a pin inside the map image", () => {
    for (const lot of LOTS) {
      expect(["pay", "visitor"]).toContain(lot.kind);
      for (const field of ["name", "location", "directions", "whoCanPark", "howToPay", "rate", "url"] as const) {
        expect(lot[field], `${lot.id}.${field}`).toBeTruthy();
      }
      expect(lot.spaces).toBeGreaterThan(0);
      expect(lot.map.x).toBeGreaterThanOrEqual(0);
      expect(lot.map.x).toBeLessThanOrEqual(3400);
      expect(lot.map.y).toBeGreaterThanOrEqual(0);
      expect(lot.map.y).toBeLessThanOrEqual(2200);
    }
  });

  it("has an address and map key for every tracked deck", () => {
    for (const slug of DECK_ORDER) {
      expect(DECK_PLACES[slug]?.address, slug).toBeTruthy();
      expect(mapLinkForDeck(slug)).toMatch(/^\/map\?deck=/);
    }
  });
});

describe("lotsForList", () => {
  it("lists pay lots before visitor lots, most spaces first", () => {
    const list = lotsForList();
    const firstVisitor = list.findIndex((l) => l.kind === "visitor");
    expect(list.slice(0, firstVisitor).every((l) => l.kind === "pay")).toBe(true);
    expect(list.slice(firstVisitor).every((l) => l.kind === "visitor")).toBe(true);
    const pay = list.filter((l) => l.kind === "pay").map((l) => l.spaces);
    expect(pay).toEqual(pay.slice().sort((a, b) => b - a));
  });
});

describe("directions links", () => {
  it("builds a Google Maps directions link with the destination encoded", () => {
    expect(directionsUrl("715 S Mason St, Harrisonburg, VA")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=715%20S%20Mason%20St%2C%20Harrisonburg%2C%20VA",
    );
  });

  it("returns null for an unknown deck", () => {
    expect(deckDirectionsUrl("not-a-deck")).toBeNull();
    expect(deckDirectionsUrl("ballard")).toContain("649%20University%20Blvd");
  });
});
