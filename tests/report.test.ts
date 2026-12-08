import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { buildReportEmail, createRateLimiter, sendReportEmail, validateReport } from "@/lib/report";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

const good = { deckSlug: "ballard", problem: "open_but_full" };

describe("validateReport", () => {
  it("accepts the required fields alone", () => {
    const r = validateReport(good);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.report.deckName).toBe("Ballard Deck");
      expect(r.report.seenCount).toBeNull();
      expect(r.report.comment).toBeNull();
    }
  });

  it("rejects an unknown deck or problem", () => {
    expect(validateReport({ ...good, deckSlug: "grace" }).ok).toBe(false);
    expect(validateReport({ ...good, problem: "bad" }).ok).toBe(false);
    expect(validateReport("nope").ok).toBe(false);
  });

  it("accepts an optional whole-number count, as a number or text", () => {
    const a = validateReport({ ...good, seenCount: 20 });
    const b = validateReport({ ...good, seenCount: "20" });
    expect(a.ok && a.report.seenCount).toBe(20);
    expect(b.ok && b.report.seenCount).toBe(20);
  });

  it("rejects counts that aren't whole numbers from 0 to 5000", () => {
    for (const seenCount of [-1, 2.5, "abc", 5001]) {
      expect(validateReport({ ...good, seenCount }).ok, String(seenCount)).toBe(false);
    }
  });

  it("trims comments and rejects ones over 1000 characters", () => {
    const r = validateReport({ ...good, comment: "  level 3 is full  " });
    expect(r.ok && r.report.comment).toBe("level 3 is full");
    expect(validateReport({ ...good, comment: "x".repeat(1001) }).ok).toBe(false);
  });

  it("drops bad automatic context instead of rejecting the report", () => {
    const r = validateReport({ ...good, shownCount: "lots", shownAt: "yesterday" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.report.shownCount).toBeNull();
      expect(r.report.shownAt).toBeNull();
    }
  });
});

describe("buildReportEmail", () => {
  it("includes the deck, problem, what the site showed and what they saw", () => {
    const r = validateReport({
      ...good,
      seenCount: 0,
      comment: "Gate said full",
      shownCount: 212,
      shownAt: "2026-12-07T14:05:00Z",
    });
    if (!r.ok) throw new Error("expected valid");
    const { subject, text } = buildReportEmail(r.report);
    expect(subject).toContain("Ballard Deck");
    expect(text).toContain("Shows open spaces, but the deck is full");
    expect(text).toContain("212 open spaces");
    expect(text).toContain("9:05 AM ET");
    expect(text).toContain("Open spaces they saw: 0");
    expect(text).toContain("Gate said full");
  });
});

describe("sendReportEmail", () => {
  const report = (() => {
    const r = validateReport(good);
    if (!r.ok) throw new Error("expected valid");
    return r.report;
  })();

  it("reports not_configured without calling Resend when env vars are missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("REPORT_TO_EMAIL", "");
    const fetchMock = vi.fn();
    expect(await sendReportEmail(report, fetchMock)).toEqual({ ok: false, reason: "not_configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts to Resend with the key and recipient", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("REPORT_TO_EMAIL", "me@example.com");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "1" }), { status: 200 }));
    expect(await sendReportEmail(report, fetchMock)).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test");
    const body = JSON.parse(String(init.body));
    expect(body.to).toEqual(["me@example.com"]);
    expect(body.from).toContain("onboarding@resend.dev");
  });

  it("returns send_failed when Resend errors", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("REPORT_TO_EMAIL", "me@example.com");
    const fetchMock = vi.fn(async () => new Response("bad key", { status: 401 }));
    const r = await sendReportEmail(report, fetchMock);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("send_failed");
  });
});

describe("createRateLimiter", () => {
  it("allows up to the limit per window, then blocks, then resets", () => {
    const allow = createRateLimiter(2, 1000);
    expect(allow("a", 0)).toBe(true);
    expect(allow("a", 10)).toBe(true);
    expect(allow("a", 20)).toBe(false);
    expect(allow("b", 20)).toBe(true);
    expect(allow("a", 1500)).toBe(true);
  });
});

describe("POST /api/report", () => {
  function req(body: unknown, ip = "1.2.3.4") {
    return new NextRequest("http://localhost/api/report", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  }

  it("returns 400 for invalid input", async () => {
    const { POST } = await import("../app/api/report/route");
    expect((await POST(req({ deckSlug: "ballard" }))).status).toBe(400);
    expect((await POST(req("{not json"))).status).toBe(400);
  });

  it("returns 503 when email isn't set up", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("REPORT_TO_EMAIL", "");
    const { POST } = await import("../app/api/report/route");
    expect((await POST(req(good))).status).toBe(503);
  });

  it("sends the email and returns ok", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("REPORT_TO_EMAIL", "me@example.com");
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../app/api/report/route");
    const res = await POST(req(good));
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("silently drops submissions that fill the hidden spam field", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("REPORT_TO_EMAIL", "me@example.com");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../app/api/report/route");
    const res = await POST(req({ ...good, website: "http://spam" }));
    expect(res.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("limits each visitor to 5 reports per 10 minutes", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("REPORT_TO_EMAIL", "");
    const { POST } = await import("../app/api/report/route");
    for (let i = 0; i < 5; i++) expect((await POST(req(good, "9.9.9.9"))).status).toBe(503);
    expect((await POST(req(good, "9.9.9.9"))).status).toBe(429);
  });
});
