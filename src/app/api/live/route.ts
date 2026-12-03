import { NextResponse } from "next/server";
import { getAllRaces, getUnofficialStatus, getWardSummaries } from "@/lib/db";
import { getGpDistrictSummaries } from "@/lib/unofficial/gp-feed";
import { activeLiveWindow, IDLE_REFRESH_SECONDS } from "@/lib/live-schedule";

export const dynamic = "force-dynamic";

/**
 * What an open browser tab polls for: live (2026) results + unofficial per-body tallies + live GP district summaries.
 * CDN-cached briefly so thousands of open tabs cost one origin request per window.
 */
export async function GET() {
  const live = activeLiveWindow();
  const [races, summaries, status, gpDistrictSummaries] = await Promise.all([
    getAllRaces({ year: 2026 }),
    getWardSummaries(),
    getUnofficialStatus(),
    getGpDistrictSummaries(),
  ]);
  return NextResponse.json(
    { races, summaries, gpDistrictSummaries, unofficialStatus: status, liveWindow: live, serverTime: new Date().toISOString() },
    {
      headers: {
        "Cache-Control": live
          ? "public, max-age=10, s-maxage=20, stale-while-revalidate=60"
          : `public, max-age=${IDLE_REFRESH_SECONDS}, s-maxage=${IDLE_REFRESH_SECONDS}, stale-while-revalidate=${IDLE_REFRESH_SECONDS}`,
      },
    }
  );
}
