import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { promises as fs } from "fs";
import path from "path";
import {
  AP_DISTRICTS,
  INITIAL_RACES,
  LIVE_BULLETINS,
  STATEWIDE_TALLIES,
} from "@/data/ap-elections";
import {
  attachDistrictPanchayatTallies,
  buildAllDistrictPanchayatRaces,
} from "@/data/panchayat-villages";
import { buildMunicipal2026Races } from "@/data/municipal-2026";
import { buildParishad2026Races } from "@/data/parishad-2026";
import { HISTORICAL_RACES } from "@/data/historical-elections";
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  StatewideTally,
} from "@/types/election";

const ENRICHED_DISTRICTS = attachDistrictPanchayatTallies(AP_DISTRICTS);
const ALL_SEED_RACES: ElectionRace[] = [
  ...INITIAL_RACES.filter((r) => r.type !== "municipal" && r.type !== "mptc_zptc"),
  ...buildMunicipal2026Races(ENRICHED_DISTRICTS),
  ...buildParishad2026Races(ENRICHED_DISTRICTS),
  ...buildAllDistrictPanchayatRaces(ENRICHED_DISTRICTS),
  ...HISTORICAL_RACES,
];

export const RACES_CACHE_TAG = "races";

function normalizeRace(race: ElectionRace): ElectionRace {
  return {
    ...race,
    candidates: race.candidates.map((c) => ({
      ...c,
      party: (
        ["TDP", "YSRCP", "JSP", "BJP", "INC", "CPM", "IND", "OTH"].includes(
          c.party
        )
          ? c.party
          : "OTH"
      ) as ElectionRace["candidates"][number]["party"],
    })),
  };
}

const LOCAL_OVERRIDE_PATH = path.join(
  process.cwd(),
  "data",
  "live-overrides.json"
);

export function getDbMode(): "supabase" | "local-json" {
  return process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? "supabase"
    : "local-json";
}

function getSupabaseReadClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function readLocalOverrides(): Promise<Record<string, ElectionRace>> {
  try {
    const raw = await fs.readFile(LOCAL_OVERRIDE_PATH, "utf-8");
    return JSON.parse(raw) as Record<string, ElectionRace>;
  } catch {
    return {};
  }
}

async function writeLocalOverride(race: ElectionRace): Promise<void> {
  const existing = await readLocalOverrides();
  existing[race.slug] = race;
  await fs.mkdir(path.dirname(LOCAL_OVERRIDE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_OVERRIDE_PATH,
    JSON.stringify(existing, null, 2),
    "utf-8"
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapSupabaseRow(row: any): ElectionRace {
  return normalizeRace({
    id: row.id,
    slug: row.slug,
    type: row.type,
    year: row.year,
    titleEn: row.title_en,
    titleTe: row.title_te,
    subtitleEn: row.subtitle_en,
    subtitleTe: row.subtitle_te,
    districtSlug: row.district_slug,
    districtEn: row.district_en,
    districtTe: row.district_te,
    mandalEn: row.mandal_en ?? undefined,
    mandalTe: row.mandal_te ?? undefined,
    villageEn: row.village_en ?? undefined,
    villageTe: row.village_te ?? undefined,
    totalVoters: Number(row.total_voters ?? 0),
    votesPolled: Number(row.votes_polled ?? 0),
    turnout: Number(row.turnout ?? 0),
    status: row.status,
    roundsCounted: row.rounds_counted ?? undefined,
    totalRounds: row.total_rounds ?? undefined,
    isSampleData: Boolean(row.is_sample_data),
    updatedAt: row.updated_at,
    candidates: Array.isArray(row.candidates) ? row.candidates : [],
    previous: row.previous ?? undefined,
    highlightsEn: Array.isArray(row.highlights_en) ? row.highlights_en : [],
    highlightsTe: Array.isArray(row.highlights_te) ? row.highlights_te : [],
  });
}

async function fetchAllRacesUncached(): Promise<ElectionRace[]> {
  let races: ElectionRace[] = ALL_SEED_RACES.map(normalizeRace);

  const sb = getSupabaseReadClient();
  if (sb) {
    try {
      const { data, error } = await sb
        .from("election_races")
        .select("*")
        .order("updated_at", { ascending: false });
      if (!error && data && data.length > 0) {
        const dbMap = new Map<string, ElectionRace>();
        for (const r of races) dbMap.set(r.slug, r);
        for (const row of data) {
          const mapped = mapSupabaseRow(row);
          dbMap.set(mapped.slug, mapped);
        }
        races = Array.from(dbMap.values());
      }
    } catch {
      // Fall back gracefully to seeded dataset so site NEVER goes down during surge
    }
  } else {
    const overrides = await readLocalOverrides();
    const merged = new Map<string, ElectionRace>();
    for (const r of races) merged.set(r.slug, r);
    for (const [slug, race] of Object.entries(overrides)) {
      merged.set(slug, normalizeRace(race));
    }
    races = Array.from(merged.values());
  }

  return races;
}

// Cached for 30s across all concurrent requests (protects Supabase free tier under 100K+ surge).
// Immediately invalidated via revalidateTag(RACES_CACHE_TAG) when Admin publishes an update!
const getCachedAllRaces = unstable_cache(
  fetchAllRacesUncached,
  ["apverdict-all-races-v1"],
  {
    revalidate: 30,
    tags: [RACES_CACHE_TAG],
  }
);

export async function getAllRaces(filter?: {
  type?: ElectionType;
  districtSlug?: string;
  query?: string;
}): Promise<ElectionRace[]> {
  let races = await getCachedAllRaces();

  if (filter?.type) {
    races = races.filter((r) => r.type === filter.type);
  }
  if (filter?.districtSlug) {
    races = races.filter((r) => r.districtSlug === filter.districtSlug);
  }
  if (filter?.query && filter.query.trim().length > 0) {
    const q = filter.query.trim().toLowerCase();
    races = races.filter((r) => {
      const haystack = [
        r.titleEn,
        r.titleTe,
        r.subtitleEn,
        r.subtitleTe,
        r.districtEn,
        r.districtTe,
        r.mandalEn,
        r.mandalTe,
        r.villageEn,
        r.villageTe,
        r.type,
        ...r.candidates.flatMap((c) => [c.nameEn, c.nameTe, c.party]),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  return races;
}

export async function getRaceBySlug(slug: string): Promise<ElectionRace | null> {
  const all = await getAllRaces();
  return all.find((r) => r.slug === slug) ?? null;
}

export async function upsertRace(race: ElectionRace): Promise<{
  savedTo: "supabase" | "local-json";
  race: ElectionRace;
}> {
  const normalized = normalizeRace({
    ...race,
    updatedAt: new Date().toISOString(),
  });

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from("election_races").upsert({
      id: normalized.id,
      slug: normalized.slug,
      type: normalized.type,
      year: normalized.year,
      title_en: normalized.titleEn,
      title_te: normalized.titleTe,
      subtitle_en: normalized.subtitleEn,
      subtitle_te: normalized.subtitleTe,
      district_slug: normalized.districtSlug,
      district_en: normalized.districtEn,
      district_te: normalized.districtTe,
      mandal_en: normalized.mandalEn ?? null,
      mandal_te: normalized.mandalTe ?? null,
      village_en: normalized.villageEn ?? null,
      village_te: normalized.villageTe ?? null,
      total_voters: normalized.totalVoters,
      votes_polled: normalized.votesPolled,
      turnout: normalized.turnout,
      status: normalized.status,
      rounds_counted: normalized.roundsCounted ?? null,
      total_rounds: normalized.totalRounds ?? null,
      is_sample_data: Boolean(normalized.isSampleData),
      candidates: normalized.candidates,
      previous: normalized.previous ?? null,
      highlights_en: normalized.highlightsEn ?? [],
      highlights_te: normalized.highlightsTe ?? [],
      updated_at: normalized.updatedAt,
    });
    if (error) {
      throw new Error(`Supabase upsert failed: ${error.message}`);
    }
    return { savedTo: "supabase", race: normalized };
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Connect Supabase (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) in Vercel Environment Variables to save live updates in production."
    );
  }

  await writeLocalOverride(normalized);
  return { savedTo: "local-json", race: normalized };
}

export async function upsertRacesBulk(races: ElectionRace[]): Promise<{
  savedTo: "supabase" | "local-json";
  count: number;
  slugs: string[];
}> {
  const now = new Date().toISOString();
  const normalized = races.map((r) =>
    normalizeRace({
      ...r,
      updatedAt: now,
    })
  );

  const sb = getSupabaseAdminClient();
  if (sb) {
    const rows = normalized.map((r) => ({
      id: r.id,
      slug: r.slug,
      type: r.type,
      year: r.year,
      title_en: r.titleEn,
      title_te: r.titleTe,
      subtitle_en: r.subtitleEn,
      subtitle_te: r.subtitleTe,
      district_slug: r.districtSlug,
      district_en: r.districtEn,
      district_te: r.districtTe,
      mandal_en: r.mandalEn ?? null,
      mandal_te: r.mandalTe ?? null,
      village_en: r.villageEn ?? null,
      village_te: r.villageTe ?? null,
      total_voters: r.totalVoters,
      votes_polled: r.votesPolled,
      turnout: r.turnout,
      status: r.status,
      rounds_counted: r.roundsCounted ?? null,
      total_rounds: r.totalRounds ?? null,
      is_sample_data: Boolean(r.isSampleData),
      candidates: r.candidates,
      previous: r.previous ?? null,
      highlights_en: r.highlightsEn ?? [],
      highlights_te: r.highlightsTe ?? [],
      updated_at: r.updatedAt,
    }));

    const { error } = await sb.from("election_races").upsert(rows);
    if (error) {
      throw new Error(`Supabase bulk upsert failed: ${error.message}`);
    }
    return {
      savedTo: "supabase",
      count: normalized.length,
      slugs: normalized.map((r) => r.slug),
    };
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Connect Supabase (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) in Vercel Environment Variables to save bulk updates in production."
    );
  }

  const existing = await readLocalOverrides();
  for (const r of normalized) {
    existing[r.slug] = r;
  }
  await fs.mkdir(path.dirname(LOCAL_OVERRIDE_PATH), { recursive: true });
  await fs.writeFile(
    LOCAL_OVERRIDE_PATH,
    JSON.stringify(existing, null, 2),
    "utf-8"
  );

  return {
    savedTo: "local-json",
    count: normalized.length,
    slugs: normalized.map((r) => r.slug),
  };
}

export function getAllDistricts(): DistrictInfo[] {
  return ENRICHED_DISTRICTS;
}

export function getDistrictBySlug(slug: string): DistrictInfo | null {
  return ENRICHED_DISTRICTS.find((d) => d.slug === slug) ?? null;
}

export function getStatewideTallies(): Record<ElectionType, StatewideTally> {
  return STATEWIDE_TALLIES;
}

export function getLiveBulletins() {
  return LIVE_BULLETINS;
}

export function getRaceMargin(race: ElectionRace): {
  leader: ElectionRace["candidates"][number] | null;
  runnerUp: ElectionRace["candidates"][number] | null;
  margin: number;
} {
  const sorted = [...race.candidates].sort((a, b) => b.votes - a.votes);
  const leader = sorted[0] ?? null;
  const runnerUp = sorted[1] ?? null;
  const margin =
    leader && runnerUp ? leader.votes - runnerUp.votes : leader?.votes ?? 0;
  return { leader, runnerUp, margin };
}
