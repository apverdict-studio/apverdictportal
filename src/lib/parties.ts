import type { ElectionType, PartyCode, PartyInfo, ResultStatus } from "@/types/election";

export const PARTIES: Record<PartyCode, PartyInfo> = {
  TDP: {
    code: "TDP",
    nameEn: "Telugu Desam Party",
    nameTe: "తెలుగుదేశం పార్టీ",
    shortEn: "TDP",
    shortTe: "టీడీపీ",
    color: "#EAB308",
    softBg: "rgba(234, 179, 8, 0.14)",
    alliance: "NDA",
  },
  YSRCP: {
    code: "YSRCP",
    nameEn: "YSR Congress Party",
    nameTe: "వైఎస్ఆర్ కాంగ్రెస్ పార్టీ",
    shortEn: "YSRCP",
    shortTe: "వైఎస్ఆర్సీపీ",
    color: "#2563EB",
    softBg: "rgba(37, 99, 235, 0.14)",
    alliance: "YSRCP",
  },
  JSP: {
    code: "JSP",
    nameEn: "Jana Sena Party",
    nameTe: "జనసేన పార్టీ",
    shortEn: "JSP",
    shortTe: "జనసేన",
    color: "#DC2626",
    softBg: "rgba(220, 38, 38, 0.14)",
    alliance: "NDA",
  },
  BJP: {
    code: "BJP",
    nameEn: "Bharatiya Janata Party",
    nameTe: "భారతీయ జనతా పార్టీ",
    shortEn: "BJP",
    shortTe: "బీజేపీ",
    color: "#F97316",
    softBg: "rgba(249, 115, 22, 0.14)",
    alliance: "NDA",
  },
  INC: {
    code: "INC",
    nameEn: "Indian National Congress",
    nameTe: "భారత జాతీయ కాంగ్రెస్",
    shortEn: "INC",
    shortTe: "కాంగ్రెస్",
    color: "#0EA5E9",
    softBg: "rgba(14, 165, 233, 0.14)",
    alliance: "INDIA",
  },
  CPM: {
    code: "CPM",
    nameEn: "CPI (Marxist)",
    nameTe: "సీపీఎం",
    shortEn: "CPM",
    shortTe: "సీపీఎం",
    color: "#B91C1C",
    softBg: "rgba(185, 28, 28, 0.14)",
    alliance: "INDIA",
  },
  IND: {
    code: "IND",
    nameEn: "Independent",
    nameTe: "స్వతంత్ర అభ్యర్థి",
    shortEn: "IND",
    shortTe: "స్వతంత్ర",
    color: "#10B981",
    softBg: "rgba(16, 185, 129, 0.14)",
    alliance: "IND",
  },
  OTH: {
    code: "OTH",
    nameEn: "Others",
    nameTe: "ఇతరులు",
    shortEn: "OTH",
    shortTe: "ఇతరులు",
    color: "#64748B",
    softBg: "rgba(100, 116, 139, 0.14)",
    alliance: "IND",
  },
};

export const ELECTION_TYPE_LABELS: Record<
  ElectionType,
  { en: string; te: string; badgeEn: string; badgeTe: string }
> = {
  panchayat: {
    en: "Panchayat & Sarpanch",
    te: "పంచాయతీ · సర్పంచ్",
    badgeEn: "Sarpanch",
    badgeTe: "సర్పంచ్",
  },
  municipal: {
    en: "Municipal & Mayor",
    te: "మున్సిపల్ · మేయర్",
    badgeEn: "Municipal",
    badgeTe: "మున్సిపల్",
  },
  mptc_zptc: {
    en: "MPTC & ZPTC",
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
    dotColor: "#10B981",
    pillClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  leading: {
    en: "Leading · Live",
    te: "ఆధిక్యం · లైవ్",
    dotColor: "#EF4444",
    pillClass: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
  counting: {
    en: "Counting Live",
    te: "లెక్కింపు లైవ్",
    dotColor: "#F59E0B",
    pillClass: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  unopposed: {
    en: "Unopposed",
    te: "ఏకగ్రీవం",
    dotColor: "#8B5CF6",
    pillClass: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
  },
  upcoming: {
    en: "Upcoming",
    te: "రాబోయే ఎన్నిక",
    dotColor: "#64748B",
    pillClass: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  },
};

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("en-IN").format(Math.round(n));
}
