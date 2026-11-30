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
import { PANCHAYAT_PHASE_TALLIES } from "@/data/panchayat-villages";
import {
  buildMunicipal2026Races,
  MUNICIPAL_SUB_TALLIES,
} from "@/data/municipal-2026";
import {
  buildParishad2026Races,
  PARISHAD_SUB_TALLIES,
} from "@/data/parishad-2026";
import {
  AVAILABLE_YEARS_BY_TAB,
  HISTORICAL_RACES,
  HISTORICAL_TALLIES,
} from "@/data/historical-elections";
import { isSampleMode, LOCAL_BODY_TYPES } from "@/lib/data-mode";
import {
  attachDerivedPanchayatTallies,
  deriveTally,
  isFinalStatus,
  raceLeader,
} from "@/lib/tally";
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  StatewideTally,
  TallyBook,
} from "@/types/election";

/** Districts with SEEDED (illustrative) panchayat tallies — sample mode only. */
const SAMPLE_DISTRICTS = attachDistrictPanchayatTallies(AP_DISTRICTS);

/**
 * Seeded races. Every local-body record (Panchayat / Municipal / MPTC-ZPTC, 2021 & 2026)
 * is hand-written demo data and is flagged isSampleData so it can be filtered out.
 * Assembly & Lok Sabha constituency records are real ECI results (spot-checked margins).
 */
const ALL_SEED_RACES: ElectionRace[] = [
  ...INITIAL_RACES.filter((r) => r.type !== "municipal" && r.type !== "mptc_zptc"),
  ...buildMunicipal2026Races(SAMPLE_DISTRICTS),
  ...buildParishad2026Races(SAMPLE_DISTRICTS),
  ...buildAllDistrictPanchayatRaces(SAMPLE_DISTRICTS),
  ...HISTORICAL_RACES,
].map((r) => ({
  ...r,
  isSampleData: LOCAL_BODY_TYPES.has(r.type) ? true : Boolean(r.isSampleData),
}));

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
  if (!url) return null;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    // The anon key is read-only under RLS, so writes would silently fail. Say so clearly.
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set — the Counting Room cannot save results. Add it in Vercel → Settings → Environment Variables."
    );
  }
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

  // Data honesty gate: demo records never reach the public site unless explicitly enabled.
  if (!isSampleMode()) {
    races = races.filter((r) => !r.isSampleData);
  }

  return races;
}

// Cached for 30s across all concurrent requests (protects Supabase free tier under 100K+ surge).
// Immediately invalidated via revalidateTag(RACES_CACHE_TAG) when Admin publishes an update!
const getCachedAllRaces = unstable_cache(
  fetchAllRacesUncached,
  ["apverdict-all-races-v2", isSampleMode() ? "sample" : "live"],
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

/**
 * Districts. In live mode these carry NO panchayat tallies — callers derive them from
 * recorded races via lib/tally.ts. In sample mode they carry the seeded demo tallies.
 */
export function getAllDistricts(): DistrictInfo[] {
  return isSampleMode() ? SAMPLE_DISTRICTS : AP_DISTRICTS;
}

/** Districts with panchayat2026 tallies: seeded in sample mode, derived from `races` otherwise. */
export function getDistrictsWithResults(races: ElectionRace[]): DistrictInfo[] {
  return isSampleMode() ? SAMPLE_DISTRICTS : attachDerivedPanchayatTallies(AP_DISTRICTS, races);
}

export function getDistrictBySlug(slug: string): DistrictInfo | null {
  return getAllDistricts().find((d) => d.slug === slug) ?? null;
}

const LIVE_SUBTITLE = {
  en: "Tallied only from results recorded on APVerdict · Cross-check on sec.ap.gov.in",
  te: "APVerdictలో నమోదైన ఫలితాల ఆధారంగా మాత్రమే లెక్కించబడింది · sec.ap.gov.in లో సరిచూసుకోండి",
};

/** Strip seeded numbers from a 2026 local-body tally, keeping only its titles & seat totals. */
function toLiveTemplate(t: StatewideTally): StatewideTally {
  return {
    ...t,
    subtitleEn: LIVE_SUBTITLE.en,
    subtitleTe: LIVE_SUBTITLE.te,
    declaredSeats: 0,
    turnoutPct: 0,
    standings: [],
    isLivePreview: true,
    isSample: false,
    deriveFromRaces: true,
    hasBaseline: false,
  };
}

function markSample(t: StatewideTally): StatewideTally {
  return { ...t, isSample: true, hasBaseline: false };
}

function mapValues<K extends string | number, V>(
  obj: Record<K, V>,
  fn: (v: V) => V
): Record<K, V> {
  const out = {} as Record<K, V>;
  for (const k of Object.keys(obj) as K[]) out[k] = fn(obj[k]);
  return out;
}

/**
 * Statewide tallies. Assembly & Lok Sabha 2024 are certified ECI totals. Local-body 2026
 * tallies are derived from `races` (pass the result of getAllRaces()) in live mode.
 */
export function getStatewideTallies(
  races: ElectionRace[] = []
): Record<ElectionType, StatewideTally> {
  if (isSampleMode()) {
    return mapValues(STATEWIDE_TALLIES, (t) =>
      LOCAL_BODY_TYPES.has(t.type) ? markSample(t) : t
    );
  }
  return mapValues(STATEWIDE_TALLIES, (t) => {
    if (!LOCAL_BODY_TYPES.has(t.type)) return { ...t, hasBaseline: true };
    return deriveTally(
      toLiveTemplate(t),
      races.filter((r) => r.type === t.type && r.year === t.year)
    );
  });
}

/** Everything the home page needs to render tallies for every tab / year / sub-tab. */
export function getTallyBook(): TallyBook {
  const sample = isSampleMode();
  const historical: TallyBook["historical"] = {};
  for (const [key, t] of Object.entries(HISTORICAL_TALLIES)) {
    if (!t) continue;
    if (LOCAL_BODY_TYPES.has(t.type)) {
      // 2021 local-body archive numbers are unsourced estimates → sample only.
      if (sample) historical[key] = markSample(t);
    } else {
      historical[key] = { ...t, hasBaseline: true };
    }
  }

  const availableYears = { ...AVAILABLE_YEARS_BY_TAB };
  if (!sample) {
    for (const type of Object.keys(availableYears) as ElectionType[]) {
      if (LOCAL_BODY_TYPES.has(type)) availableYears[type] = [2026];
    }
  }

  const prep = sample ? markSample : toLiveTemplate;
  return {
    sampleMode: sample,
    panchayatPhases: mapValues(PANCHAYAT_PHASE_TALLIES, prep),
    municipalSubs: mapValues(MUNICIPAL_SUB_TALLIES, prep),
    parishadSubs: mapValues(PARISHAD_SUB_TALLIES, prep),
    historical,
    availableYears,
  };
}

/**
 * Ticker bulletins. In live mode they are generated from the most recently updated
 * real results — nothing is hand-written.
 */
export function getLiveBulletins(races: ElectionRace[] = []) {
  if (isSampleMode()) return LIVE_BULLETINS;

  const recent = races
    .filter((r) => r.year === 2026 && r.status !== "upcoming")
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6);

  const bulletins = recent.flatMap((r) => {
    const leader = raceLeader(r);
    if (!leader) return [];
    const { margin } = getRaceMargin(r);
    const final = isFinalStatus(r.status);
    const verbEn = r.status === "unopposed" ? "elected unopposed" : final ? "won" : "leading";
    const verbTe = r.status === "unopposed" ? "ఏకగ్రీవం" : final ? "విజయం" : "ఆధిక్యం";
    const marginEn = r.status === "unopposed" || margin <= 0 ? "" : ` by ${margin.toLocaleString("en-IN")} votes`;
    const marginTe = r.status === "unopposed" || margin <= 0 ? "" : ` (${margin.toLocaleString("en-IN")} ఓట్లు)`;
    return [
      {
        id: `live-${r.slug}`,
        textEn: `${r.titleEn}: ${leader.nameEn} (${leader.party}) ${verbEn}${marginEn}`,
        textTe: `${r.titleTe}: ${leader.nameTe} (${leader.party}) ${verbTe}${marginTe}`,
        raceSlug: r.slug,
      },
    ];
  });

  if (bulletins.length > 0) return bulletins;

  return [
    {
      id: "live-awaiting",
      textEn:
        "Panchayat Phase 3 polling on 2 Dec (7 AM–1 PM), counting from 2 PM · Results appear here only after they are officially declared",
      textTe:
        "పంచాయతీ 3వ దశ పోలింగ్ డిసెం 2 (ఉ. 7 – మ. 1), మధ్యాహ్నం 2 నుండి కౌంటింగ్ · అధికారికంగా ప్రకటించిన ఫలితాలు మాత్రమే ఇక్కడ కనిపిస్తాయి",
      raceSlug: undefined,
    },
    {
      id: "live-archive",
      textEn: "2024 Assembly & Lok Sabha: certified ECI party tallies and key constituency results",
      textTe: "2024 అసెంబ్లీ & లోక్‌సభ: ఈసీఐ ధృవీకరించిన పార్టీ ఫలితాలు & ముఖ్య నియోజకవర్గాలు",
      raceSlug: "mangalagiri-assembly-2024",
    },
  ];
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
