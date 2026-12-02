/**
 * Live reader for UNOFFICIAL 2026 AP Gram Panchayat (Sarpanch) results from
 * https://apelectionresults.com/live/gp.json (public static file; robots.txt allows `User-agent: * Allow: /`).
 * Upstream compiles party-backed Sarpanch winners from ETV Bharat news reports.
 *
 * Kept strictly in server memory (3 min TTL while counting, 30 min otherwise) and served on-demand via `/api/sarpanch`
 * so the home page stays tiny (< 50 KB) even across all 13,208 Gram Panchayats.
 */
import type { PartyCode } from "@/types/election";
import { mandalIdFromFeedKey } from "@/lib/unofficial/sources";
import { activeLiveWindow } from "@/lib/live-schedule";
import { PHASE3_UNANIMOUS_PATCH } from "@/data/panchayat-phase3-patch";

const normTeKey = (s: string) => s.replace(/[\u200B-\u200D\uFEFF\s.\-()]/g, "").trim();

const GP_URL = "https://apelectionresults.com/live/gp.json";
const UA = "ManaElectionResults/1.0 (+https://manaelectionresults.com; civic election results portal)";
const FETCH_TIMEOUT_MS = 12_000;
const IDLE_CACHE_TTL_MS = 30 * 60 * 1000; // 30 min between counting windows (upstream doesn't change then)
const LIVE_CACHE_TTL_MS = 45 * 1000; // 45 s during active counting windows (e.g. Dec 2 Phase 3)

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
    const liveNow = Boolean(activeLiveWindow());
    const url = liveNow ? `${GP_URL}?t=${Math.floor(Date.now() / 60_000)}` : GP_URL;
    const res = await fetch(url, {
      headers: { "User-Agent": UA },
      signal: ctrl.signal,
      ...(liveNow ? { cache: "no-store" as const } : { next: { revalidate: 1800 } }),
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
      let status: GpVillageRow["status"] =
        rawStatus === "won"
          ? "won"
          : rawStatus === "unopposed"
            ? "unopposed"
            : rawStatus === "reported"
              ? "reported"
              : "awaited";
      let party = status === "awaited" ? null : mapGpParty(rawParty);
      let finalWinnerTe = String(winnerTe || "");
      let finalRawParty = String(rawParty || "");

      if (phase === 3 && status === "awaited") {
        const patch =
          PHASE3_UNANIMOUS_PATCH[
            `${districtSlug}|${String(rawMandal)}|${normTeKey(String(villageTe || ""))}`
          ];
        if (patch) {
          status = "unopposed";
          party = patch[0];
          finalWinnerTe = patch[1];
          finalRawParty = patch[0];
        }
      }

      const row: GpVillageRow = {
        id: `${mandalId}-${i}`,
        districtSlug,
        mandalId,
        mandalSlug: String(rawMandal),
        villageTe: String(villageTe || villageEn || ""),
        villageEn: String(villageEn || villageTe || ""),
        phase,
        winnerTe: finalWinnerTe,
        party,
        rawParty: finalRawParty,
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

    const patchTs = "2026-12-02T10:00:00.000Z";
    const updated =
      raw.updated && Date.parse(raw.updated) > Date.parse(patchTs)
        ? raw.updated
        : patchTs;

    return {
      updated,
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
  const ttl = activeLiveWindow() ? LIVE_CACHE_TTL_MS : IDLE_CACHE_TTL_MS;
  if (cached && Date.now() - cached.fetchedAt < ttl) {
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

export interface GpAiMatch {
  kind: "district_table" | "statewide" | "district" | "mandal" | "village";
  text: string;
  data: Record<string, unknown>;
}

const STOP_WORDS = new Set([
  "who", "won", "in", "at", "of", "the", "for", "is", "are", "was", "what", "tell", "me", "about",
  "show", "result", "results", "election", "elections", "sarpanch", "panchayat", "gram", "village",
  "mandal", "district", "zptc", "mptc", "winner", "winners", "2026", "2024", "ap", "andhra", "pradesh",
  "phase", "1", "2", "3", "సర్పంచ్", "పంచాయతీ", "గ్రామం", "మండలం", "జిల్లా", "ఫలితం", "ఫలితాలు", "ఎవరు", "గెలిచారు",
]);

function extractSearchTerms(query: string): string[] {
  const clean = query
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return clean;
}

/**
 * Fast (<2ms) search across all 13,208 Gram Panchayats and 656 Mandals for Verdict AI.
 * Matches exact/substring mandal slugs, village English/Telugu names, or Sarpanch winner names.
 */
export async function searchGpForAI(
  query: string,
  lang: "te" | "en",
  districtNames: Record<string, { en: string; te: string }>
): Promise<GpAiMatch | null> {
  const feed = await getGpFeed();
  if (!feed) return null;

  const terms = extractSearchTerms(query);
  const rawClean = query.trim().toLowerCase();
  if (terms.length === 0 && rawClean.length < 2) return null;
  const searchStr = terms.length > 0 ? terms.join(" ") : rawClean;
  const searchSlug = searchStr.replace(/\s+/g, "-");
  const isTe = lang === "te";
  const pctOf = (n: number, denom: number) => (denom > 0 ? `${((n / denom) * 100).toFixed(1)}%` : "0.0%");

  // Detect optional phase filter ("phase 1", "phase 2", "phase 3", "1వ దశ", "2వ దశ", "3వ దశ")
  const requestedPhase: 0 | 1 | 2 | 3 =
    /\bphase\s*1\b|1వ\s*దశ|తొలి\s*విడత/i.test(query)
      ? 1
      : /\bphase\s*2\b|2వ\s*దశ|రెండో\s*విడత/i.test(query)
        ? 2
        : /\bphase\s*3\b|3వ\s*దశ|మూడో\s*విడత/i.test(query)
          ? 3
          : 0;
  const phaseLabelEn = requestedPhase === 0 ? "All 3 Phases" : `Phase ${requestedPhase}`;
  const phaseLabelTe = requestedPhase === 0 ? "అన్ని 3 దశలు" : `${requestedPhase}వ దశ`;

  // -1. District-wise percentages / standings across all 26 AP districts
  const wantsDistrictWise =
    /district[\s-]*wise|by\s+district|each\s+district|all\s+(26\s+)?districts|every\s+district|which\s+district|top\s+district|stronghold|highest.*district|జిల్లాల\s*వారీ|అన్ని\s*జిల్లా|ఏ\s*జిల్లా/i.test(
      query
    );
  const wantsPercentage = /percent|percentage|%|share|శాతం|వాటా/i.test(query);

  if (wantsDistrictWise) {
    // Detect if user wants sorting by a specific party
    const sortParty: PartyCode = /\bysrcp|ysr|ycp|వైఎస్ఆర్/i.test(query)
      ? "YSRCP"
      : /\bjsp|janasena|jana\s*sena|జనసేన/i.test(query)
        ? "JSP"
        : /\bbjp|బీజేపీ/i.test(query)
          ? "BJP"
          : /\both|other|ind|ఇతరులు/i.test(query)
            ? "OTH"
            : "TDP";

    const rows26 = Object.entries(districtNames)
      .map(([slug, names]) => {
        const b = feed.byDistrict[slug]?.[requestedPhase];
        const declared = b?.declared ?? 0;
        const total = b?.total ?? 0;
        const tdp = b?.byParty.TDP ?? 0;
        const ysrcp = b?.byParty.YSRCP ?? 0;
        const jsp = b?.byParty.JSP ?? 0;
        const bjp = b?.byParty.BJP ?? 0;
        const oth = (b?.byParty.OTH ?? 0) + (b?.byParty.CPM ?? 0) + (b?.byParty.INC ?? 0);
        const sortVal = declared > 0 ? ((b?.byParty[sortParty] ?? 0) / declared) * 100 : 0;
        return {
          slug,
          nameEn: names.en,
          nameTe: names.te,
          declared,
          total,
          tdp,
          ysrcp,
          jsp,
          bjp,
          oth,
          tdpPct: declared > 0 ? (tdp / declared) * 100 : 0,
          ysrcpPct: declared > 0 ? (ysrcp / declared) * 100 : 0,
          jspPct: declared > 0 ? (jsp / declared) * 100 : 0,
          bjpPct: declared > 0 ? (bjp / declared) * 100 : 0,
          othPct: declared > 0 ? (oth / declared) * 100 : 0,
          sortVal,
        };
      })
      .filter((r) => r.declared > 0)
      .sort((a, b) => b.sortVal - a.sortVal);

    const topTdp = [...rows26].sort((a, b) => b.tdpPct - a.tdpPct)[0];
    const topYsrcp = [...rows26].sort((a, b) => b.ysrcpPct - a.ysrcpPct)[0];
    const topJsp = [...rows26].sort((a, b) => b.jspPct - a.jspPct)[0];

    const header = isTe
      ? "| జిల్లా | వెల్లడి | టీడీపీ % | వైఎస్ఆర్సీపీ % | జనసేన % | బీజేపీ % | ఇతరులు % |\n|---|---:|---:|---:|---:|---:|---:|"
      : "| District | Declared | TDP % | YSRCP % | JSP % | BJP % | Others % |\n|---|---:|---:|---:|---:|---:|---:|";

    const tableRows = rows26.map((r) =>
      `| ${isTe ? r.nameTe : r.nameEn} | ${r.declared}/${r.total} | ${r.tdpPct.toFixed(1)}% | ${r.ysrcpPct.toFixed(1)}% | ${r.jspPct.toFixed(1)}% | ${r.bjpPct.toFixed(1)}% | ${r.othPct.toFixed(1)}% |`
    );

    const highlights = isTe
      ? `- **టీడీపీ అత్యధికం:** ${topTdp.nameTe} (${topTdp.tdpPct.toFixed(1)}% · ${topTdp.tdp}/${topTdp.declared})\n` +
        `- **వైఎస్ఆర్సీపీ అత్యధికం:** ${topYsrcp.nameTe} (${topYsrcp.ysrcpPct.toFixed(1)}% · ${topYsrcp.ysrcp}/${topYsrcp.declared})\n` +
        `- **జనసేన అత్యధికం:** ${topJsp.nameTe} (${topJsp.jspPct.toFixed(1)}% · ${topJsp.jsp}/${topJsp.declared})`
      : `- **Highest TDP %:** ${topTdp.nameEn} (**${topTdp.tdpPct.toFixed(1)}%** · ${topTdp.tdp}/${topTdp.declared})\n` +
        `- **Highest YSRCP %:** ${topYsrcp.nameEn} (**${topYsrcp.ysrcpPct.toFixed(1)}%** · ${topYsrcp.ysrcp}/${topYsrcp.declared})\n` +
        `- **Highest JSP %:** ${topJsp.nameEn} (**${topJsp.jspPct.toFixed(1)}%** · ${topJsp.jsp}/${topJsp.declared})`;

    const text = isTe
      ? `### జిల్లాల వారీగా పార్టీల శాతం — 2026 పంచాయతీ సర్పంచ్ (${phaseLabelTe})\n\n${highlights}\n\n${header}\n${tableRows.join("\n")}\n\n*గమనిక: విశ్వసనీయ మీడియా మూలాల ఆధారంగా లెక్కించిన శాతాలు. SEC / ECI ప్రకటనే తుది.*`
      : `### District-Wise Party Percentages — 2026 AP Gram Panchayat Sarpanch (${phaseLabelEn})\n\n${highlights}\n\n${header}\n${tableRows.join("\n")}\n\n*Note: Percentages computed from declared Sarpanch results (trusted media sources). SEC / ECI declaration is final.*`;

    return {
      kind: "district_table",
      text,
      data: {
        phase: phaseLabelEn,
        districts: rows26.map((r) => ({
          district: r.nameEn,
          declared: r.declared,
          total: r.total,
          tdpPct: Number(r.tdpPct.toFixed(1)),
          ysrcpPct: Number(r.ysrcpPct.toFixed(1)),
          jspPct: Number(r.jspPct.toFixed(1)),
          bjpPct: Number(r.bjpPct.toFixed(1)),
          othPct: Number(r.othPct.toFixed(1)),
        })),
      },
    };
  }

  // 0. Check for a District-level Panchayat query FIRST (e.g. "అనంతపురం జిల్లా పంచాయతీ ఫలితాలు", "Guntur district sarpanch")
  const mentionsDistrict = /district|జిల్లా/i.test(query);
  let matchedDistrictSlug: string | null = null;
  for (const [slug, names] of Object.entries(districtNames)) {
    const en = names.en.toLowerCase();
    const te = names.te.toLowerCase();
    if (
      rawClean.includes(en) ||
      rawClean.includes(slug) ||
      rawClean.includes(te) ||
      (slug === "ananthapuramu" && (rawClean.includes("anantapur") || rawClean.includes("అనంతపురం"))) ||
      (slug === "ysr-kadapa" && (rawClean.includes("kadapa") || rawClean.includes("కడప"))) ||
      (slug === "nellore" && (rawClean.includes("nellore") || rawClean.includes("నెల్లూరు"))) ||
      (slug === "konaseema" && (rawClean.includes("konaseema") || rawClean.includes("కోనసీమ")))
    ) {
      matchedDistrictSlug = slug;
      break;
    }
  }

  if (matchedDistrictSlug && (mentionsDistrict || wantsPercentage || searchStr === matchedDistrictSlug || searchStr === districtNames[matchedDistrictSlug]?.en.toLowerCase() || searchStr === districtNames[matchedDistrictSlug]?.te.toLowerCase())) {
    const dPhases = feed.byDistrict[matchedDistrictSlug];
    if (dPhases && dPhases[requestedPhase].total > 0) {
      const all = dPhases[requestedPhase];
      const dist = districtNames[matchedDistrictSlug];
      const partySummary = Object.entries(all.byParty)
        .filter(([, n]) => (n ?? 0) > 0)
        .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
        .map(([p, n]) => `**${p}**: ${n} (${pctOf(n ?? 0, all.declared)})`)
        .join(" · ");
      const phaseLines = ([1, 2, 3] as const)
        .filter((ph) => dPhases[ph].total > 0)
        .map((ph) =>
          isTe
            ? `- **${ph}వ దశ:** ${dPhases[ph].declared}/${dPhases[ph].total} వెల్లడి${dPhases[ph].unopposed ? ` (ఏకగ్రీవాలు: ${dPhases[ph].unopposed})` : ""}`
            : `- **Phase ${ph}:** ${dPhases[ph].declared}/${dPhases[ph].total} declared${dPhases[ph].unopposed ? ` (Unopposed: ${dPhases[ph].unopposed})` : ""}`
        );

      const text = isTe
        ? `### ${dist.te} జిల్లా — 2026 గ్రామ పంచాయతీ సర్పంచ్ ఫలితాలు (${phaseLabelTe})\n\n` +
          `- **మొత్తం పంచాయతీలు:** ${all.total} | **ఫలితాలు వెల్లడి:** ${all.declared} (ఏకగ్రీవాలు: ${all.unopposed})\n` +
          `- **పార్టీల వారీగా & శాతం:** ${partySummary}\n\n` +
          `**దశల వారీ వివరాలు:**\n${phaseLines.join("\n")}\n\n` +
          `*గమనిక: విశ్వసనీయ మీడియా మూలాల ఆధారంగా అనధికారిక లెక్కలు. SEC / ECI ప్రకటనే తుది.*`
        : `### ${dist.en} District — 2026 Gram Panchayat Sarpanch Results (${phaseLabelEn})\n\n` +
          `- **Total Gram Panchayats:** ${all.total} | **Declared:** ${all.declared} (Unopposed: ${all.unopposed})\n` +
          `- **Party-backed tally & share:** ${partySummary}\n\n` +
          `**Phase-wise Breakdown:**\n${phaseLines.join("\n")}\n\n` +
          `*Note: Unofficial party-backed figures from trusted media sources. SEC / ECI declaration is final.*`;

      return {
        kind: "district",
        text,
        data: {
          district: dist.en,
          phase: phaseLabelEn,
          totalGps: all.total,
          declared: all.declared,
          unopposed: all.unopposed,
          byParty: all.byParty,
          phases: { 1: dPhases[1], 2: dPhases[2], 3: dPhases[3] },
        },
      };
    }
  }

  // 0.5 Statewide 2026 Panchayat / Sarpanch summary or unopposed query (when no specific village/mandal named)
  const wantsStatewideGp =
    terms.length === 0 &&
    /sarpanch|panchayat|unopposed|ekagreevam|phase\s*[123]|సర్పంచ్|పంచాయతీ|ఏకగ్రీవ|దశ|percent|శాతం/i.test(query);
  if (wantsStatewideGp) {
    const sw = feed.statewide[requestedPhase];
    const partyLines = Object.entries(sw.byParty)
      .filter(([, n]) => (n ?? 0) > 0)
      .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
      .map(([p, n]) => `- **${p}:** ${n} (${pctOf(n ?? 0, sw.declared)})`);
    const nda = (sw.byParty.TDP ?? 0) + (sw.byParty.JSP ?? 0) + (sw.byParty.BJP ?? 0);
    const text = isTe
      ? `### ఆంధ్రప్రదేశ్ 2026 పంచాయతీ సర్పంచ్ ఫలితాలు (${phaseLabelTe})\n\n` +
        `- **మొత్తం పంచాయతీలు:** ${sw.total} | **వెల్లడి:** ${sw.declared} (${pctOf(sw.declared, sw.total)}) | **ఏకగ్రీవాలు:** ${sw.unopposed}\n` +
        `- **కూటమి (NDA మొత్తం):** ${nda} (**${pctOf(nda, sw.declared)}**)\n\n` +
        `${partyLines.join("\n")}\n\n` +
        `*జిల్లాల వారీగా శాతాల కోసం "జిల్లాల వారీగా పార్టీల శాతం" అని అడగండి.*`
      : `### Andhra Pradesh 2026 Gram Panchayat Sarpanch Summary (${phaseLabelEn})\n\n` +
        `- **Total GPs:** ${sw.total} | **Declared:** ${sw.declared} (${pctOf(sw.declared, sw.total)}) | **Unopposed:** ${sw.unopposed}\n` +
        `- **Kutami (NDA Combined):** ${nda} (**${pctOf(nda, sw.declared)}**)\n\n` +
        `${partyLines.join("\n")}\n\n` +
        `*Ask "district-wise party percentages" for a full 26-district percentage table.*`;

    return {
      kind: "statewide",
      text,
      data: { phase: phaseLabelEn, ...sw, ndaCombined: nda },
    };
  }

  // 1. Check for a Mandal match (e.g. "galiveedu", "ichapuram", "kuppam")
  const matchedMandalIds: string[] = [];
  for (const mId of Object.keys(feed.byMandal)) {
    const slugPart = mId.split("-").slice(1).join("-");
    if (
      slugPart === searchSlug ||
      mId.endsWith(`-${searchSlug}`) ||
      (terms.length === 1 && terms[0].length >= 4 && slugPart.includes(terms[0]))
    ) {
      matchedMandalIds.push(mId);
    }
  }

  // Exact mandal match takes top priority
  const exactMandal = matchedMandalIds.find((mId) => mId.endsWith(`-${searchSlug}`)) ?? matchedMandalIds[0];

  // 2. Check for Village / Winner matches across all 13,208 GPs
  const villageHits: GpVillageRow[] = [];
  for (const r of feed.rows) {
    const vEn = r.villageEn.toLowerCase();
    const vTe = r.villageTe.toLowerCase();
    const wTe = r.winnerTe.toLowerCase();
    const hit =
      vEn === searchStr ||
      vTe === searchStr ||
      (terms.length > 0 &&
        terms.every((t) => vEn.includes(t) || vTe.includes(t) || wTe.includes(t) || r.mandalSlug.includes(t)));
    if (hit) {
      villageHits.push(r);
      if (villageHits.length >= 25) break;
    }
  }

  if (exactMandal) {
    const bucket = feed.byMandal[exactMandal]?.[0];
    const mRows = feed.rowsByMandal.get(exactMandal) ?? [];
    if (bucket && mRows.length > 0) {
      const distSlug = mRows[0].districtSlug;
      const dist = districtNames[distSlug] ?? { en: distSlug, te: distSlug };
      const mandalLabel = mRows[0].mandalSlug
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
      const partySummary = Object.entries(bucket.byParty)
        .filter(([, n]) => (n ?? 0) > 0)
        .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
        .map(([p, n]) => `**${p}**: ${n}`)
        .join(" · ");

      const declaredSample = mRows.filter((r) => r.status !== "awaited").slice(0, 8);
      const villageLines = declaredSample.map((v) =>
        isTe
          ? `- **${v.villageTe}** (${v.villageEn}) — ${v.winnerTe || "విజేత"} (${v.party ?? "ఇతరులు"}${v.status === "unopposed" ? " · ఏకగ్రీవం" : ""})`
          : `- **${v.villageEn}** (${v.villageTe}) — ${v.winnerTe || "Winner"} (**${v.party ?? "OTH"}**${v.status === "unopposed" ? ", Unopposed" : ""})`
      );

      const text = isTe
        ? `### ${mandalLabel} మండలం (${dist.te} జిల్లా) — 2026 పంచాయతీ సర్పంచ్ ఫలితాలు\n\n` +
          `- **మొత్తం పంచాయతీలు:** ${bucket.total} | **ఫలితాలు వెల్లడి:** ${bucket.declared}${bucket.unopposed ? ` (ఏకగ్రీవాలు: ${bucket.unopposed})` : ""}\n` +
          (partySummary ? `- **పార్టీ మద్దతు లెక్క:** ${partySummary}\n` : `- ఈ మండలంలో ఫలితాలు ఇంకా వెలువడలేదు (3వ దశ డిసెం 2).\n`) +
          (villageLines.length > 0 ? `\n**ప్రముఖ గ్రామాల సర్పంచ్ విజేతలు:**\n${villageLines.join("\n")}\n` : "") +
          `\n*గమనిక: విశ్వసనీయ మీడియా మూలాల ఆధారంగా అనధికారిక లెక్కలు. SEC / ECI ప్రకటనే తుది.*`
        : `### ${mandalLabel} Mandal (${dist.en} District) — 2026 Gram Panchayat Sarpanch Results\n\n` +
          `- **Total Gram Panchayats:** ${bucket.total} | **Declared:** ${bucket.declared}${bucket.unopposed ? ` (Unopposed: ${bucket.unopposed})` : ""}\n` +
          (partySummary ? `- **Party-backed tally:** ${partySummary}\n` : `- Results for this mandal are awaited (Phase 3 polling/counting on 2 Dec).\n`) +
          (villageLines.length > 0 ? `\n**Sample Sarpanch Winners:**\n${villageLines.join("\n")}\n` : "") +
          `\n*Note: Unofficial party-backed figures from trusted media sources. Sarpanch polls are non-party symbol; SEC / ECI declaration is final.*`;

      return {
        kind: "mandal",
        text,
        data: {
          mandal: mandalLabel,
          district: dist.en,
          totalGps: bucket.total,
          declared: bucket.declared,
          unopposed: bucket.unopposed,
          byParty: bucket.byParty,
          sampleVillages: declaredSample.map((v) => ({
            villageEn: v.villageEn,
            villageTe: v.villageTe,
            phase: v.phase,
            winner: v.winnerTe,
            party: v.party,
            status: v.status,
          })),
        },
      };
    }
  }

  if (villageHits.length > 0) {
    const top = villageHits.slice(0, 8);
    const lines = top.map((v) => {
      const dist = districtNames[v.districtSlug] ?? { en: v.districtSlug, te: v.districtSlug };
      const statusText =
        v.status === "unopposed"
          ? isTe ? "ఏకగ్రీవం" : "Unopposed"
          : v.status === "awaited"
            ? isTe ? "ఫలితం వేచి ఉంది" : "Result awaited"
            : isTe ? "గెలుపు" : "Won";
      return isTe
        ? `- **${v.villageTe}** (${v.villageEn}) · ${v.mandalSlug} మండలం, ${dist.te} (దశ ${v.phase}) — ${v.winnerTe ? `**${v.winnerTe}** (${v.party ?? "ఇతరులు"} · ${statusText})` : statusText}`
        : `- **${v.villageEn}** (${v.villageTe}) · ${v.mandalSlug} Mandal, ${dist.en} (Phase ${v.phase}) — ${v.winnerTe ? `**${v.winnerTe}** (${v.party ?? "OTH"} · ${statusText})` : statusText}`;
    });

    const text = isTe
      ? `### "${query.trim()}" — 2026 గ్రామ పంచాయతీ సర్పంచ్ ఫలితాలు\n\n${lines.join("\n")}\n\n*గమనిక: విశ్వసనీయ మీడియా మూలాల ఆధారంగా అనధికారిక లెక్కలు. SEC / ECI ప్రకటనే తుది.*`
      : `### "${query.trim()}" — 2026 Gram Panchayat Sarpanch Results\n\n${lines.join("\n")}\n\n*Note: Unofficial party-backed figures from trusted media sources. SEC / ECI declaration is final.*`;

    return {
      kind: "village",
      text,
      data: {
        matches: top.map((v) => ({
          villageEn: v.villageEn,
          villageTe: v.villageTe,
          mandal: v.mandalSlug,
          district: districtNames[v.districtSlug]?.en ?? v.districtSlug,
          phase: v.phase,
          winner: v.winnerTe,
          party: v.party,
          status: v.status,
        })),
      },
    };
  }

  return null;
}
