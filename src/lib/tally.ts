/**
 * Pure, client-safe tally helpers.
 *
 * Every live (2026) local-body number on the portal is DERIVED here from the
 * result rows actually recorded in the Counting Room / Supabase — never typed in
 * by hand. If nothing has been recorded, the tallies are honestly zero.
 */
import type {
  CandidateResult,
  DistrictInfo,
  DistrictPanchayatTally,
  ElectionRace,
  PartyCode,
  StatewideTally,
  WardSummary,
} from "@/types/election";

/** "official" counts SEC / RO / ECI results; "unofficial" counts media-reported results only. */
export type TallyMode = "official" | "unofficial";

const PARTY_ORDER: PartyCode[] = ["TDP", "YSRCP", "JSP", "BJP", "INC", "CPM", "IND", "OTH"];

export function isFinalStatus(status: ElectionRace["status"]): boolean {
  return status === "declared" || status === "unopposed";
}

export function isInProgressStatus(status: ElectionRace["status"]): boolean {
  return status === "leading" || status === "counting";
}

/**
 * Whether a result may be counted in tallies, maps and charts: only officially declared
 * figures (SEC / Returning Officer / ECI). Media reports and results without a recorded source
 * are still shown on their own cards, but never added up. Demo records count only in sample mode.
 */
export function isCountable(race: ElectionRace, mode: TallyMode = "official"): boolean {
  if (mode === "unofficial") return race.source?.kind === "media";
  return race.source?.kind === "official" || Boolean(race.isSampleData);
}

/** Winner (if declared) or current leader of a race. */
export function raceLeader(race: ElectionRace): CandidateResult | null {
  const flagged = race.candidates.find((c) => c.isWinner);
  if (flagged) return flagged;
  const sorted = [...race.candidates].sort((a, b) => b.votes - a.votes);
  return sorted[0] ?? null;
}

/**
 * Builds a statewide tally from recorded races, keeping the template's titles,
 * total seats and majority mark. Standings, declared count, vote share and
 * turnout all come from the races passed in.
 */
export function deriveTally(
  template: StatewideTally,
  races: ElectionRace[],
  mode: TallyMode = "official"
): StatewideTally {
  const won: Partial<Record<PartyCode, number>> = {};
  const leading: Partial<Record<PartyCode, number>> = {};
  const votes: Partial<Record<PartyCode, number>> = {};
  let totalVotes = 0;
  let declared = 0;
  let electorate = 0;
  let polled = 0;
  let mediaReported = 0;
  let unsourced = 0;
  let deferred = 0;
  let counted = 0;

  for (const r of races) {
    if (r.status === "deferred") {
      deferred += 1;
      continue;
    }
    if (r.status === "upcoming") continue;
    if (!isCountable(r, mode)) {
      if (r.source?.kind === "media") mediaReported += 1;
      else if (!r.source) unsourced += 1;
      continue;
    }
    counted += 1;
    const leader = raceLeader(r);
    if (!leader) continue;

    if (isFinalStatus(r.status)) {
      declared += 1;
      won[leader.party] = (won[leader.party] ?? 0) + 1;
    } else if (isInProgressStatus(r.status)) {
      leading[leader.party] = (leading[leader.party] ?? 0) + 1;
    }

    for (const c of r.candidates) {
      if (c.votes > 0) {
        votes[c.party] = (votes[c.party] ?? 0) + c.votes;
        totalVotes += c.votes;
      }
    }
    if (r.totalVoters > 0 && r.votesPolled > 0) {
      electorate += r.totalVoters;
      polled += r.votesPolled;
    }
  }

  const standings = PARTY_ORDER.map((party) => ({
    party,
    won: won[party] ?? 0,
    leading: leading[party] ?? 0,
    voteShare: totalVotes > 0 ? Number((((votes[party] ?? 0) / totalVotes) * 100).toFixed(1)) : 0,
    prevSeats: 0,
  }))
    .filter((s) => s.won + s.leading > 0)
    .sort((a, b) => b.won + b.leading - (a.won + a.leading));

  return {
    ...template,
    declaredSeats: declared,
    turnoutPct: electorate > 0 ? Number(((polled / electorate) * 100).toFixed(1)) : 0,
    standings,
    hasBaseline: false,
    recordedCount: counted,
    mediaReportedCount: mode === "official" ? mediaReported : 0,
    unsourcedCount: unsourced,
    deferredCount: deferred,
    isUnofficial: mode === "unofficial",
  };
}

/** Tally from per-body ward summaries (unofficial, media-compiled). totalSeats = all wards, incl. pending bodies. */
export function deriveTallyFromSummaries(
  template: StatewideTally,
  summaries: WardSummary[],
  opts: { useTemplateTotal?: boolean } = {}
): StatewideTally {
  const won: Partial<Record<PartyCode, number>> = {};
  let declared = 0;
  let total = 0;
  let reportedBodies = 0;
  for (const s of summaries) {
    total += s.wards;
    if (!s.won) continue;
    reportedBodies += 1;
    for (const [p, n] of Object.entries(s.won) as Array<[PartyCode, number]>) {
      won[p] = (won[p] ?? 0) + n;
      declared += n;
    }
  }
  const standings = PARTY_ORDER.map((party) => ({ party, won: won[party] ?? 0, leading: 0, voteShare: 0, prevSeats: 0 }))
    .filter((s) => s.won > 0)
    .sort((a, b) => b.won - a.won);
  // Urban: total = wards of all listed bodies (incl. pending). Parishad: MPTC sources list only
  // declared seats, so use the known statewide seat total from the template instead.
  const totalSeats = opts.useTemplateTotal ? Math.max(template.totalSeats, declared) : total || template.totalSeats;
  return {
    ...template,
    totalSeats,
    majorityMark: Math.floor(totalSeats / 2) + 1,
    declaredSeats: declared,
    turnoutPct: 0,
    standings,
    hasBaseline: false,
    recordedCount: reportedBodies,
    mediaReportedCount: 0,
    unsourcedCount: 0,
    deferredCount: 0,
    isUnofficial: true,
  };
}

export function districtLeadsFromSummaries(districts: DistrictInfo[], summaries: WardSummary[]): DistrictLeadMap {
  const map: DistrictLeadMap = {};
  for (const d of districts) map[d.slug] = { counted: 0, final: 0, total: 0, counts: {} };
  for (const s of summaries) {
    const e = map[s.districtSlug];
    if (!e) continue;
    e.total += s.wards;
    if (!s.won) continue;
    for (const [p, n] of Object.entries(s.won) as Array<[PartyCode, number]>) {
      e.counts[p] = (e.counts[p] ?? 0) + n;
      e.counted += n;
      e.final += n;
    }
  }
  return map;
}

/** Per-district party counts used by the map, region chart and district grid. */
export interface DistrictLead {
  /** Seats / posts counted toward this district's lead (declared or leading). */
  counted: number;
  /** Of `counted`, how many are final (declared / unopposed). */
  final: number;
  /** Denominator to display, e.g. total GPs in the district. 0 = unknown. */
  total: number;
  counts: Partial<Record<PartyCode, number>>;
}

export type DistrictLeadMap = Record<string, DistrictLead>;

export interface LeadBasis {
  en: string;
  te: string;
}

/** Party with the most seats in a district; null when there is no data OR a tie (never break ties by party order). */
export function topParty(lead: DistrictLead | undefined): PartyCode | null {
  if (!lead) return null;
  let best: PartyCode | null = null;
  let bestCount = 0;
  let tied = false;
  for (const party of PARTY_ORDER) {
    const n = lead.counts[party] ?? 0;
    if (n > bestCount) {
      best = party;
      bestCount = n;
      tied = false;
    } else if (n > 0 && n === bestCount) {
      tied = true;
    }
  }
  return tied ? null : best;
}

export function districtLeadsFromRaces(
  districts: DistrictInfo[],
  races: ElectionRace[],
  totalFor: (d: DistrictInfo) => number = () => 0,
  mode: TallyMode = "official"
): DistrictLeadMap {
  const map: DistrictLeadMap = {};
  for (const d of districts) {
    map[d.slug] = { counted: 0, final: 0, total: totalFor(d), counts: {} };
  }
  for (const r of races) {
    if (!(isFinalStatus(r.status) || isInProgressStatus(r.status))) continue;
    if (!isCountable(r, mode)) continue;
    const entry = map[r.districtSlug];
    if (!entry) continue;
    const leader = raceLeader(r);
    if (!leader) continue;
    entry.counted += 1;
    if (isFinalStatus(r.status)) entry.final += 1;
    entry.counts[leader.party] = (entry.counts[leader.party] ?? 0) + 1;
  }
  return map;
}

export function districtLeadsFromSeats2024(districts: DistrictInfo[]): DistrictLeadMap {
  const map: DistrictLeadMap = {};
  for (const d of districts) {
    map[d.slug] = {
      counted: d.assemblySeats,
      final: d.assemblySeats,
      total: d.assemblySeats,
      counts: { ...d.seats2024 },
    };
  }
  return map;
}

/** Only used in sample/demo mode, where districts carry seeded panchayat2026 tallies. */
export function districtLeadsFromPanchayatSeed(districts: DistrictInfo[]): DistrictLeadMap {
  const map: DistrictLeadMap = {};
  for (const d of districts) {
    const pt = d.panchayat2026;
    map[d.slug] = pt
      ? {
          counted: pt.declared,
          final: pt.declared,
          total: pt.total,
          counts: { TDP: pt.TDP, YSRCP: pt.YSRCP, JSP: pt.JSP, BJP: pt.BJP, IND: pt.IND },
        }
      : { counted: 0, final: 0, total: d.panchayats, counts: {} };
  }
  return map;
}

/** Attaches panchayat2026 tallies derived from real recorded 2026 Sarpanch races. */
export function attachDerivedPanchayatTallies(
  districts: DistrictInfo[],
  races: ElectionRace[]
): DistrictInfo[] {
  // Only final results count toward a district's "declared" panchayat tally.
  const panchayatRaces = races.filter(
    (r) => r.type === "panchayat" && r.year === 2026 && isFinalStatus(r.status)
  );
  const leads = districtLeadsFromRaces(districts, panchayatRaces, (d) => d.panchayats);
  return districts.map((d) => {
    const lead = leads[d.slug];
    const tally: DistrictPanchayatTally = {
      total: d.panchayats,
      declared: lead.counted,
      TDP: lead.counts.TDP ?? 0,
      YSRCP: lead.counts.YSRCP ?? 0,
      JSP: lead.counts.JSP ?? 0,
      BJP: lead.counts.BJP ?? 0,
      IND: (lead.counts.IND ?? 0) + (lead.counts.OTH ?? 0),
    };
    return { ...d, panchayat2026: tally };
  });
}
