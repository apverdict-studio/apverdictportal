/**
 * Certified Telangana Election Results (ECI) + 33 Telangana Districts directory.
 * Covers:
 *  - Telangana Assembly (119 seats): 2023, 2018, 2014 (ECI certified)
 *  - Telangana Lok Sabha (17 seats): 2024, 2019, 2014 (ECI certified)
 *  - GHMC (150 wards): 2020 certified baseline + TSEC local body hub
 */
import type { PartyCode, StatewideTally } from "@/types/election";

export interface TgDistrict {
  slug: string;
  nameEn: string;
  nameTe: string;
  hqEn: string;
  assemblySeats: number;
  dominant2023: PartyCode;
}

export interface TgMarqueeRace {
  id: string;
  type: "assembly" | "loksabha";
  year: number;
  nameEn: string;
  nameTe: string;
  districtEn: string;
  districtTe: string;
  winnerEn: string;
  winnerTe: string;
  party: PartyCode;
  runnerUpEn: string;
  runnerUpParty: PartyCode;
  margin: number;
  noteEn?: string;
  noteTe?: string;
}

export const TG_ASSEMBLY_TALLIES: Record<2023 | 2018 | 2014, StatewideTally> = {
  2023: {
    type: "assembly",
    year: 2023,
    titleEn: "Telangana Assembly Election 2023 (119 Seats)",
    titleTe: "తెలంగాణ అసెంబ్లీ ఎన్నికలు 2023 (119 స్థానాలు)",
    subtitleEn: "Certified Election Commission of India (ECI) Results · Dec 2023",
    subtitleTe: "భారత ఎన్నికల సంఘం (ECI) ధృవీకరించిన ఫలితాలు · డిసెంబర్ 2023",
    totalSeats: 119,
    declaredSeats: 119,
    majorityMark: 60,
    turnoutPct: 71.3,
    hasBaseline: true,
    standings: [
      { party: "INC", won: 64, leading: 0, voteShare: 39.4, prevSeats: 19 },
      { party: "BRS", won: 39, leading: 0, voteShare: 37.3, prevSeats: 88 },
      { party: "BJP", won: 8, leading: 0, voteShare: 13.9, prevSeats: 1 },
      { party: "AIMIM", won: 7, leading: 0, voteShare: 2.2, prevSeats: 7 },
      { party: "CPI", won: 1, leading: 0, voteShare: 0.3, prevSeats: 0 },
    ],
  },
  2018: {
    type: "assembly",
    year: 2018,
    titleEn: "Telangana Assembly Election 2018 (119 Seats)",
    titleTe: "తెలంగాణ అసెంబ్లీ ఎన్నికలు 2018 (119 స్థానాలు)",
    subtitleEn: "Certified Election Commission of India (ECI) Results · Dec 2018",
    subtitleTe: "భారత ఎన్నికల సంఘం (ECI) ధృవీకరించిన ఫలితాలు · డిసెంబర్ 2018",
    totalSeats: 119,
    declaredSeats: 119,
    majorityMark: 60,
    turnoutPct: 73.4,
    hasBaseline: true,
    standings: [
      { party: "BRS", won: 88, leading: 0, voteShare: 46.9, prevSeats: 63 },
      { party: "INC", won: 19, leading: 0, voteShare: 28.4, prevSeats: 21 },
      { party: "AIMIM", won: 7, leading: 0, voteShare: 2.7, prevSeats: 7 },
      { party: "TDP", won: 2, leading: 0, voteShare: 3.5, prevSeats: 15 },
      { party: "BJP", won: 1, leading: 0, voteShare: 7.0, prevSeats: 5 },
      { party: "OTH", won: 2, leading: 0, voteShare: 11.5, prevSeats: 8 },
    ],
  },
  2014: {
    type: "assembly",
    year: 2014,
    titleEn: "Telangana Assembly Election 2014 (119 Seats)",
    titleTe: "తెలంగాణ అసెంబ్లీ ఎన్నికలు 2014 (119 స్థానాలు)",
    subtitleEn: "Inaugural Telangana Assembly · Certified ECI Results · May 2014",
    subtitleTe: "తొలి తెలంగాణ అసెంబ్లీ · ECI ధృవీకరించిన ఫలితాలు · మే 2014",
    totalSeats: 119,
    declaredSeats: 119,
    majorityMark: 60,
    turnoutPct: 68.9,
    hasBaseline: false,
    standings: [
      { party: "BRS", won: 63, leading: 0, voteShare: 34.3, prevSeats: 0 },
      { party: "INC", won: 21, leading: 0, voteShare: 25.2, prevSeats: 0 },
      { party: "TDP", won: 15, leading: 0, voteShare: 14.7, prevSeats: 0 },
      { party: "AIMIM", won: 7, leading: 0, voteShare: 3.8, prevSeats: 0 },
      { party: "BJP", won: 5, leading: 0, voteShare: 7.1, prevSeats: 0 },
      { party: "YSRCP", won: 3, leading: 0, voteShare: 3.4, prevSeats: 0 },
      { party: "OTH", won: 5, leading: 0, voteShare: 11.5, prevSeats: 0 },
    ],
  },
};

export const TG_LOKSABHA_TALLIES: Record<2024 | 2019 | 2014, StatewideTally> = {
  2024: {
    type: "loksabha",
    year: 2024,
    titleEn: "Telangana Lok Sabha Election 2024 (17 MP Seats)",
    titleTe: "తెలంగాణ లోక్‌సభ ఎన్నికలు 2024 (17 ఎంపీ స్థానాలు)",
    subtitleEn: "Certified Election Commission of India (ECI) Results · June 2024",
    subtitleTe: "భారత ఎన్నికల సంఘం (ECI) ధృవీకరించిన ఫలితాలు · జూన్ 2024",
    totalSeats: 17,
    declaredSeats: 17,
    majorityMark: 9,
    turnoutPct: 65.7,
    hasBaseline: true,
    standings: [
      { party: "INC", won: 8, leading: 0, voteShare: 40.1, prevSeats: 3 },
      { party: "BJP", won: 8, leading: 0, voteShare: 35.1, prevSeats: 4 },
      { party: "AIMIM", won: 1, leading: 0, voteShare: 3.0, prevSeats: 1 },
      { party: "BRS", won: 0, leading: 0, voteShare: 16.7, prevSeats: 9 },
    ],
  },
  2019: {
    type: "loksabha",
    year: 2019,
    titleEn: "Telangana Lok Sabha Election 2019 (17 MP Seats)",
    titleTe: "తెలంగాణ లోక్‌సభ ఎన్నికలు 2019 (17 ఎంపీ స్థానాలు)",
    subtitleEn: "Certified Election Commission of India (ECI) Results · May 2019",
    subtitleTe: "భారత ఎన్నికల సంఘం (ECI) ధృవీకరించిన ఫలితాలు · మే 2019",
    totalSeats: 17,
    declaredSeats: 17,
    majorityMark: 9,
    turnoutPct: 62.8,
    hasBaseline: true,
    standings: [
      { party: "BRS", won: 9, leading: 0, voteShare: 41.7, prevSeats: 11 },
      { party: "BJP", won: 4, leading: 0, voteShare: 19.7, prevSeats: 1 },
      { party: "INC", won: 3, leading: 0, voteShare: 29.8, prevSeats: 2 },
      { party: "AIMIM", won: 1, leading: 0, voteShare: 2.8, prevSeats: 1 },
    ],
  },
  2014: {
    type: "loksabha",
    year: 2014,
    titleEn: "Telangana Lok Sabha Election 2014 (17 MP Seats)",
    titleTe: "తెలంగాణ లోక్‌సభ ఎన్నికలు 2014 (17 ఎంపీ స్థానాలు)",
    subtitleEn: "Certified Election Commission of India (ECI) Results · May 2014",
    subtitleTe: "భారత ఎన్నికల సంఘం (ECI) ధృవీకరించిన ఫలితాలు · మే 2014",
    totalSeats: 17,
    declaredSeats: 17,
    majorityMark: 9,
    turnoutPct: 69.7,
    hasBaseline: false,
    standings: [
      { party: "BRS", won: 11, leading: 0, voteShare: 34.9, prevSeats: 0 },
      { party: "INC", won: 2, leading: 0, voteShare: 24.7, prevSeats: 0 },
      { party: "BJP", won: 1, leading: 0, voteShare: 10.5, prevSeats: 0 },
      { party: "TDP", won: 1, leading: 0, voteShare: 12.3, prevSeats: 0 },
      { party: "AIMIM", won: 1, leading: 0, voteShare: 3.6, prevSeats: 0 },
      { party: "YSRCP", won: 1, leading: 0, voteShare: 4.5, prevSeats: 0 },
    ],
  },
};

export const TG_PANCHAYAT_2025_TALLY: StatewideTally = {
  type: "panchayat",
  year: 2025,
  titleEn: "Telangana Gram Panchayat (Sarpanch) Elections 2025 — 12,727 GPs",
  titleTe: "తెలంగాణ గ్రామ పంచాయతీ (సర్పంచ్) ఎన్నికలు 2025 — 12,727 పంచాయతీలు",
  subtitleEn: "3-Phase Dec 2025 (12,674 declared · 1,205 unopposed) · TSEC & Eenadu / ETV Bharat party-backed tally (non-party symbol polls)",
  subtitleTe: "3 దశలు డిసెం 2025 (12,674 ప్రకటించబడినవి · 1,205 ఏకగ్రీవాలు) · TSEC & మీడియా పార్టీ-మద్దతు గణాంకాలు (పార్టీ గుర్తుల్లేని ఎన్నికలు)",
  totalSeats: 12727,
  declaredSeats: 12674,
  majorityMark: 6364,
  turnoutPct: 80.4,
  hasBaseline: false,
  standings: [
    { party: "INC", won: 6804, leading: 0, voteShare: 53.7, prevSeats: 0 },
    { party: "BRS", won: 3514, leading: 0, voteShare: 27.7, prevSeats: 0 },
    { party: "BJP", won: 703, leading: 0, voteShare: 5.5, prevSeats: 0 },
    { party: "CPI", won: 78, leading: 0, voteShare: 0.6, prevSeats: 0 },
    { party: "CPM", won: 70, leading: 0, voteShare: 0.6, prevSeats: 0 },
    { party: "OTH", won: 1505, leading: 0, voteShare: 11.9, prevSeats: 0 },
  ],
};

export interface TgGpPhaseRow {
  phase: 1 | 2 | 3;
  dateEn: string;
  dateTe: string;
  inc: number;
  brs: number;
  bjp: number;
  oth: number;
}

export const TG_PANCHAYAT_2025_PHASES: TgGpPhaseRow[] = [
  { phase: 1, dateEn: "Dec 11, 2025", dateTe: "డిసెం 11, 2025", inc: 2331, brs: 1168, bjp: 189, oth: 539 },
  { phase: 2, dateEn: "Dec 14, 2025", dateTe: "డిసెం 14, 2025", inc: 2245, brs: 1188, bjp: 268, oth: 624 },
  { phase: 3, dateEn: "Dec 17, 2025", dateTe: "డిసెం 17, 2025", inc: 2228, brs: 1158, bjp: 246, oth: 490 },
];

export const TG_MUNICIPAL_2026_TALLY: StatewideTally = {
  type: "municipal",
  year: 2026,
  titleEn: "Telangana Municipal Elections 2026 — 123 ULBs (2,996 Wards)",
  titleTe: "తెలంగాణ మున్సిపల్ ఎన్నికలు 2026 — 7 కార్పొరేషన్లు · 116 మున్సిపాలిటీలు (2,996 వార్డులు)",
  subtitleEn: "Feb 11, 2026 TSEC & ETV Bharat / Media Tally · 7 Corporations (414 wards) + 116 Municipalities (2,582 wards)",
  subtitleTe: "ఫిబ్రవరి 11, 2026 TSEC & ETV భారత్ గణాంకాలు · 7 కార్పొరేషన్లు (414) + 116 మున్సిపాలిటీలు (2,582 వార్డులు)",
  totalSeats: 2996,
  declaredSeats: 2995,
  majorityMark: 1499,
  turnoutPct: 73.2,
  hasBaseline: true,
  standings: [
    { party: "INC", won: 1537, leading: 0, voteShare: 51.3, prevSeats: 569 },
    { party: "BRS", won: 781, leading: 0, voteShare: 26.1, prevSeats: 1686 },
    { party: "BJP", won: 336, leading: 0, voteShare: 11.2, prevSeats: 293 },
    { party: "AIMIM", won: 70, leading: 0, voteShare: 2.3, prevSeats: 87 },
    { party: "CPI", won: 38, leading: 0, voteShare: 1.3, prevSeats: 0 },
    { party: "CPM", won: 13, leading: 0, voteShare: 0.4, prevSeats: 0 },
    { party: "OTH", won: 220, leading: 0, voteShare: 7.4, prevSeats: 361 },
  ],
};

export const TG_MUNICIPAL_2026_CORPORATIONS: Array<{
  nameEn: string;
  nameTe: string;
  totalWards: number;
  leaderParty: PartyCode;
  summaryEn: string;
  summaryTe: string;
}> = [
  { nameEn: "Mahbubnagar", nameTe: "మహబూబ్‌నగర్", totalWards: 60, leaderParty: "INC", summaryEn: "INC Mayor majority", summaryTe: "కాంగ్రెస్ మేయర్ ఆధిక్యం" },
  { nameEn: "Mancherial", nameTe: "మంచిర్యాల", totalWards: 60, leaderParty: "INC", summaryEn: "INC Mayor majority", summaryTe: "కాంగ్రెస్ మేయర్ ఆధిక్యం" },
  { nameEn: "Ramagundam", nameTe: "రామగుండం", totalWards: 60, leaderParty: "INC", summaryEn: "INC Mayor majority", summaryTe: "కాంగ్రెస్ మేయర్ ఆధిక్యం" },
  { nameEn: "Nalgonda", nameTe: "నల్గొండ", totalWards: 48, leaderParty: "INC", summaryEn: "INC Mayor majority", summaryTe: "కాంగ్రెస్ మేయర్ ఆధిక్యం" },
  { nameEn: "Karimnagar", nameTe: "కరీంనగర్", totalWards: 66, leaderParty: "BJP", summaryEn: "BJP single-largest (30/66)", summaryTe: "బీజేపీ అతిపెద్ద పార్టీ (30/66)" },
  { nameEn: "Nizamabad", nameTe: "నిజామాబాద్", totalWards: 60, leaderParty: "BJP", summaryEn: "BJP lead · AIMIM 14 wards", summaryTe: "బీజేపీ ఆధిక్యం · AIMIM 14" },
  { nameEn: "Kothagudem", nameTe: "కొత్తగూడెం", totalWards: 60, leaderParty: "CPI", summaryEn: "CPI–INC alliance (CPI 23)", summaryTe: "సీపీఐ–కాంగ్రెస్ కూటమి (CPI 23)" },
];

export const TG_GHMC_2020_TALLY: StatewideTally = {
  type: "municipal",
  year: 2020,
  titleEn: "Greater Hyderabad Municipal Corporation (GHMC) — 150 Wards",
  titleTe: "గ్రేటర్ హైదరాబాద్ మున్సిపల్ కార్పొరేషన్ (GHMC) — 150 వార్డులు",
  subtitleEn: "Latest Certified Telangana SEC Results (Dec 2020) · Next GHMC cycle tracked live",
  subtitleTe: "తెలంగాణ SEC ధృవీకరించిన చివరి ఫలితాలు (డిసెం 2020) · తదుపరి GHMC ఎన్నికలు త్వరలో",
  totalSeats: 150,
  declaredSeats: 150,
  majorityMark: 76,
  turnoutPct: 46.6,
  hasBaseline: false,
  standings: [
    { party: "BRS", won: 56, leading: 0, voteShare: 35.8, prevSeats: 0 },
    { party: "BJP", won: 48, leading: 0, voteShare: 35.6, prevSeats: 0 },
    { party: "AIMIM", won: 44, leading: 0, voteShare: 18.8, prevSeats: 0 },
    { party: "INC", won: 2, leading: 0, voteShare: 6.7, prevSeats: 0 },
  ],
};

export const TG_ZPTC_2019_TALLY: StatewideTally = {
  type: "mptc_zptc",
  year: 2019,
  titleEn: "Telangana ZPTC Elections (538 Seats) — TSEC Certified Baseline",
  titleTe: "తెలంగాణ జెడ్పీటీసీ ఎన్నికలు (538 స్థానాలు) — TSEC ధృవీకరించిన ఫలితాలు",
  subtitleEn: "Last completed TSEC cycle (May 2019) · Next ZPTC/MPTC schedule awaited from TSEC",
  subtitleTe: "చివరి TSEC ఫలితాలు (మే 2019) · తదుపరి జెడ్పీటీసీ/ఎంపీటీసీ షెడ్యూల్ TSEC నుండి వెలువడాల్సి ఉంది",
  totalSeats: 538,
  declaredSeats: 538,
  majorityMark: 270,
  turnoutPct: 76.2,
  hasBaseline: false,
  standings: [
    { party: "BRS", won: 446, leading: 0, voteShare: 82.9, prevSeats: 0 },
    { party: "INC", won: 75, leading: 0, voteShare: 13.9, prevSeats: 0 },
    { party: "BJP", won: 8, leading: 0, voteShare: 1.5, prevSeats: 0 },
    { party: "OTH", won: 9, leading: 0, voteShare: 1.7, prevSeats: 0 },
  ],
};

export const TG_MPTC_2019_TALLY: StatewideTally = {
  type: "mptc_zptc",
  year: 2019,
  titleEn: "Telangana MPTC Elections (5,817 Seats) — TSEC Certified Baseline",
  titleTe: "తెలంగాణ ఎంపీటీసీ ఎన్నికలు (5,817 స్థానాలు) — TSEC ధృవీకరించిన ఫలితాలు",
  subtitleEn: "Last completed TSEC cycle (May 2019) · Next ZPTC/MPTC schedule awaited from TSEC",
  subtitleTe: "చివరి TSEC ఫలితాలు (మే 2019) · తదుపరి జెడ్పీటీసీ/ఎంపీటీసీ షెడ్యూల్ TSEC నుండి వెలువడాల్సి ఉంది",
  totalSeats: 5817,
  declaredSeats: 5817,
  majorityMark: 2909,
  turnoutPct: 76.2,
  hasBaseline: false,
  standings: [
    { party: "BRS", won: 3556, leading: 0, voteShare: 61.1, prevSeats: 0 },
    { party: "INC", won: 1377, leading: 0, voteShare: 23.7, prevSeats: 0 },
    { party: "BJP", won: 211, leading: 0, voteShare: 3.6, prevSeats: 0 },
    { party: "OTH", won: 673, leading: 0, voteShare: 11.6, prevSeats: 0 },
  ],
};

export const TG_DISTRICTS: TgDistrict[] = [
  { slug: "hyderabad", nameEn: "Hyderabad", nameTe: "హైదరాబాద్", hqEn: "Hyderabad", assemblySeats: 15, dominant2023: "AIMIM" },
  { slug: "rangareddy", nameEn: "Rangareddy", nameTe: "రంగారెడ్డి", hqEn: "Kongara Kalan", assemblySeats: 8, dominant2023: "BRS" },
  { slug: "medchal-malkajgiri", nameEn: "Medchal–Malkajgiri", nameTe: "మేడ్చల్–మల్కాజ్‌గిరి", hqEn: "Shamirpet", assemblySeats: 5, dominant2023: "BRS" },
  { slug: "sangareddy", nameEn: "Sangareddy", nameTe: "సంగారెడ్డి", hqEn: "Sangareddy", assemblySeats: 5, dominant2023: "BRS" },
  { slug: "siddipet", nameEn: "Siddipet", nameTe: "సిద్దిపేట", hqEn: "Siddipet", assemblySeats: 4, dominant2023: "BRS" },
  { slug: "medak", nameEn: "Medak", nameTe: "మెదక్", hqEn: "Medak", assemblySeats: 2, dominant2023: "INC" },
  { slug: "nalgonda", nameEn: "Nalgonda", nameTe: "నల్గొండ", hqEn: "Nalgonda", assemblySeats: 6, dominant2023: "INC" },
  { slug: "suryapet", nameEn: "Suryapet", nameTe: "సూర్యాపేట", hqEn: "Suryapet", assemblySeats: 4, dominant2023: "INC" },
  { slug: "yadadri-bhuvanagiri", nameEn: "Yadadri Bhuvanagiri", nameTe: "యాదాద్రి భువనగిరి", hqEn: "Bhongir", assemblySeats: 2, dominant2023: "INC" },
  { slug: "khammam", nameEn: "Khammam", nameTe: "ఖమ్మం", hqEn: "Khammam", assemblySeats: 5, dominant2023: "INC" },
  { slug: "bhadradri-kothagudem", nameEn: "Bhadradri Kothagudem", nameTe: "భద్రాద్రి కొత్తగూడెం", hqEn: "Kothagudem", assemblySeats: 5, dominant2023: "INC" },
  { slug: "warangal", nameEn: "Warangal", nameTe: "వరంగల్", hqEn: "Warangal", assemblySeats: 3, dominant2023: "INC" },
  { slug: "hanumakonda", nameEn: "Hanumakonda", nameTe: "హనుమకొండ", hqEn: "Hanumakonda", assemblySeats: 4, dominant2023: "INC" },
  { slug: "jangaon", nameEn: "Jangaon", nameTe: "జనగామ", hqEn: "Jangaon", assemblySeats: 3, dominant2023: "BRS" },
  { slug: "mahabubabad", nameEn: "Mahabubabad", nameTe: "మహబూబాబాద్", hqEn: "Mahabubabad", assemblySeats: 2, dominant2023: "INC" },
  { slug: "mulugu", nameEn: "Mulugu", nameTe: "ములుగు", hqEn: "Mulugu", assemblySeats: 1, dominant2023: "INC" },
  { slug: "jayashankar-bhupalpally", nameEn: "Jayashankar Bhupalpally", nameTe: "జయశంకర్ భూపాలపల్లి", hqEn: "Bhupalpally", assemblySeats: 1, dominant2023: "INC" },
  { slug: "karimnagar", nameEn: "Karimnagar", nameTe: "కరీంనగర్", hqEn: "Karimnagar", assemblySeats: 4, dominant2023: "INC" },
  { slug: "jagtial", nameEn: "Jagtial", nameTe: "జగిత్యాల", hqEn: "Jagtial", assemblySeats: 3, dominant2023: "BRS" },
  { slug: "peddapalli", nameEn: "Peddapalli", nameTe: "పెద్దపల్లి", hqEn: "Peddapalli", assemblySeats: 3, dominant2023: "INC" },
  { slug: "rajanna-sircilla", nameEn: "Rajanna Sircilla", nameTe: "రాజన్న సిరిసిల్ల", hqEn: "Sircilla", assemblySeats: 2, dominant2023: "BRS" },
  { slug: "nizamabad", nameEn: "Nizamabad", nameTe: "నిజామాబాద్", hqEn: "Nizamabad", assemblySeats: 5, dominant2023: "BJP" },
  { slug: "kamareddy", nameEn: "Kamareddy", nameTe: "కామారెడ్డి", hqEn: "Kamareddy", assemblySeats: 4, dominant2023: "BJP" },
  { slug: "adilabad", nameEn: "Adilabad", nameTe: "ఆదిలాబాద్", hqEn: "Adilabad", assemblySeats: 2, dominant2023: "BJP" },
  { slug: "nirmal", nameEn: "Nirmal", nameTe: "నిర్మల్", hqEn: "Nirmal", assemblySeats: 3, dominant2023: "BJP" },
  { slug: "mancherial", nameEn: "Mancherial", nameTe: "మంచిర్యాల", hqEn: "Mancherial", assemblySeats: 3, dominant2023: "INC" },
  { slug: "kumuram-bheem", nameEn: "Kumuram Bheem Asifabad", nameTe: "కుమరం భీమ్ ఆసిఫాబాద్", hqEn: "Asifabad", assemblySeats: 2, dominant2023: "BRS" },
  { slug: "mahabubnagar", nameEn: "Mahabubnagar", nameTe: "మహబూబ్‌నగర్", hqEn: "Mahabubnagar", assemblySeats: 3, dominant2023: "INC" },
  { slug: "nagarkurnool", nameEn: "Nagarkurnool", nameTe: "నాగర్‌కర్నూల్", hqEn: "Nagarkurnool", assemblySeats: 4, dominant2023: "INC" },
  { slug: "wanaparthy", nameEn: "Wanaparthy", nameTe: "వనపర్తి", hqEn: "Wanaparthy", assemblySeats: 1, dominant2023: "INC" },
  { slug: "jogulamba-gadwal", nameEn: "Jogulamba Gadwal", nameTe: "జోగులాంబ గద్వాల", hqEn: "Gadwal", assemblySeats: 2, dominant2023: "BRS" },
  { slug: "narayanpet", nameEn: "Narayanpet", nameTe: "నారాయణపేట", hqEn: "Narayanpet", assemblySeats: 2, dominant2023: "INC" },
  { slug: "vikarabad", nameEn: "Vikarabad", nameTe: "వికారాబాద్", hqEn: "Vikarabad", assemblySeats: 4, dominant2023: "INC" },
];

export const TG_MARQUEE_RACES: TgMarqueeRace[] = [
  // Key 2023 Assembly Races (Certified ECI)
  {
    id: "tg-kodangal-2023",
    type: "assembly",
    year: 2023,
    nameEn: "Kodangal Assembly",
    nameTe: "కొడంగల్ అసెంబ్లీ",
    districtEn: "Vikarabad",
    districtTe: "వికారాబాద్",
    winnerEn: "A. Revanth Reddy",
    winnerTe: "ఎ. రేవంత్ రెడ్డి",
    party: "INC",
    runnerUpEn: "Patnam Narender Reddy",
    runnerUpParty: "BRS",
    margin: 32532,
    noteEn: "CM seat · Vikarabad",
    noteTe: "ముఖ్యమంత్రి స్థానం",
  },
  {
    id: "tg-gajwel-2023",
    type: "assembly",
    year: 2023,
    nameEn: "Gajwel Assembly",
    nameTe: "గజ్వేల్ అసెంబ్లీ",
    districtEn: "Siddipet",
    districtTe: "సిద్దిపేట",
    winnerEn: "K. Chandrashekar Rao (KCR)",
    winnerTe: "కె. చంద్రశేఖర్ రావు (కేసీఆర్)",
    party: "BRS",
    runnerUpEn: "Eatala Rajender",
    runnerUpParty: "BJP",
    margin: 45031,
  },
  {
    id: "tg-kamareddy-2023",
    type: "assembly",
    year: 2023,
    nameEn: "Kamareddy Assembly",
    nameTe: "కామారెడ్డి అసెంబ్లీ",
    districtEn: "Kamareddy",
    districtTe: "కామారెడ్డి",
    winnerEn: "Katipally Venkata Ramana Reddy",
    winnerTe: "కాటిపల్లి వెంకట రమణారెడ్డి",
    party: "BJP",
    runnerUpEn: "K. Chandrashekar Rao",
    runnerUpParty: "BRS",
    margin: 6741,
    noteEn: "Major giant-killer upset",
    noteTe: "సంచలన విజయం",
  },
  {
    id: "tg-sircilla-2023",
    type: "assembly",
    year: 2023,
    nameEn: "Sircilla Assembly",
    nameTe: "సిరిసిల్ల అసెంబ్లీ",
    districtEn: "Rajanna Sircilla",
    districtTe: "రాజన్న సిరిసిల్ల",
    winnerEn: "K. T. Rama Rao (KTR)",
    winnerTe: "కె.టి. రామారావు (కేటీఆర్)",
    party: "BRS",
    runnerUpEn: "K. K. Mahender Reddy",
    runnerUpParty: "INC",
    margin: 29687,
  },
  {
    id: "tg-siddipet-2023",
    type: "assembly",
    year: 2023,
    nameEn: "Siddipet Assembly",
    nameTe: "సిద్దిపేట అసెంబ్లీ",
    districtEn: "Siddipet",
    districtTe: "సిద్దిపేట",
    winnerEn: "T. Harish Rao",
    winnerTe: "టి. హరీష్ రావు",
    party: "BRS",
    runnerUpEn: "Pujala Hari Krishna",
    runnerUpParty: "INC",
    margin: 82308,
  },
  {
    id: "tg-khammam-2023",
    type: "assembly",
    year: 2023,
    nameEn: "Khammam Assembly",
    nameTe: "ఖమ్మం అసెంబ్లీ",
    districtEn: "Khammam",
    districtTe: "ఖమ్మం",
    winnerEn: "Thummala Nageswara Rao",
    winnerTe: "తుమ్మల నాగేశ్వరరావు",
    party: "INC",
    runnerUpEn: "Puvvada Ajay Kumar",
    runnerUpParty: "BRS",
    margin: 49381,
  },
  {
    id: "tg-chandrayangutta-2023",
    type: "assembly",
    year: 2023,
    nameEn: "Chandrayangutta Assembly",
    nameTe: "చంద్రాయణగుట్ట అసెంబ్లీ",
    districtEn: "Hyderabad",
    districtTe: "హైదరాబాద్",
    winnerEn: "Akbaruddin Owaisi",
    winnerTe: "అక్బరుద్దీన్ ఒవైసీ",
    party: "AIMIM",
    runnerUpEn: "Muppi Seetharam Reddy",
    runnerUpParty: "BRS",
    margin: 81660,
  },
  {
    id: "tg-goshamahal-2023",
    type: "assembly",
    year: 2023,
    nameEn: "Goshamahal Assembly",
    nameTe: "గోషామహల్ అసెంబ్లీ",
    districtEn: "Hyderabad",
    districtTe: "హైదరాబాద్",
    winnerEn: "T. Raja Singh",
    winnerTe: "టి. రాజా సింగ్",
    party: "BJP",
    runnerUpEn: "Nand Kishore Vyas",
    runnerUpParty: "BRS",
    margin: 21457,
  },
  // Key 2024 Lok Sabha Races (Certified ECI)
  {
    id: "tg-hyderabad-ls-2024",
    type: "loksabha",
    year: 2024,
    nameEn: "Hyderabad Lok Sabha",
    nameTe: "హైదరాబాద్ లోక్‌సభ",
    districtEn: "Hyderabad",
    districtTe: "హైదరాబాద్",
    winnerEn: "Asaduddin Owaisi",
    winnerTe: "అసదుద్దీన్ ఒవైసీ",
    party: "AIMIM",
    runnerUpEn: "Kompella Madhavi Latha",
    runnerUpParty: "BJP",
    margin: 338087,
  },
  {
    id: "tg-secunderabad-ls-2024",
    type: "loksabha",
    year: 2024,
    nameEn: "Secunderabad Lok Sabha",
    nameTe: "సికింద్రాబాద్ లోక్‌సభ",
    districtEn: "Hyderabad",
    districtTe: "హైదరాబాద్",
    winnerEn: "G. Kishan Reddy",
    winnerTe: "జి. కిషన్ రెడ్డి",
    party: "BJP",
    runnerUpEn: "Danam Nagender",
    runnerUpParty: "INC",
    margin: 49944,
  },
  {
    id: "tg-malkajgiri-ls-2024",
    type: "loksabha",
    year: 2024,
    nameEn: "Malkajgiri Lok Sabha",
    nameTe: "మల్కాజ్‌గిరి లోక్‌సభ",
    districtEn: "Medchal–Malkajgiri",
    districtTe: "మేడ్చల్–మల్కాజ్‌గిరి",
    winnerEn: "Eatala Rajender",
    winnerTe: "ఈటల రాజేందర్",
    party: "BJP",
    runnerUpEn: "Patnam Sunitha Mahender Reddy",
    runnerUpParty: "INC",
    margin: 391475,
  },
  {
    id: "tg-karimnagar-ls-2024",
    type: "loksabha",
    year: 2024,
    nameEn: "Karimnagar Lok Sabha",
    nameTe: "కరీంనగర్ లోక్‌సభ",
    districtEn: "Karimnagar",
    districtTe: "కరీంనగర్",
    winnerEn: "Bandi Sanjay Kumar",
    winnerTe: "బండి సంజయ్ కుమార్",
    party: "BJP",
    runnerUpEn: "Velichala Rajender Rao",
    runnerUpParty: "INC",
    margin: 225209,
  },
  {
    id: "tg-khammam-ls-2024",
    type: "loksabha",
    year: 2024,
    nameEn: "Khammam Lok Sabha",
    nameTe: "ఖమ్మం లోక్‌సభ",
    districtEn: "Khammam",
    districtTe: "ఖమ్మం",
    winnerEn: "Ramasahayam Raghuram Reddy",
    winnerTe: "రామసహాయం రఘురాం రెడ్డి",
    party: "INC",
    runnerUpEn: "Nama Nageswara Rao",
    runnerUpParty: "BRS",
    margin: 467847,
  },
  {
    id: "tg-nalgonda-ls-2024",
    type: "loksabha",
    year: 2024,
    nameEn: "Nalgonda Lok Sabha",
    nameTe: "నల్గొండ లోక్‌సభ",
    districtEn: "Nalgonda",
    districtTe: "నల్గొండ",
    winnerEn: "Kunduru Raghuveer",
    winnerTe: "కుందూరు రఘువీర్",
    party: "INC",
    runnerUpEn: "Saidi Reddy Shanampudi",
    runnerUpParty: "BJP",
    margin: 559905,
  },
];
