/**
 * 2026 AP Gram Panchayat (Sarpanch) results — UNOFFICIAL, party-BACKED winners as reported in the media.
 *
 * Sarpanch polls are held without party symbols, so the SEC publishes winners, not parties. Party-backed
 * counts exist only in media reports; each phase below lists at least two independent reports that agree.
 * There is no structured source that permits automated fetching (sites either publish prose articles or
 * block automated access), so this file is updated by hand after each phase — keep `asOf` and `sources` current.
 *
 * Phase GP totals: SEC schedule as cited by Wikipedia ("2026 Andhra Pradesh rural local bodies elections").
 */
import type { PartyCode } from "@/types/election";

export interface ReportedPanchayatPhase {
  phase: 1 | 2 | 3;
  polledOn: string;
  /** GPs notified for the phase (SEC schedule) */
  notified: number;
  /** Sarpanch posts the media tallies cover (includes unopposed where reported) */
  counted: number;
  won: Partial<Record<PartyCode, number>>;
  asOf: string;
  sources: Array<{ label: string; url: string }>;
}

export const PANCHAYAT_2026_TOTAL_GPS = 13_167;

export const REPORTED_PANCHAYAT_2026: ReportedPanchayatPhase[] = [
  {
    phase: 1,
    polledOn: "2026-11-26",
    notified: 3_949,
    counted: 3_949,
    // Final, all 3,949 declared. NDA 2,544 = TDP 2,330 + JSP 189 + BJP 25.
    // ETV Bharat live-results page (read from a screenshot, 2026-12-01). The village feed agrees except one
    // village still marked "reported" (Pasarlapudi, Mamidikuduru): JSP there, TDP in ETV Bharat's count.
    won: { TDP: 2_330, JSP: 189, BJP: 25, YSRCP: 1_111, OTH: 294 },
    asOf: "2026-12-01",
    sources: [
      { label: "ETV Bharat", url: "https://www.etvbharat.com/te/andhra-pradesh/!ap-panchayat-elections-2026-phase-2-results" },
      { label: "ap7am", url: "https://www.ap7am.com/en/140266/tdp-led-nda-sweeps-majority-of-gram-panchayats-in-andhra-polls" },
      { label: "NationPress", url: "https://www.nationpress.com/national/nda-sweeps-andhra-panchayat-polls-phase-1" },
    ],
  },
  {
    phase: 2,
    polledOn: "2026-11-29",
    notified: 4_975,
    counted: 4_969,
    // NDA 3,291 = TDP 2,945 + JSP 311 + BJP 35; YSRCP 1,329; Others/Ind 349 (4,969 / 4,975 declared).
    // ETV Bharat live-results page, copied text, 2026-12-02 16:58 IST.
    won: { TDP: 2_945, JSP: 311, BJP: 35, YSRCP: 1_329, OTH: 349 },
    asOf: "2026-12-02 16:58 IST",
    sources: [
      { label: "ETV Bharat", url: "https://www.etvbharat.com/te/andhra-pradesh/!ap-panchayat-elections-2026-phase-2-results" },
      { label: "NationPress", url: "https://www.nationpress.com/national/nda-sweeps-andhra-panchayat-polls-phase-2" },
      { label: "Gulte", url: "https://x.com/GulteOfficial/status/2127247199105163757" },
    ],
  },
  {
    phase: 3,
    polledOn: "2026-12-02",
    notified: 4_244,
    counted: 2_209,
    // NDA 1,683 = TDP 1,581 + JSP 73 + BJP 29; YSRCP 419; Others/Ind 107 (2,209 / 4,244 declared).
    // ETV Bharat Telugu live-results page, 2026-12-02 18:53 IST. That page carries no Phase 3 party totals,
    // so these are summed from its village cards (panchayat-phase3-villages.ts, plus Pinninti Peta (Polaki,
    // YSRCP), which is not in the village roster).
    won: { TDP: 1_581, JSP: 73, BJP: 29, YSRCP: 419, OTH: 107 },
    asOf: "2026-12-02 18:53 IST",
    sources: [
      { label: "ETV Bharat", url: "https://www.etvbharat.com/te/andhra-pradesh/!ap-panchayat-elections-2026-phase-3-results" },
    ],
  },
];
