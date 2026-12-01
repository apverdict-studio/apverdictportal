import type { ElectionType, PartyCode, PartyInfo, ResultStatus } from "@/types/election";

/**
 * Authentic Andhra Pradesh political party colors with accessible light/dark contrast.
 * - TDP: Iconic Cycle Yellow (#F5C400) with crisp dark charcoal ink on solid badges
 * - YSRCP: Iconic Royal Blue (#0B5ED7)
 * - JSP: Iconic Glass Crimson Red (#D91E2A)
 * - BJP: Iconic Lotus Saffron (#FF6B00)
 * - INC: Congress Sky Blue (#0284C7)
 * - CPM: Left Deep Red (#991B1B)
 * - IND: Independent Emerald (#059669)
 */
export const PARTIES: Record<PartyCode, PartyInfo> = {
  TDP: {
    code: "TDP",
    nameEn: "Telugu Desam Party",
    nameTe: "తెలుగుదేశం పార్టీ",
    shortEn: "TDP",
    shortTe: "టీడీపీ",
    color: "#F5C400",
    badgeBg: "#F5C400",
    badgeText: "#111827",
    softBg: "rgba(245, 196, 0, 0.16)",
    tintText: "#854D0E",
    alliance: "NDA",
  },
  YSRCP: {
    code: "YSRCP",
    nameEn: "YSR Congress Party",
    nameTe: "వైఎస్ఆర్ కాంగ్రెస్ పార్టీ",
    shortEn: "YSRCP",
    shortTe: "వైఎస్ఆర్సీపీ",
    color: "#0B5ED7",
    badgeBg: "#0B5ED7",
    badgeText: "#FFFFFF",
    softBg: "rgba(11, 94, 215, 0.14)",
    tintText: "#1E40AF",
    alliance: "YSRCP",
  },
  JSP: {
    code: "JSP",
    nameEn: "Jana Sena Party",
    nameTe: "జనసేన పార్టీ",
    shortEn: "JSP",
    shortTe: "జనసేన",
    color: "#D91E2A",
    badgeBg: "#D91E2A",
    badgeText: "#FFFFFF",
    softBg: "rgba(217, 30, 42, 0.13)",
    tintText: "#991B1B",
    alliance: "NDA",
  },
  BJP: {
    code: "BJP",
    nameEn: "Bharatiya Janata Party",
    nameTe: "భారతీయ జనతా పార్టీ",
    shortEn: "BJP",
    shortTe: "బీజేపీ",
    color: "#FF6B00",
    badgeBg: "#FF6B00",
    badgeText: "#FFFFFF",
    softBg: "rgba(255, 107, 0, 0.14)",
    tintText: "#9A3412",
    alliance: "NDA",
  },
  INC: {
    code: "INC",
    nameEn: "Indian National Congress",
    nameTe: "భారత జాతీయ కాంగ్రెస్",
    shortEn: "INC",
    shortTe: "కాంగ్రెస్",
    color: "#0284C7",
    badgeBg: "#0284C7",
    badgeText: "#FFFFFF",
    softBg: "rgba(2, 132, 199, 0.14)",
    tintText: "#0369A1",
    alliance: "INDIA",
  },
  CPM: {
    code: "CPM",
    nameEn: "CPI (Marxist)",
    nameTe: "సీపీఎం",
    shortEn: "CPM",
    shortTe: "సీపీఎం",
    color: "#991B1B",
    badgeBg: "#991B1B",
    badgeText: "#FFFFFF",
    softBg: "rgba(153, 27, 27, 0.14)",
    tintText: "#7F1D1D",
    alliance: "INDIA",
  },
  BRS: {
    code: "BRS",
    nameEn: "Bharat Rashtra Samithi",
    nameTe: "భారత్ రాష్ట్ర సమితి (బీఆర్ఎస్)",
    shortEn: "BRS",
    shortTe: "బీఆర్ఎస్",
    color: "#E91E63",
    badgeBg: "#E91E63",
    badgeText: "#FFFFFF",
    softBg: "rgba(233, 30, 99, 0.14)",
    tintText: "#9D174D",
    alliance: "IND",
  },
  AIMIM: {
    code: "AIMIM",
    nameEn: "All India Majlis-e-Ittehadul Muslimeen",
    nameTe: "ఎంఐఎం (AIMIM)",
    shortEn: "AIMIM",
    shortTe: "ఎంఐఎం",
    color: "#006A4E",
    badgeBg: "#006A4E",
    badgeText: "#FFFFFF",
    softBg: "rgba(0, 106, 78, 0.14)",
    tintText: "#065F46",
    alliance: "IND",
  },
  CPI: {
    code: "CPI",
    nameEn: "Communist Party of India",
    nameTe: "సీపీఐ",
    shortEn: "CPI",
    shortTe: "సీపీఐ",
    color: "#DC2626",
    badgeBg: "#DC2626",
    badgeText: "#FFFFFF",
    softBg: "rgba(220, 38, 38, 0.14)",
    tintText: "#991B1B",
    alliance: "INDIA",
  },
  IND: {
    code: "IND",
    nameEn: "Independent",
    nameTe: "స్వతంత్ర అభ్యర్థి",
    shortEn: "IND",
    shortTe: "స్వతంత్ర",
    color: "#059669",
    badgeBg: "#059669",
    badgeText: "#FFFFFF",
    softBg: "rgba(5, 150, 105, 0.14)",
    tintText: "#065F46",
    alliance: "IND",
  },
  OTH: {
    code: "OTH",
    nameEn: "Others & Independents",
    nameTe: "స్వతంత్ర అభ్యర్థులు · ఇతరులు",
    shortEn: "Others",
    shortTe: "ఇతరులు",
    color: "#334155",
    badgeBg: "#334155",
    badgeText: "#FFFFFF",
    softBg: "rgba(51, 65, 85, 0.14)",
    tintText: "#1E293B",
    alliance: "IND",
  },
};

export const ELECTION_TYPE_LABELS: Record<
  ElectionType,
  { en: string; te: string; badgeEn: string; badgeTe: string }
> = {
  panchayat: {
    en: "Panchayat · Sarpanch",
    te: "పంచాయతీ · సర్పంచ్",
    badgeEn: "Sarpanch",
    badgeTe: "సర్పంచ్",
  },
  municipal: {
    en: "Municipal · Mayor",
    te: "మున్సిపల్ · మేయర్",
    badgeEn: "Municipal",
    badgeTe: "మున్సిపల్",
  },
  mptc_zptc: {
    en: "MPTC · ZPTC",
    te: "ఎంపీటీసీ · జెడ్పీటీసీ",
    badgeEn: "Parishad",
    badgeTe: "పరిషత్",
  },
  assembly: {
    en: "Assembly (175)",
    te: "అసెంబ్లీ (175)",
    badgeEn: "MLA",
    badgeTe: "ఎమ్మెల్యే",
  },
  loksabha: {
    en: "Lok Sabha (25)",
    te: "లోక్‌సభ (25)",
    badgeEn: "MP",
    badgeTe: "ఎంపీ",
  },
};

export const STATUS_LABELS: Record<
  ResultStatus,
  { en: string; te: string; dotColor: string; pillClass: string }
> = {
  declared: {
    en: "Declared",
    te: "ఫలితం వెల్లడి",
    dotColor: "#059669",
    pillClass:
      "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30",
  },
  leading: {
    en: "Leading · Live",
    te: "ఆధిక్యం · లైవ్",
    dotColor: "#DC2626",
    pillClass:
      "bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-500/30",
  },
  counting: {
    en: "Counting Live",
    te: "లెక్కింపు లైవ్",
    dotColor: "#D97706",
    pillClass:
      "bg-amber-500/15 text-amber-900 dark:text-amber-300 border-amber-500/30",
  },
  unopposed: {
    en: "Unopposed",
    te: "ఏకగ్రీవం",
    dotColor: "#7C3AED",
    pillClass:
      "bg-violet-500/15 text-violet-800 dark:text-violet-300 border-violet-500/30",
  },
  upcoming: {
    en: "Upcoming",
    te: "త్వరలో",
    dotColor: "#475569",
    pillClass:
      "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  },
  deferred: {
    en: "Poll Deferred",
    te: "ఎన్నిక వాయిదా",
    dotColor: "#64748B",
    pillClass:
      "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-400/40 border-dashed",
  },
};

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-IN").format(Math.round(n));
}
