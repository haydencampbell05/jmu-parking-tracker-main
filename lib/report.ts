/**
 * "Report an issue with the count" — validation, email formatting and
 * sending. Kept separate from the API route so it can be unit tested.
 *
 * Reports are emailed through Resend (https://resend.com) using its plain
 * HTTP API, so no extra npm package is needed. Required env vars:
 *   RESEND_API_KEY      — Resend API key (server-side only)
 *   REPORT_TO_EMAIL     — where reports are sent
 *   REPORT_FROM_EMAIL   — optional sender, defaults to Resend's test sender
 */

import { DateTime } from "luxon";
import { DECK_PLACES } from "./lots";

export const PROBLEM_TYPES = {
  open_but_full: "Shows open spaces, but the deck is full",
  full_but_open: "Shows full, but there are open spaces",
  number_off: "The number seems off",
  other: "Something else",
} as const;

export type ProblemType = keyof typeof PROBLEM_TYPES;

export const MAX_COMMENT_LENGTH = 1000;
export const MAX_SEEN_COUNT = 5000;

export interface CountReport {
  deckSlug: string;
  deckName: string;
  problem: ProblemType;
  /** Optional: how many open spaces the person saw. */
  seenCount: number | null;
  /** Optional free-text comment. */
  comment: string | null;
  /** The count the site was showing when they opened the form. */
  shownCount: number | null;
  /** When that shown count was collected (ISO). */
  shownAt: string | null;
}

export type ValidationResult = { ok: true; report: CountReport } | { ok: false; error: string };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function optionalInt(v: unknown, max: number): number | null | "invalid" {
  if (v === undefined || v === null || v === "") return null;
  const n = typeof v === "string" ? Number(v.trim()) : v;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > max) return "invalid";
  return n;
}

export function validateReport(body: unknown): ValidationResult {
  if (!isRecord(body)) return { ok: false, error: "Invalid request." };

  const deckSlug = typeof body.deckSlug === "string" ? body.deckSlug : "";
  const deck = DECK_PLACES[deckSlug];
  if (!deck) return { ok: false, error: "Please choose a deck." };

  const problem = body.problem;
  if (typeof problem !== "string" || !(problem in PROBLEM_TYPES)) {
    return { ok: false, error: "Please choose what's wrong." };
  }

  const seenCount = optionalInt(body.seenCount, MAX_SEEN_COUNT);
  if (seenCount === "invalid") {
    return { ok: false, error: `Open spaces you saw must be a whole number from 0 to ${MAX_SEEN_COUNT}.` };
  }

  let comment: string | null = null;
  if (body.comment !== undefined && body.comment !== null) {
    if (typeof body.comment !== "string") return { ok: false, error: "Invalid comment." };
    const trimmed = body.comment.trim();
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      return { ok: false, error: `Comments can be up to ${MAX_COMMENT_LENGTH} characters.` };
    }
    comment = trimmed || null;
  }

  // Context the form sends automatically. Bad values are dropped, not rejected.
  const shown = optionalInt(body.shownCount, 100_000);
  const shownCount = shown === "invalid" ? null : shown;
  const shownAt =
    typeof body.shownAt === "string" && DateTime.fromISO(body.shownAt).isValid ? body.shownAt : null;

  return {
    ok: true,
    report: {
      deckSlug,
      deckName: deck.name,
      problem: problem as ProblemType,
      seenCount,
      comment,
      shownCount,
      shownAt,
    },
  };
}

function formatEt(iso: string | null, now = false): string {
  const dt = now ? DateTime.now() : iso ? DateTime.fromISO(iso) : null;
  if (!dt || !dt.isValid) return "unknown time";
  return dt.setZone("America/New_York").toFormat("ccc, LLL d 'at' h:mm a 'ET'");
}

export function buildReportEmail(report: CountReport): { subject: string; text: string } {
  const subject = `Count issue: ${report.deckName} — ${PROBLEM_TYPES[report.problem]}`;
  const lines = [
    `Someone reported a problem with a parking count on JMU Parking Tracker.`,
    ``,
    `Deck: ${report.deckName}`,
    `Problem: ${PROBLEM_TYPES[report.problem]}`,
    `Site was showing: ${
      report.shownCount === null ? "no reading" : `${report.shownCount} open spaces`
    } (collected ${formatEt(report.shownAt)})`,
    `Open spaces they saw: ${report.seenCount === null ? "not given" : report.seenCount}`,
    `Comment: ${report.comment ?? "none"}`,
    ``,
    `Reported ${formatEt(null, true)}.`,
  ];
  return { subject, text: lines.join("\n") };
}

export type SendResult = { ok: true } | { ok: false; reason: "not_configured" | "send_failed"; detail?: string };

export async function sendReportEmail(report: CountReport, fetchImpl: typeof fetch = fetch): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.REPORT_TO_EMAIL;
  if (!apiKey || !to) return { ok: false, reason: "not_configured" };

  const from = process.env.REPORT_FROM_EMAIL || "JMU Parking Tracker <onboarding@resend.dev>";
  const { subject, text } = buildReportEmail(report);

  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: to.split(",").map((e) => e.trim()).filter(Boolean), subject, text }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return { ok: false, reason: "send_failed", detail: `HTTP ${res.status} ${detail}`.trim() };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: "send_failed", detail: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Simple per-visitor limit: at most `limit` reports per `windowMs`.
 * In memory, so it resets when Vercel starts a new server instance — it's
 * a speed bump against someone spamming the form, not a hard guarantee.
 */
export function createRateLimiter(limit = 5, windowMs = 10 * 60 * 1000) {
  const hits = new Map<string, number[]>();
  return function allow(key: string, now = Date.now()): boolean {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) {
      // Keep memory bounded: drop the oldest keys.
      for (const k of Array.from(hits.keys()).slice(0, 1000)) hits.delete(k);
    }
    return true;
  };
}
