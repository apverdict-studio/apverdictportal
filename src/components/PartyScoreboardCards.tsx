"use client";

/**
 * Broadcast-grade visual Party Scoreboard Cards (inspired by Telugu TV newsrooms,
 * engineered for clarity, neutral parity, and instant mobile readability).
 * Shows each party's prominent flag (+ official ballot symbol for party-symbol polls),
 * bold tabular seat count, share percentage, and party-colored progress strip.
 */
import { PartyFlag } from "@/components/PartyFlag";
import { PartySymbol } from "@/components/PartySymbol";
import { formatNumber } from "@/lib/parties";
import type { ElectionType, PartyCode } from "@/types/election";

export interface ScoreboardStandingRow {
  key: string;
  party: PartyCode;
  shortEn: string;
  shortTe: string;
  labelEn: string;
  labelTe: string;
  color: string;
  won: number;
  leading: number;
  voteShare: number;
  swing: number;
}

interface Props {
  rows: ScoreboardStandingRow[];
  totalSeats: number;
  declaredSeats: number;
  activeTab: ElectionType;
  combineAlliance: boolean;
  isTe: boolean;
}

export function PartyScoreboardCards({
  rows,
  totalSeats,
  declaredSeats,
  activeTab,
  combineAlliance,
  isTe,
}: Props) {
  if (!rows.length) return null;

  const topRows = rows.filter((r) => r.won + r.leading > 0).slice(0, 5);
  if (!topRows.length) return null;

  const denom = Math.max(declaredSeats || totalSeats, 1);

  return (
    <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">
      {topRows.map((row, idx) => {
        const total = row.won + row.leading;
        const sharePct = Math.round((total / denom) * 1000) / 10;
        const barPct = Math.min(100, Math.max(4, (total / Math.max(totalSeats || denom, 1)) * 100));
        const isLeader = idx === 0 && total > 0;
        const showSymbol = !combineAlliance;

        return (
          <div
            key={row.key}
            className="group relative overflow-hidden rounded-2xl border border-line/90 bg-surface shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            {/* Top vibrant party-colored broadcast bar */}
            <div className="h-2 w-full" style={{ backgroundColor: row.color }} />

            <div className="p-3 sm:p-4">
              {/* Party Flag + Election Symbol (never squashed on 320px-430px mobile) */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <div className="shrink-0 rounded-lg bg-surface-muted p-1 ring-1 ring-line/80 sm:rounded-xl">
                    <PartyFlag party={row.party} size="lg" className="rounded-[4px] shadow-xs sm:h-10 sm:w-16" />
                  </div>
                  {showSymbol && (
                    <PartySymbol party={row.party} size="md" className="shrink-0 rounded-lg p-0.5 shadow-xs sm:h-10 sm:w-10 sm:rounded-xl sm:p-1" />
                  )}
                </div>

                {isLeader && (
                  <span
                    className="shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider"
                    style={{
                      backgroundColor: `${row.color}22`,
                      color: row.party === "TDP" ? "#854d0e" : row.color,
                    }}
                  >
                    {isTe ? "ఆధిక్యం" : "Leading"}
                  </span>
                )}
              </div>

              {/* Party Name */}
              <div className="mt-2.5 sm:mt-3">
                <div className="text-sm font-black tracking-tight text-ink">
                  {isTe ? row.shortTe : row.shortEn}
                </div>
                <div className="truncate text-[11px] font-medium text-ink-muted">
                  {isTe ? row.labelTe : row.labelEn}
                </div>
              </div>

              {/* Broadcast Seat Count + Share % */}
              <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-1 sm:mt-3 sm:gap-2">
                <div className="font-mono-num text-2xl font-black leading-none tracking-tight text-ink sm:text-3xl">
                  {formatNumber(total)}
                </div>
                <div className="text-right">
                  <span className="font-mono-num rounded-md bg-surface-strong px-1.5 py-0.5 text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                    {sharePct}%
                  </span>
                  {row.leading > 0 && (
                    <div className="mt-0.5 text-[10px] font-bold text-accent-text">
                      +{formatNumber(row.leading)} {isTe ? "ఆధిక్యం" : "lead"}
                    </div>
                  )}
                </div>
              </div>

              {/* Share Progress Bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-strong">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${barPct}%`, backgroundColor: row.color }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
