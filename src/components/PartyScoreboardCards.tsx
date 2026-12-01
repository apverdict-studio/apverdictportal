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
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {topRows.map((row, idx) => {
        const total = row.won + row.leading;
        const sharePct = Math.round((total / denom) * 1000) / 10;
        const barPct = Math.min(100, Math.max(4, (total / Math.max(totalSeats || denom, 1)) * 100));
        const isLeader = idx === 0 && total > 0;
        const showSymbol = !combineAlliance && activeTab !== "panchayat";

        return (
          <div
            key={row.key}
            className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-[#0e1525]"
          >
            {/* Top vibrant party-colored broadcast bar */}
            <div className="h-2 w-full" style={{ backgroundColor: row.color }} />

            <div className="p-4">
              {/* Party Flag + Optional Official Ballot Symbol */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="rounded-xl bg-slate-50 p-1.5 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:ring-slate-700/80">
                    <PartyFlag party={row.party} size="xl" className="rounded-[5px] shadow-xs" />
                  </div>
                  {showSymbol && (
                    <PartySymbol party={row.party} size="md" className="shadow-xs" />
                  )}
                </div>

                {isLeader && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider"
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
              <div className="mt-3">
                <div className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
                  {isTe ? row.shortTe : row.shortEn}
                </div>
                <div className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {isTe ? row.labelTe : row.labelEn}
                </div>
              </div>

              {/* Giant Broadcast Seat Count + Share % */}
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <div className="font-mono-num text-3xl font-black leading-none tracking-tight text-slate-950 dark:text-white">
                  {formatNumber(total)}
                </div>
                <div className="text-right">
                  <span className="font-mono-num rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {sharePct}%
                  </span>
                  {row.leading > 0 && (
                    <div className="mt-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                      +{formatNumber(row.leading)} {isTe ? "ఆధిక్యం" : "lead"}
                    </div>
                  )}
                </div>
              </div>

              {/* Share Progress Bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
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
