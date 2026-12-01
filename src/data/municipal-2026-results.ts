/**
 * 2026 AP urban local body results — UNOFFICIAL (compiled from trusted media reports).
 * Built from municipal-2026.real.ts + municipal-2026-te.ts (Telugu body & winner names).
 *
 *  - Mayor / Chairperson posts become normal result records (subType "mayor"), source kind "media".
 *  - Ward / division wins are published per body (plus ward-by-ward tables where available), so they are kept as per-body summaries.
 * Both are shown with an "Unofficial" label and are never mixed into official totals.
 */
import type { DistrictInfo, ElectionRace, PartyCode, ResultSource, WardSummary } from "@/types/election";
import {
  ULB_HEADS,
  ULB_WARDS,
  type UlbHeadRow,
  type UlbWardRow,
} from "@/data/municipal-2026.real";
import { AP_ULB_TELUGU } from "@/data/municipal-2026-te";

const KNOWN = new Set<PartyCode>(["TDP", "YSRCP", "JSP", "BJP", "INC", "CPM", "IND", "OTH"]);
const asParty = (p: string): PartyCode => (KNOWN.has(p as PartyCode) ? (p as PartyCode) : "OTH");

export const MUNICIPAL_2026_RESULT_SOURCE: ResultSource = {
  kind: "media",
  label: "Trusted media sources · APSEC",
  url: "https://sec.ap.gov.in/",
};

const KIND_LABEL = {
  C: { en: "Municipal Corporation", te: "నగర పాలక సంస్థ", head: "Mayor", headTe: "మేయర్" },
  M: { en: "Municipality", te: "పురపాలక సంఘం", head: "Chairperson", headTe: "ఛైర్‌పర్సన్" },
  NP: { en: "Nagar Panchayat", te: "నగర పంచాయతీ", head: "Chairperson", headTe: "ఛైర్‌పర్సన్" },
} as const;

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Body names used by more than one body (e.g. "Atmakur" in Nellore and in Nandyal). Their slugs get the district
 * added ("atmakur-nellore-m-2026") so each body has its own page and Mayor/Chair record.
 */
const SHARED_NAMES: ReadonlySet<string> = (() => {
  const districts = new Map<string, Set<string>>();
  const add = (name: string, d: string) => districts.set(slugify(name), (districts.get(slugify(name)) ?? new Set()).add(d));
  for (const r of ULB_WARDS) add(r[2], r[3]);
  for (const h of ULB_HEADS) add(h[2], h[4]);
  return new Set([...districts].filter(([, ds]) => ds.size > 1).map(([n]) => n));
})();

/** "guntur" or, for shared names, "atmakur-nellore". */
export function ulbSlugBase(name: string, districtSlug: string): string {
  const n = slugify(name);
  return SHARED_NAMES.has(n) ? `${n}-${districtSlug}` : n;
}

/** Per-body ward summaries. Defaults to the committed snapshot; the daily feed passes fresh rows. */
export function getWardSummaries(
  rows: UlbWardRow[] = ULB_WARDS,
  source: ResultSource = MUNICIPAL_2026_RESULT_SOURCE,
  heads: UlbHeadRow[] = ULB_HEADS
): WardSummary[] {
  const headByBodySlug = new Map<string, { winner: string; party: PartyCode }>();
  for (const h of heads) {
    const bodySlug = `${ulbSlugBase(h[2], h[4])}-${h[1].toLowerCase()}-2026`;
    headByBodySlug.set(bodySlug, { winner: h[5], party: asParty(h[6]) });
  }
  return rows.map(([phase, kind, name, districtSlug, wards, tdp, jsp, bjp, ysrcp, oth]) => {
    const slug = `${ulbSlugBase(name, districtSlug)}-${kind.toLowerCase()}-2026`;
    const te = AP_ULB_TELUGU[slug];
    const head = headByBodySlug.get(slug);
    return {
      slug,
      level: "urban" as const,
      urbanPhase: phase as 1 | 2,
      kind,
      nameEn: name,
      nameTe: te?.nameTe,
      districtSlug,
      wards,
      won:
        tdp === null || jsp === null || bjp === null || ysrcp === null || oth === null
          ? null
          : { TDP: tdp, JSP: jsp, BJP: bjp, YSRCP: ysrcp, OTH: oth },
      winnerName: head?.winner,
      winnerNameTe: te?.headTe || head?.winner,
      winnerParty: head?.party,
      source,
    };
  });
}

export function buildMayorChairRaces(
  districts: DistrictInfo[],
  heads: UlbHeadRow[] = ULB_HEADS,
  source: ResultSource = MUNICIPAL_2026_RESULT_SOURCE,
  updatedAt = "2026-12-01T12:00:00+05:30"
): ElectionRace[] {
  const bySlug = new Map(districts.map((d) => [d.slug, d]));
  return heads.map(
    ([phase, kind, body, resv, districtSlug, winner, party, votes, pct, runner, rParty, rVotes, rPct, unanimous]) => {
      const d = bySlug.get(districtSlug);
      const k = KIND_LABEL[kind];
      const base = ulbSlugBase(body, districtSlug);
      const slug = `${base}-mayor-2026`;
      const te = AP_ULB_TELUGU[`${base}-${kind.toLowerCase()}-2026`];
      const bodyTe = te?.nameTe || body;
      const winnerTe = te?.headTe || winner;
      const candidates: ElectionRace["candidates"] = [
        { id: `${slug}-1`, nameEn: winner, nameTe: winnerTe, party: asParty(party), votes: votes ?? 0, voteShare: pct ?? 0, isWinner: true },
      ];
      if (!unanimous && runner) {
        candidates.push({ id: `${slug}-2`, nameEn: runner, nameTe: runner, party: asParty(rParty), votes: rVotes ?? 0, voteShare: rPct ?? 0 });
      }
      return {
        id: slug,
        slug,
        type: "municipal",
        subType: "mayor",
        year: 2026,
        phase: phase as 1 | 2,
        titleEn: `${body} ${k.head} (2026)`,
        titleTe: `${bodyTe} ${k.headTe} (2026)`,
        subtitleEn: `${k.en} · ${d?.nameEn ?? districtSlug} District · Urban Phase ${phase}${resv ? ` · Reserved: ${resv}` : ""}`,
        subtitleTe: `${k.te} · ${d?.nameTe ?? districtSlug} జిల్లా · పట్టణ దశ ${phase}${resv ? ` · రిజర్వేషన్: ${resv}` : ""}`,
        districtSlug,
        districtEn: d?.nameEn ?? districtSlug,
        districtTe: d?.nameTe ?? districtSlug,
        totalVoters: 0,
        votesPolled: 0,
        turnout: 0,
        status: unanimous ? "unopposed" : "declared",
        isSampleData: false,
        source,
        updatedAt,
        candidates,
        highlightsEn: ["Unofficial result compiled from trusted media reports — not yet verified against APSEC gazettes."],
        highlightsTe: ["విశ్వసనీయ మీడియా నివేదికల ఆధారంగా అనధికారిక ఫలితం — ఇంకా APSEC పత్రాలతో సరిచూడలేదు."],
      } satisfies ElectionRace;
    }
  );
}
