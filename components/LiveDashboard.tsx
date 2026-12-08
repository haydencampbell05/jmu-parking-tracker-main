"use client";

import { useEffect, useState } from "react";
import { DeckCard, type LiveDeck } from "./DeckCard";
import { DeckList } from "./DeckList";
import { ReportIssueDialog } from "./ReportIssueDialog";
import { fetchApi, friendlyApiErrorMessage, type ApiError } from "@/lib/fetchJson";
import { onCollected } from "@/lib/collectBus";

interface LiveApiDeck {
  slug: string;
  displayName: string;
  sortOrder: number;
  capacity: number | null;
  methodology: "capacity" | "absolute";
  availableSpaces: number | null;
  status: LiveDeck["status"];
  observedAt: string | null;
}

interface LiveApiResponse {
  decks: LiveApiDeck[];
}

const POLL_MS = 60_000;
const VIEW_KEY = "live-view";

type View = "cards" | "list";

function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const options: { value: View; label: string }[] = [
    { value: "cards", label: "Cards" },
    { value: "list", label: "List" },
  ];
  return (
    <div
      role="group"
      aria-label="Show live availability as"
      className="inline-flex rounded-lg border p-0.5"
      style={{ borderColor: "var(--border)" }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={view === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1 text-sm font-semibold transition-colors ${
            view === o.value
              ? "bg-jmu-purple text-white"
              : "text-[color:var(--text-secondary)] hover:text-jmu-purple"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function LiveDashboard() {
  const [decks, setDecks] = useState<LiveApiDeck[] | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [view, setView] = useState<View>("cards");
  const [reportSlug, setReportSlug] = useState<string | null>(null);

  // Remember the Cards/List choice on this device (best effort).
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY);
      if (saved === "cards" || saved === "list") setView(saved);
    } catch {
      // storage unavailable — default view is fine
    }
  }, []);

  function changeView(next: View) {
    setView(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const { data, error } = await fetchApi<LiveApiResponse>("/api/live");
      if (cancelled) return;
      if (data) {
        setDecks(data.decks);
        setError(null);
      } else {
        setError(error);
      }
    }

    load();
    const id = setInterval(load, POLL_MS);
    const off = onCollected(load);
    return () => {
      cancelled = true;
      clearInterval(id);
      off();
    };
  }, []);

  if (error) {
    return <p className="text-sm text-[color:var(--text-muted)]">{friendlyApiErrorMessage(error)}</p>;
  }

  if (!decks) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="card h-40 animate-pulse p-5" />
        ))}
      </div>
    );
  }

  const noReadingsAtAll = decks.every((d) => d.availableSpaces === null);
  if (noReadingsAtAll) {
    return (
      <p className="text-sm text-[color:var(--text-muted)]">
        No readings collected yet. Once the collector runs (see Data Information below for how to start
        it), current availability will appear here immediately.
      </p>
    );
  }

  const bestSlug = decks
    .filter((d) => d.availableSpaces !== null)
    .sort((a, b) => (b.availableSpaces ?? 0) - (a.availableSpaces ?? 0))[0]?.slug;

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <ViewToggle view={view} onChange={changeView} />
      </div>
      {view === "cards" ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {decks.map((deck) => (
            <DeckCard
              key={deck.slug}
              deck={{ ...deck, isBest: deck.slug === bestSlug && deck.availableSpaces !== null }}
              onReport={setReportSlug}
            />
          ))}
        </div>
      ) : (
        <DeckList decks={decks} onReport={setReportSlug} />
      )}
      <p className="mt-3 text-xs text-[color:var(--text-muted)]">Updates approximately every minute.</p>
      <ReportIssueDialog decks={decks} deckSlug={reportSlug} onClose={() => setReportSlug(null)} />
    </div>
  );
}
