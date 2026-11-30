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
  | "upcoming";

export type PartyCode =
  | "TDP"
  | "YSRCP"
  | "JSP"
  | "BJP"
  | "INC"
  | "CPM"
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
  standings: Array<{
    party: PartyCode;
    won: number;
    leading: number;
    voteShare: number;
    prevSeats: number;
  }>;
}
