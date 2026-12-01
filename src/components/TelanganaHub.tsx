"use client";

import { useMemo, useState } from "react";
import { Building2, CheckCircle2, ExternalLink, MapPin, Newspaper, Search, Sparkles } from "lucide-react";
import {
  TG_ASSEMBLY_TALLIES,
  TG_DISTRICTS,
  TG_GHMC_2020_TALLY,
  TG_LOKSABHA_TALLIES,
  TG_MARQUEE_RACES,
  TG_MPTC_2019_TALLY,
  TG_MUNICIPAL_2026_CORPORATIONS,
  TG_MUNICIPAL_2026_TALLY,
  TG_PANCHAYAT_2025_PHASES,
  TG_PANCHAYAT_2025_TALLY,
  TG_ZPTC_2019_TALLY,
} from "@/data/telangana-elections";
import { formatNumber, PARTIES } from "@/lib/parties";
import { usePortal } from "@/components/PortalProvider";
import { HemicycleChart } from "@/components/HemicycleChart";
import { PartyScoreboardCards } from "@/components/PartyScoreboardCards";
import { PartyFlag } from "@/components/PartyFlag";
import { PartySymbol } from "@/components/PartySymbol";

type TgTab = "panchayat" | "municipal" | "parishad" | "assembly" | "loksabha";

export function TelanganaHub() {
  const { lang, openAI } = usePortal();
  const isTe = lang === "te";

  const [tab, setTab] = useState<TgTab>("panchayat");
  const [municipalMode, setMunicipalMode] = useState<"ulb2026" | "ghmc2020">("ulb2026");
  const [parishadMode, setParishadMode] = useState<"zptc" | "mptc">("zptc");
  const [assemblyYear, setAssemblyYear] = useState<2023 | 2018 | 2014>(2023);
  const [lsYear, setLsYear] = useState<2024 | 2019 | 2014>(2024);
  const [districtSearch, setDistrictSearch] = useState("");

  const activeTally = useMemo(() => {
    if (tab === "panchayat") return TG_PANCHAYAT_2025_TALLY;
    if (tab === "municipal") {
      return municipalMode === "ulb2026" ? TG_MUNICIPAL_2026_TALLY : TG_GHMC_2020_TALLY;
    }
    if (tab === "parishad") {
      return parishadMode === "zptc" ? TG_ZPTC_2019_TALLY : TG_MPTC_2019_TALLY;
    }
    if (tab === "assembly") return TG_ASSEMBLY_TALLIES[assemblyYear];
    return TG_LOKSABHA_TALLIES[lsYear];
  }, [tab, municipalMode, parishadMode, assemblyYear, lsYear]);

  const scoreboardRows = useMemo(
    () =>
      activeTally.standings.map((s) => ({
        key: s.party,
        party: s.party,
        shortEn: PARTIES[s.party].shortEn,
        shortTe: PARTIES[s.party].shortTe,
        labelEn: PARTIES[s.party].nameEn,
        labelTe: PARTIES[s.party].nameTe,
        color: PARTIES[s.party].color,
        won: s.won,
        leading: s.leading,
        voteShare: s.voteShare,
        swing: s.won - s.prevSeats,
      })),
    [activeTally]
  );

  const marqueeRaces = useMemo(() => {
    if (tab !== "assembly" && tab !== "loksabha") return [];
    return TG_MARQUEE_RACES.filter((r) => r.type === tab);
  }, [tab]);

  const filteredDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    if (!q) return TG_DISTRICTS;
    return TG_DISTRICTS.filter(
      (d) =>
        d.nameEn.toLowerCase().includes(q) ||
        d.nameTe.toLowerCase().includes(q) ||
        d.hqEn.toLowerCase().includes(q)
    );
  }, [districtSearch]);

  const showSwing = activeTally.hasBaseline !== false;
  const isMediaTally = tab === "panchayat";

  const localTabs: Array<{ id: TgTab; en: string; te: string }> = [
    { id: "panchayat", en: "Panchayat · Sarpanch", te: "పంచాయతీ · సర్పంచ్" },
    { id: "municipal", en: "Municipal · Mayor", te: "మున్సిపల్ · మేయర్" },
    { id: "parishad", en: "MPTC · ZPTC", te: "ఎంపీటీసీ · జెడ్పీటీసీ" },
  ];

  const generalTabs: Array<{ id: TgTab; en: string; te: string }> = [
    { id: "assembly", en: "Assembly (119)", te: "అసెంబ్లీ (119)" },
    { id: "loksabha", en: "Lok Sabha (17)", te: "లోక్‌సభ (17)" },
  ];

  return (
    <div className="space-y-8">
      {/* Grouped Local Bodies + General Elections Pill Switcher (Mirrors AP UX) */}
      <div className="flex flex-wrap items-stretch justify-between gap-3">
        <div className="flex flex-wrap items-stretch gap-3">
          {/* Group 1: Local Bodies · TSEC */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#14213a]/10 bg-white p-2.5 shadow-xs dark:border-white/10 dark:bg-[#0f203d]">
            <div className="flex items-center justify-between gap-3 px-1">
              <span className="text-[11px] font-extrabold tracking-wide text-[#434f68] dark:text-[#b2bdd2]">
                {isTe ? "స్థానిక సంస్థలు" : "Local Bodies"}
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                2025–26 · TSEC
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {localTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                    tab === t.id
                      ? "bg-[#0070f2] text-white shadow-sm shadow-[#0070f2]/25 dark:bg-[#2e9bff] dark:text-[#071226]"
                      : "text-[#121a2e] hover:bg-[#eef3fb] dark:text-[#e4ebf8] dark:hover:bg-white/10"
                  }`}
                >
                  {isTe ? t.te : t.en}
                </button>
              ))}
            </div>
          </div>

          {/* Group 2: General Elections · ECI */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#14213a]/10 bg-white p-2.5 shadow-xs dark:border-white/10 dark:bg-[#0f203d]">
            <div className="flex items-center justify-between gap-3 px-1">
              <span className="text-[11px] font-extrabold tracking-wide text-[#434f68] dark:text-[#b2bdd2]">
                {isTe ? "సాధారణ ఎన్నికలు" : "General Elections"}
              </span>
              <span className="rounded-md bg-[#eef3fb] px-2 py-0.5 text-[10px] font-black text-[#434f68] dark:bg-[#14284b] dark:text-[#b2bdd2]">
                2023–24 · ECI
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {generalTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition sm:text-sm ${
                    tab === t.id
                      ? "bg-[#0070f2] text-white shadow-sm shadow-[#0070f2]/25 dark:bg-[#2e9bff] dark:text-[#071226]"
                      : "text-[#121a2e] hover:bg-[#eef3fb] dark:text-[#e4ebf8] dark:hover:bg-white/10"
                  }`}
                >
                  {isTe ? t.te : t.en}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Contextual Sub-Toggle (Year / ULB vs GHMC / ZPTC vs MPTC) */}
        <div className="flex items-center">
          {tab === "municipal" && (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#14213a]/10 bg-white p-1 shadow-xs dark:border-white/10 dark:bg-[#0f203d]">
              <button
                type="button"
                onClick={() => setMunicipalMode("ulb2026")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                  municipalMode === "ulb2026"
                    ? "bg-[#0070f2] text-white shadow-2xs dark:bg-[#2e9bff] dark:text-[#071226]"
                    : "text-[#434f68] hover:bg-[#eef3fb] dark:text-[#b2bdd2]"
                }`}
              >
                {isTe ? "2026 మున్సిపల్ (123 ULBs)" : "2026 Municipal (123 ULBs)"}
              </button>
              <button
                type="button"
                onClick={() => setMunicipalMode("ghmc2020")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                  municipalMode === "ghmc2020"
                    ? "bg-[#0070f2] text-white shadow-2xs dark:bg-[#2e9bff] dark:text-[#071226]"
                    : "text-[#434f68] hover:bg-[#eef3fb] dark:text-[#b2bdd2]"
                }`}
              >
                {isTe ? "GHMC 2020 (150 వార్డులు)" : "GHMC 2020 (150 Wards)"}
              </button>
            </div>
          )}

          {tab === "parishad" && (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#14213a]/10 bg-white p-1 shadow-xs dark:border-white/10 dark:bg-[#0f203d]">
              <button
                type="button"
                onClick={() => setParishadMode("zptc")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                  parishadMode === "zptc"
                    ? "bg-[#0070f2] text-white shadow-2xs dark:bg-[#2e9bff] dark:text-[#071226]"
                    : "text-[#434f68] hover:bg-[#eef3fb] dark:text-[#b2bdd2]"
                }`}
              >
                {isTe ? "జెడ్పీటీసీ (538)" : "ZPTC (538)"}
              </button>
              <button
                type="button"
                onClick={() => setParishadMode("mptc")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                  parishadMode === "mptc"
                    ? "bg-[#0070f2] text-white shadow-2xs dark:bg-[#2e9bff] dark:text-[#071226]"
                    : "text-[#434f68] hover:bg-[#eef3fb] dark:text-[#b2bdd2]"
                }`}
              >
                {isTe ? "ఎంపీటీసీ (5,817)" : "MPTC (5,817)"}
              </button>
            </div>
          )}

          {tab === "assembly" && (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#14213a]/10 bg-white p-1 shadow-xs dark:border-white/10 dark:bg-[#0f203d]">
              {([2023, 2018, 2014] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setAssemblyYear(yr)}
                  className={`font-mono-num rounded-full px-3.5 py-1 text-xs font-black transition ${
                    assemblyYear === yr
                      ? "bg-[#0070f2] text-white shadow-2xs dark:bg-[#2e9bff] dark:text-[#071226]"
                      : "text-[#434f68] hover:bg-[#eef3fb] dark:text-[#b2bdd2]"
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          )}

          {tab === "loksabha" && (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#14213a]/10 bg-white p-1 shadow-xs dark:border-white/10 dark:bg-[#0f203d]">
              {([2024, 2019, 2014] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setLsYear(yr)}
                  className={`font-mono-num rounded-full px-3.5 py-1 text-xs font-black transition ${
                    lsYear === yr
                      ? "bg-[#0070f2] text-white shadow-2xs dark:bg-[#2e9bff] dark:text-[#071226]"
                      : "text-[#434f68] hover:bg-[#eef3fb] dark:text-[#b2bdd2]"
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Broadcast Party Scoreboard Cards */}
      <PartyScoreboardCards
        rows={scoreboardRows}
        totalSeats={activeTally.totalSeats}
        declaredSeats={activeTally.declaredSeats}
        activeTab={activeTally.type}
        combineAlliance={false}
        isTe={isTe}
      />

      {/* Smooth Arch Donut + Party Standings Table */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#14213a]/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0f203d] lg:col-span-5">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                isMediaTally
                  ? "text-amber-700 dark:text-amber-400"
                  : "text-emerald-700 dark:text-emerald-400"
              }`}
            >
              {isMediaTally ? (
                <Newspaper className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>
                {tab === "panchayat"
                  ? isTe
                    ? "ETV భారత్ · మీడియా పార్టీ-మద్దతు గణాంకాలు (డిసెం 2025)"
                    : "ETV Bharat & Media Party-Backed Tally (Dec 2025)"
                  : tab === "municipal"
                  ? municipalMode === "ulb2026"
                    ? isTe
                      ? "TSEC & ETV భారత్ · ఫిబ్రవరి 2026 ఫలితాలు"
                      : "TSEC & ETV Bharat · Feb 2026 Municipal Results"
                    : isTe
                    ? "TSEC ధృవీకరించిన GHMC ఫలితాలు (2020)"
                    : "TSEC Certified GHMC Baseline (2020)"
                  : tab === "parishad"
                  ? isTe
                    ? "TSEC ధృవీకరించిన చివరి ఫలితాలు (2019)"
                    : "TSEC Certified Baseline (May 2019)"
                  : isTe
                  ? `${activeTally.year} అధికారిక ఫలితాలు (ECI)`
                  : `${activeTally.year} Certified Results (ECI)`}
              </span>
            </span>
            <h2 className="mt-1 text-lg font-extrabold text-[#121a2e] dark:text-white">
              {isTe ? activeTally.titleTe : activeTally.titleEn}
            </h2>
            <p className="mt-0.5 text-xs text-[#6b7489] dark:text-[#b2bdd2]">
              {isTe ? activeTally.subtitleTe : activeTally.subtitleEn}
            </p>
            <div className="mt-6">
              <HemicycleChart tally={activeTally} combineAlliance={false} />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-white/10">
            <span className="font-semibold text-[#6b7489] dark:text-[#b2bdd2]">
              {isTe ? "రాష్ట్ర పోలింగ్ శాతం:" : "Statewide Turnout:"}{" "}
              <strong className="font-mono-num text-[#121a2e] dark:text-white">
                {activeTally.turnoutPct}%
              </strong>
            </span>
            <span className="font-mono-num font-bold text-[#0064d9] dark:text-[#4da6ff]">
              {isTe
                ? `మెజారిటీ: ${formatNumber(activeTally.majorityMark)}`
                : `Majority: ${formatNumber(activeTally.majorityMark)}`}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#14213a]/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0f203d] lg:col-span-7">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#121a2e] dark:text-white">
                {tab === "panchayat"
                  ? isTe
                    ? "పార్టీ-మద్దతు పంచాయతీ స్థానాలు & వాటా"
                    : "Party-Backed Panchayats & Share"
                  : isTe
                  ? "పార్టీల వారీగా ఫలితాలు & వాటా"
                  : "Party-Wise Standings & Share"}
              </h3>
              <button
                type="button"
                onClick={() =>
                  openAI(
                    isTe
                      ? `తెలంగాణ ${activeTally.titleTe} విశ్లేషణ చూపించు`
                      : `Summarize ${activeTally.titleEn}`
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#5D36FF] via-[#7858FF] to-[#A100C2] px-3 py-1 text-xs font-extrabold text-white shadow-xs shadow-[#5D36FF]/30 transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5 text-white" />
                <span>{isTe ? "AI విశ్లేషణ" : "AI Summary"}</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:border-white/10">
                    <th className="pb-2.5">{isTe ? "పార్టీ" : "Party"}</th>
                    <th className="pb-2.5 text-right">{isTe ? "స్థానాలు" : "Seats"}</th>
                    <th className="pb-2.5 text-right">{isTe ? "వాటా %" : "Share %"}</th>
                    {showSwing && <th className="pb-2.5 text-right">{isTe ? "మార్పు" : "Swing"}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                  {scoreboardRows.map((row) => {
                    const barPct = Math.min(100, (row.won / Math.max(activeTally.totalSeats, 1)) * 100);
                    return (
                      <tr key={row.key}>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            <PartyFlag party={row.party} size="md" />
                            <PartySymbol party={row.party} size="sm" />
                            <div>
                              <div className="text-xs font-black text-[#121a2e] dark:text-white">
                                {isTe ? row.shortTe : row.shortEn}
                              </div>
                              <div className="hidden text-[11px] font-medium text-[#6b7489] dark:text-[#b2bdd2] sm:block">
                                {isTe ? row.labelTe : row.labelEn}
                              </div>
                            </div>
                          </div>
                          <div className="mt-2 h-2 w-36 overflow-hidden rounded-full bg-[#eef3fb] dark:bg-[#14284b] sm:w-48">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${Math.max(4, barPct)}%`, backgroundColor: row.color }}
                            />
                          </div>
                        </td>
                        <td className="font-mono-num py-3 text-right text-base font-black text-[#121a2e] dark:text-white">
                          {formatNumber(row.won)}
                        </td>
                        <td className="font-mono-num py-3 text-right font-semibold text-[#434f68] dark:text-[#b2bdd2]">
                          {row.voteShare}%
                        </td>
                        {showSwing && (
                          <td className="font-mono-num py-3 text-right text-xs font-bold">
                            <span
                              className={
                                row.swing >= 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              }
                            >
                              {row.swing >= 0 ? `+${row.swing}` : row.swing}
                            </span>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f4f7fc] px-4 py-3 text-xs text-[#434f68] dark:bg-[#14284b]/60 dark:text-[#b2bdd2]">
            <span>
              {isTe
                ? "మూలాలు: తెలంగాణ ఎన్నికల సంఘం (TSEC), ECI & ETV భారత్ మీడియా నివేదికలు:"
                : "Sources: Telangana SEC (TSEC), ECI & ETV Bharat media tallies:"}
            </span>
            <div className="flex flex-wrap gap-3 font-bold">
              <a
                href="https://tsec.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#0070f2] hover:underline dark:text-[#4da6ff]"
              >
                tsec.gov.in <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://www.etvbharat.com/te/telangana"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#0070f2] hover:underline dark:text-[#4da6ff]"
              >
                ETV Bharat TG <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://results.eci.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#0070f2] hover:underline dark:text-[#4da6ff]"
              >
                results.eci.gov.in <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Panchayat Phase 1 / 2 / 3 Stacked Breakdown (Dec 2025) */}
      {tab === "panchayat" && (
        <section className="rounded-3xl border border-[#14213a]/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0f203d]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                {isTe ? "దశల వారీగా పంచాయతీ ఫలితాలు (డిసెం 2025)" : "Phase-Wise Gram Panchayat Breakdown (Dec 2025)"}
              </div>
              <h3 className="mt-0.5 text-lg font-black text-[#121a2e] dark:text-white">
                {isTe
                  ? "3 దశల్లో 12,728 గ్రామ పంచాయతీలు — కాంగ్రెస్ స్పష్టమైన ఆధిక్యం"
                  : "12,728 Gram Panchayats Across 3 Phases — INC Clear Majority"}
              </h3>
            </div>
            <span className="rounded-full border border-amber-400/40 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              {isTe ? "మూలం: ETV భారత్ & TSEC ట్రెండ్స్" : "Source: ETV Bharat & TSEC trends"}
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {TG_PANCHAYAT_2025_PHASES.map((p) => {
              const total = p.inc + p.brs + p.bjp + p.oth;
              return (
                <div
                  key={p.phase}
                  className="rounded-2xl border border-[#14213a]/10 bg-[#f4f7fc] p-4 dark:border-white/10 dark:bg-[#071226]/70"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-[#121a2e] dark:text-white">
                      {isTe ? `దశ ${p.phase}` : `Phase ${p.phase}`}
                    </span>
                    <span className="text-[11px] font-semibold text-[#6b7489] dark:text-[#b2bdd2]">
                      {isTe ? p.dateTe : p.dateEn}
                    </span>
                  </div>

                  {/* Stacked bar */}
                  <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div style={{ width: `${(p.inc / total) * 100}%`, backgroundColor: PARTIES.INC.color }} />
                    <div style={{ width: `${(p.brs / total) * 100}%`, backgroundColor: PARTIES.BRS.color }} />
                    <div style={{ width: `${(p.bjp / total) * 100}%`, backgroundColor: PARTIES.BJP.color }} />
                    <div style={{ width: `${(p.oth / total) * 100}%`, backgroundColor: PARTIES.OTH.color }} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#0f203d]">
                      <span className="font-bold text-[#00A651]">INC</span>
                      <span className="font-mono-num font-black text-[#121a2e] dark:text-white">{formatNumber(p.inc)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#0f203d]">
                      <span className="font-bold text-[#E91E63]">BRS</span>
                      <span className="font-mono-num font-black text-[#121a2e] dark:text-white">{formatNumber(p.brs)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#0f203d]">
                      <span className="font-bold text-[#F97316]">BJP</span>
                      <span className="font-mono-num font-black text-[#121a2e] dark:text-white">{formatNumber(p.bjp)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 dark:bg-[#0f203d]">
                      <span className="font-bold text-[#64748B]">{isTe ? "ఇతరులు" : "OTH"}</span>
                      <span className="font-mono-num font-black text-[#121a2e] dark:text-white">{formatNumber(p.oth)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 7 Municipal Corporations Grid (Feb 2026) */}
      {tab === "municipal" && municipalMode === "ulb2026" && (
        <section className="rounded-3xl border border-[#14213a]/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0f203d]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                <Building2 className="h-3.5 w-3.5" />
                <span>{isTe ? "7 మున్సిపల్ కార్పొరేషన్లు (ఫిబ్రవరి 2026)" : "7 Municipal Corporations (Feb 2026)"}</span>
              </div>
              <h3 className="mt-0.5 text-lg font-black text-[#121a2e] dark:text-white">
                {isTe
                  ? "116 మున్సిపాలిటీలు & 7 కార్పొరేషన్ల ఫలితాల ముఖ్యాంశాలు"
                  : "Highlights Across 7 Municipal Corporations (414 Wards)"}
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#6b7489] dark:text-[#b2bdd2]">
              {isTe ? "116 మున్సిపాలిటీల్లో కాంగ్రెస్ ~82 గెలిచింది · BRS 18" : "116 Municipalities: INC won ~82 · BRS 18"}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TG_MUNICIPAL_2026_CORPORATIONS.map((c) => (
              <div
                key={c.nameEn}
                className="overflow-hidden rounded-2xl border border-[#14213a]/10 bg-[#f4f7fc] dark:border-white/10 dark:bg-[#071226]/70"
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: PARTIES[c.leaderParty].color }} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-black text-[#121a2e] dark:text-white">
                        {isTe ? c.nameTe : c.nameEn}
                      </div>
                      <div className="text-[11px] font-semibold text-[#6b7489] dark:text-[#b2bdd2]">
                        {c.totalWards} {isTe ? "వార్డులు" : "Wards"}
                      </div>
                    </div>
                    <PartyFlag party={c.leaderParty} size="sm" />
                  </div>
                  <div className="mt-2.5 text-xs font-bold text-[#434f68] dark:text-[#b2bdd2]">
                    {isTe ? c.summaryTe : c.summaryEn}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Key Marquee Constituencies (Assembly & Lok Sabha) */}
      {marqueeRaces.length > 0 && (
        <section>
          <div className="mb-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
              {isTe ? "తెలంగాణ ప్రధాన నియోజకవర్గాలు" : "Key Telangana Constituencies"}
            </div>
            <h2 className="mt-0.5 text-xl font-black text-[#121a2e] dark:text-white">
              {tab === "assembly"
                ? isTe
                  ? "2023 అసెంబ్లీ ప్రముఖ స్థానాలు"
                  : "2023 Assembly Marquee Seats"
                : isTe
                ? "2024 లోక్‌సభ ప్రముఖ స్థానాలు"
                : "2024 Lok Sabha Marquee Seats"}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {marqueeRaces.map((r) => (
              <div
                key={r.id}
                className="overflow-hidden rounded-2xl border border-[#14213a]/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-[#0f203d]"
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: PARTIES[r.party].color }} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-black text-[#121a2e] dark:text-white">
                        {isTe ? r.nameTe : r.nameEn}
                      </div>
                      <div className="text-[11px] font-semibold text-[#6b7489] dark:text-[#b2bdd2]">
                        {isTe ? r.districtTe : r.districtEn} · {r.year}
                      </div>
                    </div>
                    <PartyFlag party={r.party} size="md" />
                  </div>
                  <div className="mt-3 rounded-xl bg-[#f4f7fc] p-3 dark:bg-[#14284b]/60">
                    <div className="text-xs font-black text-[#121a2e] dark:text-white">
                      {isTe ? r.winnerTe : r.winnerEn}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px]">
                      <span
                        className="rounded px-1.5 py-0.5 font-black"
                        style={{ backgroundColor: PARTIES[r.party].softBg, color: PARTIES[r.party].tintText }}
                      >
                        {isTe ? PARTIES[r.party].shortTe : PARTIES[r.party].shortEn}
                      </span>
                      <span className="font-mono-num font-extrabold text-emerald-700 dark:text-emerald-400">
                        +{formatNumber(r.margin)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 truncate text-[11px] text-[#6b7489] dark:text-[#b2bdd2]">
                    {isTe ? "సమీప ప్రత్యర్థి:" : "Runner-up:"} {r.runnerUpEn} ({PARTIES[r.runnerUpParty].shortEn})
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* All 33 Telangana Districts Directory */}
      <section
        id="tg-districts"
        className="scroll-mt-24 rounded-3xl border border-[#14213a]/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0f203d] sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
              <MapPin className="h-3.5 w-3.5" />
              <span>{isTe ? "తెలంగాణ 33 జిల్లాలు" : "All 33 Telangana Districts"}</span>
            </div>
            <h2 className="mt-0.5 text-lg font-black text-[#121a2e] dark:text-white">
              {isTe ? "జిల్లాల వారీగా అసెంబ్లీ స్థానాలు & 2023 ఆధిక్యం" : "District-Wise Assembly Seats & 2023 Dominant Party"}
            </h2>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={districtSearch}
              onChange={(e) => setDistrictSearch(e.target.value)}
              placeholder={isTe ? "జిల్లా పేరు వెతకండి…" : "Filter 33 districts…"}
              className="w-full rounded-xl border border-[#14213a]/15 bg-[#f4f7fc] py-2 pl-9 pr-3 text-xs font-semibold text-[#121a2e] outline-none focus:border-[#0070f2] dark:border-white/15 dark:bg-[#071226] dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {filteredDistricts.map((d) => (
            <div
              key={d.slug}
              className="rounded-2xl border border-[#14213a]/10 bg-[#f4f7fc]/80 p-3 dark:border-white/10 dark:bg-[#071226]/60"
            >
              <div className="flex items-start justify-between gap-1">
                <div className="truncate text-xs font-black text-[#121a2e] dark:text-white">
                  {isTe ? d.nameTe : d.nameEn}
                </div>
                <PartyFlag party={d.dominant2023} size="xs" />
              </div>
              <div className="mt-1 text-[11px] font-semibold text-[#6b7489] dark:text-[#b2bdd2]">
                {d.assemblySeats} {isTe ? "అసెంబ్లీ" : "MLAs"} ·{" "}
                {isTe ? PARTIES[d.dominant2023].shortTe : PARTIES[d.dominant2023].shortEn}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
