/** Sorting for the Live Availability list view. */

export type SortKey = "open" | "percent";

interface Sortable {
  displayName: string;
  capacity: number | null;
  availableSpaces: number | null;
}

/** Share of the deck that's taken, 0–1. Null when capacity isn't confirmed or there's no reading. */
export function percentFull(deck: Pick<Sortable, "capacity" | "availableSpaces">): number | null {
  if (deck.availableSpaces === null || !deck.capacity || deck.capacity <= 0) return null;
  const taken = 1 - deck.availableSpaces / deck.capacity;
  return Math.min(1, Math.max(0, taken));
}

/**
 * "open": most open spaces first.
 * "percent": least full first. Decks without a confirmed capacity can't get
 * a percentage, so they go after the ones that can, sorted by open spaces.
 * Decks with no reading always go last.
 */
export function sortDecks<T extends Sortable>(
  decks: T[],
  key: SortKey,
): T[] {
  return decks.slice().sort((a, b) => {
    const aNone = a.availableSpaces === null;
    const bNone = b.availableSpaces === null;
    if (aNone !== bNone) return aNone ? 1 : -1;
    if (key === "percent") {
      const pa = percentFull(a);
      const pb = percentFull(b);
      if ((pa === null) !== (pb === null)) return pa === null ? 1 : -1;
      if (pa !== null && pb !== null && pa !== pb) return pa - pb;
    }
    const diff = (b.availableSpaces ?? 0) - (a.availableSpaces ?? 0);
    return diff !== 0 ? diff : a.displayName.localeCompare(b.displayName);
  });
}
