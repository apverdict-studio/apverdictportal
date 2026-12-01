"use client";

/**
 * Dedicated Panchayat · Sarpanch visual diagram (replaces Parliament chamber dots,
 * which fit 175-seat Assembly / 25-seat Lok Sabha but not 13,208 Gram Panchayats).
 *
 * Shows:
 *  1. Proportional full-width stacked declaration bar across all notified GPs
 *  2. Kutami (NDA) vs YSRCP vs Others head-to-head comparison bars
 *  3. Contested vs Unopposed (ఏకగ్రీవాలు) split bar
 */
import { formatNumber, PARTIES } from "@/lib/parties";
import { PartyFlag } from "@/components/PartyFlag";
import type { PartyCode } from "@/types/election";

interface Props {
  standings: Array<{ party: PartyCode; won: number; leading: number }>;
  totalSeats: number;
  declaredSeats: number;
  unopposedSeats: number;
  combineAlliance: boolean;
  isTe: boolean;
}

export function SarpanchOverviewChart({
  standings,
  totalSeats,
  declaredSeats,
  unopposedSeats,
  combineAlliance,
  isTe,
}: Props) {
  const safeTotal = Math.max(totalSeats, declaredSeats, 1);
  const safeDeclared = Math.max(declaredSeats, 1);
  const declaredPct = Math.min(100, Math.round((declaredSeats / safeTotal) * 1000) / 10);
  const pending = Math.max(0, totalSeats - declaredSeats);

  // Compute bloc totals for the Head-to-Head bar
  let nda = 0;
  let ysrcp = 0;
  let others = 0;
  for (const s of standings) {
    const n = s.won + s.leading;
    const al = PARTIES[s.party].alliance;
    if (al === "NDA") nda += n;
    else if (al === "YSRCP") ysrcp += n;
    else others += n;
  }

  const contested = Math.max(0, declaredSeats - unopposedSeats);
  const unopposedPct = declaredSeats > 0 ? Math.round((unopposedSeats / declaredSeats) * 1000) / 10 : 0;
  const contestedPct = declaredSeats > 0 ? Math.round((contested / declaredSeats) * 1000) / 10 : 0;

  const segments = combineAlliance
    ? [
        { key: "NDA", color: "#F5C400", count: nda, labelEn: "Kutami (NDA)", labelTe: "కూటమి (NDA)" },
        { key: "YSRCP", color: "#0B5ED7", count: ysrcp, labelEn: "YSRCP", labelTe: "వైఎస్ఆర్సీపీ" },
        { key: "OTH", color: "#334155", count: others, labelEn: "Others", labelTe: "ఇతరులు" },
      ].filter((x) => x.count > 0)
    : standings
        .map((s) => ({
          key: s.party,
          color: PARTIES[s.party].color,
          count: s.won + s.leading,
          labelEn: PARTIES[s.party].shortEn,
          labelTe: PARTIES[s.party].shortTe,
        }))
        .filter((x) => x.count > 0);

  const blocs = [
    {
      key: "NDA",
      party: "TDP" as PartyCode,
      labelEn: "Kutami (TDP + JSP + BJP)",
      labelTe: "కూటమి (టీడీపీ + జనసేన + బీజేపీ)",
      count: nda,
      pct: Math.round((nda / safeDeclared) * 1000) / 10,
      color: "#F5C400",
    },
    {
      key: "YSRCP",
      party: "YSRCP" as PartyCode,
      labelEn: "YSRCP Backed",
      labelTe: "వైఎస్ఆర్సీపీ మద్దతు",
      count: ysrcp,
      pct: Math.round((ysrcp / safeDeclared) * 1000) / 10,
      color: "#0B5ED7",
    },
    {
      key: "OTH",
      party: "OTH" as PartyCode,
      labelEn: "Others & Independents",
      labelTe: "ఇతరులు · స్వతంత్రులు",
      count: others,
      pct: Math.round((others / safeDeclared) * 1000) / 10,
      color: "#334155",
    },
  ];

  return (
    <div className="space-y-5">
      {/* 1. Headline Declaration Progress */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isTe ? "ఫలితాలు వెల్లడి" : "Panchayats Declared"}
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="font-mono-num text-3xl font-black tracking-tight text-slate-950 dark:text-white">
                {formatNumber(declaredSeats)}
              </span>
              <span className="font-mono-num text-sm font-bold text-slate-400">
                / {formatNumber(totalSeats)}
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="font-mono-num rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
              {declaredPct}%
            </span>
            {pending > 0 && (
              <div className="mt-1 text-[11px] font-semibold text-slate-500">
                {isTe ? `మిగిలినవి: ${formatNumber(pending)}` : `Awaited: ${formatNumber(pending)}`}
              </div>
            )}
          </div>
        </div>

        {/* Full-width proportional stacked bar */}
        <div className="mt-3 flex h-4 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          {segments.map((seg) => (
            <div
              key={seg.key}
              style={{
                width: `${(seg.count / safeTotal) * 100}%`,
                backgroundColor: seg.color,
              }}
              title={`${isTe ? seg.labelTe : seg.labelEn}: ${formatNumber(seg.count)}`}
              className="h-full transition-all duration-500 first:rounded-l-full"
            />
          ))}
        </div>

        {/* Compact legend pills */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {segments.slice(0, 6).map((seg) => (
            <span
              key={seg.key}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seg.color }} />
              <span>{isTe ? seg.labelTe : seg.labelEn}</span>
              <span className="font-mono-num font-black">{formatNumber(seg.count)}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 2. Kutami (NDA) vs YSRCP vs Others Head-to-Head */}
      <div className="space-y-3">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {isTe ? "కూటమి vs వైఎస్ఆర్సీపీ vs ఇతరులు" : "Alliance Head-to-Head Share"}
        </div>
        {blocs.map((b) => (
          <div key={b.key}>
            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-800 dark:text-slate-100">
                <PartyFlag party={b.party} size="xs" />
                <span>{isTe ? b.labelTe : b.labelEn}</span>
              </span>
              <span className="font-mono-num font-black text-slate-900 dark:text-white">
                {formatNumber(b.count)}{" "}
                <span className="text-[11px] font-semibold text-slate-500">({b.pct}%)</span>
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(b.count > 0 ? 3 : 0, b.pct)}%`, backgroundColor: b.color }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 3. Contested vs Unopposed (ఏకగ్రీవాలు) Split */}
      {unopposedSeats > 0 && (
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-50/50 p-3.5 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-700 dark:text-slate-200">
              {isTe ? "పోటీలో గెలుపు" : "Contested"}:{" "}
              <strong className="font-mono-num">{formatNumber(contested)}</strong> ({contestedPct}%)
            </span>
            <span className="text-emerald-700 dark:text-emerald-300">
              {isTe ? "ఏకగ్రీవాలు" : "Unopposed"}:{" "}
              <strong className="font-mono-num">{formatNumber(unopposedSeats)}</strong> ({unopposedPct}%)
            </span>
          </div>
          <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="h-full bg-sky-500" style={{ width: `${contestedPct}%` }} />
            <div className="h-full bg-emerald-500" style={{ width: `${unopposedPct}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
