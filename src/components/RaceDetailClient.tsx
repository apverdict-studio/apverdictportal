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
  ChevronRight,
  Building2,
} from "lucide-react";
import {
  ELECTION_TYPE_LABELS,
  formatNumber,
  PARTIES,
  STATUS_LABELS,
} from "@/lib/parties";
import type { ElectionRace, PartyCode, WardSummary } from "@/types/election";
import type { WardBody } from "@/lib/ward-results";
import { usePortal } from "@/components/PortalProvider";
import { ShareCardModal } from "@/components/ShareCardModal";
import { RaceCard } from "@/components/RaceCard";
import { PartyFlag } from "@/components/PartyFlag";
import { PartySymbol } from "@/components/PartySymbol";
import { SourceBadge } from "@/components/SourceBadge";

export function RaceDetailClient({
  race,
  relatedRaces,
  urbanBody = null,
  wardBody = null,
}: {
  race: ElectionRace;
  relatedRaces: ElectionRace[];
  urbanBody?: WardSummary | null;
  wardBody?: WardBody | null;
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
      {/* Breadcrumb Tree */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-ink-muted">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 hover:text-accent-text"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isTe ? "ఏపీ లైవ్" : "AP Live"}</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          <Link
            href={`/districts/${race.districtSlug}`}
            className="inline-flex items-center gap-1 hover:text-accent-text"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>{isTe ? `${race.districtTe} జిల్లా` : `${race.districtEn} District`}</span>
          </Link>
          {urbanBody && (
            <>
              <ChevronRight className="h-3.5 w-3.5 opacity-60" />
              <Link
                href={`/municipal/${urbanBody.slug}`}
                className="inline-flex items-center gap-1 font-bold text-accent-text hover:underline"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>
                  {isTe ? (urbanBody.nameTe || urbanBody.nameEn) : urbanBody.nameEn} ({urbanBody.wards}{" "}
                  {urbanBody.kind === "C" ? (isTe ? "డివిజన్లు" : "Divisions") : isTe ? "వార్డులు" : "Wards"})
                </span>
              </Link>
            </>
          )}
        </nav>
      </div>

      {/* Main Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        <div
          className="absolute inset-x-0 top-0 h-1.5"
          style={{ backgroundColor: leaderParty.color }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-surface-strong px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200">
              {isTe ? typeInfo.te : typeInfo.en} · {race.year}
            </span>
            {race.phase && (
              <span className="rounded-lg bg-surface-strong px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-200">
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

        <h1 className="mt-4 text-2xl font-black tracking-tight text-ink sm:text-4xl">
          {isTe ? race.titleTe : race.titleEn}
        </h1>
        <p className="mt-1 text-sm font-medium text-ink-muted">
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
              <div className="mt-1 text-2xl font-black text-ink">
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
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {isTe ? "మెజారిటీ" : "Margin"}
                </div>
                <div className="font-mono-num text-3xl font-black text-emerald-600 dark:text-emerald-400">
                  +{formatNumber(margin)}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {isTe ? "మొత్తం ఓట్లు" : "Votes"}
                </div>
                <div className="font-mono-num text-2xl font-black text-ink">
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
            className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-extrabold text-accent-fg transition hover:bg-accent-hover"
          >
            <Sparkles className="h-4 w-4" />
            <span>{isTe ? "తీర్పు AI తో విశ్లేషించండి" : "Analyze with Verdict AI"}</span>
          </button>
        </div>

        {/* Key Stats Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-line bg-surface-muted p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <Users className="h-3.5 w-3.5 text-accent" />
              <span>{isTe ? "మొత్తం ఓటర్లు" : "Total Voters"}</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-black text-ink">
              {race.totalVoters > 0 ? formatNumber(race.totalVoters) : "—"}
            </div>
          </div>
          <div className="rounded-xl border border-line bg-surface-muted p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>{isTe ? "పోలైన ఓట్లు" : "Votes Polled"}</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-black text-ink">
              {race.votesPolled > 0 ? formatNumber(race.votesPolled) : "—"}
            </div>
          </div>
          <div className="rounded-xl border border-line bg-surface-muted p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <TrendingUp className="h-3.5 w-3.5 text-blue-500" />
              <span>{isTe ? "పోలింగ్ శాతం" : "Turnout"}</span>
            </div>
            <div className="font-mono-num mt-1 text-lg font-black text-ink">
              {race.turnout > 0 ? `${race.turnout}%` : "—"}
            </div>
          </div>
          <div className="rounded-xl border border-line bg-surface-muted p-3.5">
            <div className="text-[11px] font-bold text-slate-500">
              {isTe ? "లెక్కించిన రౌండ్లు" : "Counting Rounds"}
            </div>
            <div className="font-mono-num mt-1 text-lg font-black text-ink">
              {race.roundsCounted ?? "—"}
              {race.totalRounds ? ` / ${race.totalRounds}` : ""}
            </div>
          </div>
        </div>
      </section>

      {/* Candidate Breakdown + Previous Comparison */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm lg:col-span-8">
          <h2 className="text-base font-extrabold text-ink">
            {isTe ? "అభ్యర్థుల వారీగా ఓట్ల వివరాలు" : "Candidate-Wise Breakdown"}
          </h2>
          <div className="mt-4 space-y-4">
            {sorted.map((cand, idx) => {
              const p = PARTIES[cand.party];
              return (
                <div
                  key={cand.id}
                  className="rounded-xl border border-line bg-surface-muted/70 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num flex h-6 w-6 items-center justify-center rounded-full bg-surface-strong text-xs font-black text-slate-700 dark:text-slate-200">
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
                        <div className="text-sm font-extrabold text-ink">
                          {isTe ? cand.nameTe : cand.nameEn}
                        </div>
                        <div className="text-xs font-semibold text-ink-muted">
                          {isTe ? p.nameTe : p.nameEn} ({isTe ? p.shortTe : p.shortEn})
                          {race.type === "panchayat" ? (isTe ? " మద్దతు" : " — backed") : ""}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono-num text-base font-black text-ink">
                        {formatNumber(cand.votes)}
                      </div>
                      <div className="font-mono-num text-xs font-bold text-slate-500">
                        {cand.voteShare}% {isTe ? "ఓట్లు" : "share"}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-strong/80">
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
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-accent-text">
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
                  <span className="font-bold text-ink">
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
                  <span className="font-mono-num font-bold text-ink">
                    +{formatNumber(race.previous.margin)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{isTe ? "పోలింగ్" : "Turnout"}</span>
                  <span className="font-mono-num font-bold text-ink">
                    {race.previous.turnout > 0 ? `${race.previous.turnout}%` : "—"}
                  </span>
                </div>
                <div className="mt-3 rounded-xl bg-surface-muted p-3 text-xs font-semibold text-slate-700 dark:text-slate-200">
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
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
              <h3 className="text-sm font-extrabold text-ink">
                {isTe ? "ప్రధాన విశేషాలు" : "Key Takeaways"}
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-muted">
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

      {/* Urban Body Hierarchy Tree & Ward / Division Breakdown */}
      {urbanBody && (() => {
        const isCorp = urbanBody.kind === "C";
        const unitTe = isCorp ? "డివిజన్లు" : "వార్డులు";
        const unitEn = isCorp ? "Divisions" : "Wards";
        const majority = Math.floor(urbanBody.wards / 2) + 1;
        const seats = urbanBody.won
          ? (Object.entries(urbanBody.won) as Array<[PartyCode, number]>)
              .filter(([, n]) => n > 0)
              .sort((a, b) => b[1] - a[1])
          : [];
        const declared = seats.reduce((a, [, n]) => a + n, 0);
        return (
          <section className="mt-8 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-text">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>
                    {isTe
                      ? `${race.districtTe} జిల్లా › ${urbanBody.nameTe || urbanBody.nameEn} (${urbanBody.wards} ${unitTe})`
                      : `${race.districtEn} District › ${urbanBody.nameEn} (${urbanBody.wards} ${unitEn})`}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-black text-ink">
                  {isTe
                    ? `${urbanBody.nameTe || urbanBody.nameEn} — ${urbanBody.wards} ${unitTe} ఫలితాలు`
                    : `${urbanBody.nameEn} — ${urbanBody.wards} ${unitEn} Breakdown`}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {isTe
                    ? `మొత్తం ${urbanBody.wards} ${unitTe} · మెజారిటీ: ${majority} · ప్రకటించినవి: ${declared}`
                    : `Total ${urbanBody.wards} ${unitEn} · Majority mark: ${majority} · Declared: ${declared}`}
                </p>
              </div>
              <Link
                href={`/municipal/${urbanBody.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-extrabold text-accent-fg shadow-xs transition hover:bg-accent-hover"
              >
                <span>
                  {wardBody
                    ? isTe
                      ? `అన్ని ${wardBody.wards.length} ${unitTe} విజేతలు చూడండి →`
                      : `View all ${wardBody.wards.length} ${unitEn} winners →`
                    : isTe
                      ? `${urbanBody.nameTe || urbanBody.nameEn} పూర్తి వార్డుల పేజీ →`
                      : `Open ${urbanBody.nameEn} Wards Page →`}
                </span>
              </Link>
            </div>

            {seats.length > 0 && (
              <div className="mt-4">
                <div className="flex h-3 overflow-hidden rounded-full bg-surface-strong">
                  {seats.map(([p, n]) => (
                    <div
                      key={p}
                      title={`${PARTIES[p].shortEn}: ${n}`}
                      style={{
                        width: `${(n / Math.max(1, urbanBody.wards)) * 100}%`,
                        backgroundColor: PARTIES[p].color,
                      }}
                    />
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {seats.map(([p, n]) => (
                    <span
                      key={p}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-muted px-3 py-1 text-xs font-bold text-ink"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: PARTIES[p].color }}
                      />
                      <span>{isTe ? PARTIES[p].shortTe : PARTIES[p].shortEn}</span>
                      <span className="font-mono-num font-black">{n}</span>
                      {n >= majority && p !== "OTH" && (
                        <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                          {isTe ? "మెజారిటీ" : "majority"}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {wardBody ? (
              <div className="mt-5 overflow-hidden rounded-2xl border border-line">
                <div className="flex items-center justify-between border-b border-line bg-surface-muted px-4 py-2.5 text-xs font-extrabold text-ink">
                  <span>
                    {isTe
                      ? `వార్డుల వారీ విజేతలు (మొదటి 10 / మొత్తం ${wardBody.wards.length})`
                      : `Ward-by-Ward Winners (Top 10 of ${wardBody.wards.length})`}
                  </span>
                  <Link href={`/municipal/${urbanBody.slug}`} className="text-link underline">
                    {isTe ? "అన్నీ చూడండి →" : "See all →"}
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-surface-strong text-[11px] font-bold uppercase text-ink-muted">
                      <tr>
                        <th className="px-3 py-2">{isTe ? "వార్డు" : "Ward"}</th>
                        <th className="px-3 py-2">{isTe ? "విజేత" : "Winner"}</th>
                        <th className="px-3 py-2">{isTe ? "పార్టీ" : "Party"}</th>
                        <th className="px-3 py-2 text-right">{isTe ? "ఓట్లు" : "Votes"}</th>
                        <th className="px-3 py-2 text-right">{isTe ? "మెజారిటీ" : "Margin"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {wardBody.wards.slice(0, 10).map((w) => {
                        const wp = PARTIES[w.party] ?? PARTIES.OTH;
                        return (
                          <tr key={w.no} className="hover:bg-surface-muted/60">
                            <td className="font-mono-num px-3 py-2 font-black text-ink">
                              {isTe ? `వార్డు ${w.no}` : `Ward ${w.no}`}
                            </td>
                            <td className="px-3 py-2 font-bold text-ink">{w.winner}</td>
                            <td className="px-3 py-2">
                              <span
                                className="rounded px-1.5 py-0.5 text-[10px] font-black"
                                style={{ backgroundColor: wp.badgeBg, color: wp.badgeText }}
                              >
                                {isTe ? wp.shortTe : wp.shortEn}
                              </span>
                            </td>
                            <td className="font-mono-num px-3 py-2 text-right text-ink">
                              {w.votes !== null ? formatNumber(w.votes) : "—"}
                            </td>
                            <td className="font-mono-num px-3 py-2 text-right font-bold text-ink">
                              {w.margin !== null ? `+${formatNumber(w.margin)}` : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-surface-muted/70 px-4 py-3 text-xs text-ink-muted">
                <span className="font-bold text-ink">
                  {isTe
                    ? `వార్డు 1 – ${urbanBody.wards} వ్యక్తిగత అభ్యర్థుల జాబితా:`
                    : `Individual Ward 1–${urbanBody.wards} winner names:`}
                </span>{" "}
                {isTe
                  ? `${urbanBody.nameTe || urbanBody.nameEn} లోని ప్రతి వార్డు విజేత పేరు మరియు ఓట్ల అధికారిక జాబితాను రాష్ట్ర ఎన్నికల సంఘం (APSEC) ఇంకా పబ్లిక్ డేటాగా విడుదల చేయలేదు. విడుదలైన వెంటనే ఇక్కడ ట్రీ రూపంలో కనిపిస్తాయి.`
                  : `APSEC has not yet published a machine-readable ward-by-ward candidate list for ${urbanBody.nameEn}. Party-wise totals across all ${urbanBody.wards} ${unitEn.toLowerCase()} are shown above, and individual ward winners will appear here automatically once published.`}
              </div>
            )}
          </section>
        );
      })()}

      {/* Related Races */}
      {relatedRaces.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-extrabold text-ink">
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
