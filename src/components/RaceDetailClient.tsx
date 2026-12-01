"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
  CheckCircle2,
  History,
  MapPin,
} from "lucide-react";
import {
  ELECTION_TYPE_LABELS,
  formatNumber,
  PARTIES,
  STATUS_LABELS,
} from "@/lib/parties";
import type { ElectionRace } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";
import { ShareCardModal } from "@/components/ShareCardModal";
import { RaceCard } from "@/components/RaceCard";
import { PartyFlag } from "@/components/PartyFlag";
import { PartySymbol } from "@/components/PartySymbol";
import { SourceBadge } from "@/components/SourceBadge";

export function RaceDetailClient({
  race,
  relatedRaces,
}: {
  race: ElectionRace;
  relatedRaces: ElectionRace[];
}) {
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
  const highlights = isTe ? race.highlightsTe : race.highlightsEn;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Breadcrumb */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 hover:text-amber-600 dark:hover:text-amber-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isTe ? "అన్ని ఫలితాలకు వెనక్కి" : "Back to Live Results"}</span>
        </Link>
        <Link
          href={`/districts/${race.districtSlug}`}
          className="inline-flex items-center gap-1 hover:text-amber-600 dark:hover:text-amber-400"
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>{isTe ? `${race.districtTe} జిల్లా` : `${race.districtEn} District`}</span>
        </Link>
      </div>

      {/* Main Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0e1525] sm:p-8">
        <div
          className="absolute inset-x-0 top-0 h-1.5"
          style={{ backgroundColor: leaderParty.color }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {isTe ? typeInfo.te : typeInfo.en} · {race.year}
            </span>
            {race.phase && (
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {isTe ? `${race.phase}వ దశ` : `Phase ${race.phase}`}
              </span>
            )}
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusInfo.pillClass}`}
          >
            <span
              className={`h-2 w-2 rounded-full ${race.status === "leading" || race.status === "counting" ? "live-dot" : ""}`}
              style={{ backgroundColor: statusInfo.dotColor }}
            />
            {isTe ? statusInfo.te : statusInfo.en}
          </span>
        </div>

        {race.isSampleData && (
          <div
            role="alert"
            className="mt-4 rounded-xl border-2 border-rose-600 bg-rose-50 px-4 py-2.5 text-sm font-extrabold text-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            {isTe
              ? "నమూనా (డెమో) రికార్డు — ఇవి నిజమైన ఎన్నికల ఫలితాలు కావు. షేర్ చేయవద్దు."
              : "SAMPLE / DEMO RECORD — these are not real election results. Do not share."}
          </div>
        )}

        <h1 className="mt-4 text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-4xl">
          {isTe ? race.titleTe : race.titleEn}
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">
          {isTe ? race.subtitleTe : race.subtitleEn}
        </p>
        <div className="mt-2">
          <SourceBadge race={race} isTe={isTe} size="md" />
        </div>

        {/* Winner + Margin Banner */}
        {leader && (
          <div
            className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border-2 p-5 sm:flex-row sm:items-center"
            style={{
              borderColor: `${leaderParty.color}66`,
              backgroundColor: leaderParty.softBg,
            }}
          >
            <div>
              <div
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: leaderParty.color }}
              >
                {race.status === "unopposed"
                  ? isTe
                    ? "ఏకగ్రీవ విజేత"
                    : "Elected Unopposed"
                  : race.status === "declared"
                  ? isTe
                    ? "విజేత"
                    : "Declared Winner"
                  : isTe
                    ? "ప్రస్తుత ఆధిక్యం"
                    : "Currently Leading"}{" "}
                · {isTe ? leaderParty.nameTe : leaderParty.nameEn}
                {race.type === "panchayat" ? (isTe ? " మద్దతు" : "-backed") : ""}
              </div>
              <div className="mt-1 text-2xl font-black text-slate-950 dark:text-white">
                {isTe ? leader.nameTe : leader.nameEn}
              </div>
              {leader.noteEn && (
                <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isTe ? leader.noteTe ?? leader.noteEn : leader.noteEn}
                </p>
              )}
            </div>

            <div className="flex gap-5 sm:text-right">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isTe ? "మెజారిటీ" : "Margin"}
                </div>
                <div className="font-mono-num text-3xl font-black text-emerald-600 dark:text-emerald-400">
                  +{formatNumber(margin)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {isTe ? "మొత్తం ఓట్లు" : "Votes"}
                </div>
                <div className="font-mono-num text-2xl font-black text-slate-900 dark:text-white">
                  {formatNumber(leader.votes)}
                </div>
                <div className="font-mono-num text-xs font-bold text-slate-500">
                  {leader.voteShare}%
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-500"
          >
            <Share2 className="h-4 w-4" />
            <span>
              {isTe ? "WhatsApp HD కార్డ్ షేర్ చేయండి" : "Download / Share WhatsApp Card"}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              openAI(
                isTe
                  ? `${race.titleTe} (${race.year}) పూర్తి విశ్లేషణ & గత ఎన్నికలతో పోలిక చెప్పండి`
                  : `Give me a complete analysis of ${race.titleEn} (${race.year}) including swing vs previous election`
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950"
          >
            <Sparkles className="h-4 w-4" />
            <span>{isTe ? "తీర్పు AI తో విశ్లేషించండి" : "Analyze with Verdict AI"}</span>
          </button>
        </div>

        {/* Key Stats Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <Users className="h-3.5 w-3.5 text-amber-500" />
              <span>{isTe ? "మొత్తం ఓటర్లు" : "Total Voters"}</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-black text-slate-900 dark:text-white">
              {race.totalVoters > 0 ? formatNumber(race.totalVoters) : "—"}
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>{isTe ? "పోలైన ఓట్లు" : "Votes Polled"}</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-black text-slate-900 dark:text-white">
              {race.votesPolled > 0 ? formatNumber(race.votesPolled) : "—"}
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <TrendingUp className="h-3.5 w-3.5 text-blue-500" />
              <span>{isTe ? "పోలింగ్ శాతం" : "Turnout"}</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-black text-slate-900 dark:text-white">
              {race.turnout > 0 ? `${race.turnout}%` : "—"}
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="text-[11px] font-bold text-slate-500">
              {isTe ? "లెక్కించిన రౌండ్లు" : "Counting Rounds"}
            </div>
            <div className="font-mono-num mt-1 text-lg font-black text-slate-900 dark:text-white">
              {race.roundsCounted ?? "—"}
              {race.totalRounds ? ` / ${race.totalRounds}` : ""}
            </div>
          </div>
        </div>
      </section>

      {/* Candidate Breakdown + Previous Comparison */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0e1525] lg:col-span-8">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {isTe ? "అభ్యర్థుల వారీగా ఓట్ల వివరాలు" : "Candidate-Wise Breakdown"}
          </h2>
          <div className="mt-4 space-y-4">
            {sorted.map((cand, idx) => {
              const p = PARTIES[cand.party];
              return (
                <div
                  key={cand.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800/80 dark:bg-slate-900/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-xs font-black text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {idx + 1}
                      </span>
                      {race.type === "panchayat" ? (
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full"
                          style={{ backgroundColor: p.color }}
                          aria-hidden="true"
                        />
                      ) : (
                        <>
                          <PartyFlag party={cand.party} size="md" />
                          <PartySymbol party={cand.party} size="md" />
                        </>
                      )}
                      <div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {isTe ? cand.nameTe : cand.nameEn}
                        </div>
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {isTe ? p.nameTe : p.nameEn} ({isTe ? p.shortTe : p.shortEn})
                          {race.type === "panchayat" ? (isTe ? " మద్దతు" : " — backed") : ""}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num text-base font-black text-slate-900 dark:text-white">
                        {formatNumber(cand.votes)}
                      </div>
                      <div className="font-mono-num text-xs font-bold text-slate-500">
                        {cand.voteShare}% {isTe ? "ఓట్లు" : "share"}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(3, cand.voteShare))}%`,
                        backgroundColor: p.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Previous Election + Key Highlights */}
        <div className="space-y-6 lg:col-span-4">
          {race.previous && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0e1525]">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                <History className="h-4 w-4" />
                <span>
                  {isTe
                    ? `గత ఎన్నికల పోలిక (${race.previous.year})`
                    : `Previous Election (${race.previous.year})`}
                </span>
              </div>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">{isTe ? "విజేత" : "Winner"}</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {isTe ? race.previous.winnerNameTe : race.previous.winnerNameEn}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isTe ? "పార్టీ" : "Party"}</span>
                  <span
                    className="font-extrabold"
                    style={{ color: PARTIES[race.previous.party].color }}
                  >
                    {isTe
                      ? PARTIES[race.previous.party].shortTe
                      : PARTIES[race.previous.party].shortEn}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isTe ? "మెజారిటీ" : "Margin"}</span>
                  <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                    +{formatNumber(race.previous.margin)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isTe ? "పోలింగ్" : "Turnout"}</span>
                  <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                    {race.previous.turnout > 0 ? `${race.previous.turnout}%` : "—"}
                  </span>
                </div>
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {leader && leader.party === race.previous.party
                    ? isTe
                      ? `${PARTIES[leader.party].shortTe} తన స్థానాన్ని నిలబెట్టుకుంది.`
                      : `${PARTIES[leader.party].shortEn} retained this seat from ${race.previous.year}.`
                    : leader
                      ? isTe
                        ? `${PARTIES[race.previous.party].shortTe} నుండి ${PARTIES[leader.party].shortTe} ఈ స్థానాన్ని కైవసం చేసుకుంది!`
                        : `Seat flipped from ${race.previous.party} to ${leader.party}!`
                      : null}
                </div>
              </div>
            </div>
          )}

          {highlights && highlights.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0e1525]">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isTe ? "ప్రధాన విశేషాలు" : "Key Takeaways"}
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Related Races */}
      {relatedRaces.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-extrabold text-slate-900 dark:text-white">
            {isTe ? "సమీప & సంబంధిత ఫలితాలు" : "Related Races"}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedRaces.map((r) => (
              <RaceCard key={r.slug} race={r} />
            ))}
          </div>
        </section>
      )}

      {shareOpen && (
        <ShareCardModal race={race} onClose={() => setShareOpen(false)} />
      )}
    </div>
  );
}
