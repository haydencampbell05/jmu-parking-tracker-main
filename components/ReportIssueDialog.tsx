"use client";

import { useEffect, useRef, useState } from "react";
import { formatClockTime } from "@/lib/time";

// Kept in sync with PROBLEM_TYPES in lib/report.ts (that file is server-side).
const PROBLEMS: { value: string; label: string }[] = [
  { value: "open_but_full", label: "Shows open spaces, but the deck is full" },
  { value: "full_but_open", label: "Shows full, but there are open spaces" },
  { value: "number_off", label: "The number seems off" },
  { value: "other", label: "Something else" },
];

export interface ReportableDeck {
  slug: string;
  displayName: string;
  availableSpaces: number | null;
  observedAt: string | null;
}

type SubmitState = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

export function ReportIssueDialog({
  decks,
  deckSlug,
  onClose,
}: {
  decks: ReportableDeck[];
  /** Deck to report on; null = dialog closed. */
  deckSlug: string | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [slug, setSlug] = useState("");
  const [problem, setProblem] = useState("");
  const [seenCount, setSeenCount] = useState("");
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState(""); // hidden spam trap
  const [state, setState] = useState<SubmitState>({ kind: "idle" });
  // The count shown when the form opened, so the email says what the person was looking at.
  const [snapshot, setSnapshot] = useState<{ count: number | null; at: string | null }>({ count: null, at: null });

  const open = deckSlug !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const deck = decks.find((d) => d.slug === deckSlug);
      setSlug(deckSlug ?? "");
      setProblem("");
      setSeenCount("");
      setComment("");
      setWebsite("");
      setState({ kind: "idle" });
      setSnapshot({ count: deck?.availableSpaces ?? null, at: deck?.observedAt ?? null });
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    // Only react to opening/closing, not to live count updates while it's open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, deckSlug]);

  function changeDeck(next: string) {
    setSlug(next);
    const deck = decks.find((d) => d.slug === next);
    setSnapshot({ count: deck?.availableSpaces ?? null, at: deck?.observedAt ?? null });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!problem) {
      setState({ kind: "error", message: "Please choose what's wrong." });
      return;
    }
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deckSlug: slug,
          problem,
          seenCount: seenCount.trim() === "" ? null : seenCount.trim(),
          comment: comment.trim() || null,
          shownCount: snapshot.count,
          shownAt: snapshot.at,
          website,
        }),
      });
      if (res.ok) {
        setState({ kind: "sent" });
        return;
      }
      let message = "Your report couldn't be sent. Please try again.";
      try {
        const body = await res.json();
        if (typeof body?.error === "string") message = body.error;
      } catch {
        // keep the generic message
      }
      setState({ kind: "error", message });
    } catch {
      setState({ kind: "error", message: "Could not reach the server. Check your connection and try again." });
    }
  }

  const deckName = decks.find((d) => d.slug === slug)?.displayName ?? "this deck";
  const inputClass =
    "w-full rounded-lg border px-3 py-2 text-sm bg-[color:var(--card)] text-[color:var(--text-primary)] border-[color:var(--border)] focus:outline-none focus:ring-2 focus:ring-jmu-gold";

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        // Click on the dimmed backdrop closes the dialog.
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="report-title"
      className="w-[min(32rem,calc(100vw-2rem))] rounded-2xl border p-0 text-[color:var(--text-primary)] backdrop:bg-black/50"
      style={{ background: "var(--card)", borderColor: "var(--border)" }}
    >
      {state.kind === "sent" ? (
        <div className="p-6">
          <h2 id="report-title" className="text-lg font-bold">
            Thanks for the report
          </h2>
          <p className="mt-2 text-sm text-[color:var(--text-secondary)]">
            We&apos;ll check the {deckName} count. Your report helps keep the numbers accurate.
          </p>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-jmu-purple px-4 py-2 text-sm font-semibold text-white hover:bg-jmu-purpledark"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="p-6" noValidate>
          <h2 id="report-title" className="text-lg font-bold">
            Report an issue with the count
          </h2>
          <p className="mt-1 text-sm text-[color:var(--text-secondary)]">
            Seeing something different from what the site shows? Let us know.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="report-deck" className="mb-1 block text-sm font-semibold">
                Deck
              </label>
              <select id="report-deck" value={slug} onChange={(e) => changeDeck(e.target.value)} className={inputClass}>
                {decks.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.displayName}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-[color:var(--text-muted)]">
                The site showed{" "}
                {snapshot.count === null ? "no reading" : `${snapshot.count.toLocaleString()} open spaces`}
                {snapshot.at ? ` (updated ${formatClockTime(snapshot.at)})` : ""}.
              </p>
            </div>

            <fieldset>
              <legend className="mb-1 text-sm font-semibold">What&apos;s wrong?</legend>
              <div className="space-y-1.5">
                {PROBLEMS.map((p) => (
                  <label key={p.value} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="problem"
                      value={p.value}
                      checked={problem === p.value}
                      onChange={() => setProblem(p.value)}
                      className="accent-jmu-purple"
                    />
                    {p.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="report-seen" className="mb-1 block text-sm font-semibold">
                Open spaces you saw <span className="font-normal text-[color:var(--text-muted)]">(optional)</span>
              </label>
              <input
                id="report-seen"
                type="number"
                inputMode="numeric"
                min={0}
                max={5000}
                step={1}
                value={seenCount}
                onChange={(e) => setSeenCount(e.target.value)}
                placeholder="e.g. 20"
                className={`${inputClass} max-w-[10rem]`}
              />
            </div>

            <div>
              <label htmlFor="report-comment" className="mb-1 block text-sm font-semibold">
                Comment <span className="font-normal text-[color:var(--text-muted)]">(optional)</span>
              </label>
              <textarea
                id="report-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Anything else we should know?"
                className={inputClass}
              />
            </div>

            {/* Spam trap: hidden from people and screen readers. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                Website
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </label>
            </div>
          </div>

          {state.kind === "error" && (
            <p role="alert" className="mt-4 text-sm font-medium text-red-600">
              {state.message}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-[color:var(--text-secondary)] hover:bg-black/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={state.kind === "sending"}
              className="rounded-lg bg-jmu-purple px-4 py-2 text-sm font-semibold text-white hover:bg-jmu-purpledark disabled:opacity-60"
            >
              {state.kind === "sending" ? "Sending…" : "Send report"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
