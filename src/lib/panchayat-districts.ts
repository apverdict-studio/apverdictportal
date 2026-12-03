/**
 * The two districts created in 2025 (Markapuram, Polavaram), shown as their own districts in the Panchayat /
 * Sarpanch views only, matching how media and the SEC list results. The rest of the site (district pages,
 * the district map, Assembly / municipal / parishad data) stays on the 26-district map, where these mandals
 * belong to the parent district.
 *
 * Mandal ids are unchanged ("prakasam-giddaluru" etc.), so /mandal/... links keep working.
 * Mandal lists: the results feed's "markapuram/…" and "polavaram/…" keys (apelectionresults.com rural.json).
 */
import type { GpTallyBucket } from "@/lib/unofficial/gp-feed";

export interface NewDistrict {
  slug: string;
  nameEn: string;
  nameTe: string;
  /** District these mandals belong to on our 26-district map */
  parent: string;
  /** Mandal slugs as in the results feed */
  mandals: string[];
}

export const NEW_DISTRICTS_2025: NewDistrict[] = [
  {
    slug: "markapuram",
    nameEn: "Markapuram",
    nameTe: "మార్కాపురం",
    parent: "prakasam",
    mandals: [
      "ardhaveedu", "bestavaripeta", "chandra-sekhara-puram", "cumbum", "dornala", "giddaluru", "hanumanthunipadu",
      "kanigiri", "komarolu", "konakanamittla", "markapur", "pamur", "peda-araveedu", "pedacherlopalle", "podili",
      "pullalacheruvu", "racherla", "tarlupadu", "tripuranthakam", "veligandla", "yerragondapalem",
    ],
  },
  {
    slug: "polavaram",
    nameEn: "Polavaram",
    nameTe: "పోలవరం",
    parent: "alluri-sitharama-raju",
    mandals: [
      "addateegala", "chintoor", "devipatnam", "gangavaram", "gurthedu", "kunavaram", "maredumilli", "rajavommangi",
      "rampachodavaram", "vararamachandrapuram", "y-ramavaram", "yetapaka",
    ],
  },
];

const BY_MANDAL_ID = new Map<string, string>(
  NEW_DISTRICTS_2025.flatMap((d) => d.mandals.map((m) => [`${d.parent}-${m}`, d.slug] as [string, string]))
);
const PARENT = new Map(NEW_DISTRICTS_2025.map((d) => [d.slug, d.parent]));

/** Panchayat-view district of a mandal id (e.g. "prakasam-giddaluru" → "markapuram"); otherwise `fallback`. */
export function panchayatDistrictOfMandal(mandalId: string, fallback: string): string {
  return BY_MANDAL_ID.get(mandalId) ?? fallback;
}

/** District on our 26-district map (district pages, map): new districts resolve to their parent. */
export function mapDistrictOf(slug: string): string {
  return PARENT.get(slug) ?? slug;
}

function addBucket(into: GpTallyBucket, b: GpTallyBucket): GpTallyBucket {
  const byParty = { ...into.byParty };
  for (const [p, n] of Object.entries(b.byParty)) byParty[p as keyof typeof byParty] = (byParty[p as keyof typeof byParty] ?? 0) + (n ?? 0);
  let unopposedByParty = into.unopposedByParty ? { ...into.unopposedByParty } : undefined;
  if (b.unopposedByParty) {
    unopposedByParty ??= {};
    for (const [p, n] of Object.entries(b.unopposedByParty))
      unopposedByParty[p as keyof typeof unopposedByParty] = (unopposedByParty[p as keyof typeof unopposedByParty] ?? 0) + (n ?? 0);
  }
  return {
    total: into.total + b.total,
    declared: into.declared + b.declared,
    unopposed: into.unopposed + b.unopposed,
    byParty,
    ...(unopposedByParty ? { unopposedByParty } : {}),
  };
}

/** Per-district tallies folded back onto the 26-district map (Markapuram → Prakasam, Polavaram → ASR). */
export function foldIntoMapDistricts(
  byDistrict: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>>
): Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>> {
  const out: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>> = {};
  const empty = (): GpTallyBucket => ({ total: 0, declared: 0, unopposed: 0, byParty: {} });
  for (const [slug, phases] of Object.entries(byDistrict)) {
    const target = mapDistrictOf(slug);
    const cur = out[target] ?? { 0: empty(), 1: empty(), 2: empty(), 3: empty() };
    out[target] = {
      0: addBucket(cur[0], phases[0]),
      1: addBucket(cur[1], phases[1]),
      2: addBucket(cur[2], phases[2]),
      3: addBucket(cur[3], phases[3]),
    };
  }
  return out;
}
