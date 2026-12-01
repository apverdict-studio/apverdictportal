import { NextResponse } from "next/server";
import { getAllRaces, getUnofficialStatus, getWardSummaries } from "@/lib/db";
import { activeLiveWindow } from "@/lib/live-schedule";

export const dynamic = "force-dynamic";

/**
 * What an open browser tab polls for: live (2026) results + the unofficial per-body tallies.
 * CDN-cached briefly so thousands of open tabs cost one origin request per window.
 */
export async function GET() {
  const live = activeLiveWindow();
  const [races, summaries, status] = await Promise.all([getAllRaces({ year: 2026 }), getWardSummaries(), getUnofficialStatus()]);
  return NextResponse.json(
    { races, summaries, unofficialStatus: status, liveWindow: live, serverTime: new Date().toISOString() },
    {
      headers: {
        "Cache-Control": live
          ? "public, max-age=10, s-maxage=20, stale-while-revalidate=60"
          : "public, max-age=60, s-maxage=90, stale-while-revalidate=300",
      },
    }
  );
}
