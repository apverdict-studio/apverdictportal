/**
 * Daily-refreshed UNOFFICIAL 2026 local-body feed.
 *
 * How the refresh works: the result is held in Next.js's data cache. Once it is older than
 * UNOFFICIAL_REFRESH_SECONDS (default 24 h), the FIRST visitor after that still gets the cached copy
 * instantly, and that visit triggers a background refetch from the sources — so the first user of
 * each day refreshes the data for everyone after them, without ever waiting on it.
 * Admins can force a refresh from the Counting Room (Sync → "refresh"), which revalidates the tag.
 *
 * If a source is unreachable or fails validation, its last committed snapshot is used and the
 * failure is reported in `sources` (shown on the page), so a bad upstream edit never reaches users.
 */
import { unstable_cache } from "next/cache";
import type { ElectionRace, WardSummary } from "@/types/election";
import { AP_DISTRICTS } from "@/data/ap-elections";
import { buildMayorChairRaces, getWardSummaries, MUNICIPAL_2026_RESULT_SOURCE } from "@/data/municipal-2026-results";
import { RURAL_2026_SNAPSHOT } from "@/data/rural-2026.snapshot";
import { fetchRuralFromApElectionResults, fetchUrbanFromWikipedia, parseRural } from "@/lib/unofficial/sources";

export const UNOFFICIAL_FEED_TAG = "unofficial-feed";
const REFRESH_SECONDS = Math.max(300, Number(process.env.UNOFFICIAL_REFRESH_SECONDS) || 86_400);

export interface FeedSourceStatus {
  name: string;
  url: string;
  ok: boolean;
  /** "live" = fetched now; "snapshot" = fallback to committed copy */
  mode: "live" | "snapshot";
  detail?: string;
  upstreamUpdated?: string | null;
}

export interface UnofficialFeed {
  summaries: WardSummary[];
  mayorRaces: ElectionRace[];
  sources: FeedSourceStatus[];
  refreshedAt: string;
}

async function buildFeed(): Promise<UnofficialFeed> {
  const refreshedAt = new Date().toISOString();
  const [urban, rural] = await Promise.allSettled([fetchUrbanFromWikipedia(), fetchRuralFromApElectionResults()]);
  const sources: FeedSourceStatus[] = [];

  let urbanSummaries: WardSummary[];
  let mayorRaces: ElectionRace[];
  if (urban.status === "fulfilled") {
    urbanSummaries = getWardSummaries(urban.value.wards, urban.value.source);
    mayorRaces = buildMayorChairRaces(AP_DISTRICTS, urban.value.heads, urban.value.source, refreshedAt);
    sources.push({ name: "Wikipedia — urban local bodies", url: urban.value.source.url ?? "", ok: true, mode: "live" });
  } else {
    urbanSummaries = getWardSummaries();
    mayorRaces = buildMayorChairRaces(AP_DISTRICTS);
    sources.push({
      name: "Wikipedia — urban local bodies",
      url: MUNICIPAL_2026_RESULT_SOURCE.url ?? "",
      ok: false,
      mode: "snapshot",
      detail: String(urban.reason instanceof Error ? urban.reason.message : urban.reason).slice(0, 200),
    });
  }

  let ruralSummaries: WardSummary[];
  if (rural.status === "fulfilled") {
    ruralSummaries = rural.value.summaries;
    sources.push({
      name: "apelectionresults.com — ZPTC / MPTC",
      url: "https://apelectionresults.com/#/local",
      ok: true,
      mode: "live",
      upstreamUpdated: rural.value.updated,
    });
  } else {
    const snap = parseRural(RURAL_2026_SNAPSHOT, "apelectionresults.com");
    ruralSummaries = snap.summaries;
    sources.push({
      name: "apelectionresults.com — ZPTC / MPTC",
      url: "https://apelectionresults.com/#/local",
      ok: false,
      mode: "snapshot",
      upstreamUpdated: snap.updated,
      detail: String(rural.reason instanceof Error ? rural.reason.message : rural.reason).slice(0, 200),
    });
  }

  for (const s of sources) {
    if (!s.ok) console.error(`[unofficial-feed] ${s.name} fell back to snapshot: ${s.detail}`);
  }

  return { summaries: [...urbanSummaries, ...ruralSummaries], mayorRaces, sources, refreshedAt };
}

export const getUnofficialFeed = unstable_cache(buildFeed, ["unofficial-feed-v1"], {
  revalidate: REFRESH_SECONDS,
  tags: [UNOFFICIAL_FEED_TAG],
});
