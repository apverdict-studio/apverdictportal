"use client";

import { useMemo } from "react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode, StatewideTally } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";

interface Props {
  tally: StatewideTally;
  combineAlliance: boolean;
}

export function HemicycleChart({ tally, combineAlliance }: Props) {
  // Local bodies are thousands of separate polls — there is no statewide "majority".
  const hasMajority = tally.type === "assembly" || tally.type === "loksabha";
  const { lang } = usePortal();
  const isTe = lang === "te";

  // Build normalized segments for an arched parliament hemicycle
  const segments = useMemo(() => {
    if (combineAlliance) {
      let nda = 0;
      let ysrcp = 0;
      let oth = 0;
      for (const s of tally.standings) {
        const seats = s.won + s.leading;
        const alliance = PARTIES[s.party].alliance;
        if (alliance === "NDA") nda += seats;
        else if (alliance === "YSRCP") ysrcp += seats;
        else oth += seats;
      }
      return [
        {
          key: "NDA",
          labelEn: "NDA (Kutami)",
          labelTe: "ఎన్డీఏ కూటమి",
          seats: nda,
          color: "#EAB308",
        },
        {
          key: "YSRCP",
          labelEn: "YSRCP",
          labelTe: "వైఎస్ఆర్సీపీ",
          seats: ysrcp,
          color: "#2563EB",
        },
        {
          key: "OTH",
          labelEn: "Others / IND",
          labelTe: "ఇతరులు / స్వతంత్ర",
          seats: oth,
          color: "#10B981",
        },
      ].filter((x) => x.seats > 0);
    }

    return tally.standings
      .map((s) => ({
        key: s.party as PartyCode,
        labelEn: PARTIES[s.party].shortEn,
        labelTe: PARTIES[s.party].shortTe,
        seats: s.won + s.leading,
        color: PARTIES[s.party].color,
      }))
      .filter((x) => x.seats > 0);
  }, [tally, combineAlliance]);

  // Generate 75 visual dots arranged in 3 semicircular arcs representing proportional seats
  const totalVisualDots = 75;
  const dots = useMemo(() => {
    const totalCounted = segments.reduce((acc, s) => acc + s.seats, 0);
    const denom = Math.max(tally.totalSeats, totalCounted, 1);

    const colors: string[] = [];
    for (const seg of segments) {
      const count = Math.round((seg.seats / denom) * totalVisualDots);
      for (let i = 0; i < count; i++) colors.push(seg.color);
    }
    while (colors.length < totalVisualDots) {
      colors.push("#94a3b844");
    }
    const trimmed = colors.slice(0, totalVisualDots);

    const rows = [
      { count: 20, radius: 74 },
      { count: 25, radius: 96 },
      { count: 30, radius: 118 },
    ];

    const points: Array<{ x: number; y: number; color: string }> = [];
    // Fill angle-by-angle left to right so party blocks slice cleanly like a real parliament chart
    const allCoords: Array<{ angle: number; x: number; y: number }> = [];
    for (const row of rows) {
      for (let i = 0; i < row.count; i++) {
        const ratio = row.count === 1 ? 0.5 : i / (row.count - 1);
        const angle = Math.PI - ratio * Math.PI;
        const x = 140 + row.radius * Math.cos(angle);
        const y = 134 - row.radius * Math.sin(angle);
        allCoords.push({ angle, x, y });
      }
    }
    allCoords.sort((a, b) => b.angle - a.angle);
    allCoords.forEach((pt, idx) => {
      points.push({ x: pt.x, y: pt.y, color: trimmed[idx] ?? "#94a3b844" });
    });
    return points;
  }, [segments, tally.totalSeats]);

  const topSegment = segments[0];

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[300px]">
        <svg
          viewBox="0 0 280 154"
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={isTe ? tally.titleTe : tally.titleEn}
        >
          {/* Majority line at 50% — only meaningful for a legislature (Assembly / Lok Sabha) */}
          {hasMajority && <line
            x1="140"
            y1="8"
            x2="140"
            y2="72"
            stroke="currentColor"
            strokeDasharray="3 3"
            className="text-slate-300 dark:text-slate-700"
            strokeWidth="1.2"
          />}
          {dots.map((d, i) => (
            <circle
              key={i}
              cx={d.x}
              cy={d.y}
              r="4.2"
              fill={d.color}
              className="transition-all duration-300"
            />
          ))}
        </svg>

        {/* Center Summary */}
        <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center text-center">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {hasMajority
              ? `${isTe ? "మెజారిటీ మార్క్" : "Majority"} · ${formatNumber(tally.majorityMark)}`
              : isTe
                ? "ఫలితాలు వెల్లడి"
                : "Results declared"}
          </span>
          <span className="font-mono-num text-2xl font-black text-slate-900 dark:text-white">
            {formatNumber(tally.declaredSeats)}
            <span className="text-sm font-semibold text-slate-400">
              /{formatNumber(tally.totalSeats)}
            </span>
          </span>
          {topSegment && (
            <span className="mt-0.5 text-[11px] font-bold" style={{ color: topSegment.color }}>
              {isTe ? topSegment.labelTe : topSegment.labelEn} · {formatNumber(topSegment.seats)}
            </span>
          )}
        </div>
      </div>

      {/* Legend pills */}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {segments.map((seg) => (
          <div
            key={seg.key}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900"
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: seg.color }}
            />
            <span className="text-slate-700 dark:text-slate-200">
              {isTe ? seg.labelTe : seg.labelEn}
            </span>
            <span className="font-mono-num font-bold text-slate-900 dark:text-white">
              {formatNumber(seg.seats)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
