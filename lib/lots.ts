import lotsData from "@/public/lots.json";

/**
 * Visitor and pay parking lots (no live counts) plus the tracked decks'
 * street addresses. The data lives in public/lots.json so the dashboard
 * (imported here at build time) and the standalone map page
 * (public/deck-map.html, which fetches /lots.json) share one source.
 */

export type LotKind = "pay" | "visitor";

export interface ParkingLot {
  id: string;
  name: string;
  kind: LotKind;
  spaces: number;
  location: string;
  address: string | null;
  /** What we hand to Google Maps as the destination. */
  directions: string;
  whoCanPark: string;
  howToPay: string;
  rate: string;
  notes?: string;
  url: string;
  map: { x: number; y: number };
}

export interface DeckPlace {
  name: string;
  mapKey: string;
  address: string;
  url: string;
}

export const LOTS: ParkingLot[] = (lotsData.lots as ParkingLot[]).slice();

export const DECK_PLACES: Record<string, DeckPlace> = lotsData.decks as Record<string, DeckPlace>;

/** Pay lots first, then visitor lots; most spaces first within each group. */
export function lotsForList(lots: ParkingLot[] = LOTS): ParkingLot[] {
  const kindOrder: Record<LotKind, number> = { pay: 0, visitor: 1 };
  return lots
    .slice()
    .sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || b.spaces - a.spaces || a.name.localeCompare(b.name));
}

/**
 * Google Maps directions link. Opens the Google Maps app on phones that have
 * it (including iPhone) and the website everywhere else; it starts from the
 * user's current location.
 */
export function directionsUrl(destination: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/** Directions destination for a tracked deck slug (e.g. "charlie-obaugh"), or null if unknown. */
export function deckDirectionsUrl(slug: string): string | null {
  const place = DECK_PLACES[slug];
  return place ? directionsUrl(place.address) : null;
}

/** Link to a lot or deck pre-selected on the Deck Map tab. */
export function mapLinkForLot(id: string): string {
  return `/map?lot=${encodeURIComponent(id)}`;
}

export function mapLinkForDeck(slug: string): string | null {
  const place = DECK_PLACES[slug];
  return place ? `/map?deck=${encodeURIComponent(place.mapKey)}` : null;
}
