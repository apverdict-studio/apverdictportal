/**
 * District → Constituency → Mandal drill-down (server-side).
 *
 *  - Constituencies: the 175 Assembly seats (AC_META) with their ECI results.
 *  - Mandals per constituency: AC_MANDALS (from each constituency's Wikipedia article).
 *  - Mandal results: 2026 ZPTC winner + MPTC seats from the unofficial daily feed.
 *  - Villages (gram panchayats): not yet available — no source publishes per-village results.
 */
import { AC_META } from "@/data/general-elections.data";
import { AC_MANDALS } from "@/data/ac-mandals.data";
import { AC_CROSS_DISTRICT, AC_DISTRICT_2025, AC_MANDALS_EXTRA, AC_MANDALS_REMOVE } from "@/data/ac-mandals.fixes";
import { generalElectionSlug } from "@/data/general-elections";
import { getAllDistricts, getAllRaces, getWardSummaries } from "@/lib/db";
import { mandalIdFromFeedKey } from "@/lib/unofficial/sources";
import { NEW_DISTRICTS_2025, panchayatDistrictOfMandal } from "@/lib/panchayat-districts";
import type { DistrictInfo, ElectionRace, SarpanchTreeDistrict, WardSummary } from "@/types/election";

export interface ConstituencyRef {
  no: number;
  slug: string; // e.g. "mangalagiri"
  nameEn: string;
  nameTe: string;
  districtSlug: string;
}

export interface MandalResult {
  id: string; // e.g. "guntur-mangalagiri"
  nameEn: string;
  districtSlug: string;
  zptc: WardSummary | null;
  mptc: WardSummary | null;
  constituencies: ConstituencyRef[];
}

const acSlug = (nameEn: string) => generalElectionSlug("assembly", nameEn, 0).replace(/-assembly-0$/, "");

export const CONSTITUENCIES: ConstituencyRef[] = AC_META.map(([no, nameEn, nameTe, districtSlug]) => ({
  no,
  slug: acSlug(nameEn),
  nameEn,
  nameTe,
  districtSlug,
}));

/** Our district slugs -> the results feed's district keys (the feed uses its own spellings for three). */
const OUR_TO_FEED: Record<string, string> = { konaseema: "dr-b-r-ambedkar-konaseema", "ysr-kadapa": "kadapa", ananthapuramu: "anantapur" };
const acFeedDistrict = (c: ConstituencyRef) => {
  const d = AC_DISTRICT_2025[c.no] ?? c.districtSlug;
  return OUR_TO_FEED[d] ?? d;
};

/**
 * Mandal keys ("district/mandal") per constituency: the Wikipedia-built table plus verified additions
 * (ac-mandals.fixes.ts), with mandal-name clashes removed. When several constituencies claim the same mandal
 * key, the ones whose (2025) district is that mandal's district win; if none is, the one with the most
 * mandals in that district wins. Mandals legitimately split between constituencies of one district keep all.
 */
const AC_KEYS: Map<number, string[]> = (() => {
  const raw = new Map<number, string[]>(
    CONSTITUENCIES.map((c) => [
      c.no,
      [...new Set([...(AC_MANDALS[c.no]?.[1] ?? []), ...(AC_MANDALS_EXTRA[c.no] ?? []), ...(AC_CROSS_DISTRICT[c.no] ?? [])])].filter(
        (k) => !(AC_MANDALS_REMOVE[c.no] ?? []).includes(k)
      ),
    ])
  );
  const claimers = new Map<string, ConstituencyRef[]>();
  for (const c of CONSTITUENCIES) for (const k of raw.get(c.no) ?? []) claimers.set(k, [...(claimers.get(k) ?? []), c]);
  const inDistrict = (c: ConstituencyRef, d: string) => (raw.get(c.no) ?? []).filter((k) => k.startsWith(`${d}/`)).length;
  const keep = (c: ConstituencyRef, k: string) => {
    const cs = claimers.get(k) ?? [];
    if (cs.length <= 1) return true;
    const d = k.split("/")[0];
    const home = cs.filter((x) => acFeedDistrict(x) === d);
    if (home.length) return home.includes(c);
    const best = Math.max(...cs.map((x) => inDistrict(x, d)));
    return inDistrict(c, d) === best;
  };
  return new Map(CONSTITUENCIES.map((c) => [c.no, (raw.get(c.no) ?? []).filter((k) => keep(c, k))]));
})();
const acKeys = (no: number) => AC_KEYS.get(no) ?? [];

/** mandal id → constituencies containing it (a split mandal belongs to more than one). */
const MANDAL_TO_ACS = (() => {
  const m = new Map<string, ConstituencyRef[]>();
  for (const c of CONSTITUENCIES) {
    for (const key of acKeys(c.no)) {
      const id = mandalIdFromFeedKey(key);
      if (!id) continue;
      m.set(id, [...(m.get(id) ?? []), c]);
    }
  }
  return m;
})();

export function getConstituenciesForDistrict(districtSlug: string): ConstituencyRef[] {
  return CONSTITUENCIES.filter((c) => c.districtSlug === districtSlug).sort((a, b) => a.no - b.no);
}

export function getConstituencyBySlug(slug: string): ConstituencyRef | null {
  return CONSTITUENCIES.find((c) => c.slug === slug) ?? null;
}

/** Assembly results for one constituency, newest first. */
export async function getConstituencyResults(c: ConstituencyRef): Promise<ElectionRace[]> {
  const all = await getAllRaces({ type: "assembly" });
  return [2024, 2019, 2014]
    .map((y) => all.find((r) => r.slug === generalElectionSlug("assembly", c.nameEn, y)))
    .filter((r): r is ElectionRace => Boolean(r));
}

function mandalsFrom(summaries: WardSummary[]): Map<string, MandalResult> {
  const out = new Map<string, MandalResult>();
  for (const s of summaries) {
    if (s.level !== "zptc" && s.level !== "mptc") continue;
    const id = s.slug.replace(/-(zptc|mptc)-2026$/, "");
    const cur = out.get(id) ?? {
      id,
      nameEn: s.nameEn,
      districtSlug: s.districtSlug,
      zptc: null,
      mptc: null,
      constituencies: MANDAL_TO_ACS.get(id) ?? [],
    };
    if (s.level === "zptc") cur.zptc = s;
    else cur.mptc = s;
    out.set(id, cur);
  }
  return out;
}

export async function getMandalsForDistrict(districtSlug: string): Promise<MandalResult[]> {
  const all = mandalsFrom(await getWardSummaries());
  return [...all.values()].filter((m) => m.districtSlug === districtSlug).sort((a, b) => a.nameEn.localeCompare(b.nameEn));
}

export async function getMandalsForConstituency(c: ConstituencyRef): Promise<{ mandals: MandalResult[]; towns: string[] }> {
  const all = mandalsFrom(await getWardSummaries());
  const ids = new Set(acKeys(c.no).map(mandalIdFromFeedKey).filter(Boolean) as string[]);
  return {
    mandals: [...all.values()].filter((m) => ids.has(m.id)).sort((a, b) => a.nameEn.localeCompare(b.nameEn)),
    towns: AC_MANDALS[c.no]?.[2] ?? [],
  };
}

export async function getMandal(id: string): Promise<MandalResult | null> {
  return mandalsFrom(await getWardSummaries()).get(id) ?? null;
}

/**
 * Compact District → Constituency → Mandal tree for the home-page Sarpanch drop-downs.
 * Mandal list = the 659 rural mandals in the ZPTC/MPTC feed; constituency membership from AC_MANDALS,
 * restricted to the constituency's own district (drops cross-district name collisions).
 */
export function buildSarpanchTree(summaries: WardSummary[]): SarpanchTreeDistrict[] {
  // Panchayat views list the 2025 districts (Markapuram, Polavaram) on their own, right after their parent.
  const mandals = [...mandalsFrom(summaries).values()].map((m) => ({
    ...m,
    districtSlug: panchayatDistrictOfMandal(m.id, m.districtSlug),
  }));
  const districts: Array<{ slug: string; nameEn: string; nameTe: string }> = getAllDistricts().flatMap((d) => [
    d,
    ...NEW_DISTRICTS_2025.filter((n) => n.parent === d.slug),
  ]);
  return districts.map((d) => {
    const ms = mandals
      .filter((m) => m.districtSlug === d.slug)
      .sort((a, b) => a.nameEn.localeCompare(b.nameEn))
      .map((m) => ({ id: m.id, nameEn: m.nameEn }));
    const known = new Set(ms.map((m) => m.id));
    // After the 2025 district changes some constituencies span two districts (e.g. Punganur's rural mandals
    // are now in Annamayya). A constituency is listed here if it belongs to this district, or if at least two
    // of its mandals are in it — a single match is usually a mandal-name clash between districts.
    const inDistrict = (c: ConstituencyRef) =>
      acKeys(c.no).map(mandalIdFromFeedKey).filter((id) => id && known.has(id)).length;
    const verifiedHere = (c: ConstituencyRef) =>
      (AC_CROSS_DISTRICT[c.no] ?? []).some((k) => {
        const id = mandalIdFromFeedKey(k);
        return Boolean(id && known.has(id));
      });
    const constituencies = CONSTITUENCIES.filter(
      (c) => c.districtSlug === d.slug || AC_DISTRICT_2025[c.no] === d.slug || inDistrict(c) >= 2 || verifiedHere(c)
    )
      .sort((a, b) => a.no - b.no)
      .map((c) => ({
        no: c.no,
        slug: c.slug,
        nameEn: c.nameEn,
        nameTe: c.nameTe,
        mandalIds: [
          ...new Set(
            acKeys(c.no)
              .map(mandalIdFromFeedKey)
              .filter((id): id is string => Boolean(id && known.has(id)))
          ),
        ],
      }))
      .filter((c) => c.mandalIds.length > 0);
    return { slug: d.slug, nameEn: d.nameEn, nameTe: d.nameTe, mandals: ms, constituencies };
  });
}

export function getDistrict(slug: string): DistrictInfo | null {
  return getAllDistricts().find((d) => d.slug === slug) ?? null;
}

export function wikipediaUrlForConstituency(no: number): string | null {
  const title = AC_MANDALS[no]?.[0];
  return title ? `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}` : null;
}
