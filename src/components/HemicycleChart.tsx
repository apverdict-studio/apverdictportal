"use client";

import { useMemo, useState } from "react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode, StatewideTally } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";

interface Props {
  tally: StatewideTally;
  combineAlliance: boolean;
}

/** Converts polar angle (radians, π = left, 0 = right) to SVG (x, y) around (cx, cy). */
function polarPoint(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy - r * Math.sin(angleRad),
  };
}

/** Builds an SVG arc path along the upper semicircle from startAngle to endAngle (left → right). */
function semiArcPath(cx: number, cy: number, r: number, startRad: number, endRad: number) {
  const start = polarPoint(cx, cy, r, startRad);
  const end = polarPoint(cx, cy, r, endRad);
  const largeArc = Math.abs(startRad - endRad) > Math.PI ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function HemicycleChart({ tally, combineAlliance }: Props) {
  // Local bodies are thousands of separate polls — there is no statewide "majority".
  const hasMajority = tally.type === "assembly" || tally.type === "loksabha";
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [hovered, setHovered] = useState<string | null>(null);

  // Build normalized party/alliance segments (always merging IND into single Others bucket)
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
          labelEn: "Kutami (NDA)",
          labelTe: "కూటమి (NDA)",
          seats: nda,
          color: "#F5C400",
        },
        {
          key: "YSRCP",
          labelEn: "YSRCP",
          labelTe: "వైఎస్ఆర్సీపీ",
          seats: ysrcp,
          color: "#0B5ED7",
        },
        {
          key: "OTH",
          labelEn: "Others",
          labelTe: "ఇతరులు",
          seats: oth,
          color: "#334155",
        },
      ].filter((x) => x.seats > 0);
    }

    const merged = new Map<PartyCode, number>();
    for (const s of tally.standings) {
      const seats = s.won + s.leading;
      if (seats <= 0) continue;
      const key: PartyCode = s.party === "IND" ? "OTH" : s.party;
      merged.set(key, (merged.get(key) ?? 0) + seats);
    }

    return Array.from(merged.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([party, seats]) => ({
        key: party,
        labelEn: PARTIES[party].shortEn,
        labelTe: PARTIES[party].shortTe,
        seats,
        color: PARTIES[party].color,
      }));
  }, [tally, combineAlliance]);

  const cx = 150;
  const cy = 142;
  const radius = 104;
  const strokeWidth = 34;

  const { arcs, totalDeclared } = useMemo(() => {
    const declared = segments.reduce((acc, s) => acc + s.seats, 0);
    const denom = Math.max(tally.totalSeats, declared, 1);
    const gapRad = 0.012; // subtle crisp separator between party arcs

    let cursor = Math.PI; // start at left (180°)
    const built = segments.map((seg) => {
      const span = (seg.seats / denom) * Math.PI;
      const start = cursor;
      const end = Math.max(0, cursor - span);
      cursor = end;
      // Only inset tiny visual gap when segment is wide enough
      const inset = span > gapRad * 2.5 ? gapRad / 2 : 0;
      const d = semiArcPath(cx, cy, radius, start - inset, end + inset);
      const pct = declared > 0 ? Math.round((seg.seats / declared) * 1000) / 10 : 0;
      return { ...seg, d, pct };
    });

    return { arcs: built, totalDeclared: declared };
  }, [segments, tally.totalSeats]);

  const activeSeg = arcs.find((a) => a.key === hovered) ?? null;
  const topSegment = arcs[0];
  const trackPath = semiArcPath(cx, cy, radius, Math.PI, 0);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[320px]">
        <svg
          viewBox="0 0 300 156"
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={isTe ? tally.titleTe : tally.titleEn}
        >
          {/* Background pending-seats arch track */}
          <path
            d={trackPath}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="butt"
            className="text-slate-100 dark:text-slate-800/90"
          />

          {/* Smooth solid party donut arcs (no dots) */}
          {arcs.map((a) => {
            const isHovered = hovered === a.key;
            return (
              <path
                key={a.key}
                d={a.d}
                fill="none"
                stroke={a.color}
                strokeWidth={isHovered ? strokeWidth + 5 : strokeWidth}
                strokeLinecap="butt"
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHovered(a.key)}
                onMouseLeave={() => setHovered(null)}
              />
            );
          })}

          {/* Majority line at 50% — only meaningful for a legislature (Assembly / Lok Sabha) */}
          {hasMajority && (
            <line
              x1={cx}
              y1={cy - radius - strokeWidth / 2 - 4}
              x2={cx}
              y2={cy - radius + strokeWidth / 2 + 4}
              stroke="currentColor"
              strokeDasharray="3 3"
              className="text-slate-400 dark:text-slate-500"
              strokeWidth="1.5"
            />
          )}
        </svg>

        {/* Center Summary */}
        <div className="pointer-events-none absolute inset-x-0 bottom-1 flex flex-col items-center text-center">
          {activeSeg ? (
            <>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isTe ? activeSeg.labelTe : activeSeg.labelEn}
              </span>
              <span className="font-mono-num text-2xl font-black text-slate-900 dark:text-white">
                {formatNumber(activeSeg.seats)}
              </span>
              <span className="mt-0.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {activeSeg.pct}% {isTe ? "వాటా" : "share"}
              </span>
            </>
          ) : (
            <>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {hasMajority
                  ? `${isTe ? "మెజారిటీ మార్క్" : "Majority"} · ${formatNumber(tally.majorityMark)}`
                  : isTe
                    ? "ఫలితాలు వెల్లడి"
                    : "Results declared"}
              </span>
              <span className="font-mono-num text-2xl font-black text-slate-900 dark:text-white">
                {formatNumber(tally.declaredSeats || totalDeclared)}
                <span className="text-sm font-semibold text-slate-400">
                  /{formatNumber(tally.totalSeats)}
                </span>
              </span>
              {topSegment && (
                <span
                  className="mt-0.5 text-[11px] font-extrabold"
                  style={{ color: topSegment.key === "TDP" || topSegment.key === "NDA" ? "#b45309" : topSegment.color }}
                >
                  {isTe ? topSegment.labelTe : topSegment.labelEn} · {formatNumber(topSegment.seats)} ({topSegment.pct}%)
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Interactive legend pills */}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {arcs.map((seg) => (
          <div
            key={seg.key}
            onMouseEnter={() => setHovered(seg.key)}
            onMouseLeave={() => setHovered(null)}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
              hovered === seg.key
                ? "border-slate-400 bg-slate-100 dark:border-slate-500 dark:bg-slate-800"
                : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
            }`}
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
