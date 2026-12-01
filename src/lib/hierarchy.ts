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
import { generalElectionSlug } from "@/data/general-elections";
import { getAllDistricts, getAllRaces, getWardSummaries } from "@/lib/db";
import { mandalIdFromFeedKey } from "@/lib/unofficial/sources";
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

/** mandal id → constituencies containing it (a split mandal belongs to more than one). */
const MANDAL_TO_ACS = (() => {
  const m = new Map<string, ConstituencyRef[]>();
  for (const c of CONSTITUENCIES) {
    for (const key of AC_MANDALS[c.no]?.[1] ?? []) {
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
  const ids = new Set((AC_MANDALS[c.no]?.[1] ?? []).map(mandalIdFromFeedKey).filter(Boolean) as string[]);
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
  const mandals = [...mandalsFrom(summaries).values()];
  return getAllDistricts().map((d) => {
    const ms = mandals
      .filter((m) => m.districtSlug === d.slug)
      .sort((a, b) => a.nameEn.localeCompare(b.nameEn))
      .map((m) => ({ id: m.id, nameEn: m.nameEn }));
    const known = new Set(ms.map((m) => m.id));
    // After the 2025 district changes some constituencies span two districts (e.g. Punganur's rural mandals
    // are now in Annamayya). A constituency is listed here if it belongs to this district, or if at least two
    // of its mandals are in it — a single match is usually a mandal-name clash between districts.
    const inDistrict = (c: ConstituencyRef) =>
      (AC_MANDALS[c.no]?.[1] ?? []).map(mandalIdFromFeedKey).filter((id) => id && known.has(id)).length;
    const constituencies = CONSTITUENCIES.filter((c) => c.districtSlug === d.slug || inDistrict(c) >= 2)
      .sort((a, b) => a.no - b.no)
      .map((c) => ({
        no: c.no,
        slug: c.slug,
        nameEn: c.nameEn,
        nameTe: c.nameTe,
        mandalIds: [
          ...new Set(
            (AC_MANDALS[c.no]?.[1] ?? [])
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
