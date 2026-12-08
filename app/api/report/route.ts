import { NextRequest, NextResponse } from "next/server";
import { createRateLimiter, sendReportEmail, validateReport } from "@/lib/report";

export const dynamic = "force-dynamic";

const allow = createRateLimiter(5, 10 * 60 * 1000);

function clientKey(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

/** POST /api/report — email a "the count looks wrong" report to the team. */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Hidden "website" field: people never see it, simple bots fill it in.
  // Pretend it worked so the bot moves on.
  if (body && typeof body === "object" && "website" in body && (body as { website?: unknown }).website) {
    return NextResponse.json({ ok: true });
  }

  if (!allow(clientKey(req))) {
    return NextResponse.json(
      { error: "You've sent several reports in a short time. Please try again in a few minutes." },
      { status: 429 },
    );
  }

  const result = validateReport(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const sent = await sendReportEmail(result.report);
  if (!sent.ok) {
    if (sent.reason === "not_configured") {
      return NextResponse.json({ error: "Reporting isn't set up yet. Please try again later." }, { status: 503 });
    }
    console.error("[report] email send failed:", sent.detail);
    return NextResponse.json({ error: "Your report couldn't be sent. Please try again." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
