"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  PieChart,
  BarChart3,
  TrendingUp,
  Flame,
  Trophy,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { DistrictLeadMap, LeadBasis } from "@/lib/tally";
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  PartyCode,
  StatewideTally,
} from "@/types/election";
import { usePortal } from "@/components/PortalProvider";
import { PartyFlag } from "@/components/PartyFlag";
import type { GpTallyBucket } from "@/lib/unofficial/gp-feed";

interface DonutSlice {
  key: string;
  labelEn: string;
  labelTe: string;
  value: number;
  color: string;
}

function InteractiveDonut({
  title,
  centerValue,
  centerLabel,
  slices,
  unitSuffix = "",
  isTe,
}: {
  title: string;
  centerValue: string;
  centerLabel: string;
  slices: DonutSlice[];
  unitSuffix?: string;
  isTe: boolean;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const total = Math.max(
    slices.reduce((acc, s) => acc + s.value, 0),
    0.001
  );

  const radius = 58;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const arcs = slices.map((s) => {
    const frac = s.value / total;
    const dashLen = frac * circumference;
    const offset = -cumulative * circumference;
    cumulative += frac;
    return { ...s, frac, dashLen, offset };
  });

  const activeSlice = arcs.find((a) => a.key === hovered) ?? null;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-line/90 bg-surface p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
          <PieChart className="h-4 w-4 text-[#0070f2] dark:text-[#4da6ff]" />
          <span>{title}</span>
        </h3>
      </div>

      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="relative h-40 w-40 shrink-0">
          <svg
            viewBox="0 0 160 160"
            className="h-full w-full -rotate-90"
            role="img"
            aria-label={title}
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-slate-100 dark:text-slate-800"
            />
            {arcs.map((a) => (
              <circle
                key={a.key}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={a.color}
                strokeWidth={hovered === a.key ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${Math.max(0, a.dashLen - 1.2)} ${circumference}`}
                strokeDashoffset={a.offset}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHovered(a.key)}
                onMouseLeave={() => setHovered(null)}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono-num text-xl font-black text-ink">
              {activeSlice
                ? `${unitSuffix ? activeSlice.value : formatNumber(activeSlice.value)}${unitSuffix}`
                : centerValue}
            </span>
            <span className="max-w-[82px] truncate text-[10px] font-bold text-ink-muted">
              {activeSlice
                ? isTe
                  ? activeSlice.labelTe
                  : activeSlice.labelEn
                : centerLabel}
            </span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-2">
          {arcs.map((a) => (
            <div
              key={a.key}
              onMouseEnter={() => setHovered(a.key)}
              onMouseLeave={() => setHovered(null)}
              className={`flex cursor-pointer items-center justify-between rounded-lg px-2 py-1 text-xs transition ${
                hovered === a.key
                  ? "bg-surface-strong"
                  : "hover:bg-surface-muted"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: a.color }}
                />
                <span className="font-bold text-ink">
                  {isTe ? a.labelTe : a.labelEn}
                </span>
              </div>
              <div className="font-mono-num font-extrabold text-ink">
                {unitSuffix ? `${a.value}${unitSuffix}` : formatNumber(a.value)}
                {!unitSuffix && (
                  <span className="ml-1 text-[10px] font-semibold text-slate-400">
                    ({(a.frac * 100).toFixed(1)}%)
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Phase 3 AP Panchayat schedule (SEC): polling 7 AM–1 PM IST, counting from 2 PM, re-poll 3 Dec.
export const PHASE3_POLL_START_MS = new Date("2026-12-02T07:00:00+05:30").getTime();
const PHASE3_POLL_END_MS = new Date("2026-12-02T13:00:00+05:30").getTime();
const PHASE3_COUNT_START_MS = new Date("2026-12-02T14:00:00+05:30").getTime();
const PHASE3_HIDE_AFTER_MS = new Date("2026-12-04T00:00:00+05:30").getTime();

type Phase3Stage = "countdown" | "polling" | "closed" | "counting" | "over";

export function Phase3Countdown({ isTe }: { isTe: boolean }) {
  const [left, setLeft] = useState<{
    d: number;
    h: number;
    m: number;
    s: number;
    stage: Phase3Stage;
  } | null>(null);

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const diff = PHASE3_POLL_START_MS - now;
      if (diff <= 0) {
        const stage: Phase3Stage =
          now >= PHASE3_HIDE_AFTER_MS
            ? "over"
            : now >= PHASE3_COUNT_START_MS
              ? "counting"
              : now >= PHASE3_POLL_END_MS
                ? "closed"
                : "polling";
        setLeft({ d: 0, h: 0, m: 0, s: 0, stage });
        return;
      }
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff % 86_400_000) / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setLeft({ d, h, m, s, stage: "countdown" });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (!left || left.stage === "over") return null;
  const live = left.stage !== "countdown";

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/25 bg-accent-soft px-5 py-3.5 text-ink shadow-sm">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-fg">
          <Clock className="h-4 w-4" />
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-accent-text">
            {left.stage === "polling"
              ? isTe
                ? "3వ దశ పోలింగ్ జరుగుతోంది (మ. 1:00 వరకు)"
                : "Phase 3 Polling Underway (until 1:00 PM IST)"
              : left.stage === "closed"
                ? isTe
                  ? "3వ దశ పోలింగ్ ముగిసింది · మ. 2:00 నుండి కౌంటింగ్"
                  : "Phase 3 Polling Closed · Counting from 2:00 PM IST"
                : left.stage === "counting"
                  ? isTe
                    ? "3వ దశ కౌంటింగ్ — అధికారిక ఫలితాలు వచ్చిన వెంటనే ఇక్కడ"
                    : "Phase 3 Counting — results appear here as they are officially declared"
                  : isTe
                ? "3వ దశ పంచాయతీ పోలింగ్ కౌంట్‌డౌన్ (డిసెం 2 · ఉదయం 7:00)"
                : "Phase 3 Panchayat Polling Countdown (2 Dec · 7:00 AM IST)"}
          </div>
          <p className="text-xs text-ink-muted">
            {isTe
              ? "పోలింగ్ ఉ. 7:00 – మ. 1:00, అదే రోజు మ. 2:00 నుండి కౌంటింగ్ · అవసరమైతే రీ-పోలింగ్ డిసెం 3"
              : "Polling 7:00 AM – 1:00 PM, counting from 2:00 PM the same day · Re-poll (if any) on 3 Dec"}
          </p>
        </div>
      </div>

      {!live && (
        <div className="flex items-center gap-2">
          {[
            { v: left.d, lEn: "Days", lTe: "రోజులు" },
            { v: left.h, lEn: "Hrs", lTe: "గం." },
            { v: left.m, lEn: "Min", lTe: "ని." },
            { v: left.s, lEn: "Sec", lTe: "సె." },
          ].map((u) => (
            <div
              key={u.lEn}
              className="min-w-[52px] rounded-xl border border-line bg-surface px-2.5 py-1.5 text-center shadow-xs"
            >
              <div className="font-mono-num text-base font-black text-accent-text">
                {String(u.v).padStart(2, "0")}
              </div>
              <div className="text-[9px] font-bold uppercase text-ink-muted">
                {isTe ? u.lTe : u.lEn}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnalyticsSuite({
  tally,
  races,
  districts,
  activeTab,
  districtLeads,
  leadBasis,
  gpPhaseTotals,
}: {
  tally: StatewideTally;
  races: ElectionRace[];
  districts: DistrictInfo[];
  activeTab: ElectionType;
  districtLeads: DistrictLeadMap;
  leadBasis: LeadBasis;
  gpPhaseTotals?: Record<1 | 2 | 3, GpTallyBucket>;
}) {
  const { lang } = usePortal();
  const isTe = lang === "te";

  // 1. Donut slices for Seat Share & Vote Share
  const seatSlices: DonutSlice[] = useMemo(
    () =>
      tally.standings
        .map((s) => ({
          key: s.party,
          labelEn: PARTIES[s.party].shortEn,
          labelTe: PARTIES[s.party].shortTe,
          value: s.won + s.leading,
          color: PARTIES[s.party].color,
        }))
        .filter((x) => x.value > 0),
    [tally]
  );

  const voteShareSlices: DonutSlice[] = useMemo(
    () =>
      tally.standings
        .map((s) => ({
          key: s.party,
          labelEn: PARTIES[s.party].shortEn,
          labelTe: PARTIES[s.party].shortTe,
          value: s.voteShare,
          color: PARTIES[s.party].color,
        }))
        .filter((x) => x.value > 0),
    [tally]
  );

  // 2. Region-wise Stacked Breakdown (North Andhra · Coastal Andhra · Rayalaseema)
  const regionStats = useMemo(() => {
    const regions: Array<{
      key: DistrictInfo["regionEn"];
      te: string;
      total: number;
      counts: Record<PartyCode, number>;
    }> = [
      {
        key: "North Andhra",
        te: "ఉత్తరాంధ్ర (6 జిల్లాలు)",
        total: 0,
        counts: { TDP: 0, YSRCP: 0, JSP: 0, BJP: 0, INC: 0, BRS: 0, AIMIM: 0, CPI: 0, CPM: 0, IND: 0, OTH: 0 },
      },
      {
        key: "Coastal Andhra",
        te: "కోస్తా ఆంధ్ర (12 జిల్లాలు)",
        total: 0,
        counts: { TDP: 0, YSRCP: 0, JSP: 0, BJP: 0, INC: 0, BRS: 0, AIMIM: 0, CPI: 0, CPM: 0, IND: 0, OTH: 0 },
      },
      {
        key: "Rayalaseema",
        te: "రాయలసీమ (8 జిల్లాలు)",
        total: 0,
        counts: { TDP: 0, YSRCP: 0, JSP: 0, BJP: 0, INC: 0, BRS: 0, AIMIM: 0, CPI: 0, CPM: 0, IND: 0, OTH: 0 },
      },
    ];

    const byKey = new Map(regions.map((r) => [r.key, r]));
    for (const d of districts) {
      const bucket = byKey.get(d.regionEn);
      if (!bucket) continue;

      const lead = districtLeads[d.slug];
      if (!lead) continue;
      for (const [party, cnt] of Object.entries(lead.counts) as Array<[PartyCode, number]>) {
        bucket.counts[party] += cnt;
        bucket.total += cnt;
      }
    }

    return regions;
  }, [districts, districtLeads]);

  const hasRegionData = regionStats.some((r) => r.total > 0);

  // 3. Key Analytical Insights for current tab
  const tabRaces = useMemo(
    () => races.filter((r) => r.type === activeTab),
    [races, activeTab]
  );

  const insights = useMemo(() => {
    const contested = tabRaces.filter(
      (r) => r.status !== "unopposed" && r.candidates.length >= 2 && r.votesPolled > 0
    );
    const marginOf = (r: ElectionRace) => {
      const s = [...r.candidates].sort((a, b) => b.votes - a.votes);
      return s[0] && s[1] ? s[0].votes - s[1].votes : 0;
    };
    const biggest = [...contested].sort((a, b) => marginOf(b) - marginOf(a))[0] ?? null;
    const closest = [...contested].sort((a, b) => marginOf(a) - marginOf(b))[0] ?? null;
    // Only races with a published turnout (local-body results have none).
    const highestTurnout = [...contested].filter((r) => r.turnout > 0).sort((a, b) => b.turnout - a.turnout)[0] ?? null;
    return { biggest, closest, highestTurnout, marginOf };
  }, [tabRaces]);

  const progressPct = Math.min(
    100,
    Number(((tally.declaredSeats / Math.max(tally.totalSeats, 1)) * 100).toFixed(1))
  );

  return (
    <section className="mt-8 space-y-6">
      {/* Header + Declaration Progress Bar */}
      <div className="rounded-2xl border border-line/90 bg-surface p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>{isTe ? "లోతైన విశ్లేషణ & చార్టులు" : "Election Analytics & Visual Insights"}</span>
            </span>
            <h2 className="mt-0.5 text-lg font-black text-ink">
              {isTe ? "సంఖ్యలు ఏమి చెబుతున్నాయి?" : "What the Numbers Say"}
            </h2>
          </div>
          <div className="text-right">
            <div className="font-mono-num text-sm font-black text-ink">
              {progressPct}% {isTe ? "ఫలితాలు వెల్లడి" : "Results Declared"}
            </div>
            <div className="text-[11px] font-semibold text-slate-500">
              {formatNumber(tally.declaredSeats)} / {formatNumber(tally.totalSeats)}
            </div>
          </div>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-strong">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0070f2] via-[#6b3ff0] to-[#b83adb] transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 2 Visual Analytical Charts (On Panchayat without turnout/vote%, show Phase-Wise Stacked Bar Chart instead of duplicating Seat Share) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <InteractiveDonut
          title={isTe ? "సీట్ల వాటా (పై చార్ట్)" : "Seat Share Distribution (Pie Chart)"}
          centerValue={formatNumber(tally.declaredSeats)}
          centerLabel={isTe ? "మొత్తం స్థానాలు" : "Declared"}
          slices={seatSlices}
          isTe={isTe}
        />
        {activeTab === "panchayat" && tally.turnoutPct <= 0 && gpPhaseTotals ? (
          <div className="flex flex-col justify-between rounded-2xl border border-line/90 bg-surface p-5 shadow-xs">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                <BarChart3 className="h-4 w-4 text-[#0070f2] dark:text-[#4da6ff]" />
                <span>
                  {isTe
                    ? "దశల వారీగా పంచాయతీ ఫలితాలు (1, 2, 3 దశలు)"
                    : "Phase-Wise Panchayat Progress (Phases 1, 2 & 3)"}
                </span>
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isTe
                  ? "ప్రతి దశలో పార్టీల వారీగా గెలిచిన సర్పంచ్‌లు & ఏకగ్రీవాలు"
                  : "Party-backed Sarpanch winners & unopposed counts by phase"}
              </p>

              <div className="mt-4 space-y-4">
                {([
                  { ph: 1 as const, en: "Phase 1 · 26 Nov", te: "1వ దశ · నవం 26" },
                  { ph: 2 as const, en: "Phase 2 · 29 Nov", te: "2వ దశ · నవం 29" },
                  { ph: 3 as const, en: "Phase 3 · 2 Dec", te: "3వ దశ · డిసెం 2" },
                ]).map(({ ph, en, te }) => {
                  const b = gpPhaseTotals[ph];
                  const tot = Math.max(b?.total ?? 0, 1);
                  const dec = b?.declared ?? 0;
                  const unop = b?.unopposed ?? 0;
                  const pct = Math.min(100, Math.round((dec / tot) * 1000) / 10);
                  const ordered: PartyCode[] = ["TDP", "JSP", "BJP", "YSRCP", "OTH", "CPM", "INC"];
                  return (
                    <div key={ph}>
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-xs">
                        <span className="font-extrabold text-ink">
                          {isTe ? te : en}
                        </span>
                        <span className="font-mono-num text-[11px] font-bold text-ink-muted">
                          {formatNumber(dec)} / {formatNumber(b?.total ?? 0)} ({pct}%)
                          {unop > 0 && (
                            <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {isTe ? `ఏకగ్రీవం ${formatNumber(unop)}` : `${formatNumber(unop)} unopposed`}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-surface-strong">
                        {ordered.map((p) => {
                          const cnt = b?.byParty[p] ?? 0;
                          if (!cnt) return null;
                          return (
                            <div
                              key={p}
                              style={{ width: `${(cnt / tot) * 100}%`, backgroundColor: PARTIES[p].color }}
                              title={`${PARTIES[p].shortEn}: ${formatNumber(cnt)}`}
                            />
                          );
                        })}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] font-semibold text-ink-muted">
                        <span>TDP <strong className="text-ink">{formatNumber(b?.byParty.TDP ?? 0)}</strong></span>
                        <span>YSRCP <strong className="text-ink">{formatNumber(b?.byParty.YSRCP ?? 0)}</strong></span>
                        {(b?.byParty.JSP ?? 0) > 0 && (
                          <span>JSP <strong className="text-ink">{formatNumber(b?.byParty.JSP ?? 0)}</strong></span>
                        )}
                        {(b?.byParty.BJP ?? 0) > 0 && (
                          <span>BJP <strong className="text-ink">{formatNumber(b?.byParty.BJP ?? 0)}</strong></span>
                        )}
                        {(b?.byParty.OTH ?? 0) > 0 && (
                          <span>{isTe ? "ఇతరులు" : "Others"} <strong className="text-ink">{formatNumber(b?.byParty.OTH ?? 0)}</strong></span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : voteShareSlices.length > 0 ? (
          <InteractiveDonut
            title={isTe ? "పార్టీల ఓటు శాతం (పై చార్ట్)" : "Party Vote Share % (Pie Chart)"}
            centerValue={tally.turnoutPct > 0 ? `${tally.turnoutPct}%` : "—"}
            centerLabel={isTe ? "పోలింగ్ శాతం" : "Turnout"}
            slices={voteShareSlices}
            unitSuffix="%"
            isTe={isTe}
          />
        ) : (
          // Local-body results are published as seats won only (no votes / turnout): show declared progress instead.
          <div className="flex flex-col">
            <InteractiveDonut
              title={isTe ? "ఫలితాల వెల్లడి (పై చార్ట్)" : "Results Declared (Pie Chart)"}
              centerValue={tally.totalSeats > 0 ? `${Math.round((tally.declaredSeats / tally.totalSeats) * 1000) / 10}%` : "—"}
              centerLabel={isTe ? "వెల్లడి" : "Declared"}
              slices={[
                { key: "declared", labelEn: "Declared", labelTe: "వెల్లడి", value: tally.declaredSeats, color: "#10b981" },
                ...(tally.totalSeats > tally.declaredSeats
                  ? [{ key: "awaited", labelEn: "Awaited", labelTe: "రావాల్సినవి", value: tally.totalSeats - tally.declaredSeats, color: "#94a3b8" }]
                  : []),
              ]}
              isTe={isTe}
            />
            <p className="mt-2 px-1 text-[11px] font-semibold text-ink-muted">
              {isTe
                ? "ఈ ఎన్నికలకు పార్టీల ఓటు శాతం, పోలింగ్ శాతం ప్రచురించబడవు — గెలిచిన స్థానాలు మాత్రమే."
                : "Vote share and turnout are not published for these elections — only seats won."}
            </p>
          </div>
        )}
      </div>

      {/* Region-Wise Stacked Bar Chart (North Andhra vs Coastal Andhra vs Rayalaseema) */}
      <div className="rounded-2xl border border-line/90 bg-surface p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-ink">
              {isTe
                ? "ప్రాంతాల వారీగా పనితీరు (ఉత్తరాంధ్ర · కోస్తా ఆంధ్ర · రాయలసీమ)"
                : "Regional Performance Breakdown (North Andhra · Coastal Andhra · Rayalaseema)"}
            </h3>
            <p
              className={`text-xs ${
                tally.isSample ? "font-bold text-rose-600 dark:text-rose-400" : "text-ink-muted"
              }`}
            >
              {isTe ? leadBasis.te : leadBasis.en}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["TDP", "YSRCP", "JSP", "BJP", "OTH"] as const).map((p) => (
              <span
                key={p}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-muted px-1.5 py-0.5 text-[10px] font-black text-ink"
              >
                <PartyFlag party={p} size="xs" />
                <span>{isTe ? PARTIES[p].shortTe : PARTIES[p].shortEn}</span>
              </span>
            ))}
          </div>
        </div>

        {!hasRegionData && (
          <p className="rounded-xl bg-surface-muted px-4 py-6 text-center text-xs font-semibold text-ink-muted">
            {isTe
              ? "ప్రాంతీయ విశ్లేషణ కోసం ఇంకా ఫలితాలు నమోదు కాలేదు."
              : "No results recorded yet for a regional breakdown."}
          </p>
        )}
        <div className={`space-y-4 ${hasRegionData ? "" : "hidden"}`}>
          {regionStats.map((reg) => {
            const denom = Math.max(reg.total, 1);
            return (
              <div key={reg.key}>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-extrabold text-ink">
                    {isTe ? reg.te : reg.key}
                  </span>
                  <div className="font-mono-num flex flex-wrap items-center gap-2 text-[11px] font-bold text-ink-muted">
                    <span>TDP {formatNumber(reg.counts.TDP)}</span>
                    <span>·</span>
                    <span>YSRCP {formatNumber(reg.counts.YSRCP)}</span>
                    {reg.counts.JSP > 0 && (
                      <>
                        <span>·</span>
                        <span>JSP {formatNumber(reg.counts.JSP)}</span>
                      </>
                    )}
                    {reg.counts.BJP > 0 && (
                      <>
                        <span>·</span>
                        <span>BJP {formatNumber(reg.counts.BJP)}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex h-4 w-full overflow-hidden rounded-full bg-surface-strong">
                  {(["TDP", "JSP", "BJP", "YSRCP", "IND"] as const).map((code) => {
                    const pct = (reg.counts[code] / denom) * 100;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={code}
                        title={`${code}: ${formatNumber(reg.counts[code])} (${pct.toFixed(1)}%)`}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: PARTIES[code].color,
                        }}
                        className="h-full transition-all duration-500"
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Highlight Insight Cards (Biggest Margin, Nail-Biter, Highest Turnout) */}
      {(insights.biggest || insights.closest || insights.highestTurnout) && (
        <div className="grid gap-4 sm:grid-cols-3">
          {insights.biggest && (
            <Link
              href={`/result/${insights.biggest.slug}`}
              className="group rounded-2xl border border-line bg-surface p-4 shadow-xs transition hover:border-[#0070f2]/50"
            >
              <div className="flex items-center justify-between text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="h-4 w-4" />
                  {isTe ? "అత్యధిక మెజారిటీ" : "Biggest Landslide"}
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-[#0070f2] dark:text-[#4da6ff]" />
              </div>
              <div className="mt-2 text-base font-black text-ink">
                {isTe ? insights.biggest.titleTe : insights.biggest.titleEn}
              </div>
              <div className="font-mono-num mt-1 text-xl font-black text-emerald-600 dark:text-emerald-400">
                +{formatNumber(insights.marginOf(insights.biggest))}{" "}
                <span className="text-xs font-semibold text-slate-500">
                  {isTe ? "ఓట్లు" : "votes"}
                </span>
              </div>
            </Link>
          )}

          {insights.closest && (
            <Link
              href={`/result/${insights.closest.slug}`}
              className="group rounded-2xl border border-line bg-surface p-4 shadow-xs transition hover:border-rose-400"
            >
              <div className="flex items-center justify-between text-xs font-extrabold text-rose-700 dark:text-rose-400">
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-4 w-4" />
                  {isTe ? "అతి ఉత్కంఠ పోరు" : "Closest Nail-Biter"}
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-rose-500" />
              </div>
              <div className="mt-2 text-base font-black text-ink">
                {isTe ? insights.closest.titleTe : insights.closest.titleEn}
              </div>
              <div className="font-mono-num mt-1 text-xl font-black text-rose-600 dark:text-rose-400">
                +{formatNumber(insights.marginOf(insights.closest))}{" "}
                <span className="text-xs font-semibold text-slate-500">
                  {isTe ? "ఓట్ల తేడా" : "vote margin"}
                </span>
              </div>
            </Link>
          )}

          {insights.highestTurnout && (
            <Link
              href={`/result/${insights.highestTurnout.slug}`}
              className="group rounded-2xl border border-line bg-surface p-4 shadow-xs transition hover:border-blue-400"
            >
              <div className="flex items-center justify-between text-xs font-extrabold text-blue-700 dark:text-blue-400">
                <span className="inline-flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4" />
                  {isTe ? "అత్యధిక పోలింగ్" : "Highest Voter Turnout"}
                </span>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-500" />
              </div>
              <div className="mt-2 text-base font-black text-ink">
                {isTe ? insights.highestTurnout.titleTe : insights.highestTurnout.titleEn}
              </div>
              <div className="font-mono-num mt-1 text-xl font-black text-blue-600 dark:text-blue-400">
                {insights.highestTurnout.turnout}%{" "}
                <span className="text-xs font-semibold text-slate-500">
                  {isTe ? "పోలింగ్" : "turnout"}
                </span>
              </div>
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
