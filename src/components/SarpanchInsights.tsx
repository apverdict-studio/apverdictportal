"use client";

/**
 * Public "Sarpanch Insights": statewide party pie + colourful stat tiles, then highlight cards for
 * District-wise, Constituency-wise and Mandal-wise standings. Every card can be shared as a 1080×1080
 * WhatsApp image (see InsightShareModal).
 *
 * Data: district buckets come from the home page payload; mandal buckets from `/api/sarpanch?scope=mandals`.
 * Constituency buckets are the sum of their rural mandals (a mandal split between two constituencies
 * counts fully in both). Labels follow the selected phase (All phases / Phase 1, 2 or 3).
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCheck,
  Gauge,
  Handshake,
  Landmark,
  MapPinned,
  PieChart,
  Share2,
  Sparkles,
  Trophy,
  Vote,
} from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode, SarpanchTreeDistrict } from "@/types/election";
import type { GpTallyBucket } from "@/lib/unofficial/gp-feed";
import { InsightShareModal, type InsightShareSpec } from "@/components/InsightShareModal";
import { mapDistrictOf } from "@/lib/panchayat-districts";

type Phase = 0 | 1 | 2 | 3;

export interface SarpanchScopeTarget {
  districtSlug: string;
  acSlug?: string;
  mandalId?: string;
}

interface Props {
  tree: SarpanchTreeDistrict[];
  byDistrict: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>>;
  phase: Phase;
  lang: "te" | "en";
  /** Opens a district in the Sarpanch explorer (District → Constituency → Mandal → Panchayat) below. */
  onOpenDistrict: (slug: string) => void;
  /** Opens a district, constituency, or mandal directly inside the Sarpanch explorer below. */
  onOpenScope?: (target: SarpanchScopeTarget) => void;
}

interface Unit {
  id: string;
  districtSlug: string;
  acSlug?: string;
  mandalId?: string;
  nameEn: string;
  nameTe: string;
  subEn?: string;
  subTe?: string;
  href: string;
  b: GpTallyBucket;
}

interface ShareState {
  /** DOM id of the shared card; the share link scrolls to and highlights it. */
  anchor: string;
  spec: InsightShareSpec;
  text: string;
  file: string;
}

const BAR_ORDER: PartyCode[] = ["TDP", "JSP", "BJP", "YSRCP", "INC", "CPM", "IND", "OTH"];
const nda = (b: GpTallyBucket) => (b.byParty.TDP ?? 0) + (b.byParty.JSP ?? 0) + (b.byParty.BJP ?? 0);
const share = (n: number, d: number) => (d > 0 ? n / d : 0);
const pct = (n: number, d: number) => `${Math.round(share(n, d) * 1000) / 10}%`;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function sumBuckets(list: GpTallyBucket[]): GpTallyBucket {
  const out: GpTallyBucket = { total: 0, declared: 0, unopposed: 0, byParty: {} };
  for (const b of list) {
    out.total += b.total;
    out.declared += b.declared;
    out.unopposed += b.unopposed;
    for (const [p, n] of Object.entries(b.byParty) as Array<[PartyCode, number]>) {
      out.byParty[p] = (out.byParty[p] ?? 0) + n;
    }
    for (const [p, n] of Object.entries(b.unopposedByParty ?? {}) as Array<[PartyCode, number]>) {
      out.unopposedByParty ??= {};
      out.unopposedByParty[p] = (out.unopposedByParty[p] ?? 0) + n;
    }
  }
  return out;
}

/** "Without unanimous": only panchayats decided in a polled contest. */
function polledOnly(b: GpTallyBucket): GpTallyBucket {
  const byParty: Partial<Record<PartyCode, number>> = {};
  for (const [p, n] of Object.entries(b.byParty) as Array<[PartyCode, number]>) {
    const left = n - (b.unopposedByParty?.[p] ?? 0);
    if (left > 0) byParty[p] = left;
  }
  return {
    total: Math.max(b.total - b.unopposed, 0),
    declared: Math.max(b.declared - b.unopposed, 0),
    unopposed: 0,
    byParty,
  };
}

/** "Only unanimous": panchayats won unopposed, split by party. */
function unanimousOnly(b: GpTallyBucket): GpTallyBucket {
  const byParty: Partial<Record<PartyCode, number>> = {};
  for (const [p, n] of Object.entries(b.unopposedByParty ?? {}) as Array<[PartyCode, number]>) {
    if (n > 0) byParty[p] = n;
  }
  return { total: b.unopposed, declared: b.unopposed, unopposed: b.unopposed, byParty, unopposedByParty: byParty };
}

type Mode = "with" | "without" | "only";
const MODE_VIEW: Record<Mode, (b: GpTallyBucket) => GpTallyBucket> = {
  with: (b) => b,
  without: polledOnly,
  only: unanimousOnly,
};

function maxBy<T>(items: T[], score: (t: T) => number, tie: (t: T) => number): T | null {
  let best: T | null = null;
  for (const t of items) {
    if (!best || score(t) > score(best) || (score(t) === score(best) && tie(t) > tie(best))) best = t;
  }
  return best;
}

/** Party that won every declared village in the unit, if any. */
function sweptBy(b: GpTallyBucket): PartyCode | null {
  const entries = Object.entries(b.byParty) as Array<[PartyCode, number]>;
  return b.declared > 0 && entries.length === 1 && entries[0][1] === b.declared ? entries[0][0] : null;
}

type Tone = "nda" | "ysrcp" | "unanimous" | "progress" | "sweep";
/** `share` is the accent used on the dark 1080×1080 share image. */
const TONES: Record<Tone, { card: string; label: string; value: string; share: string }> = {
  nda: {
    card: "border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50 to-surface hover:border-amber-400 dark:border-amber-500/40 dark:from-amber-950/50 dark:via-yellow-950/20",
    label: "text-amber-800 dark:text-amber-300",
    value: "text-amber-600 dark:text-amber-300",
    share: "#FACC15",
  },
  ysrcp: {
    card: "border-sky-300 bg-gradient-to-br from-sky-50 via-blue-50 to-surface hover:border-sky-400 dark:border-sky-500/40 dark:from-sky-950/50 dark:via-blue-950/20",
    label: "text-sky-800 dark:text-sky-300",
    value: "text-blue-700 dark:text-sky-300",
    share: "#60A5FA",
  },
  unanimous: {
    card: "border-emerald-300 bg-gradient-to-br from-emerald-50 via-teal-50 to-surface hover:border-emerald-400 dark:border-emerald-500/40 dark:from-emerald-950/50 dark:via-teal-950/20",
    label: "text-emerald-800 dark:text-emerald-300",
    value: "text-emerald-600 dark:text-emerald-300",
    share: "#34D399",
  },
  progress: {
    card: "border-violet-300 bg-gradient-to-br from-violet-50 via-fuchsia-50 to-surface hover:border-violet-400 dark:border-violet-500/40 dark:from-violet-950/50 dark:via-fuchsia-950/20",
    label: "text-violet-800 dark:text-violet-300",
    value: "text-violet-600 dark:text-violet-300",
    share: "#A78BFA",
  },
  sweep: {
    card: "border-rose-300 bg-gradient-to-br from-rose-50 via-orange-50 to-surface hover:border-rose-400 dark:border-rose-500/40 dark:from-rose-950/50 dark:via-orange-950/20",
    label: "text-rose-800 dark:text-rose-300",
    value: "text-rose-600 dark:text-rose-300",
    share: "#FB7185",
  },
};

function ShareButton({ onClick, te }: { onClick: () => void; te: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-extrabold text-white shadow-xs transition hover:bg-emerald-500"
      aria-label={te ? "WhatsApp లో షేర్ చేయండి" : "Share on WhatsApp"}
    >
      <Share2 className="h-3 w-3" />
      <span>{te ? "షేర్" : "Share"}</span>
    </button>
  );
}

function PartyBar({ b }: { b: GpTallyBucket }) {
  if (b.declared <= 0) return null;
  return (
    <div className="mt-3 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-surface-strong">
      {BAR_ORDER.map((p) => {
        const n = b.byParty[p] ?? 0;
        return n > 0 ? (
          <div
            key={p}
            style={{ width: `${(n / b.declared) * 100}%`, backgroundColor: PARTIES[p].color }}
            title={`${PARTIES[p].shortEn}: ${formatNumber(n)}`}
          />
        ) : null;
      })}
    </div>
  );
}

function InsightCard({
  tone,
  icon,
  label,
  unit,
  value,
  detail,
  te,
  onShare,
  onOpen,
  phaseEn,
  phaseTe,
  level,
}: {
  tone: Tone;
  icon: ReactNode;
  label: string;
  unit: Unit;
  value: string;
  detail: string;
  te: boolean;
  onShare: (s: ShareState) => void;
  onOpen: (u: Unit) => void;
  phaseEn: string;
  phaseTe: string;
  level: "district" | "constituency" | "mandal";
}) {
  const t = TONES[tone];
  const anchorId = `insight-${level}-${tone}`;
  const name = te ? unit.nameTe : unit.nameEn;
  const sub = te ? unit.subTe : unit.subEn;
  const handleShare = () =>
    onShare({
      spec: { kind: "insight", accent: t.share, label, name, sub, value, detail, byParty: unit.b.byParty, declared: unit.b.declared },
      text: te
        ? `🗳️ సర్పంచ్ ఇన్‌సైట్ (${phaseTe}): ${label} – ${name}${sub ? ` (${sub})` : ""}: ${value}, ${detail}.`
        : `🗳️ Sarpanch Insight (${phaseEn}): ${label} – ${name}${sub ? ` (${sub})` : ""}: ${value}, ${detail}.`,
      file: `manaelectionresults-sarpanch-${tone}-${slug(unit.nameEn)}`,
      anchor: anchorId,
    });
  return (
    <div id={anchorId} className={`flex scroll-mt-24 flex-col rounded-2xl border-2 p-4 shadow-xs transition ${t.card}`}>
      <div className={`flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-wide ${t.label}`}>
        <span className="inline-flex min-w-0 items-center gap-1.5">
          {icon}
          <span className="truncate">{label}</span>
        </span>
        <ShareButton onClick={handleShare} te={te} />
      </div>
      <button
        type="button"
        onClick={() => onOpen(unit)}
        className="group mt-2 block w-full cursor-pointer text-left"
        title={te ? "జిల్లా → నియోజకవర్గం → మండలం → పంచాయతీ లో చూడండి" : "Open in District → Constituency → Mandal → Panchayat below"}
      >
        <div className="truncate text-base font-black text-ink group-hover:underline">{name}</div>
        {sub && <div className="truncate text-[11px] font-semibold text-ink-muted">{sub}</div>}
        <div className={`font-mono-num mt-1.5 text-3xl font-black leading-none ${t.value}`}>{value}</div>
        <div className="mt-1 text-[11px] font-semibold text-ink-muted">{detail}</div>
      </button>
      <div className="mt-auto">
        <PartyBar b={unit.b} />
      </div>
    </div>
  );
}

/** Statewide party pie (donut) with hover, legend table and share. */
function PartyDonut({ all, mode, te, onShare }: { all: GpTallyBucket; mode: Mode; te: boolean; onShare: () => void }) {
  const [hover, setHover] = useState<PartyCode | null>(null);
  const polled = polledOnly(all);
  const unan = unanimousOnly(all);
  const b = MODE_VIEW[mode](all);
  const rows = BAR_ORDER.map((p) => ({ p, n: b.byParty[p] ?? 0 })).filter((r) => r.n > 0);
  const tableRows = BAR_ORDER.filter((p) => (all.byParty[p] ?? 0) > 0);
  const colOn = "rounded-md bg-fuchsia-100 px-2 font-black text-fuchsia-900 dark:bg-fuchsia-900/40 dark:text-fuchsia-100";
  const colOff = "px-2 font-semibold text-ink-muted";
  const thOn = "rounded-md bg-fuchsia-100 px-2 text-fuchsia-800 dark:bg-fuchsia-900/40 dark:text-fuchsia-200";
  const thOff = "px-2";
  const R = 62;
  const SW = 26;
  const C = 2 * Math.PI * R;
  const GAP = rows.length > 1 ? 2.5 : 0;
  let acc = 0;
  const arcs = rows.map((r) => {
    const len = (r.n / Math.max(b.declared, 1)) * C;
    const arc = { ...r, dash: Math.max(len - GAP, 0.5), offset: -acc };
    acc += len;
    return arc;
  });
  const active = rows.find((r) => r.p === hover) ?? null;

  return (
    <div className="flex flex-col rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 via-indigo-50 to-surface p-5 shadow-xs dark:border-sky-500/30 dark:from-sky-950/40 dark:via-indigo-950/20">
      <div className="flex items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-1.5 text-sm font-black text-ink">
          <PieChart className="h-4 w-4 text-[#0070f2] dark:text-[#4da6ff]" />
          {te ? "పార్టీల వారీగా సర్పంచ్ వాటా" : "Sarpanch share by party"}
        </h3>
        <ShareButton onClick={onShare} te={te} />
      </div>
      <div className="mt-3 flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-44 w-44 shrink-0">
          <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label={te ? "పార్టీల వాటా పై చార్ట్" : "Party share pie chart"}>
            <circle cx="80" cy="80" r={R} fill="none" strokeWidth={SW} className="stroke-slate-200 dark:stroke-slate-800" />
            {arcs.map((a) => (
              <circle
                key={a.p}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke={PARTIES[a.p].color}
                strokeWidth={hover === a.p ? SW + 6 : SW}
                strokeDasharray={`${a.dash} ${C}`}
                strokeDashoffset={a.offset}
                opacity={hover && hover !== a.p ? 0.45 : 1}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHover(a.p)}
                onMouseLeave={() => setHover(null)}
              >
                <title>{`${PARTIES[a.p].shortEn}: ${formatNumber(a.n)} (${pct(a.n, b.declared)})`}</title>
              </circle>
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono-num text-2xl font-black text-ink">
              {active ? pct(active.n, b.declared) : formatNumber(b.declared)}
            </span>
            <span className="text-[10px] font-bold text-ink-muted">
              {active ? (te ? PARTIES[active.p].shortTe : PARTIES[active.p].shortEn) : te ? "సర్పంచ్‌లు" : "sarpanches"}
            </span>
          </div>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-[10px] font-bold uppercase tracking-wide text-ink-muted">
              <th className="pb-1.5 text-left">{te ? "పార్టీ" : "Party"}</th>
              <th className="pb-1.5 text-right">{te ? "గెలుపు" : "Won"}</th>
              <th className={`pb-1.5 text-right ${mode === "with" ? thOn : thOff}`}>{te ? "అన్నీ" : "All"}</th>
              <th className={`pb-1.5 text-right ${mode === "without" ? thOn : thOff}`}>{te ? "పోలింగ్" : "Polled"}</th>
              <th className={`pb-1.5 text-right ${mode === "only" ? thOn : thOff}`}>{te ? "ఏకగ్రీవం" : "Unanimous"}</th>
            </tr>
          </thead>
          <tbody>
            {tableRows.map((p) => (
              <tr
                key={p}
                className={`cursor-default border-t border-line/70 ${hover === p ? "bg-surface-strong" : ""}`}
                onMouseEnter={() => setHover(p)}
                onMouseLeave={() => setHover(null)}
              >
                <td className="py-1.5 pr-2">
                  <span className="inline-flex items-center gap-2 font-extrabold text-ink">
                    <span className="h-3 w-3 rounded-sm ring-1 ring-black/10" style={{ backgroundColor: PARTIES[p].color }} />
                    {te ? PARTIES[p].shortTe : PARTIES[p].shortEn}
                  </span>
                </td>
                <td className="font-mono-num py-1.5 text-right font-black text-ink">{formatNumber(b.byParty[p] ?? 0)}</td>
                <td className={`font-mono-num w-20 py-1.5 text-right ${mode === "with" ? colOn : colOff}`}>{pct(all.byParty[p] ?? 0, all.declared)}</td>
                <td className={`font-mono-num w-20 py-1.5 text-right ${mode === "without" ? colOn : colOff}`}>{pct(polled.byParty[p] ?? 0, polled.declared)}</td>
                <td className={`font-mono-num w-20 py-1.5 text-right ${mode === "only" ? colOn : colOff}`}>{pct(unan.byParty[p] ?? 0, unan.declared)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-line text-[11px]">
              <td className="py-1.5 font-extrabold text-ink-muted">{te ? "మొత్తం" : "Total"}</td>
              <td className="font-mono-num py-1.5 text-right font-black text-ink">{formatNumber(b.declared)}</td>
              <td className="font-mono-num py-1.5 text-right font-semibold text-ink-muted">{formatNumber(all.declared)}</td>
              <td className="font-mono-num py-1.5 text-right font-semibold text-ink-muted">{formatNumber(polled.declared)}</td>
              <td className="font-mono-num py-1.5 text-right font-semibold text-ink-muted">{formatNumber(unan.declared)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatTile({
  gradient,
  icon,
  label,
  value,
  detail,
}: {
  gradient: string;
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-4 text-white shadow-sm ${gradient}`}>
      <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/15" aria-hidden />
      <div className="relative inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-white/90">
        {icon}
        {label}
      </div>
      <div className="font-mono-num relative mt-2 text-3xl font-black leading-none drop-shadow-sm">{value}</div>
      <div className="relative mt-1.5 text-[11px] font-semibold text-white/90">{detail}</div>
    </div>
  );
}

/** Half-circle gauge tile: progress toward all notified panchayats (one gauge per view). */
function GaugeTile({ label, declared, total, detail }: { label: string; declared: number; total: number; detail: string }) {
  const frac = Math.min(1, share(declared, total));
  const R = 40;
  const L = Math.PI * R;
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-600 to-pink-600 p-4 text-white shadow-sm">
      <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-white/90">
        <Gauge className="h-3.5 w-3.5" />
        {label}
      </div>
      <svg viewBox="0 0 100 56" className="mx-auto mt-1 block h-16 w-28" role="img" aria-label={`${pct(declared, total)}`}>
        <path d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="10" strokeLinecap="round" />
        <path
          d="M10 50 A40 40 0 0 1 90 50"
          fill="none"
          stroke="#ffffff"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${frac * L} ${L}`}
          className="transition-all duration-700"
        />
        <text x="50" y="48" textAnchor="middle" className="fill-white font-black" fontSize="17">
          {pct(declared, total)}
        </text>
      </svg>
      <div className="mt-0.5 text-center text-[11px] font-semibold text-white/90">{detail}</div>
    </div>
  );
}

/** Sorted 100%-stacked bars: party share of declared sarpanches in every district (category comparison). */
/** Districts with results, sorted by Kutami share (ties: more declared first). */
function sortDistrictRows(units: Unit[]) {
  return units
    .filter((u) => u.b.declared > 0)
    .sort((a, b) => share(nda(b.b), b.b.declared) - share(nda(a.b), a.b.declared) || b.b.declared - a.b.declared);
}

function DistrictBars({
  units,
  te,
  onShare,
  onOpenDistrict,
}: {
  units: Unit[];
  te: boolean;
  onShare: () => void;
  onOpenDistrict: (slug: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const rows = sortDistrictRows(units);
  if (rows.length === 0) return null;
  const legend: PartyCode[] = BAR_ORDER.filter((p) => rows.some((r) => (r.b.byParty[p] ?? 0) > 0));
  return (
    <div id="insight-districts" className="mt-6 scroll-mt-24 rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-amber-50/70 via-surface to-surface p-5 shadow-xs dark:border-amber-500/30 dark:from-amber-950/30">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="inline-flex items-center gap-1.5 text-sm font-black text-ink">
            <Landmark className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            {te ? "జిల్లాల వారీగా పార్టీ వాటా" : "Party share in every district"}
          </h3>
          <p className="text-[11px] font-semibold text-ink-muted">
            {te ? "వెల్లడైన సర్పంచ్‌లలో వాటా · కూటమి వాటా ప్రకారం క్రమం" : "Share of declared sarpanches · sorted by Kutami share"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-ink">
          {legend.map((p) => (
            <span key={p} className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm ring-1 ring-black/10" style={{ backgroundColor: PARTIES[p].color }} />
              {te ? PARTIES[p].shortTe : PARTIES[p].shortEn}
            </span>
          ))}
          <ShareButton onClick={onShare} te={te} />
        </div>
      </div>
      <div className="mt-4 space-y-1">
        {rows.map((u) => {
          const k = nda(u.b);
          const y = u.b.byParty.YSRCP ?? 0;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => onOpenDistrict(u.id)}
              title={te ? `${u.nameTe}: మండలాలు & పంచాయతీల వారీగా చూడండి` : `${u.nameEn}: see mandals & panchayats`}
              className={`grid w-full cursor-pointer grid-cols-[6.5rem_1fr_7.5rem] items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs transition sm:grid-cols-[9rem_1fr_9rem] ${hover === u.id ? "bg-surface-strong" : ""}`}
              onMouseEnter={() => setHover(u.id)}
              onMouseLeave={() => setHover(null)}
            >
              <span className="truncate font-extrabold text-ink">{te ? u.nameTe : u.nameEn}</span>
              <span className="flex h-3.5 w-full gap-0.5 overflow-hidden rounded-full bg-surface-strong">
                {BAR_ORDER.map((p) => {
                  const n = u.b.byParty[p] ?? 0;
                  return n > 0 ? (
                    <span
                      key={p}
                      style={{ width: `${(n / u.b.declared) * 100}%`, backgroundColor: PARTIES[p].color }}
                      title={`${te ? u.nameTe : u.nameEn} · ${PARTIES[p].shortEn}: ${formatNumber(n)} (${pct(n, u.b.declared)})`}
                    />
                  ) : null;
                })}
              </span>
              <span className="font-mono-num truncate text-right text-[11px] font-bold text-ink-muted">
                <span className="text-ink">{pct(k, u.b.declared)}</span>
                {" · "}
                {pct(y, u.b.declared)}
                <span className="hidden sm:inline"> · n={formatNumber(u.b.declared)}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[10px] font-semibold text-ink-muted">
        {te
          ? "కుడివైపు: కూటమి % · వైసీపీ % · వెల్లడైన సంఖ్య (n) · ఏదైనా జిల్లాను నొక్కితే దాని మండలాలు & పంచాయతీలు కింద తెరుచుకుంటాయి"
          : "Right: Kutami % · YSRCP % · declared count (n) · tap a district to open its mandals & panchayats below"}
      </p>
    </div>
  );
}

/**
 * Slicer: two True/False switches (Polled results, Unanimous) that map onto the three views.
 * Both on = all results; Polled only = without unanimous; Unanimous only = only unanimous.
 * The last switch that is on cannot be turned off (both off would show nothing).
 */
function SlicerSwitches({ mode, onChange, te }: { mode: Mode; onChange: (m: Mode) => void; te: boolean }) {
  const polled = mode !== "only";
  const unan = mode !== "without";
  const set = (p: boolean, u: boolean) => onChange(p && u ? "with" : p ? "without" : "only");
  const items = [
    { key: "polled", on: polled, en: "Polled results", te: "పోలింగ్ ఫలితాలు", toggle: () => set(!polled, unan) },
    { key: "unan", on: unan, en: "Unanimous", te: "ఏకగ్రీవాలు", toggle: () => set(polled, !unan) },
  ];
  return (
    <div
      className="inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-surface-muted px-3 py-2 text-[11px] font-extrabold"
      role="group"
      aria-label={te ? "ఏకగ్రీవాల ఎంపిక" : "Unanimous filter"}
    >
      <span className="text-[10px] uppercase tracking-wider text-ink-muted">{te ? "చూపించు" : "Include"}</span>
      {items.map((it) => {
        const locked = it.on && items.filter((x) => x.on).length === 1;
        return (
          <button
            key={it.key}
            type="button"
            role="switch"
            aria-checked={it.on}
            aria-disabled={locked}
            onClick={() => !locked && it.toggle()}
            title={locked ? (te ? "కనీసం ఒకటి ఆన్‌లో ఉండాలి" : "At least one must stay on") : undefined}
            className={`inline-flex items-center gap-2 ${locked ? "cursor-not-allowed" : "cursor-pointer"}`}
          >
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
                it.on ? "bg-gradient-to-r from-fuchsia-600 to-violet-600" : "bg-slate-300 dark:bg-slate-600"
              } ${locked ? "opacity-70" : ""}`}
            >
              <span className={`absolute h-4 w-4 rounded-full bg-white shadow transition-all ${it.on ? "left-[18px]" : "left-0.5"}`} />
            </span>
            <span className={it.on ? "text-ink" : "text-ink-muted"}>{te ? it.te : it.en}</span>
            <span
              className={`rounded px-1 py-px text-[9px] font-black uppercase ${
                it.on ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
              }`}
            >
              {it.on ? "True" : "False"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Section({ icon, accent, title, subtitle, children }: { icon: ReactNode; accent: string; title: string; subtitle: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2.5">
        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl text-white shadow-xs ${accent}`}>{icon}</span>
        <div>
          <h3 className="text-sm font-black text-ink">{title}</h3>
          <p className="text-[11px] font-semibold text-ink-muted">{subtitle}</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </div>
  );
}

export function SarpanchInsights({ tree, byDistrict, phase, lang, onOpenDistrict, onOpenScope }: Props) {
  const te = lang === "te";
  const handleOpenUnit = (u: Unit) => {
    if (onOpenScope) {
      onOpenScope({ districtSlug: u.districtSlug, acSlug: u.acSlug, mandalId: u.mandalId });
    } else {
      onOpenDistrict(u.districtSlug);
    }
  };
  const phaseEn = phase === 0 ? "All phases" : `Phase ${phase}`;
  const phaseTe = phase === 0 ? "అన్ని దశలు" : `${phase}వ దశ`;
  const [mandalBuckets, setMandalBuckets] = useState<Record<string, GpTallyBucket>>({});
  const [shareState, setShareState] = useState<ShareState | null>(null);
  const [mode, setMode] = useState<Mode>("with");

  // Shared links: ?view=with|without|only selects the tab; ?card=<id> scrolls to that card and highlights it.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const view = q.get("view");
    if (view === "with" || view === "without" || view === "only") setMode(view);
    const card = q.get("card");
    if (!card || !/^insight-[a-z-]+$/.test(card)) return;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ring = ["ring-4", "ring-fuchsia-500", "ring-offset-2", "ring-offset-surface"];
    const find = () => {
      const el = document.getElementById(card);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add(...ring);
        timer = setTimeout(() => el.classList.remove(...ring), 4000);
        return;
      }
      if (++tries < 25) timer = setTimeout(find, 300); // mandal/constituency cards load a moment later
    };
    timer = setTimeout(find, 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/sarpanch?scope=mandals&phase=${phase}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled) setMandalBuckets(j?.mandals ?? {});
      })
      .catch(() => {
        if (!cancelled) setMandalBuckets({});
      });
    return () => {
      cancelled = true;
    };
  }, [phase]);

  const { districts, constituencies, mandals } = useMemo(() => {
    const districts: Unit[] = [];
    const constituencies: Unit[] = [];
    const mandals: Unit[] = [];
    for (const d of tree) {
      const db = byDistrict[d.slug]?.[phase];
      if (db && db.total > 0) {
        districts.push({ id: d.slug, districtSlug: d.slug, nameEn: d.nameEn, nameTe: d.nameTe, href: `/districts/${mapDistrictOf(d.slug)}`, b: db });
      }
      for (const c of d.constituencies) {
        const parts = [...new Set(c.mandalIds)].map((id) => mandalBuckets[id]).filter(Boolean);
        const b = sumBuckets(parts);
        if (b.total > 0) {
          constituencies.push({
            id: c.slug,
            districtSlug: d.slug,
            acSlug: c.slug,
            nameEn: c.nameEn,
            nameTe: c.nameTe,
            subEn: `${d.nameEn} district`,
            subTe: `${d.nameTe} జిల్లా`,
            href: `/constituency/${c.slug}`,
            b,
          });
        }
      }
      for (const m of d.mandals) {
        const b = mandalBuckets[m.id];
        if (b && b.total > 0) {
          const parentAc = d.constituencies.find((c) => c.mandalIds.includes(m.id));
          mandals.push({
            id: m.id,
            districtSlug: d.slug,
            acSlug: parentAc?.slug,
            mandalId: m.id,
            nameEn: `${m.nameEn} mandal`,
            nameTe: `${m.nameEn} మండలం`,
            subEn: `${d.nameEn} district`,
            subTe: `${d.nameTe} జిల్లా`,
            href: `/mandal/${m.id}`,
            b,
          });
        }
      }
    }
    // A constituency can appear under two districts in the tree; keep its first entry.
    const seen = new Set<string>();
    const uniqueAcs = constituencies.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));
    return { districts, constituencies: uniqueAcs, mandals };
  }, [tree, byDistrict, mandalBuckets, phase]);

  const state = useMemo(() => sumBuckets(districts.map((d) => d.b)), [districts]);
  if (state.declared === 0) return null;

  // "Without unanimous" re-bases every percentage on panchayats decided in a polled contest.
  const v = MODE_VIEW[mode];
  const view = (us: Unit[]) => us.map((u) => ({ ...u, b: v(u.b) }));
  const vDistricts = view(districts);
  const vConstituencies = view(constituencies);
  const vMandals = view(mandals);
  const stateV = v(state);
  const baseLabel =
    mode === "with"
      ? te ? `${formatNumber(stateV.declared)} వెల్లడైన వాటిలో` : `of ${formatNumber(stateV.declared)} declared`
      : mode === "without"
        ? te ? `${formatNumber(stateV.declared)} పోలింగ్ ఫలితాల్లో` : `of ${formatNumber(stateV.declared)} polled`
        : te ? `${formatNumber(stateV.declared)} ఏకగ్రీవాల్లో` : `of ${formatNumber(stateV.declared)} unanimous`;
  const modeNote =
    mode === "without"
      ? te ? " · ఏకగ్రీవాలు లేకుండా" : " · without unanimous"
      : mode === "only"
        ? te ? " · ఏకగ్రీవాలు మాత్రమే" : " · unanimous only"
        : "";
  // "Most results in" means nothing when only unanimous wins are counted (always 100%).
  const progressOrNull = (units: Unit[], minTotal: number, level: "district" | "constituency" | "mandal") =>
    mode === "only" ? null : progressCard(units, minTotal, level);

  const ndaN = nda(stateV);
  const ysrN = stateV.byParty.YSRCP ?? 0;
  const ndaLed = vDistricts.filter((d) => d.b.declared > 0 && nda(d.b) > (d.b.byParty.YSRCP ?? 0)).length;
  const ysrLed = vDistricts.filter((d) => d.b.declared > 0 && (d.b.byParty.YSRCP ?? 0) > nda(d.b)).length;

  // Highlights summary image: pie + legend + the four KPI tiles, for the selected tab.
  const shareOverview = () =>
    setShareState({
      spec: {
        kind: "summary",
        title: te ? `సర్పంచ్ ఫలితాలు – పార్టీల వాటా (${phaseTe})` : `Sarpanch results – party share (${phaseEn})`,
        line: te
          ? `${formatNumber(state.declared)} / ${formatNumber(state.total)} వెల్లడి · ${formatNumber(state.unopposed)} ఏకగ్రీవం${modeNote}`
          : `${formatNumber(state.declared)} of ${formatNumber(state.total)} declared · ${formatNumber(state.unopposed)} unanimous${modeNote}`,
        byParty: stateV.byParty,
        declared: stateV.declared,
        tiles: [
          { label: te ? "కూటమి" : "Kutami", value: formatNumber(ndaN), sub: `${pct(ndaN, stateV.declared)} (TDP+JSP+BJP)`, from: "#f59e0b", to: "#f43f5e" },
          { label: te ? "వైసీపీ" : "YSRCP", value: formatNumber(ysrN), sub: `${pct(ysrN, stateV.declared)}`, from: "#0ea5e9", to: "#4338ca" },
          {
            label: te ? "ఏకగ్రీవాలు" : "Unanimous",
            value: formatNumber(state.unopposed),
            sub: te ? `వెల్లడైన వాటిలో ${pct(state.unopposed, state.declared)}` : `${pct(state.unopposed, state.declared)} of declared`,
            from: "#10b981",
            to: "#0e7490",
          },
          {
            label: te ? "వెల్లడి" : "Declared",
            value: pct(state.declared, state.total),
            sub: `${formatNumber(state.declared)} / ${formatNumber(state.total)}`,
            from: "#8b5cf6",
            to: "#db2777",
          },
        ],
      },
      text: te
        ? `🗳️ ఏపీ సర్పంచ్ ఫలితాలు (${phaseTe})${modeNote}: ${formatNumber(stateV.declared)} – కూటమి ${formatNumber(ndaN)} (${pct(ndaN, stateV.declared)}), వైసీపీ ${formatNumber(ysrN)} (${pct(ysrN, stateV.declared)}).`
        : `🗳️ AP Sarpanch results (${phaseEn})${modeNote}: ${formatNumber(stateV.declared)} – Kutami ${formatNumber(ndaN)} (${pct(ndaN, stateV.declared)}), YSRCP ${formatNumber(ysrN)} (${pct(ysrN, stateV.declared)}).`,
      file: `manaelectionresults-sarpanch-${phase === 0 ? "all-phases" : `phase${phase}`}-${mode}-summary`,
      anchor: "insight-summary",
    });

  // All-district chart image (tall 4:5), same sort and tab as the on-page chart.
  const shareDistricts = () => {
    const rows = sortDistrictRows(vDistricts);
    const top = rows[0];
    setShareState({
      spec: {
        kind: "districts",
        title: te ? `జిల్లాల వారీగా పార్టీ వాటా (${phaseTe})` : `Party share in every district (${phaseEn})`,
        line: te
          ? `సర్పంచ్ ఫలితాలు · కూటమి వాటా ప్రకారం క్రమం${modeNote}`
          : `Sarpanch results · sorted by Kutami share${modeNote}`,
        rows: rows.map((u) => ({ name: te ? u.nameTe : u.nameEn, byParty: u.b.byParty, declared: u.b.declared })),
      },
      text: te
        ? `🗳️ జిల్లాల వారీగా సర్పంచ్ ఫలితాలు (${phaseTe})${modeNote}: కూటమి ${ndaLed} జిల్లాల్లో, వైసీపీ ${ysrLed} జిల్లాల్లో ఆధిక్యం.${top ? ` అత్యధిక కూటమి వాటా: ${top.nameTe} ${pct(nda(top.b), top.b.declared)}.` : ""}`
        : `🗳️ District-wise Sarpanch results (${phaseEn})${modeNote}: Kutami leads ${ndaLed} districts, YSRCP ${ysrLed}.${top ? ` Highest Kutami share: ${top.nameEn} ${pct(nda(top.b), top.b.declared)}.` : ""}`,
      file: `manaelectionresults-sarpanch-${phase === 0 ? "all-phases" : `phase${phase}`}-${mode}-districts`,
      anchor: "insight-districts",
    });
  };

  const standardCards = (level: "district" | "constituency" | "mandal", units: Unit[], rawUnits: Unit[], minDeclared: number, fourth: ReactNode) => {
    const eligible = units.filter((u) => u.b.declared >= minDeclared);
    const ndaTop = maxBy(eligible, (u) => share(nda(u.b), u.b.declared), (u) => u.b.declared);
    const ysrTop = maxBy(eligible.filter((u) => (u.b.byParty.YSRCP ?? 0) > 0), (u) => share(u.b.byParty.YSRCP ?? 0, u.b.declared), (u) => u.b.declared);
    const unTop = maxBy(rawUnits.filter((u) => u.b.unopposed > 0), (u) => u.b.unopposed, (u) => share(u.b.unopposed, u.b.total));
    return (
      <>
        {ndaTop && (
          <InsightCard
            level={level}
            tone="nda"
            icon={<Handshake className="h-4 w-4" />}
            label={te ? "కూటమి కంచుకోట" : "Kutami stronghold"}
            unit={ndaTop}
            value={pct(nda(ndaTop.b), ndaTop.b.declared)}
            detail={te ? `${formatNumber(nda(ndaTop.b))} / ${formatNumber(ndaTop.b.declared)} సర్పంచ్‌లు (TDP+JSP+BJP)${modeNote}` : `${formatNumber(nda(ndaTop.b))} of ${formatNumber(ndaTop.b.declared)} sarpanches (TDP+JSP+BJP)${modeNote}`}
            te={te}
            onShare={setShareState}
            onOpen={handleOpenUnit}
            phaseEn={phaseEn}
            phaseTe={phaseTe}
          />
        )}
        {ysrTop && (
          <InsightCard
            level={level}
            tone="ysrcp"
            icon={<Trophy className="h-4 w-4" />}
            label={te ? "వైసీపీ బలమైన చోటు" : "YSRCP's best"}
            unit={ysrTop}
            value={pct(ysrTop.b.byParty.YSRCP ?? 0, ysrTop.b.declared)}
            detail={te ? `${formatNumber(ysrTop.b.byParty.YSRCP ?? 0)} / ${formatNumber(ysrTop.b.declared)} సర్పంచ్‌లు${modeNote}` : `${formatNumber(ysrTop.b.byParty.YSRCP ?? 0)} of ${formatNumber(ysrTop.b.declared)} sarpanches${modeNote}`}
            te={te}
            onShare={setShareState}
            onOpen={handleOpenUnit}
            phaseEn={phaseEn}
            phaseTe={phaseTe}
          />
        )}
        {unTop && (
          <InsightCard
            level={level}
            tone="unanimous"
            icon={<CheckCheck className="h-4 w-4" />}
            label={te ? "అత్యధిక ఏకగ్రీవాలు" : "Most unanimous"}
            unit={unTop}
            value={formatNumber(unTop.b.unopposed)}
            detail={te ? `${formatNumber(unTop.b.total)} పంచాయతీల్లో ఏకగ్రీవం` : `unopposed of ${formatNumber(unTop.b.total)} panchayats`}
            te={te}
            onShare={setShareState}
            onOpen={handleOpenUnit}
            phaseEn={phaseEn}
            phaseTe={phaseTe}
          />
        )}
        {fourth}
      </>
    );
  };

  const progressCard = (units: Unit[], minTotal: number, level: "district" | "constituency" | "mandal") => {
    const top = maxBy(units.filter((u) => u.b.total >= minTotal), (u) => share(u.b.declared, u.b.total), (u) => u.b.declared);
    return top ? (
      <InsightCard
        level={level}
        tone="progress"
        icon={<Gauge className="h-4 w-4" />}
        label={te ? "ఎక్కువ ఫలితాలు వెల్లడి" : "Most results in"}
        unit={top}
        value={pct(top.b.declared, top.b.total)}
        detail={te ? `${formatNumber(top.b.declared)} / ${formatNumber(top.b.total)} పంచాయతీలు వెల్లడి${modeNote}` : `${formatNumber(top.b.declared)} of ${formatNumber(top.b.total)} panchayats declared${modeNote}`}
        te={te}
        onShare={setShareState}
        onOpen={handleOpenUnit}
            phaseEn={phaseEn}
            phaseTe={phaseTe}
      />
    ) : null;
  };

  const sweeps = vMandals.filter((u) => u.b.declared >= 5 && sweptBy(u.b));
  const bigSweep = maxBy(sweeps, (u) => u.b.declared, (u) => u.b.unopposed);
  const sweepParty = bigSweep ? sweptBy(bigSweep.b) : null;
  const sweepCard =
    bigSweep && sweepParty ? (
      <InsightCard
        level="mandal"
        tone="sweep"
        icon={<Sparkles className="h-4 w-4" />}
        label={te ? "క్లీన్ స్వీప్ మండలాలు" : "Clean-sweep mandals"}
        unit={bigSweep}
        value={formatNumber(sweeps.length)}
        detail={
          te
            ? `ఒకే పార్టీ అన్నీ గెలిచిన మండలాలు (≥5). అతిపెద్దది: ${PARTIES[sweepParty].shortTe} ${formatNumber(bigSweep.b.declared)}/${formatNumber(bigSweep.b.declared)}`
            : `mandals where one party won every declared village (≥5). Biggest: ${PARTIES[sweepParty].shortEn} ${formatNumber(bigSweep.b.declared)}/${formatNumber(bigSweep.b.declared)}`
        }
        te={te}
        onShare={setShareState}
        onOpen={handleOpenUnit}
            phaseEn={phaseEn}
            phaseTe={phaseTe}
      />
    ) : (
      progressOrNull(vMandals, 5, "mandal")
    );

  return (
    <section id="sarpanch-insights" className="mt-8 scroll-mt-20 rounded-3xl border border-line/90 bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-400">
            <Sparkles className="h-3.5 w-3.5" />
            {te ? `సర్పంచ్ ఇన్‌సైట్స్ · ${phaseTe}` : `Sarpanch Insights · ${phaseEn}`}
          </span>
          <h2 className="mt-0.5 text-lg font-black text-ink">
            {te ? "జిల్లా, నియోజకవర్గం, మండలం వారీగా ముఖ్యాంశాలు" : "Highlights by district, constituency & mandal"}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SlicerSwitches mode={mode} onChange={setMode} te={te} />
          <ShareButton onClick={shareOverview} te={te} />
        </div>
      </div>

      {/* Statewide overview: party pie + four colour stat tiles */}
      <div id="insight-summary" className="mt-5 grid scroll-mt-24 gap-4 rounded-2xl lg:grid-cols-5">
        <div className="lg:col-span-3">
          <PartyDonut all={state} mode={mode} te={te} onShare={shareOverview} />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
          <StatTile
            gradient="bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500"
            icon={<Handshake className="h-3.5 w-3.5" />}
            label={te ? "కూటమి" : "Kutami"}
            value={formatNumber(ndaN)}
            detail={te ? `${baseLabel} ${pct(ndaN, stateV.declared)} (TDP+JSP+BJP)` : `${pct(ndaN, stateV.declared)} ${baseLabel} (TDP+JSP+BJP)`}
          />
          <StatTile
            gradient="bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700"
            icon={<Trophy className="h-3.5 w-3.5" />}
            label={te ? "వైసీపీ" : "YSRCP"}
            value={formatNumber(ysrN)}
            detail={te ? `${baseLabel} ${pct(ysrN, stateV.declared)}` : `${pct(ysrN, stateV.declared)} ${baseLabel}`}
          />
          <StatTile
            gradient="bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700"
            icon={<CheckCheck className="h-3.5 w-3.5" />}
            label={te ? "ఏకగ్రీవాలు" : "Unanimous"}
            value={formatNumber(state.unopposed)}
            detail={te ? `వెల్లడైన వాటిలో ${pct(state.unopposed, state.declared)}` : `${pct(state.unopposed, state.declared)} of declared`}
          />
          <GaugeTile
            label={te ? "ఫలితాల వెల్లడి" : "Results declared"}
            declared={state.declared}
            total={state.total}
            detail={te ? `${formatNumber(state.declared)} / ${formatNumber(state.total)} పంచాయతీలు` : `${formatNumber(state.declared)} of ${formatNumber(state.total)} panchayats`}
          />
        </div>
      </div>
      <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-ink-muted">
        <Vote className="h-3.5 w-3.5" />
        {te
          ? `జిల్లాల్లో ఆధిక్యం: కూటమి ${ndaLed} · వైసీపీ ${ysrLed}`
          : `Districts led: Kutami ${ndaLed} · YSRCP ${ysrLed}`}
      </p>

      <DistrictBars units={vDistricts} te={te} onShare={shareDistricts} onOpenDistrict={onOpenDistrict} />

      <div className="mt-6 space-y-6">
        <Section
          icon={<Landmark className="h-4 w-4" />}
          accent="bg-gradient-to-br from-amber-500 to-orange-600"
          title={te ? "జిల్లాల వారీగా" : "District-wise"}
          subtitle={te ? "కనీసం 20 ఫలితాలు వెల్లడైన జిల్లాలు" : "Districts with at least 20 results declared"}
        >
          {standardCards("district", vDistricts, districts, 20, progressOrNull(vDistricts, 20, "district"))}
        </Section>

        {constituencies.length > 0 && (
          <Section
            icon={<Building2 className="h-4 w-4" />}
            accent="bg-gradient-to-br from-violet-500 to-fuchsia-600"
            title={te ? "నియోజకవర్గాల వారీగా" : "Constituency-wise"}
            subtitle={te ? "కనీసం 10 ఫలితాలు వెల్లడైన అసెంబ్లీ నియోజకవర్గాలు (గ్రామీణ మండలాలు)" : "Assembly constituencies with at least 10 results declared (rural mandals)"}
          >
            {standardCards("constituency", vConstituencies, constituencies, 10, progressOrNull(vConstituencies, 10, "constituency"))}
          </Section>
        )}

        {mandals.length > 0 && (
          <Section
            icon={<MapPinned className="h-4 w-4" />}
            accent="bg-gradient-to-br from-teal-500 to-emerald-600"
            title={te ? "మండలాల వారీగా" : "Mandal-wise"}
            subtitle={te ? "కనీసం 5 ఫలితాలు వెల్లడైన మండలాలు" : "Mandals with at least 5 results declared"}
          >
            {standardCards("mandal", vMandals, mandals, 5, sweepCard)}
          </Section>
        )}
      </div>

      <p className="mt-5 text-[11px] font-semibold text-ink-muted">
        {te
          ? "అనధికారిక, మీడియా నివేదికల ఆధారంగా పార్టీ మద్దతు లెక్కలు. సర్పంచ్ ఎన్నికలు పార్టీ గుర్తులు లేకుండా జరుగుతాయి; SEC ప్రకటనే తుది."
          : "Unofficial party-backed figures from media reports. Sarpanch polls are held without party symbols; the SEC declaration is final."}
      </p>

      {shareState && (
        <InsightShareModal
          spec={shareState.spec}
          te={te}
          shareText={shareState.text}
          shareUrl={
            typeof window !== "undefined"
              ? `${window.location.origin}/?phase=${phase}&view=${mode}&card=${shareState.anchor}`
              : "https://manaelectionresults.com/"
          }
          fileName={shareState.file}
          onClose={() => setShareState(null)}
          subtitle={te ? `సర్పంచ్ ఇన్‌సైట్స్ · ${phaseTe} · ఆంధ్రప్రదేశ్ 2026` : `Sarpanch Insights · ${phaseEn} · Andhra Pradesh 2026`}
        />
      )}
    </section>
  );
}
