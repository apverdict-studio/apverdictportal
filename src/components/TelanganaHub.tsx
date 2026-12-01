"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, MapPin, Search, Sparkles } from "lucide-react";
import {
  TG_ASSEMBLY_TALLIES,
  TG_DISTRICTS,
  TG_GHMC_2020_TALLY,
  TG_LOKSABHA_TALLIES,
  TG_MARQUEE_RACES,
} from "@/data/telangana-elections";
import { formatNumber, PARTIES } from "@/lib/parties";
import { usePortal } from "@/components/PortalProvider";
import { HemicycleChart } from "@/components/HemicycleChart";
import { PartyScoreboardCards } from "@/components/PartyScoreboardCards";
import { PartyFlag } from "@/components/PartyFlag";
import { PartySymbol } from "@/components/PartySymbol";

type TgTab = "assembly" | "loksabha" | "local";

export function TelanganaHub() {
  const { lang, openAI } = usePortal();
  const isTe = lang === "te";

  const [tab, setTab] = useState<TgTab>("assembly");
  const [assemblyYear, setAssemblyYear] = useState<2023 | 2018 | 2014>(2023);
  const [lsYear, setLsYear] = useState<2024 | 2019 | 2014>(2024);
  const [districtSearch, setDistrictSearch] = useState("");

  const activeTally = useMemo(() => {
    if (tab === "assembly") return TG_ASSEMBLY_TALLIES[assemblyYear];
    if (tab === "loksabha") return TG_LOKSABHA_TALLIES[lsYear];
    return TG_GHMC_2020_TALLY;
  }, [tab, assemblyYear, lsYear]);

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
    if (tab === "local") return [];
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

  return (
    <div className="space-y-8">
      {/* Election Switcher + Year Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#14213a]/10 bg-white p-1.5 shadow-xs dark:border-white/10 dark:bg-[#0f203d]">
          {(
            [
              { id: "assembly" as const, en: "Assembly (119)", te: "అసెంబ్లీ (119)" },
              { id: "loksabha" as const, en: "Lok Sabha (17)", te: "లోక్‌సభ (17)" },
              { id: "local" as const, en: "GHMC & Local Bodies", te: "GHMC · స్థానిక సంస్థలు" },
            ]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                tab === t.id
                  ? "bg-[#0070f2] text-white shadow-sm shadow-[#0070f2]/25 dark:bg-[#2e9bff] dark:text-[#071226]"
                  : "text-[#434f68] hover:bg-[#eef3fb] hover:text-[#121a2e] dark:text-[#b2bdd2] dark:hover:bg-white/10"
              }`}
            >
              {isTe ? t.te : t.en}
            </button>
          ))}
        </div>

        {/* Year Switcher */}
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
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {tab === "local"
                  ? isTe ? "TSEC ధృవీకరించిన చివరి ఫలితాలు" : "TSEC Certified Baseline"
                  : isTe ? `${activeTally.year} అధికారిక ఫలితాలు (ECI)` : `${activeTally.year} Certified Results (ECI)`}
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
              <strong className="font-mono-num text-[#121a2e] dark:text-white">{activeTally.turnoutPct}%</strong>
            </span>
            <span className="font-mono-num font-bold text-[#0064d9] dark:text-[#4da6ff]">
              {isTe ? `మెజారిటీ: ${activeTally.majorityMark}` : `Majority: ${activeTally.majorityMark}`}
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#14213a]/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0f203d] lg:col-span-7">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#121a2e] dark:text-white">
                {isTe ? "పార్టీల వారీగా ఫలితాలు & ఓటు శాతం" : "Party-Wise Standings & Vote Share"}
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
                    <th className="pb-2.5 text-right">{isTe ? "ఓటు %" : "Vote %"}</th>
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
                            <span className={row.swing >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}>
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
                ? "అధికారిక తెలంగాణ ఎన్నికల సంఘం (TSEC) & ECI పోర్టల్స్‌లో తనిఖీ చేయండి:"
                : "Verify official Telangana records on TSEC & ECI portals:"}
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

      {/* Key Marquee Constituencies */}
      {marqueeRaces.length > 0 && (
        <section>
          <div className="mb-4">
            <div className="text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
              {isTe ? "తెలంగాణ ప్రధాన నియోజకవర్గాలు" : "Key Telangana Constituencies"}
            </div>
            <h2 className="mt-0.5 text-xl font-black text-[#121a2e] dark:text-white">
              {tab === "assembly"
                ? isTe ? "2023 అసెంబ్లీ ప్రముఖ స్థానాలు" : "2023 Assembly Marquee Seats"
                : isTe ? "2024 లోక్‌సభ ప్రముఖ స్థానాలు" : "2024 Lok Sabha Marquee Seats"}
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
      <section className="rounded-3xl border border-[#14213a]/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0f203d] sm:p-6">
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
                {d.assemblySeats} {isTe ? "అసెంబ్లీ" : "MLAs"} · {isTe ? PARTIES[d.dominant2023].shortTe : PARTIES[d.dominant2023].shortEn}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
