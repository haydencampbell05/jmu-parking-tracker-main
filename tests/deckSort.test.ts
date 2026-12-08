import { describe, expect, it } from "vitest";
import { percentFull, sortDecks } from "@/lib/deckSort";

const decks = [
  { displayName: "Ballard Deck", capacity: 1483, availableSpaces: 300 }, // ~80% full
  { displayName: "Chesapeake Deck", capacity: 688, availableSpaces: 400 }, // ~42% full
  { displayName: "Mason Deck", capacity: null, availableSpaces: 500 }, // capacity unconfirmed
  { displayName: "Warsaw Deck", capacity: 613, availableSpaces: null }, // no reading
  { displayName: "Charlie Obaugh Deck", capacity: 465, availableSpaces: 0 }, // full
];

const names = (list: { displayName: string }[]) => list.map((d) => d.displayName);

describe("percentFull", () => {
  it("is the share of the deck that's taken", () => {
    expect(percentFull({ capacity: 100, availableSpaces: 25 })).toBeCloseTo(0.75);
    expect(percentFull({ capacity: 100, availableSpaces: 0 })).toBe(1);
  });

  it("is null without a confirmed capacity or a reading", () => {
    expect(percentFull({ capacity: null, availableSpaces: 10 })).toBeNull();
    expect(percentFull({ capacity: 100, availableSpaces: null })).toBeNull();
  });

  it("stays between 0 and 1 even if JMU reports more spaces than capacity", () => {
    expect(percentFull({ capacity: 100, availableSpaces: 120 })).toBe(0);
  });
});

describe("sortDecks", () => {
  it("'open' puts the most open spaces first and no-reading decks last", () => {
    expect(names(sortDecks(decks, "open"))).toEqual([
      "Mason Deck",
      "Chesapeake Deck",
      "Ballard Deck",
      "Charlie Obaugh Deck",
      "Warsaw Deck",
    ]);
  });

  it("'percent' puts the least full first, then unconfirmed-capacity decks, then no reading", () => {
    expect(names(sortDecks(decks, "percent"))).toEqual([
      "Chesapeake Deck",
      "Ballard Deck",
      "Charlie Obaugh Deck",
      "Mason Deck",
      "Warsaw Deck",
    ]);
  });

  it("does not change the original array", () => {
    const copy = decks.slice();
    sortDecks(decks, "open");
    expect(decks).toEqual(copy);
  });
});
