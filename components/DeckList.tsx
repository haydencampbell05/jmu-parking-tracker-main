"use client";

import { useMemo, useState } from "react";
import { deckColor } from "@/lib/colors";
import { formatClockTime } from "@/lib/time";
import { deckDirectionsUrl, directionsUrl, lotsForList, mapLinkForDeck, mapLinkForLot } from "@/lib/lots";
import { StatusBadge } from "./StatusBadge";
import type { AvailabilityStatus } from "@/lib/types";
import { percentFull, sortDecks, type SortKey } from "@/lib/deckSort";

export interface ListDeck {
  slug: string;
  displayName: string;
  capacity: number | null;
  availableSpaces: number | null;
  status: AvailabilityStatus;
  observedAt: string | null;
}

const linkClass = "font-semibold text-jmu-purple underline-offset-2 hover:underline dark:text-jmu-gold";

export function DeckList({ decks, onReport }: { decks: ListDeck[]; onReport?: (slug: string) => void }) {
  const [sort, setSort] = useState<SortKey>("open");
  const sorted = useMemo(() => sortDecks(decks, sort), [decks, sort]);
  const lots = useMemo(() => lotsForList(), []);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label htmlFor="deck-sort" className="text-sm font-medium text-[color:var(--text-secondary)]">
          Sort by
        </label>
        <select
          id="deck-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="card px-3 py-1.5 text-sm"
        >
          <option value="open">Most open spaces</option>
          <option value="percent">Least full (percent)</option>
        </select>
      </div>

      <ol className="space-y-2" aria-label="Commuter decks with live counts">
        {sorted.map((deck, i) => {
          const pct = percentFull(deck);
          const directions = deckDirectionsUrl(deck.slug);
          const mapLink = mapLinkForDeck(deck.slug);
          return (
            <li key={deck.slug} className="card flex flex-wrap items-center gap-x-5 gap-y-2 p-4">
              <div className="flex min-w-0 flex-1 basis-[60%] items-center gap-3 sm:basis-auto sm:min-w-[12rem]">
                <span className="w-5 text-right text-sm font-bold tabular-nums text-[color:var(--text-muted)]">
                  {deck.availableSpaces === null ? "–" : i + 1}
                </span>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: deckColor(deck.slug) }}
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-semibold">{deck.displayName}</h3>
                  <p className="text-xs text-[color:var(--text-muted)]">
                    {deck.observedAt ? `Updated ${formatClockTime(deck.observedAt)}` : "No data yet"}
                  </p>
                </div>
              </div>

              <div className="text-right sm:w-28 sm:text-left">
                <span className="text-2xl font-bold tabular-nums">
                  {deck.availableSpaces !== null ? deck.availableSpaces.toLocaleString() : "—"}
                </span>
                <span className="ml-1 text-xs text-[color:var(--text-muted)]">open</span>
              </div>

              <div className="w-full sm:w-40">
                {pct !== null ? (
                  <>
                    <div className="text-xs text-[color:var(--text-secondary)]">{Math.round(pct * 100)}% full</div>
                    <div
                      className="mt-1 h-1.5 w-full overflow-hidden rounded-full"
                      style={{ background: "var(--gridline)" }}
                      aria-hidden="true"
                    >
                      <div className="h-full rounded-full bg-jmu-purple" style={{ width: `${pct * 100}%` }} />
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[color:var(--text-muted)]">
                    {deck.availableSpaces === null ? "No reading" : "% full unavailable (capacity unconfirmed)"}
                  </div>
                )}
              </div>

              <div className="sm:w-44">
                <StatusBadge status={deck.status} size="sm" />
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {directions && (
                  <a href={directions} target="_blank" rel="noopener" className={linkClass}>
                    Directions
                  </a>
                )}
                {mapLink && (
                  <a href={mapLink} className={linkClass}>
                    Map
                  </a>
                )}
                {onReport && (
                  <button type="button" onClick={() => onReport(deck.slug)} className={linkClass}>
                    Report an issue
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <h3 className="mt-8 text-base font-bold">Visitor &amp; pay parking</h3>
      <p className="mt-0.5 text-sm text-[color:var(--text-secondary)]">
        No live count: JMU doesn&apos;t publish space counts for these lots.
      </p>
      <ul className="mt-3 space-y-2" aria-label="Visitor and pay parking lots">
        {lots.map((lot) => (
          <li key={lot.id} className="card flex flex-wrap items-center gap-x-5 gap-y-2 p-4">
            <div className="flex min-w-0 flex-1 basis-[60%] items-center gap-3 sm:basis-auto sm:min-w-[12rem]">
              <span
                aria-hidden="true"
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  lot.kind === "pay" ? "bg-jmu-gold text-jmu-purpledark" : "bg-[#a8620f] text-white"
                }`}
              >
                {lot.kind === "pay" ? "$" : "V"}
              </span>
              <div>
                <h4 className="font-semibold">{lot.name}</h4>
                <p className="text-xs text-[color:var(--text-muted)]">{lot.location}</p>
              </div>
            </div>
            <div className="text-right text-sm text-[color:var(--text-secondary)] sm:w-28 sm:text-left">
              {lot.spaces} {lot.kind === "pay" ? "pay" : "visitor"} space{lot.spaces === 1 ? "" : "s"}
            </div>
            <div className="hidden text-xs font-semibold uppercase tracking-wide text-[color:var(--text-muted)] sm:block sm:w-40">
              No live count
            </div>
            <div className="hidden text-xs text-[color:var(--text-secondary)] sm:block sm:w-44">
              {lot.kind === "pay" ? "Pay parking" : "Visitor parking (free permit)"}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <a href={directionsUrl(lot.directions)} target="_blank" rel="noopener" className={linkClass}>
                Directions
              </a>
              <a href={mapLinkForLot(lot.id)} className={linkClass}>
                Details on map
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
