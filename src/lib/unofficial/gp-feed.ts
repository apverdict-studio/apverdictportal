/**
 * Live reader for UNOFFICIAL 2026 AP Gram Panchayat (Sarpanch) results from
 * https://apelectionresults.com/live/gp.json (public static file; robots.txt allows `User-agent: * Allow: /`).
 * Upstream compiles party-backed Sarpanch winners from ETV Bharat news reports.
 *
 * Kept strictly in server memory (5-min TTL) and served on-demand via `/api/sarpanch`
 * so the home page stays tiny (< 50 KB) even across all 13,208 Gram Panchayats.
 */
import type { PartyCode } from "@/types/election";
import { mandalIdFromFeedKey } from "@/lib/unofficial/sources";

const GP_URL = "https://apelectionresults.com/live/gp.json";
const UA = "APVerdict/1.0 (+https://apverdictportal.vercel.app; election results aggregator)";
const FETCH_TIMEOUT_MS = 12_000;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 min server cache (refreshes automatically on counting days)

/** Raw tuple in gp.json: [district, mandal, villageTe, phase, bloc, winnerTe, margin, status, ts, extra, party, villageEn] */
type RawGpTuple = [
  string,
  string,
  string,
  number,
  string,
  string,
  number,
  string,
  number,
  string,
  string,
  string,
];

interface RawGpFeed {
  updated?: string;
  feed?: Record<string, string>;
  gp?: RawGpTuple[];
}

export interface GpVillageRow {
  id: string;
  districtSlug: string;
  mandalId: string;
  mandalSlug: string;
  villageTe: string;
  villageEn: string;
  phase: 1 | 2 | 3;
  winnerTe: string;
  party: PartyCode | null;
  rawParty: string;
  status: "won" | "unopposed" | "reported" | "awaited";
  margin: number;
}

export interface GpTallyBucket {
  total: number;
  declared: number;
  unopposed: number;
  byParty: Partial<Record<PartyCode, number>>;
}

export interface GpDistrictSummary {
  districtSlug: string;
  phases: Record<0 | 1 | 2 | 3, GpTallyBucket>;
}

export interface GpFeedCache {
  updated: string | null;
  fetchedAt: number;
  rows: GpVillageRow[];
  byDistrict: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>>;
  byMandal: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>>;
  rowsByMandal: Map<string, GpVillageRow[]>;
  statewide: Record<0 | 1 | 2 | 3, GpTallyBucket>;
}

const DISTRICT_MAP: Record<string, string> = {
  srikakulam: "srikakulam",
  "parvathipuram-manyam": "parvathipuram-manyam",
  vizianagaram: "vizianagaram",
  visakhapatnam: "visakhapatnam",
  anakapalli: "anakapalli",
  "alluri-sitharama-raju": "alluri-sitharama-raju",
  kakinada: "kakinada",
  "dr-b-r-ambedkar-konaseema": "konaseema",
  konaseema: "konaseema",
  "east-godavari": "east-godavari",
  "west-godavari": "west-godavari",
  eluru: "eluru",
  krishna: "krishna",
  ntr: "ntr",
  guntur: "guntur",
  palnadu: "palnadu",
  bapatla: "bapatla",
  prakasam: "prakasam",
  nellore: "nellore",
  "spsr-nellore": "nellore",
  kurnool: "kurnool",
  nandyal: "nandyal",
  anantapur: "ananthapuramu",
  ananthapuramu: "ananthapuramu",
  "sri-sathya-sai": "sri-sathya-sai",
  kadapa: "ysr-kadapa",
  "ysr-kadapa": "ysr-kadapa",
  annamayya: "annamayya",
  tirupati: "tirupati",
  chittoor: "chittoor",
  // 2025 districts grouped under parent district on our 26-district map:
  markapuram: "prakasam",
  polavaram: "alluri-sitharama-raju",
};

function mapGpParty(raw: string): PartyCode | null {
  const s = (raw ?? "").trim().toUpperCase();
  if (!s) return null;
  if (s === "TDP") return "TDP";
  if (s === "YSRCP") return "YSRCP";
  if (s === "JSP" || s === "JANASENA") return "JSP";
  if (s === "BJP") return "BJP";
  if (s === "INC") return "INC";
  if (s === "CPM" || s === "CPI (M)" || s === "CPI(M)") return "CPM";
  // Merge Independent & all other non-major / rebel candidates into a single Others bucket
  return "OTH";
}

function emptyBucket(): GpTallyBucket {
  return { total: 0, declared: 0, unopposed: 0, byParty: {} };
}

function emptyPhases(): Record<0 | 1 | 2 | 3, GpTallyBucket> {
  return { 0: emptyBucket(), 1: emptyBucket(), 2: emptyBucket(), 3: emptyBucket() };
}

function addToBucket(b: GpTallyBucket, row: GpVillageRow) {
  b.total += 1;
  if (row.status !== "awaited") {
    b.declared += 1;
    if (row.status === "unopposed") b.unopposed += 1;
    if (row.party) {
      b.byParty[row.party] = (b.byParty[row.party] ?? 0) + 1;
    }
  }
}

let cached: GpFeedCache | null = null;
let inflight: Promise<GpFeedCache | null> | null = null;

async function fetchAndParseGp(): Promise<GpFeedCache | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(GP_URL, {
      headers: { "User-Agent": UA },
      signal: ctrl.signal,
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as RawGpFeed;
    if (!Array.isArray(raw?.gp) || raw.gp.length < 1000) return null;

    const rows: GpVillageRow[] = [];
    const byDistrict: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>> = {};
    const byMandal: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>> = {};
    const rowsByMandal = new Map<string, GpVillageRow[]>();
    const statewide = emptyPhases();

    for (let i = 0; i < raw.gp.length; i++) {
      const tuple: RawGpTuple = raw.gp[i];
      if (!Array.isArray(tuple) || tuple.length < 12) continue;
      const [rawDist, rawMandal, villageTe, rawPhase, , winnerTe, rawMargin, rawStatus, , , rawParty, villageEn] = tuple;
      const districtSlug = DISTRICT_MAP[String(rawDist).toLowerCase()] ?? null;
      if (!districtSlug || !rawMandal) continue;
      const mandalId = mandalIdFromFeedKey(`${rawDist}/${rawMandal}`) ?? `${districtSlug}-${rawMandal}`;
      const phase: 1 | 2 | 3 = rawPhase === 1 ? 1 : rawPhase === 2 ? 2 : 3;
      const status: GpVillageRow["status"] =
        rawStatus === "won"
          ? "won"
          : rawStatus === "unopposed"
            ? "unopposed"
            : rawStatus === "reported"
              ? "reported"
              : "awaited";
      const party = status === "awaited" ? null : mapGpParty(rawParty);

      const row: GpVillageRow = {
        id: `${mandalId}-${i}`,
        districtSlug,
        mandalId,
        mandalSlug: String(rawMandal),
        villageTe: String(villageTe || villageEn || ""),
        villageEn: String(villageEn || villageTe || ""),
        phase,
        winnerTe: String(winnerTe || ""),
        party,
        rawParty: String(rawParty || ""),
        status,
        margin: typeof rawMargin === "number" && rawMargin > 0 ? rawMargin : 0,
      };

      rows.push(row);
      const list = rowsByMandal.get(mandalId);
      if (list) list.push(row);
      else rowsByMandal.set(mandalId, [row]);

      if (!byDistrict[districtSlug]) byDistrict[districtSlug] = emptyPhases();
      if (!byMandal[mandalId]) byMandal[mandalId] = emptyPhases();

      addToBucket(statewide[0], row);
      addToBucket(statewide[phase], row);
      addToBucket(byDistrict[districtSlug][0], row);
      addToBucket(byDistrict[districtSlug][phase], row);
      addToBucket(byMandal[mandalId][0], row);
      addToBucket(byMandal[mandalId][phase], row);
    }

    return {
      updated: raw.updated ?? null,
      fetchedAt: Date.now(),
      rows,
      byDistrict,
      byMandal,
      rowsByMandal,
      statewide,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function getGpFeed(): Promise<GpFeedCache | null> {
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }
  if (!inflight) {
    inflight = fetchAndParseGp()
      .then((fresh) => {
        if (fresh) cached = fresh;
        return cached;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Compact per-district summary safe to serialize into the HomePage initial SSR payload (~4 KB). */
export async function getGpDistrictSummaries(): Promise<{
  updated: string | null;
  byDistrict: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>>;
}> {
  const feed = await getGpFeed();
  if (!feed) return { updated: null, byDistrict: {} };
  return { updated: feed.updated, byDistrict: feed.byDistrict };
}
