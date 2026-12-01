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
import { REPORTED_PANCHAYAT_2026, type ReportedPanchayatPhase } from "@/data/panchayat-2026.reported";
import { activeLiveWindow } from "@/lib/live-schedule";
import { createClient } from "@supabase/supabase-js";

/**
 * Party-backed sarpanch tallies entered in the Counting Room (Supabase table reported_tallies).
 * They override the hand-maintained file per phase, so counting-day updates need no redeploy.
 */
async function fetchReportedTalliesFromDb(): Promise<ReportedPanchayatPhase[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await sb
    .from("reported_tallies")
    .select("phase, polled_on, notified, counted, won, sources, as_of")
    .eq("election_type", "panchayat")
    .eq("year", 2026);
  if (error) throw new Error(`reported_tallies: ${error.message}`);
  return (data ?? []).map((r) => ({
    phase: r.phase,
    polledOn: r.polled_on,
    notified: r.notified,
    counted: r.counted,
    won: r.won,
    asOf: r.as_of,
    sources: Array.isArray(r.sources) ? r.sources : [],
  }));
}

/** Statewide party-backed sarpanch tallies per phase (media-reported). */
function panchayatSummaries(phases: ReportedPanchayatPhase[]): WardSummary[] {
  return phases.map((p) => ({
    slug: `gp-phase-${p.phase}-2026`,
    level: "gp" as const,
    gpPhase: p.phase,
    nameEn: `Phase ${p.phase} · ${new Date(p.polledOn).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
    districtSlug: "statewide",
    wards: p.counted,
    won: p.won,
    source: {
      kind: "media" as const,
      label: `Media reports: ${p.sources.map((s) => s.label).join(", ")} (as of ${p.asOf})`,
      url: p.sources[0]?.url,
    },
  }));
}

export const UNOFFICIAL_FEED_TAG = "unofficial-feed";
const REFRESH_SECONDS = Math.max(300, Number(process.env.UNOFFICIAL_REFRESH_SECONDS) || 86_400);

export interface FeedSourceStatus {
  name: string;
  url: string;
  ok: boolean;
  /** "live" = fetched now; "snapshot" = fallback to committed copy; "manual" = maintained by hand */
  mode: "live" | "snapshot" | "manual";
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
  const [urban, rural, dbTallies] = await Promise.allSettled([
    fetchUrbanFromWikipedia(),
    fetchRuralFromApElectionResults(),
    fetchReportedTalliesFromDb(),
  ]);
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
      name: "News reports (ETV Bharat) — ZPTC / MPTC",
      url: "https://www.etvbharat.com/te/andhra-pradesh",
      ok: true,
      mode: "live",
      upstreamUpdated: rural.value.updated,
      detail: rural.value.newFields.length
        ? `New data published upstream (not yet used): ${rural.value.newFields.join(", ")}`
        : undefined,
    });
    if (rural.value.newFields.length) {
      console.warn("[unofficial-feed] rural.json has new fields:", rural.value.newFields);
    }
  } else {
    const snap = parseRural(RURAL_2026_SNAPSHOT, "News reports");
    ruralSummaries = snap.summaries;
    sources.push({
      name: "News reports (ETV Bharat) — ZPTC / MPTC",
      url: "https://www.etvbharat.com/te/andhra-pradesh",
      ok: false,
      mode: "snapshot",
      upstreamUpdated: snap.updated,
      detail: String(rural.reason instanceof Error ? rural.reason.message : rural.reason).slice(0, 200),
    });
  }

  for (const s of sources) {
    if (!s.ok) console.error(`[unofficial-feed] ${s.name} fell back to snapshot: ${s.detail}`);
  }

  // Sarpanch: file entries, overridden per phase by anything entered in the Counting Room.
  const byPhase = new Map(REPORTED_PANCHAYAT_2026.map((p) => [p.phase, p]));
  if (dbTallies.status === "fulfilled") {
    for (const p of dbTallies.value) byPhase.set(p.phase, p);
  } else {
    console.error("[unofficial-feed] reported_tallies not readable:", dbTallies.reason);
  }
  const phases = [...byPhase.values()].sort((a, b) => a.phase - b.phase);
  const latest = phases[phases.length - 1];
  sources.push({
    name: "Media reports — Sarpanch (party-backed)",
    url: latest?.sources[0]?.url ?? "",
    ok: true,
    mode: "manual",
    upstreamUpdated: latest?.asOf ?? null,
  });

  return { summaries: [...urbanSummaries, ...ruralSummaries, ...panchayatSummaries(phases)], mayorRaces, sources, refreshedAt };
}

const LIVE_REFRESH_SECONDS = Math.max(60, Number(process.env.LIVE_REFRESH_SECONDS) || 300);

const getDailyFeed = unstable_cache(buildFeed, ["unofficial-feed-v2"], {
  revalidate: REFRESH_SECONDS,
  tags: [UNOFFICIAL_FEED_TAG],
});

/** Counting-day copy: same sources, refreshed every LIVE_REFRESH_SECONDS (default 5 min). */
const getLiveFeed = unstable_cache(buildFeed, ["unofficial-feed-live-v2"], {
  revalidate: LIVE_REFRESH_SECONDS,
  tags: [UNOFFICIAL_FEED_TAG],
});

/** Uses the fast-refreshing copy automatically inside a counting window (see lib/live-schedule.ts). */
export function getUnofficialFeed(): Promise<UnofficialFeed> {
  return activeLiveWindow() ? getLiveFeed() : getDailyFeed();
}
