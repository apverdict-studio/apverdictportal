/**
 * Live readers for UNOFFICIAL 2026 local-body results. Every reader validates what it fetched and
 * throws on anything implausible, so the feed falls back to the last committed snapshot instead of
 * showing broken numbers.
 *
 *  1. Wikipedia — "2026 Andhra Pradesh urban local bodies elections" (compiled from news reports):
 *     ward wins per urban body + Mayor / Chairperson results.
 *  2. apelectionresults.com/live/rural.json — public static file (robots.txt allows it), compiled
 *     upstream from ETV Bharat: ZPTC winner and MPTC seats won, per mandal.
 */
import type { PartyCode, ResultSource, WardSummary } from "@/types/election";
import type { UlbHeadRow, UlbWardRow } from "@/data/municipal-2026.real";
import { parseTables } from "@/lib/unofficial/html-tables";

const UA = "APVerdict/1.0 (+https://apverdictportal.vercel.app; election results aggregator)";
const FETCH_TIMEOUT_MS = 10_000;

async function fetchWithTimeout(url: string): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
    return res;
  } finally {
    clearTimeout(t);
  }
}

const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z]/g, "");
const toInt = (s: string | undefined) => {
  const v = (s ?? "").replace(/\[\w+\]/g, "").replace(/,/g, "").trim();
  return /^\d+$/.test(v) ? parseInt(v, 10) : null;
};
const toPct = (s: string | undefined) => (/^\d+(\.\d+)?$/.test((s ?? "").trim()) ? parseFloat(s as string) : null);

/** District names as used by the two sources → our 26-district slugs. */
const DISTRICT_ALIASES: Record<string, string> = {
  srikakulam: "srikakulam", parvathipurammanyam: "parvathipuram-manyam", vizianagaram: "vizianagaram",
  visakhapatnam: "visakhapatnam", anakapalli: "anakapalli", allurisitharamaraju: "alluri-sitharama-raju",
  kakinada: "kakinada", konaseema: "konaseema", drbrambedkarkonaseema: "konaseema", eastgodavari: "east-godavari",
  westgodavari: "west-godavari", eluru: "eluru", krishna: "krishna", ntr: "ntr", guntur: "guntur", palnadu: "palnadu",
  bapatla: "bapatla", prakasam: "prakasam", nellore: "nellore", spsrnellore: "nellore", kurnool: "kurnool",
  nandyal: "nandyal", anantapur: "ananthapuramu", ananthapur: "ananthapuramu", ananthapuram: "ananthapuramu",
  ananthapuramu: "ananthapuramu", srisathyasai: "sri-sathya-sai", kadapa: "ysr-kadapa", ysrkadapa: "ysr-kadapa",
  annamayya: "annamayya", tirupati: "tirupati", chittoor: "chittoor",
  // New districts (2025) shown under the district their mandals belonged to on our 26-district map:
  markapuram: "prakasam", // Giddaluru, Kanigiri, Markapur … — formerly Prakasam
  polavaram: "alluri-sitharama-raju", // Rampachodavaram, Chintoor, Maredumilli … — formerly ASR
};
const CORPORATION_DISTRICT: Record<string, string> = {
  visakhapatnam: "visakhapatnam", visakhaptanam: "visakhapatnam", vijayawada: "ntr", guntur: "guntur",
  nellore: "nellore", kurnool: "kurnool", kadapa: "ysr-kadapa", tirupati: "tirupati", ananthapuram: "ananthapuramu",
  anantapur: "ananthapuramu", eluru: "eluru", ongole: "prakasam", vizianagaram: "vizianagaram", chittoor: "chittoor",
  machilipatnam: "krishna", srikakulam: "srikakulam", kakinada: "kakinada", rajamahendravaram: "east-godavari",
  rajahmundry: "east-godavari", mangalagiritadepalli: "guntur",
};
const NAME_FIX: Record<string, string> = { Visakhaptanam: "Visakhapatnam" };
const PARTY: Record<string, PartyCode> = { TDP: "TDP", JSP: "JSP", BJP: "BJP", YSRCP: "YSRCP", INC: "INC", "CPI(M)": "CPM", CPM: "CPM", IND: "IND" };
const asParty = (p: string): PartyCode => PARTY[p.trim().toUpperCase()] ?? "OTH";

// ───────────────────────── 1. Wikipedia: urban local bodies ─────────────────────────

const ULB_PAGE = "2026 Andhra Pradesh urban local bodies elections";

export async function fetchUrbanFromWikipedia(): Promise<{
  wards: UlbWardRow[];
  heads: UlbHeadRow[];
  source: ResultSource;
}> {
  const api = `https://en.wikipedia.org/w/api.php?${new URLSearchParams({
    action: "parse",
    page: ULB_PAGE,
    prop: "text|revid",
    formatversion: "2",
    format: "json",
  })}`;
  const json = (await (await fetchWithTimeout(api)).json()) as { parse?: { text: string; revid: number } };
  if (!json.parse?.text) throw new Error("Wikipedia: article not returned");
  const T = parseTables(json.parse.text);
  const find = (head: string[], extra?: string) =>
    T.find((t) => t.length && head.every((h, i) => t[0][i] === h) && (!extra || t[0].includes(extra)));

  const wards: UlbWardRow[] = [];
  const readWards = (t: string[][] | undefined, kind: "C" | "M" | "NP", hasDistrict: boolean) => {
    if (!t) throw new Error(`Wikipedia: ward table missing (${kind})`);
    let phase = 0;
    for (const r of t.slice(3)) {
      if (r[0]?.startsWith("Phase") && new Set(r).size === 1) {
        phase = r[0].includes("1") ? 1 : 2;
        continue;
      }
      const ni = hasDistrict ? 1 : 0;
      if (/total/i.test(`${r[0]} ${r[ni]}`)) continue;
      const seats = toInt(r[ni + 1]);
      if (seats === null || !phase) continue;
      const rawName = (r[ni] ?? "").trim();
      const name = NAME_FIX[rawName] ?? rawName;
      const dist = hasDistrict ? DISTRICT_ALIASES[norm(r[0])] : CORPORATION_DISTRICT[norm(name)];
      if (!dist) throw new Error(`Wikipedia: unknown district for ${name}`);
      const parts = r.slice(ni + 2, ni + 7).map(toInt);
      const reported = parts.length === 5 && parts.every((v) => v !== null);
      if (reported && (parts as number[]).reduce((a, b) => a + b, 0) > seats) {
        throw new Error(`Wikipedia: ${name} party wards exceed ward count`);
      }
      wards.push([phase, kind, name, dist, seats, ...(reported ? (parts as number[]) : [null, null, null, null, null])] as UlbWardRow);
    }
  };
  readWards(find(["Municipal Corporation", "Wards"]), "C", false);
  readWards(find(["District", "Municipality", "Wards"]), "M", true);
  readWards(find(["District", "Nagara Panchayat", "Wards"]), "NP", true);

  const heads: UlbHeadRow[] = [];
  for (const [head, kind, hasD] of [
    [["Phase", "Municipal Corporation"], "C", false],
    [["Phase", "District", "Municipality"], "M", true],
    [["Phase", "District", "Nagara Panchayat"], "NP", true],
  ] as const) {
    const t = find([...head], "Winner");
    if (!t) throw new Error(`Wikipedia: mayor/chair table missing (${kind})`);
    const sub = t[1];
    const ci = sub.flatMap((h, i) => (h === "Candidate" ? [i] : []));
    const vi = sub.flatMap((h, i) => (h === "Votes" ? [i] : []));
    for (const r of t.slice(2)) {
      if (r.length < sub.length || ci.length < 2 || vi.length < 2) continue;
      const winner = (r[ci[0]] ?? "").trim();
      const wParty = (r[vi[0] - 1] ?? "").trim();
      if (!winner || !wParty) continue;
      const bodyRaw = r[hasD ? 2 : 1] ?? "";
      const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(bodyRaw);
      const body0 = (m ? m[1] : bodyRaw).trim();
      const body = NAME_FIX[body0] ?? body0;
      const dist = hasD ? DISTRICT_ALIASES[norm(r[1])] : CORPORATION_DISTRICT[norm(body)];
      if (!dist) throw new Error(`Wikipedia: unknown district for ${body}`);
      const unanimous = /unanimous/i.test(`${r[vi[0]]} ${r[ci[1]]}`);
      heads.push([
        /1/.test(r[0]) || r[0] === "Phase" ? 1 : 2, kind, body, m ? m[2] : "", dist, winner, asParty(wParty),
        toInt(r[vi[0]]), toPct(r[vi[0] + 1]),
        unanimous ? "" : (r[ci[1]] ?? "").trim(), unanimous ? "" : asParty(r[vi[1] - 1] ?? ""),
        unanimous ? null : toInt(r[vi[1]]), unanimous ? null : toPct(r[vi[1] + 1]), unanimous,
      ] as UlbHeadRow);
    }
  }

  // Plausibility gates — reject the whole fetch if the article looks half-edited or restructured.
  const phase1Wards = wards.filter((w) => w[0] === 1).reduce((a, w) => a + w[4], 0);
  const reported = wards.filter((w) => w[5] !== null).length;
  if (wards.length < 100 || phase1Wards < 3800 || phase1Wards > 4100) throw new Error(`Wikipedia: implausible ward totals (${wards.length} bodies, ${phase1Wards} phase-1 wards)`);
  if (reported < 90) throw new Error(`Wikipedia: only ${reported} bodies have results`);
  if (heads.length < 90 || heads.length > 130) throw new Error(`Wikipedia: implausible mayor/chair count ${heads.length}`);

  return {
    wards,
    heads,
    source: {
      kind: "media",
      label: "Wikipedia, compiled from news reports",
      url: `https://en.wikipedia.org/w/index.php?oldid=${json.parse.revid}`,
    },
  };
}

// ───────────────────────── 2. apelectionresults.com: rural (ZPTC / MPTC) ─────────────────────────

export const RURAL_URL = "https://apelectionresults.com/live/rural.json";

type RuralJson = {
  updated?: string;
  source?: string;
  mandals: Record<string, { z?: { party?: string; status?: string; name?: string }; m?: { declared?: number; won?: Record<string, number> } }>;
};

const titleCase = (slug: string) =>
  slug
    .split("-")
    .map((w) => (w.length <= 1 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");

const KNOWN_RURAL_KEYS = new Set(["updated", "source", "feed", "mandals"]);

/** Results-feed mandal key ("kadapa/pulivendula") → our mandal id ("ysr-kadapa-pulivendula"), or null. */
export function mandalIdFromFeedKey(key: string): string | null {
  const [d, mandal] = key.split("/");
  const district = DISTRICT_ALIASES[norm(d ?? "")];
  return district && mandal ? `${district}-${mandal}` : null;
}

export function parseRural(
  data: RuralJson,
  label: string
): { summaries: WardSummary[]; updated: string | null; newFields: string[] } {
  if (!data?.mandals || typeof data.mandals !== "object") throw new Error("rural.json: no mandals");
  // Public attribution names the original publisher of the figures (per the feed's own metadata).
  const source: ResultSource = {
    kind: "media",
    label: data.source ? `${data.source} news reports` : label,
    url: "https://www.etvbharat.com/te/andhra-pradesh",
  };
  const out: WardSummary[] = [];
  let zptcWon = 0;
  let mptcSeats = 0;
  for (const [key, v] of Object.entries(data.mandals)) {
    const [d, mandal] = key.split("/");
    const district = DISTRICT_ALIASES[norm(d ?? "")];
    if (!district || !mandal) throw new Error(`rural.json: unknown district "${d}"`);
    const name = titleCase(mandal);
    if (v.z) {
      const final = v.z.status === "won";
      if (final) zptcWon += 1;
      out.push({
        slug: `${district}-${mandal}-zptc-2026`,
        level: "zptc",
        nameEn: name,
        districtSlug: district,
        wards: 1,
        won: final && v.z.party ? { [asParty(v.z.party)]: 1 } : null,
        winnerName: final ? v.z.name : undefined,
        source,
      });
    }
    if (v.m && typeof v.m.declared === "number") {
      const won: Partial<Record<PartyCode, number>> = {};
      let sum = 0;
      for (const [p, n] of Object.entries(v.m.won ?? {})) {
        if (!Number.isInteger(n) || n < 0) throw new Error(`rural.json: bad MPTC count in ${key}`);
        const code = asParty(p);
        won[code] = (won[code] ?? 0) + n;
        sum += n;
      }
      if (sum > v.m.declared) throw new Error(`rural.json: MPTC won > declared in ${key}`);
      mptcSeats += v.m.declared;
      out.push({ slug: `${district}-${mandal}-mptc-2026`, level: "mptc", nameEn: name, districtSlug: district, wards: v.m.declared, won, source });
    }
  }
  // AP has 659 ZPTCs and ~9,821 MPTCs: anything far outside that is a broken or foreign feed.
  if (zptcWon > 700 || mptcSeats > 10_500 || Object.keys(data.mandals).length < 500) {
    throw new Error(`rural.json: implausible totals (${zptcWon} ZPTC, ${mptcSeats} MPTC)`);
  }
  // If the publisher adds new data (e.g. sarpanch results) we surface it instead of guessing its format.
  const newFields = Object.keys(data).filter((k) => !KNOWN_RURAL_KEYS.has(k));
  return { summaries: out, updated: data.updated ?? null, newFields };
}

export async function fetchRuralFromApElectionResults() {
  const res = await fetchWithTimeout(`${RURAL_URL}?t=${Math.floor(Date.now() / 3_600_000)}`);
  return parseRural((await res.json()) as RuralJson, "News reports");
}
