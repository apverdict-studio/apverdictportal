"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Sparkles,
  MapPin,
  ArrowRight,
  Database,
  CheckCircle2,
  SlidersHorizontal,
  TrendingUp,
} from "lucide-react";
import {
  ELECTION_TYPE_LABELS,
  formatNumber,
  PARTIES,
} from "@/lib/parties";
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  StatewideTally,
} from "@/types/election";
import { usePortal } from "@/components/PortalProvider";
import { BreakingTicker } from "@/components/BreakingTicker";
import { HemicycleChart } from "@/components/HemicycleChart";
import { RaceCard } from "@/components/RaceCard";

interface Props {
  races: ElectionRace[];
  tallies: Record<ElectionType, StatewideTally>;
  districts: DistrictInfo[];
  bulletins: Array<{
    id: string;
    textEn: string;
    textTe: string;
    raceSlug?: string;
  }>;
  dbMode: "supabase" | "local-json";
}

const ELECTION_TABS: ElectionType[] = [
  "panchayat",
  "municipal",
  "mptc_zptc",
  "assembly",
  "loksabha",
];

const QUICK_SEARCH_CHIPS = [
  { en: "Undavalli", te: "ఉండవల్లి", q: "Undavalli" },
  { en: "Mangalagiri", te: "మంగళగిరి", q: "Mangalagiri" },
  { en: "Pithapuram", te: "పిఠాపురం", q: "Pithapuram" },
  { en: "Vizag Mayor", te: "విశాఖ మేయర్", q: "Visakhapatnam" },
  { en: "Kuppam", te: "కుప్పం", q: "Kuppam" },
  { en: "Pulivendula", te: "పులివెందుల", q: "Pulivendula" },
  { en: "Renigunta", te: "రేణిగుంట", q: "Renigunta" },
];

export function HomeClient({
  races,
  tallies,
  districts,
  bulletins,
  dbMode,
}: Props) {
  const { lang, openAI } = usePortal();
  const isTe = lang === "te";

  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<ElectionType>("panchayat");
  const [districtFilter, setDistrictFilter] = useState<string>("all");
  const [combineAlliance, setCombineAlliance] = useState(false);

  // Instant 1-box search across all races (villages, wards, mandals, districts, constituencies, candidates)
  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return races
      .filter((r) => {
        const hay = [
          r.titleEn,
          r.titleTe,
          r.subtitleEn,
          r.subtitleTe,
          r.districtEn,
          r.districtTe,
          r.mandalEn,
          r.mandalTe,
          r.villageEn,
          r.villageTe,
          ...r.candidates.flatMap((c) => [c.nameEn, c.nameTe, c.party]),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [query, races]);

  const activeTally = tallies[activeTab];

  const filteredRaces = useMemo(() => {
    return races.filter((r) => {
      if (r.type !== activeTab) return false;
      if (districtFilter !== "all" && r.districtSlug !== districtFilter) {
        return false;
      }
      return true;
    });
  }, [races, activeTab, districtFilter]);

  const standingsDisplay = useMemo(() => {
    if (!combineAlliance) {
      return activeTally.standings.map((s) => ({
        key: s.party,
        labelEn: PARTIES[s.party].nameEn,
        labelTe: PARTIES[s.party].nameTe,
        shortEn: PARTIES[s.party].shortEn,
        shortTe: PARTIES[s.party].shortTe,
        color: PARTIES[s.party].color,
        won: s.won,
        leading: s.leading,
        voteShare: s.voteShare,
        swing: s.won + s.leading - s.prevSeats,
      }));
    }

    const groups = {
      NDA: {
        key: "NDA",
        labelEn: "NDA Alliance (TDP + JSP + BJP)",
        labelTe: "ఎన్డీఏ కూటమి (టీడీపీ + జనసేన + బీజేపీ)",
        shortEn: "NDA",
        shortTe: "ఎన్డీఏ",
        color: "#EAB308",
        won: 0,
        leading: 0,
        voteShare: 0,
        prevSeats: 0,
      },
      YSRCP: {
        key: "YSRCP",
        labelEn: "YSR Congress Party",
        labelTe: "వైఎస్ఆర్ కాంగ్రెస్ పార్టీ",
        shortEn: "YSRCP",
        shortTe: "వైఎస్ఆర్సీపీ",
        color: "#2563EB",
        won: 0,
        leading: 0,
        voteShare: 0,
        prevSeats: 0,
      },
      OTH: {
        key: "OTH",
        labelEn: "Others & Independents",
        labelTe: "ఇతరులు & స్వతంత్రులు",
        shortEn: "OTH",
        shortTe: "ఇతరులు",
        color: "#10B981",
        won: 0,
        leading: 0,
        voteShare: 0,
        prevSeats: 0,
      },
    };

    for (const s of activeTally.standings) {
      const alliance = PARTIES[s.party].alliance;
      const bucket =
        alliance === "NDA"
          ? groups.NDA
          : alliance === "YSRCP"
            ? groups.YSRCP
            : groups.OTH;
      bucket.won += s.won;
      bucket.leading += s.leading;
      bucket.voteShare = Number((bucket.voteShare + s.voteShare).toFixed(1));
      bucket.prevSeats += s.prevSeats;
    }

    return Object.values(groups)
      .filter((g) => g.won + g.leading > 0)
      .map((g) => ({
        ...g,
        swing: g.won + g.leading - g.prevSeats,
      }));
  }, [activeTally, combineAlliance]);

  return (
    <div>
      <BreakingTicker bulletins={bulletins} />

      {/* HERO + INSTANT 1-BOX VILLAGE SEARCH */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-amber-50/70 via-white to-slate-50/70 py-10 dark:border-slate-800/80 dark:from-[#0f172a] dark:via-[#090e1a] dark:to-[#070b14] sm:py-14">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[38rem] -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl dark:bg-amber-500/10" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-white/80 px-3.5 py-1 text-xs font-bold text-slate-800 shadow-xs backdrop-blur-sm dark:bg-slate-900/80 dark:text-slate-200">
            <span className="live-dot h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              {isTe
                ? "పంచాయతీ నుండి పార్లమెంట్ వరకు · 100% స్వతంత్ర పోర్టల్"
                : "Panchayat to Parliament · 100% Independent AP Portal"}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-950 dark:text-white sm:text-5xl">
            {isTe ? (
              <>
                <span className="font-telugu">ప్రజల తీర్పు — </span>
                <span className="bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent dark:from-amber-400 dark:to-orange-400">
                  మీ ఊరి ఫలితం
                </span>
              </>
            ) : (
              <>
                Andhra Pradesh{" "}
                <span className="bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent dark:from-amber-400 dark:to-orange-400">
                  Election Verdict
                </span>
              </>
            )}
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm font-medium text-slate-600 dark:text-slate-300 sm:text-base">
            {isTe
              ? "మీ గ్రామం, సర్పంచ్, వార్డు, మున్సిపాలిటీ లేదా అసెంబ్లీ నియోజకవర్గం ఫలితాన్ని సెకన్లలో చూడండి — ఓట్లు, మెజారిటీ, గత ఎన్నికల పోలిక & AI విశ్లేషణ."
              : "Find your village Sarpanch, Municipal Mayor, ZPTC, MLA, or MP result in seconds — live margins, turnout, 2019–2024 comparisons & instant WhatsApp cards."}
          </p>

          {/* 1-Box Instant Search Bar */}
          <div className="relative mx-auto mt-7 max-w-2xl text-left">
            <div className="flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-4 py-2.5 shadow-lg shadow-slate-900/5 transition focus-within:border-amber-500 focus-within:ring-4 focus-within:ring-amber-500/15 dark:border-slate-700 dark:bg-[#0e1525] dark:shadow-black/30">
              <Search className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isTe
                    ? "మీ ఊరు, మండలం, జిల్లా లేదా అభ్యర్థి పేరు టైప్ చేయండి (ఉదా: ఉండవల్లి, మంగళగిరి)..."
                    : "Search village, Sarpanch, mandal, Mayor, or constituency (e.g. Undavalli, Mangalagiri)..."
                }
                className="w-full bg-transparent py-1 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 dark:text-white sm:text-base"
                aria-label="Search village or constituency"
              />
              <button
                type="button"
                onClick={() => openAI(query.trim() || undefined)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {isTe ? "AI అడగండి" : "Ask AI"}
                </span>
              </button>
            </div>

            {/* Instant Search Dropdown */}
            {query.trim().length > 0 && (
              <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0e1525]">
                {searchMatches.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {searchMatches.map((r) => {
                      const sorted = [...r.candidates].sort((a, b) => b.votes - a.votes);
                      const leader = sorted[0];
                      const runner = sorted[1];
                      const margin = leader && runner ? leader.votes - runner.votes : 0;
                      const p = leader ? PARTIES[leader.party] : PARTIES.OTH;
                      return (
                        <Link
                          key={r.slug}
                          href={`/result/${r.slug}`}
                          onClick={() => setQuery("")}
                          className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: p.color }}
                              />
                              <span className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                                {isTe ? r.titleTe : r.titleEn}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {r.year}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                              {leader
                                ? `${isTe ? leader.nameTe : leader.nameEn} (${isTe ? p.shortTe : p.shortEn}) · ${isTe ? r.subtitleTe : r.subtitleEn}`
                                : isTe
                                  ? r.subtitleTe
                                  : r.subtitleEn}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="font-mono-num text-xs font-black text-emerald-600 dark:text-emerald-400">
                              +{formatNumber(margin)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {r.turnout}%
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-between px-4 py-4 text-xs text-slate-500">
                    <span>
                      {isTe
                        ? `"${query}" కోసం డైరెక్ట్ మ్యాచ్ లేదు — AI విశ్లేషకుడిని అడగండి.`
                        : `No exact local match for "${query}" — try asking Verdict AI.`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const prompt = query;
                        setQuery("");
                        openAI(prompt);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1.5 font-bold text-slate-950"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{isTe ? "AI లో వెతకండి" : "Ask Verdict AI"}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Quick-jump chips */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400">
                {isTe ? "త్వరిత శోధన:" : "Trending:"}
              </span>
              {QUICK_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip.q}
                  type="button"
                  onClick={() => setQuery(chip.q)}
                  className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-amber-400 hover:text-amber-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-amber-500/60"
                >
                  {isTe ? chip.te : chip.en}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Election Tier Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-[#0e1525]">
            {ELECTION_TABS.map((tab) => {
              const active = activeTab === tab;
              const label = ELECTION_TYPE_LABELS[tab];
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setDistrictFilter("all");
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "bg-slate-900 text-white shadow-xs dark:bg-amber-500 dark:text-slate-950"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {isTe ? label.te : label.en}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <Database className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              {dbMode === "supabase"
                ? "Supabase PostgreSQL · Live"
                : isTe
                  ? "ఫ్రీ లోకల్ DB · Supabase రెడీ"
                  : "Free Local DB · Supabase Ready"}
            </span>
          </div>
        </div>

        {/* STATEWIDE SCOREBOARD + HEMICYCLE */}
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: Hemicycle Visualization */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0e1525] lg:col-span-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    {activeTally.isLivePreview ? (
                      <>
                        <span className="live-dot h-2 w-2 rounded-full bg-rose-500" />
                        {isTe ? "2026 లైవ్ ప్రివ్యూ" : "2026 Live Preview"}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        {isTe ? "అధికారిక ఈసీఐ డేటా" : "Certified ECI Archive"}
                      </>
                    )}
                  </span>
                  <h2 className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                    {isTe ? activeTally.titleTe : activeTally.titleEn}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {isTe ? activeTally.subtitleTe : activeTally.subtitleEn}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <HemicycleChart
                  tally={activeTally}
                  combineAlliance={combineAlliance}
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
              <span className="font-semibold text-slate-500 dark:text-slate-400">
                {isTe ? "రాష్ట్ర పోలింగ్ శాతం:" : "Statewide Turnout:"}{" "}
                <strong className="font-mono-num text-slate-900 dark:text-white">
                  {activeTally.turnoutPct}%
                </strong>
              </span>
              <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={combineAlliance}
                  onChange={(e) => setCombineAlliance(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                <span>{isTe ? "ఎన్డీఏ కూటమి కలిపి" : "Group NDA Alliance"}</span>
              </label>
            </div>
          </div>

          {/* Right: Party Standings Table */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0e1525] lg:col-span-7">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {isTe ? "పార్టీల వారీగా ఫలితాలు & ఓటు శాతం" : "Party-Wise Standings & Vote Share"}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    openAI(
                      isTe
                        ? `${activeTally.titleTe} విశ్లేషణ చూపించు`
                        : `Summarize ${activeTally.titleEn}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isTe ? "AI విశ్లేషణ" : "AI Summary"}</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800">
                      <th className="pb-2.5">{isTe ? "పార్టీ" : "Party"}</th>
                      <th className="pb-2.5 text-right">{isTe ? "గెలుపు" : "Won"}</th>
                      <th className="pb-2.5 text-right">{isTe ? "ఆధిక్యం" : "Lead"}</th>
                      <th className="pb-2.5 text-right">{isTe ? "మొత్తం" : "Total"}</th>
                      <th className="pb-2.5 text-right">{isTe ? "ఓటు %" : "Vote %"}</th>
                      <th className="pb-2.5 text-right">{isTe ? "మార్పు" : "Swing"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {standingsDisplay.map((row) => {
                      const total = row.won + row.leading;
                      const barPct = Math.min(
                        100,
                        (total / Math.max(activeTally.totalSeats, 1)) * 100
                      );
                      return (
                        <tr key={row.key} className="group">
                          <td className="py-3 pr-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="h-3 w-3 shrink-0 rounded-full"
                                style={{ backgroundColor: row.color }}
                              />
                              <div>
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {isTe ? row.shortTe : row.shortEn}
                                </div>
                                <div className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                                  {isTe ? row.labelTe : row.labelEn}
                                </div>
                              </div>
                            </div>
                            <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:w-44">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(3, barPct)}%`,
                                  backgroundColor: row.color,
                                }}
                              />
                            </div>
                          </td>
                          <td className="font-mono-num py-3 text-right font-semibold text-slate-700 dark:text-slate-300">
                            {formatNumber(row.won)}
                          </td>
                          <td className="font-mono-num py-3 text-right font-semibold text-amber-600 dark:text-amber-400">
                            {row.leading > 0 ? `+${formatNumber(row.leading)}` : "—"}
                          </td>
                          <td className="font-mono-num py-3 text-right text-base font-black text-slate-900 dark:text-white">
                            {formatNumber(total)}
                          </td>
                          <td className="font-mono-num py-3 text-right font-semibold text-slate-600 dark:text-slate-300">
                            {row.voteShare}%
                          </td>
                          <td className="font-mono-num py-3 text-right text-xs font-bold">
                            <span
                              className={
                                row.swing >= 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              }
                            >
                              {row.swing >= 0
                                ? `+${formatNumber(row.swing)}`
                                : formatNumber(row.swing)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-900/80">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <TrendingUp className="h-4 w-4 text-amber-500" />
                <span>
                  {isTe
                    ? "మీ గ్రామ ఫలితం లేదా లైవ్ ఓట్లు అప్‌డేట్ చేయాలా?"
                    : "Want to publish live village or ward counts yourself?"}
                </span>
              </div>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 font-bold text-amber-700 hover:underline dark:text-amber-400"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{isTe ? "కౌంటింగ్ రూమ్ ఓపెన్ చేయండి" : "Open Counting Room"}</span>
              </Link>
            </div>
          </div>
        </section>

        {/* FILTERED RACE CARDS SECTION */}
        <section className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                {isTe
                  ? `${ELECTION_TYPE_LABELS[activeTab].te} — తాజా ఫలితాలు`
                  : `${ELECTION_TYPE_LABELS[activeTab].en} Scorecards`}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {isTe
                  ? "ప్రతి కార్డుకు ప్రత్యేక SEO పేజీ, AI విశ్లేషణ & WhatsApp HD కార్డ్ అందుబాటులో ఉంది."
                  : "Every race has a dedicated SEO URL, dynamic WhatsApp preview, and downloadable PNG card."}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                aria-label="Filter by district"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">
                  {isTe ? "అన్ని 26 జిల్లాలు" : "All 26 Districts"}
                </option>
                {districts.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {isTe ? d.nameTe : d.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredRaces.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredRaces.map((race) => (
                <RaceCard key={race.slug} race={race} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-[#0e1525]">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {isTe
                  ? "ఈ జిల్లాకు ఈ విభాగంలో ఫలితాలు ఇంకా జోడించబడలేదు."
                  : "No races added yet for this district in this category."}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setDistrictFilter("all")}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  {isTe ? "అన్ని జిల్లాలు చూపించు" : "Show All Districts"}
                </button>
                <Link
                  href="/admin"
                  className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
                >
                  {isTe ? "+ కొత్త గ్రామం జోడించండి" : "+ Add Village Result"}
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* 26 DISTRICTS QUICK EXPLORER */}
        <section className="mt-12 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0e1525] sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                <MapPin className="h-3.5 w-3.5" />
                <span>{isTe ? "జిల్లాల వారీగా" : "District Explorer"}</span>
              </div>
              <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-white">
                {isTe
                  ? "ఆంధ్రప్రదేశ్ 26 జిల్లాల ఫలితాలు"
                  : "All 26 Districts of Andhra Pradesh"}
              </h2>
            </div>
            <Link
              href="/districts"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-950"
            >
              <span>{isTe ? "అన్ని జిల్లాలు చూడండి" : "Explore All 26"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {districts.slice(0, 12).map((d) => (
              <Link
                key={d.slug}
                href={`/districts/${d.slug}`}
                className="group rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 transition hover:border-amber-400 hover:bg-white dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-amber-500/60"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: PARTIES[d.dominant2024].color }}
                  />
                  <span className="font-mono-num text-[10px] font-bold text-slate-400">
                    {d.assemblySeats} MLA
                  </span>
                </div>
                <div className="mt-1.5 truncate text-xs font-extrabold text-slate-900 group-hover:text-amber-600 dark:text-white dark:group-hover:text-amber-400">
                  {isTe ? d.nameTe : d.nameEn}
                </div>
                <div className="mt-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  {d.panchayats} {isTe ? "పంచాయతీలు" : "GPs"}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* VERDICT AI SPOTLIGHT BANNER */}
        <section className="mt-10 overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 p-6 text-white shadow-xl sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Vercel AI SDK · Generative UI</span>
              </div>
              <h2 className="mt-3 text-2xl font-black tracking-tight">
                {isTe
                  ? "తీర్పు AI — ఏ నియోజకవర్గానైనా సెకన్లలో విశ్లేషించండి"
                  : "Meet Verdict AI — Your Personal AP Election Analyst"}
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">
                {isTe
                  ? "తెలుగు లేదా ఇంగ్లీషులో అడగండి: 2019 vs 2024 ఓటు శాతం మార్పులు, అతి తక్కువ మెజారిటీ స్థానాలు, మీ మండల సర్పంచ్ వివరాలు — లైవ్ ఇంటరాక్టివ్ కార్డులతో."
                  : "Ask natural questions in Telugu or English — compare 2019 vs 2024 margins, spot close fights, or inspect any village with live interactive result cards."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => openAI()}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-amber-400"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isTe ? "AI చాట్ ప్రారంభించండి" : "Open Verdict AI"}</span>
              </button>
              <Link
                href="/ai"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
              >
                <span>{isTe ? "ఫుల్ స్టూడియో" : "Full AI Workspace"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
