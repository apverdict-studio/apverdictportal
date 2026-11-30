"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Share2, Sparkles, TrendingUp } from "lucide-react";
import {
  ELECTION_TYPE_LABELS,
  formatNumber,
  PARTIES,
  STATUS_LABELS,
} from "@/lib/parties";
import type { ElectionRace } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";
import { ShareCardModal } from "@/components/ShareCardModal";

export function RaceCard({ race }: { race: ElectionRace }) {
  const { lang, openAI } = usePortal();
  const isTe = lang === "te";
  const [shareOpen, setShareOpen] = useState(false);

  const sorted = [...race.candidates].sort((a, b) => b.votes - a.votes);
  const leader = sorted[0];
  const runnerUp = sorted[1];
  const margin = leader && runnerUp ? leader.votes - runnerUp.votes : leader?.votes ?? 0;
  const leaderParty = leader ? PARTIES[leader.party] : PARTIES.OTH;
  const statusInfo = STATUS_LABELS[race.status];
  const typeInfo = ELECTION_TYPE_LABELS[race.type];

  return (
    <>
      <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-[#0e1525] dark:hover:border-slate-700">
        {/* Top Party Color Strip */}
        <div
          className="absolute inset-x-0 top-0 h-1"
          style={{ backgroundColor: leaderParty.color }}
        />

        <div>
          {/* Badges row */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {isTe ? typeInfo.badgeTe : typeInfo.badgeEn} · {race.year}
              </span>
              {race.isSampleData && (
                <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  {isTe ? "లైవ్ ప్రివ్యూ" : "Live Preview"}
                </span>
              )}
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusInfo.pillClass}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${race.status === "leading" || race.status === "counting" ? "live-dot" : ""}`}
                style={{ backgroundColor: statusInfo.dotColor }}
              />
              {isTe ? statusInfo.te : statusInfo.en}
            </span>
          </div>

          {/* Title & Subtitle */}
          <Link href={`/result/${race.slug}`} className="block">
            <h3 className="text-lg font-extrabold tracking-tight text-slate-900 transition group-hover:text-amber-600 dark:text-white dark:group-hover:text-amber-400">
              {isTe ? race.titleTe : race.titleEn}
            </h3>
            <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {isTe ? race.subtitleTe : race.subtitleEn}
            </p>
          </Link>

          {/* Leader Banner */}
          {leader && (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800/80 dark:bg-slate-900/60">
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: leaderParty.color }}
                  />
                  <span className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                    {isTe ? leader.nameTe : leader.nameEn}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {isTe ? leaderParty.nameTe : leaderParty.nameEn}
                </span>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-mono-num text-sm font-black text-emerald-600 dark:text-emerald-400">
                  +{formatNumber(margin)}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isTe ? "మెజారిటీ" : "Margin"}
                </div>
              </div>
            </div>
          )}

          {/* Candidate Vote Bars */}
          <div className="mt-3.5 space-y-2.5">
            {sorted.slice(0, 3).map((cand) => {
              const p = PARTIES[cand.party];
              return (
                <div key={cand.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                      {isTe ? cand.nameTe : cand.nameEn}{" "}
                      <span
                        className="ml-1 rounded px-1 py-0.5 text-[10px] font-extrabold"
                        style={{ backgroundColor: p.softBg, color: p.color }}
                      >
                        {isTe ? p.shortTe : p.shortEn}
                      </span>
                    </span>
                    <span className="font-mono-num shrink-0 pl-2 font-bold text-slate-800 dark:text-slate-100">
                      {formatNumber(cand.votes)}{" "}
                      <span className="text-[11px] font-medium text-slate-400">
                        ({cand.voteShare}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(4, cand.voteShare))}%`,
                        backgroundColor: p.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Meta + Quick Actions */}
        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800/80">
          <div className="mb-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
              {isTe ? "పోలింగ్:" : "Turnout:"}{" "}
              <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                {race.turnout}%
              </strong>
            </span>
            {race.previous && (
              <span>
                {race.previous.year}:{" "}
                <strong style={{ color: PARTIES[race.previous.party].color }}>
                  {isTe
                    ? PARTIES[race.previous.party].shortTe
                    : PARTIES[race.previous.party].shortEn}
                </strong>{" "}
                (+{formatNumber(race.previous.margin)})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={`/result/${race.slug}`}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
            >
              <span>{isTe ? "పూర్తి వివరాలు" : "Full Scorecard"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() =>
                openAI(
                  isTe
                    ? `${race.titleTe} ఫలితం మరియు గత ఎన్నికలతో పోలిక వివరించండి`
                    : `Analyze ${race.titleEn} result and compare with previous election`
                )
              }
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300"
              title="Ask Verdict AI"
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              title="Share WhatsApp Card"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </article>

      {shareOpen && (
        <ShareCardModal race={race} onClose={() => setShareOpen(false)} />
      )}
    </>
  );
}
