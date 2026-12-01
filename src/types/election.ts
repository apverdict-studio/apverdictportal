export type Language = "te" | "en";

export type ElectionType =
  | "panchayat"
  | "municipal"
  | "mptc_zptc"
  | "assembly"
  | "loksabha";

export type ResultStatus =
  | "declared"
  | "leading"
  | "counting"
  | "unopposed"
  | "upcoming"
  /** Poll not held / postponed for this body or seat (e.g. by SEC or court order). */
  | "deferred";

export type PartyCode =
  | "TDP"
  | "YSRCP"
  | "JSP"
  | "BJP"
  | "INC"
  | "CPM"
  | "BRS"
  | "AIMIM"
  | "CPI"
  | "IND"
  | "OTH";

export interface PartyInfo {
  code: PartyCode;
  nameEn: string;
  nameTe: string;
  shortEn: string;
  shortTe: string;
  /** Authentic primary brand hex color */
  color: string;
  /** Solid badge background */
  badgeBg: string;
  /** High-contrast text color on solid badge */
  badgeText: string;
  /** Soft translucent tint for cards/pills */
  softBg: string;
  /** Readable text color on light-mode soft tint */
  tintText: string;
  alliance: "NDA" | "YSRCP" | "INDIA" | "IND";
}

export interface CandidateResult {
  id: string;
  nameEn: string;
  nameTe: string;
  party: PartyCode;
  votes: number;
  voteShare: number;
  isWinner?: boolean;
  isLeading?: boolean;
  noteEn?: string;
  noteTe?: string;
}

export interface PreviousComparison {
  year: number;
  winnerNameEn: string;
  winnerNameTe: string;
  party: PartyCode;
  margin: number;
  turnout: number;
}

/** Where a result came from. Only "official" results count toward tallies, maps and charts. */
export interface ResultSource {
  kind: "official" | "media";
  /** e.g. "SEC AP bulletin 03-11-2026", "Eenadu", "Returning Officer, Guntur" */
  label: string;
  url?: string;
}

export type MunicipalSubType = "mayor" | "corporator" | "ward";
export type ParishadSubType = "zptc" | "mptc";

export interface ElectionRace {
  id: string;
  slug: string;
  type: ElectionType;
  subType?: MunicipalSubType | ParishadSubType;
  year: number;
  phase?: 1 | 2 | 3;
  titleEn: string;
  titleTe: string;
  subtitleEn: string;
  subtitleTe: string;
  districtSlug: string;
  districtEn: string;
  districtTe: string;
  mandalEn?: string;
  mandalTe?: string;
  villageEn?: string;
  villageTe?: string;
  totalVoters: number;
  votesPolled: number;
  turnout: number;
  status: ResultStatus;
  roundsCounted?: number;
  totalRounds?: number;
  isSampleData?: boolean;
  source?: ResultSource;
  updatedAt: string;
  candidates: CandidateResult[];
  previous?: PreviousComparison;
  highlightsEn?: string[];
  highlightsTe?: string[];
}

export interface DistrictPanchayatTally {
  total: number;
  declared: number;
  TDP: number;
  YSRCP: number;
  JSP: number;
  BJP: number;
  IND: number;
}

export interface DistrictInfo {
  slug: string;
  nameEn: string;
  nameTe: string;
  regionEn: "Coastal Andhra" | "Rayalaseema" | "North Andhra";
  regionTe: string;
  hqEn: string;
  hqTe: string;
  assemblySeats: number;
  mandals: number;
  panchayats: number;
  votersLakhs: number;
  dominant2024: PartyCode;
  seats2024: Partial<Record<PartyCode, number>>;
  panchayat2026?: DistrictPanchayatTally;
}

export interface StatewideTally {
  type: ElectionType;
  year: number;
  titleEn: string;
  titleTe: string;
  subtitleEn: string;
  subtitleTe: string;
  totalSeats: number;
  declaredSeats: number;
  majorityMark: number;
  turnoutPct: number;
  isLivePreview?: boolean;
  /** Seeded/illustrative numbers — never real results. Only served when SHOW_SAMPLE_DATA is on. */
  isSample?: boolean;
  /** Standings must be computed from recorded races (see lib/tally.ts) rather than read from this object. */
  deriveFromRaces?: boolean;
  /** False when prevSeats has no verified baseline, so the UI hides the swing column. */
  hasBaseline?: boolean;
  /** Number of official races the derived tally was built from. */
  recordedCount?: number;
  /** Results reported only by media (shown, but not counted). */
  mediaReportedCount?: number;
  /** Results with no source recorded (shown, but not counted). */
  unsourcedCount?: number;
  /** Bodies / seats whose poll is deferred. */
  deferredCount?: number;
  /** Built from media-reported (unofficial) figures — must be shown with a clear "Unofficial" label. */
  isUnofficial?: boolean;
  standings: Array<{
    party: PartyCode;
    won: number;
    leading: number;
    voteShare: number;
    prevSeats: number;
  }>;
}

/**
 * Per-body result where only body-level totals are published:
 *  - level "urban": one urban local body (wards = ward seats)
 *  - level "mptc":  one mandal's MPTC seats (wards = seats declared)
 *  - level "zptc":  one mandal's single ZPTC seat (wards = 1, winnerName set)
 */
export interface WardSummary {
  slug: string;
  level: "urban" | "zptc" | "mptc" | "gp";
  urbanPhase?: 1 | 2;
  /** level "gp": statewide sarpanch tally for one panchayat phase (no district breakdown published) */
  gpPhase?: 1 | 2 | 3;
  kind?: "C" | "M" | "NP";
  nameEn: string;
  nameTe?: string;
  districtSlug: string;
  wards: number;
  /** Party-wise seats won; null = results for this body not reported yet. */
  won: Partial<Record<PartyCode, number>> | null;
  winnerName?: string;
  winnerNameTe?: string;
  winnerParty?: PartyCode;
  source: ResultSource;
}

/** District → Constituency → Mandal tree for the Sarpanch drop-downs (see lib/hierarchy.ts buildSarpanchTree). */
export interface SarpanchTreeDistrict {
  slug: string;
  nameEn: string;
  nameTe: string;
  /** Rural mandals of the district (id = `${districtSlug}-${mandalSlug}`). */
  mandals: Array<{ id: string; nameEn: string }>;
  /** Assembly constituencies with at least one rural mandal; mandalIds ⊆ mandals[].id */
  constituencies: Array<{ no: number; slug: string; nameEn: string; nameTe: string; mandalIds: string[] }>;
}

/** Server-prepared tally set for the home page (see lib/db.ts getTallyBook). */
export interface TallyBook {
  sampleMode: boolean;
  panchayatPhases: Record<0 | 1 | 2 | 3, StatewideTally>;
  municipalSubs: Record<"all" | MunicipalSubType, StatewideTally>;
  parishadSubs: Record<"all" | ParishadSubType, StatewideTally>;
  /** Keyed `${type}:${year}` */
  historical: Partial<Record<string, StatewideTally>>;
  availableYears: Record<ElectionType, number[]>;
}
