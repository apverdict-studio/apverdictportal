"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Newspaper,
  Search,
  Sparkles,
  X,
} from "lucide-react";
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
import {
  TG_ASSEMBLY_119,
  TG_DISTRICT_REGION,
  TG_LOKSABHA_17,
  type TgRegion,
} from "@/data/tg-constituencies";
import type { TgGhmcWard, TgGpRow, TgGpSummaryBundle } from "@/lib/tg-gp";
import { formatNumber, PARTIES } from "@/lib/parties";
import { usePortal } from "@/components/PortalProvider";
import { AdSlot } from "@/components/AdSlot";
import { HemicycleChart } from "@/components/HemicycleChart";
import { PartyScoreboardCards } from "@/components/PartyScoreboardCards";
import { PartyFlag } from "@/components/PartyFlag";
import { PartySymbol } from "@/components/PartySymbol";
import { TelanganaSarpanchExplorer } from "@/components/TelanganaSarpanchExplorer";
import { TgUlbTable } from "@/components/TgUlbTable";
import { DataStatusLegend } from "@/components/DataStatusLegend";
import type { PartyCode } from "@/types/election";

type TgTab = "panchayat" | "municipal" | "parishad" | "assembly" | "loksabha";

interface Props {
  gpBundle: TgGpSummaryBundle;
  ghmcWards: TgGhmcWard[];
}

const TG_QUICK_SEARCHES = [
  { en: "Kodangal", te: "కొడంగల్", q: "Kodangal" },
  { en: "Gajwel", te: "గజ్వేల్", q: "Gajwel" },
  { en: "Sircilla", te: "సిరిసిల్ల", q: "Sircilla" },
  { en: "Siddipet", te: "సిద్దిపేట", q: "Siddipet" },
  { en: "Khammam", te: "ఖమ్మం", q: "Khammam" },
  { en: "Hyderabad", te: "హైదరాబాద్", q: "Hyderabad" },
];

const TG_TICKER_ITEMS = [
  {
    en: "Telangana Gram Panchayat 2025 (12,727 GPs · 3 Phases): INC 6,804 · BRS 3,514 · BJP 703 · 1,205 Unopposed",
    te: "తెలంగాణ గ్రామ పంచాయతీ 2025 (12,727 గ్రామాలు · 3 దశలు): INC 6,804 · BRS 3,514 · BJP 703 · 1,205 ఏకగ్రీవాలు",
  },
  {
    en: "Telangana Municipal 2026 (7 Corporations + 116 Municipalities · 2,996 Wards): INC 1,537 · BRS 781 · BJP 336 · AIMIM 70",
    te: "తెలంగాణ మున్సిపల్ 2026 (7 కార్పొరేషన్లు + 116 మున్సిపాలిటీలు): INC 1,537 · BRS 781 · BJP 336 · AIMIM 70",
  },
  {
    en: "2023 Assembly (119 MLAs · ECI): INC 64 · BRS 39 · BJP 8 · AIMIM 7 · CPI 1 · 2024 Lok Sabha (17 MPs): INC 8 · BJP 8 · AIMIM 1",
    te: "2023 అసెంబ్లీ (119 స్థానాలు · ECI): INC 64 · BRS 39 · BJP 8 · AIMIM 7 · CPI 1 · 2024 లోక్‌సభ: INC 8 · BJP 8 · AIMIM 1",
  },
];

const REGIONS_META: Array<{ key: TgRegion; te: string }> = [
  { key: "North Telangana", te: "ఉత్తర తెలంగాణ (10 జిల్లాలు)" },
  { key: "Central Telangana", te: "మధ్య తెలంగాణ (8 జిల్లాలు)" },
  { key: "South Telangana", te: "దక్షిణ తెలంగాణ (10 జిల్లాలు)" },
  { key: "Greater Hyderabad", te: "గ్రేటర్ హైదరాబాద్ పరిధి (5 జిల్లాలు)" },
];

export function TelanganaHub({ gpBundle, ghmcWards }: Props) {
  const { lang, openAI } = usePortal();
  const isTe = lang === "te";

  const [tab, setTab] = useState<TgTab>("panchayat");
  const [gpPhase, setGpPhase] = useState<0 | 1 | 2 | 3>(0);
  const [municipalMode, setMunicipalMode] = useState<"ulb2026" | "ghmc2020">("ulb2026");
  const [parishadMode, setParishadMode] = useState<"zptc" | "mptc">("zptc");
  const [assemblyYear, setAssemblyYear] = useState<2023 | 2018 | 2014>(2023);
  const [lsYear, setLsYear] = useState<2024 | 2019 | 2014>(2024);

  // Hero 1-box live search across 12,727 GPs + 119 MLAs + 17 MPs + 150 GHMC Wards + 33 Districts
  const [heroQuery, setHeroQuery] = useState("");
  const [heroGpHits, setHeroGpHits] = useState<TgGpRow[]>([]);
  const [heroSearching, setHeroSearching] = useState(false);
  const [explorerJump, setExplorerJump] = useState<TgGpRow | null>(null);
  const [selectedDistrictForExplorer, setSelectedDistrictForExplorer] = useState<string>("all");

  // Local filters for Assembly (119), GHMC (150), and 33 Districts
  const [districtSearch, setDistrictSearch] = useState("");
  const [acSearch, setAcSearch] = useState("");
  const [acPartyFilter, setAcPartyFilter] = useState<PartyCode | "all">("all");
  const [ghmcSearch, setGhmcSearch] = useState("");

  // Debounced live GP search for Hero box
  useEffect(() => {
    const q = heroQuery.trim();
    if (q.length < 2) {
      setHeroGpHits([]);
      setHeroSearching(false);
      return;
    }
    let cancelled = false;
    setHeroSearching(true);
    const t = setTimeout(() => {
      fetch(`/api/tg-sarpanch?q=${encodeURIComponent(q)}&phase=0`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!cancelled && Array.isArray(j?.hits)) setHeroGpHits(j.hits.slice(0, 6));
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setHeroSearching(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [heroQuery]);

  // Instant hero matches for Assembly (119), Lok Sabha (17), GHMC (150) & Districts (33)
  const heroAcHits = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return TG_ASSEMBLY_119.filter(
      (a) =>
        a.nameEn.toLowerCase().includes(q) ||
        a.nameTe.includes(heroQuery.trim()) ||
        a.winnerEn.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [heroQuery]);

  const heroLsHits = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return TG_LOKSABHA_17.filter(
      (s) =>
        s.nameEn.toLowerCase().includes(q) ||
        s.nameTe.includes(heroQuery.trim()) ||
        s.winnerEn.toLowerCase().includes(q)
    ).slice(0, 3);
  }, [heroQuery]);

  const heroGhmcHits = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return ghmcWards
      .filter(
        (w) =>
          w.name.toLowerCase().includes(q) ||
          w.winner.toLowerCase().includes(q) ||
          String(w.no) === q
      )
      .slice(0, 3);
  }, [heroQuery, ghmcWards]);

  const hasHeroDropdown =
    heroQuery.trim().length >= 2 &&
    (heroSearching ||
      heroGpHits.length > 0 ||
      heroAcHits.length > 0 ||
      heroLsHits.length > 0 ||
      heroGhmcHits.length > 0);

  const activeTally = useMemo(() => {
    if (tab === "panchayat") {
      if (gpPhase === 0) return TG_PANCHAYAT_2025_TALLY;
      const b = gpBundle.byPhase[gpPhase];
      const dec = Math.max(b.declared, 1);
      const phaseDates: Record<1 | 2 | 3, { en: string; te: string }> = {
        1: { en: "Phase 1 · Dec 11, 2025", te: "1వ దశ · డిసెం 11, 2025" },
        2: { en: "Phase 2 · Dec 14, 2025", te: "2వ దశ · డిసెం 14, 2025" },
        3: { en: "Phase 3 · Dec 17, 2025", te: "3వ దశ · డిసెం 17, 2025" },
      };
      const order: PartyCode[] = ["INC", "BRS", "BJP", "CPI", "CPM", "OTH"];
      const standings = order
        .map((p) => {
          const won = p === "OTH" ? (b.byParty.OTH ?? 0) + (b.byParty.TDP ?? 0) : (b.byParty[p] ?? 0);
          return {
            party: p,
            won,
            leading: 0,
            voteShare: Number(((won / dec) * 100).toFixed(1)),
            prevSeats: 0,
          };
        })
        .filter((s) => s.won > 0);
      return {
        ...TG_PANCHAYAT_2025_TALLY,
        titleEn: `Telangana Gram Panchayat 2025 — ${phaseDates[gpPhase].en}`,
        titleTe: `తెలంగాణ గ్రామ పంచాయతీ 2025 — ${phaseDates[gpPhase].te}`,
        totalSeats: b.total,
        declaredSeats: b.declared,
        majorityMark: Math.floor(b.total / 2) + 1,
        standings,
      };
    }
    if (tab === "municipal") {
      return municipalMode === "ulb2026" ? TG_MUNICIPAL_2026_TALLY : TG_GHMC_2020_TALLY;
    }
    if (tab === "parishad") {
      return parishadMode === "zptc" ? TG_ZPTC_2019_TALLY : TG_MPTC_2019_TALLY;
    }
    if (tab === "assembly") return TG_ASSEMBLY_TALLIES[assemblyYear];
    return TG_LOKSABHA_TALLIES[lsYear];
  }, [tab, gpPhase, gpBundle, municipalMode, parishadMode, assemblyYear, lsYear]);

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

  // 4-Region Telangana Analytics computed live from 12,727 GPs (on Panchayat) or 119 MLAs (otherwise)
  const regionStats = useMemo(() => {
    const map = new Map<
      TgRegion,
      { key: TgRegion; te: string; total: number; counts: Record<PartyCode, number> }
    >();
    for (const r of REGIONS_META) {
      map.set(r.key, {
        key: r.key,
        te: r.te,
        total: 0,
        counts: { TDP: 0, YSRCP: 0, JSP: 0, BJP: 0, INC: 0, BRS: 0, AIMIM: 0, CPI: 0, CPM: 0, IND: 0, OTH: 0 },
      });
    }
    if (tab === "panchayat") {
      for (const [slug, phases] of Object.entries(gpBundle.byDistrict)) {
        const reg = TG_DISTRICT_REGION[slug];
        const bucket = reg ? map.get(reg) : null;
        if (!bucket) continue;
        const b = phases[0];
        for (const [p, n] of Object.entries(b.byParty) as Array<[PartyCode, number]>) {
          bucket.counts[p] += n;
          bucket.total += n;
        }
      }
    } else {
      for (const seat of TG_ASSEMBLY_119) {
        const reg = TG_DISTRICT_REGION[seat.districtSlug];
        const bucket = reg ? map.get(reg) : null;
        if (!bucket) continue;
        bucket.counts[seat.party] += 1;
        bucket.total += 1;
      }
    }
    return [...map.values()];
  }, [tab, gpBundle]);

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

  const filteredAcs = useMemo(() => {
    const q = acSearch.trim().toLowerCase();
    return TG_ASSEMBLY_119.filter((a) => {
      if (acPartyFilter !== "all" && a.party !== acPartyFilter) return false;
      if (!q) return true;
      return (
        a.nameEn.toLowerCase().includes(q) ||
        a.nameTe.includes(acSearch.trim()) ||
        a.winnerEn.toLowerCase().includes(q) ||
        a.districtSlug.includes(q)
      );
    });
  }, [acSearch, acPartyFilter]);

  const filteredGhmcWards = useMemo(() => {
    const q = ghmcSearch.trim().toLowerCase();
    if (!q) return ghmcWards;
    return ghmcWards.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.winner.toLowerCase().includes(q) ||
        w.party.toLowerCase().includes(q) ||
        String(w.no) === q
    );
  }, [ghmcSearch, ghmcWards]);

  const jumpToGp = (row: TgGpRow) => {
    setTab("panchayat");
    setExplorerJump(row);
    setHeroQuery("");
    setTimeout(() => {
      document.getElementById("tg-sarpanch-explorer")?.scrollIntoView({ behavior: "smooth" });
    }, 80);
  };

  const jumpToDistrict = (slug: string) => {
    if (gpBundle.byDistrict[slug]) {
      setTab("panchayat");
      setSelectedDistrictForExplorer(slug);
      setTimeout(() => {
        document.getElementById("tg-sarpanch-explorer")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } else {
      setTab("assembly");
      setAcSearch(slug === "hyderabad" ? "" : slug);
      setTimeout(() => {
        document.getElementById("tg-assembly-directory")?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  };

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
    <div className="min-h-screen pb-16">
      {/* Telangana Live Ticker Strip (Mirrors AP BreakingTicker) */}
      <div className="border-b border-line bg-surface-muted/90 text-xs font-semibold text-ink">
        <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-hidden px-4 py-2 sm:px-6">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-gradient-to-r from-[#5D36FF] to-[#7858FF] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            {isTe ? "తెలంగాణ అప్‌డేట్స్" : "TG Updates"}
          </span>
          <div className="relative flex-1 overflow-hidden">
            <div className="animate-ticker gap-10 whitespace-nowrap">
              {[...TG_TICKER_ITEMS, ...TG_TICKER_ITEMS].map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-2 text-ink-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-link" />
                  <span>{isTe ? item.te : item.en}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* HERO SECTION WITH 1-BOX INSTANT TELANGANA SEARCH + ASK VERDICT AI */}
      <section className="relative border-b border-line bg-gradient-to-b from-surface via-page to-page pb-10 pt-8 sm:pb-12 sm:pt-12">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 left-1/3 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-[#0070f2]/10 blur-3xl dark:bg-[#2e9bff]/14" />
          <div className="absolute -top-20 left-2/3 h-72 w-[30rem] -translate-x-1/2 rounded-full bg-[#7a3fe0]/10 blur-3xl dark:bg-[#8f5cff]/16" />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-link/25 bg-surface/90 px-3.5 py-1 text-xs font-bold text-ink shadow-xs backdrop-blur-sm">
            <span className="live-dot h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              {isTe
                ? "తెలంగాణ రాష్ట్రం · 33 జిల్లాలు · 563 మండలాలు · 12,727 పంచాయతీలు · 119 అసెంబ్లీ"
                : "Telangana · 33 Districts · 563 Mandals · 12,727 Panchayats · 119 Assembly"}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-black leading-snug tracking-tight text-ink sm:text-5xl sm:leading-snug">
            {isTe ? (
              <>
                <span className="font-telugu">తెలంగాణ ఎన్నికల ఫలితాలు — </span>
                <span className="inline-block bg-gradient-to-r from-[#0070f2] via-[#5b5ef2] to-[#b83adb] bg-clip-text py-2 leading-normal text-transparent dark:from-[#2e9bff] dark:via-[#8f5cff] dark:to-[#d25bef]">
                  మన ఊరి తీర్పు
                </span>
              </>
            ) : (
              <>
                Telangana{" "}
                <span className="bg-gradient-to-r from-[#0070f2] via-[#5b5ef2] to-[#b83adb] bg-clip-text text-transparent dark:from-[#2e9bff] dark:via-[#8f5cff] dark:to-[#d25bef]">
                  Election Results
                </span>
              </>
            )}
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm font-medium text-ink-muted sm:text-base">
            {isTe
              ? "మీ గ్రామం, సర్పంచ్, మండలం, మున్సిపాలిటీ, GHMC వార్డు లేదా అసెంబ్లీ ఫలితాన్ని సెకన్లలో చూడండి — 12,727 పంచాయతీలు & 119 నియోజకవర్గాలు."
              : "Search your Telangana village Sarpanch, Mandal, Municipality, GHMC Ward, MLA or MP result in seconds — all 12,727 Panchayats & 119 Assembly seats."}
          </p>

          {/* 1-Box Instant Telangana Search Bar */}
          <div className="mx-auto mt-7 max-w-2xl text-left">
            <div className="relative">
              <div className="flex items-center gap-2 rounded-2xl border-2 border-line-strong bg-surface px-4 py-2.5 shadow-lg transition focus-within:border-accent focus-within:ring-4 focus-within:ring-accent-soft">
                <Search className="h-5 w-5 shrink-0 text-link" />
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder={
                    isTe
                      ? "మీ గ్రామం, మండలం, జిల్లా, GHMC వార్డు లేదా నియోజకవర్గం టైప్ చేయండి (ఉదా: కొడంగల్, గజ్వేల్)..."
                      : "Search Telangana village, mandal, GHMC ward, or constituency (e.g. Kodangal, Gajwel, Siddipet)..."
                  }
                  className="w-full bg-transparent py-1 text-base font-medium text-ink outline-none placeholder:text-ink-muted/70"
                  aria-label="Search Telangana village or constituency"
                />
                {heroQuery && (
                  <button
                    type="button"
                    onClick={() => setHeroQuery("")}
                    className="text-ink-muted hover:text-ink"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openAI(heroQuery.trim() || (isTe ? "తెలంగాణ 2025 పంచాయతీ మరియు 2026 మున్సిపల్ ఫలితాల సారాంశం" : "Summarize Telangana 2025 Panchayat & 2026 Municipal results"))}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5D36FF] via-[#7858FF] to-[#A100C2] px-3 py-2 text-xs font-extrabold text-white shadow-sm shadow-[#5D36FF]/30 transition hover:brightness-110 sm:px-3.5"
                  aria-label={isTe ? "AI అడగండి" : "Ask AI"}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{isTe ? "AI అడగండి" : "Ask AI"}</span>
                </button>
              </div>

              {/* Instant Search Results Dropdown */}
              {hasHeroDropdown && (
                <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-line-strong bg-surface p-2 shadow-2xl">
                  {heroSearching && heroGpHits.length === 0 && (
                    <div className="px-3 py-2 text-xs font-semibold text-ink-muted">
                      {isTe ? "12,727 గ్రామ పంచాయతీలలో వెతుకుతోంది…" : "Searching 12,727 Telangana Gram Panchayats…"}
                    </div>
                  )}

                  {heroGpHits.length > 0 && (
                    <div className="mb-2">
                      <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-link">
                        {isTe ? "గ్రామ పంచాయతీ · సర్పంచ్ 2025" : "Gram Panchayat · Sarpanch 2025"}
                      </div>
                      {heroGpHits.map((g, i) => {
                        const pCode = g.party ?? "OTH";
                        return (
                          <button
                            key={`${g.districtSlug}-${g.mandalEn}-${g.villageEn}-${i}`}
                            type="button"
                            onClick={() => jumpToGp(g)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-surface-muted"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-extrabold text-ink">
                                {isTe ? `${g.villageTe} (${g.villageEn})` : `${g.villageEn} (${g.villageTe})`}
                              </div>
                              <div className="truncate text-[11px] text-ink-muted">
                                {isTe ? `${g.mandalTe} మండలం · విజేత: ${g.winnerTe || g.winnerEn}` : `${g.mandalEn} Mandal · Winner: ${g.winnerEn || g.winnerTe}`}
                              </div>
                            </div>
                            <span
                              className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-black"
                              style={{ backgroundColor: PARTIES[pCode].softBg, color: PARTIES[pCode].tintText }}
                            >
                              {PARTIES[pCode].shortEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {heroAcHits.length > 0 && (
                    <div className="mb-2">
                      <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-link">
                        {isTe ? "అసెంబ్లీ నియోజకవర్గాలు (2023 ECI)" : "Assembly Constituencies (2023 ECI)"}
                      </div>
                      {heroAcHits.map((ac) => (
                        <button
                          key={ac.acNo}
                          type="button"
                          onClick={() => {
                            setTab("assembly");
                            setAcSearch(ac.nameEn);
                            setHeroQuery("");
                            setTimeout(() => {
                              document.getElementById("tg-assembly-directory")?.scrollIntoView({ behavior: "smooth" });
                            }, 80);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-surface-muted"
                        >
                          <div>
                            <div className="text-xs font-extrabold text-ink">
                              {isTe ? `${ac.nameTe} (${ac.nameEn})` : `${ac.nameEn} · AC #${ac.acNo}`}
                            </div>
                            <div className="text-[11px] text-ink-muted">MLA: {ac.winnerEn}</div>
                          </div>
                          <span
                            className="rounded-md px-2 py-0.5 text-[10px] font-black"
                            style={{ backgroundColor: PARTIES[ac.party].softBg, color: PARTIES[ac.party].tintText }}
                          >
                            {ac.party}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {heroLsHits.length > 0 && (
                    <div className="mb-2">
                      <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-link">
                        {isTe ? "లోక్‌సభ స్థానాలు (2024 ECI)" : "Lok Sabha Seats (2024 ECI)"}
                      </div>
                      {heroLsHits.map((ls) => (
                        <button
                          key={ls.lsNo}
                          type="button"
                          onClick={() => {
                            setTab("loksabha");
                            setHeroQuery("");
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-surface-muted"
                        >
                          <div>
                            <div className="text-xs font-extrabold text-ink">
                              {isTe ? `${ls.nameTe} లోక్‌సభ` : `${ls.nameEn} Lok Sabha`}
                            </div>
                            <div className="text-[11px] text-ink-muted">
                              MP: {ls.winnerEn} (+{formatNumber(ls.margin)})
                            </div>
                          </div>
                          <span
                            className="rounded-md px-2 py-0.5 text-[10px] font-black"
                            style={{ backgroundColor: PARTIES[ls.party].softBg, color: PARTIES[ls.party].tintText }}
                          >
                            {ls.party}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {heroGhmcHits.length > 0 && (
                    <div>
                      <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-link">
                        {isTe ? "GHMC వార్డులు (2020 TSEC)" : "GHMC Wards (2020 TSEC)"}
                      </div>
                      {heroGhmcHits.map((w) => (
                        <button
                          key={w.no}
                          type="button"
                          onClick={() => {
                            setTab("municipal");
                            setMunicipalMode("ghmc2020");
                            setGhmcSearch(w.name);
                            setHeroQuery("");
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-surface-muted"
                        >
                          <div>
                            <div className="text-xs font-extrabold text-ink">
                              Ward #{w.no} · {w.name}
                            </div>
                            <div className="text-[11px] text-ink-muted">{w.winner}</div>
                          </div>
                          <span
                            className="rounded-md px-2 py-0.5 text-[10px] font-black"
                            style={{ backgroundColor: PARTIES[w.party].softBg, color: PARTIES[w.party].tintText }}
                          >
                            {w.party}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Search Chips */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-xs">
              <span className="font-semibold text-ink-muted">
                {isTe ? "త్వరిత శోధన:" : "Quick search:"}
              </span>
              {TG_QUICK_SEARCHES.map((chip) => (
                <button
                  key={chip.en}
                  type="button"
                  onClick={() => setHeroQuery(chip.q)}
                  className="rounded-full border border-line bg-surface px-3 py-1 font-bold text-ink-muted transition hover:border-link hover:text-link"
                >
                  {isTe ? chip.te : chip.en}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <div className="mx-auto max-w-7xl space-y-8 px-4 pt-8 sm:px-6">
        {/* Grouped Local Bodies + General Elections Pill Switcher (Mirrors AP UX) */}
        <div className="flex flex-wrap items-stretch justify-between gap-3">
          <div className="flex flex-wrap items-stretch gap-3">
            {/* Group 1: Local Bodies · TSEC */}
            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-3 px-1">
                <span className="text-[11px] font-extrabold tracking-wide text-ink-muted">
                  {isTe ? "స్థానిక సంస్థలు" : "Local Bodies"}
                </span>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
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
                        ? "bg-accent text-accent-fg shadow-sm"
                        : "text-ink hover:bg-surface-muted"
                    }`}
                  >
                    {isTe ? t.te : t.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Group 2: General Elections · ECI */}
            <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-3 px-1">
                <span className="text-[11px] font-extrabold tracking-wide text-ink-muted">
                  {isTe ? "సాధారణ ఎన్నికలు" : "General Elections"}
                </span>
                <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[10px] font-black text-ink-muted">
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
                        ? "bg-accent text-accent-fg shadow-sm"
                        : "text-ink hover:bg-surface-muted"
                    }`}
                  >
                    {isTe ? t.te : t.en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Contextual Sub-Toggle */}
          <div className="flex items-center">
            {tab === "municipal" && (
              <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setMunicipalMode("ulb2026")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                    municipalMode === "ulb2026"
                      ? "bg-accent text-accent-fg shadow-2xs"
                      : "text-ink-muted hover:bg-surface-muted"
                  }`}
                >
                  {isTe ? "2026 మున్సిపల్ (123 ULBs)" : "2026 Municipal (123 ULBs)"}
                </button>
                <button
                  type="button"
                  onClick={() => setMunicipalMode("ghmc2020")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                    municipalMode === "ghmc2020"
                      ? "bg-accent text-accent-fg shadow-2xs"
                      : "text-ink-muted hover:bg-surface-muted"
                  }`}
                >
                  {isTe ? "GHMC 2020 (150 వార్డులు)" : "GHMC 2020 (150 Wards)"}
                </button>
              </div>
            )}

            {tab === "parishad" && (
              <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setParishadMode("zptc")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                    parishadMode === "zptc"
                      ? "bg-accent text-accent-fg shadow-2xs"
                      : "text-ink-muted hover:bg-surface-muted"
                  }`}
                >
                  {isTe ? "జెడ్పీటీసీ (538)" : "ZPTC (538)"}
                </button>
                <button
                  type="button"
                  onClick={() => setParishadMode("mptc")}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-black transition ${
                    parishadMode === "mptc"
                      ? "bg-accent text-accent-fg shadow-2xs"
                      : "text-ink-muted hover:bg-surface-muted"
                  }`}
                >
                  {isTe ? "ఎంపీటీసీ (5,817)" : "MPTC (5,817)"}
                </button>
              </div>
            )}

            {tab === "assembly" && (
              <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-xs">
                {([2023, 2018, 2014] as const).map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setAssemblyYear(yr)}
                    className={`font-mono-num rounded-full px-3.5 py-1 text-xs font-black transition ${
                      assemblyYear === yr
                        ? "bg-accent text-accent-fg shadow-2xs"
                        : "text-ink-muted hover:bg-surface-muted"
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            )}

            {tab === "loksabha" && (
              <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-xs">
                {([2024, 2019, 2014] as const).map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setLsYear(yr)}
                    className={`font-mono-num rounded-full px-3.5 py-1 text-xs font-black transition ${
                      lsYear === yr
                        ? "bg-accent text-accent-fg shadow-2xs"
                        : "text-ink-muted hover:bg-surface-muted"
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
          <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 shadow-sm lg:col-span-5">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                  isMediaTally
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-emerald-700 dark:text-emerald-400"
                }`}
              >
                {isMediaTally ? <Newspaper className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>
                  {tab === "panchayat"
                    ? isTe
                      ? "TSEC & విశ్వసనీయ మీడియా మూలాలు (డిసెం 2025)"
                      : "TSEC & Trusted Media Sources (Dec 2025)"
                    : tab === "municipal"
                    ? municipalMode === "ulb2026"
                      ? isTe
                        ? "TSEC & విశ్వసనీయ మీడియా మూలాలు · ఫిబ్రవరి 2026"
                        : "TSEC & Trusted Media Sources · Feb 2026"
                      : isTe
                      ? "TSEC ధృవీకరించిన GHMC ఫలితాలు (2020)"
                      : "TSEC Certified GHMC Results (2020)"
                    : tab === "parishad"
                    ? isTe
                      ? "TSEC ధృవీకరించిన చివరి ఫలితాలు (2019)"
                      : "TSEC Certified Baseline (May 2019)"
                    : isTe
                    ? `${activeTally.year} అధికారిక ఫలితాలు (ECI)`
                    : `${activeTally.year} Certified Results (ECI)`}
                </span>
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-ink">
                {isTe ? activeTally.titleTe : activeTally.titleEn}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isTe ? activeTally.subtitleTe : activeTally.subtitleEn}
              </p>
              <div className="mt-6">
                <HemicycleChart tally={activeTally} combineAlliance={false} />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs">
              {activeTally.turnoutPct > 0 ? (
                <span className="font-semibold text-ink-muted">
                  {isTe ? "రాష్ట్ర పోలింగ్ శాతం:" : "Statewide Turnout:"}{" "}
                  <strong className="font-mono-num text-ink">{activeTally.turnoutPct}%</strong>
                </span>
              ) : (
                <span className="font-semibold text-ink-muted">
                  {isTe ? "ఫలితాలు వెల్లడి:" : "Declared:"}{" "}
                  <strong className="font-mono-num text-ink">
                    {formatNumber(activeTally.declaredSeats)} / {formatNumber(activeTally.totalSeats)}
                  </strong>
                </span>
              )}
              <span className="font-mono-num font-bold text-link">
                {isTe
                  ? `మెజారిటీ: ${formatNumber(activeTally.majorityMark)}`
                  : `Majority: ${formatNumber(activeTally.majorityMark)}`}
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 shadow-sm lg:col-span-7">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-extrabold text-ink">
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
                        ? `తెలంగాణ ${activeTally.titleTe} జిల్లాల వారీ విశ్లేషణ చూపించు`
                        : `Show district-wise percentage breakdown for Telangana ${activeTally.titleEn}`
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
                    <tr className="border-b border-line text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      <th className="pb-2.5 pr-2">{isTe ? "పార్టీ" : "Party"}</th>
                      <th className="whitespace-nowrap px-2.5 pb-2.5 text-right">{isTe ? "స్థానాలు" : "Seats"}</th>
                      <th className={`whitespace-nowrap pb-2.5 text-right ${showSwing ? "px-2.5" : "pl-2.5 pr-0"}`}>
                        {isTe ? "వాటా %" : "Share %"}
                      </th>
                      {showSwing && (
                        <th className="whitespace-nowrap pl-2.5 pr-0 pb-2.5 text-right">
                          {isTe ? "మార్పు" : "Swing"}
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {scoreboardRows.map((row) => {
                      const barPct = Math.min(100, (row.won / Math.max(activeTally.totalSeats, 1)) * 100);
                      return (
                        <tr key={row.key}>
                          <td className="py-3 pr-2 sm:pr-3">
                            <div className="flex items-center gap-2 sm:gap-2.5">
                              <PartyFlag party={row.party} size="md" />
                              <PartySymbol party={row.party} size="sm" />
                              <div className="min-w-0">
                                <div className="truncate text-xs font-black text-ink">
                                  {isTe ? row.shortTe : row.shortEn}
                                </div>
                                <div className="hidden text-[11px] font-medium text-ink-muted sm:block">
                                  {isTe ? row.labelTe : row.labelEn}
                                </div>
                              </div>
                            </div>
                            <div className="mt-2 h-2 w-24 overflow-hidden rounded-full bg-surface-muted sm:w-48">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${Math.max(4, barPct)}%`, backgroundColor: row.color }}
                              />
                            </div>
                          </td>
                          <td className="font-mono-num whitespace-nowrap px-2.5 py-3 text-right text-sm font-black text-ink sm:text-base">
                            {formatNumber(row.won)}
                          </td>
                          <td
                            className={`font-mono-num whitespace-nowrap py-3 text-right text-xs font-semibold text-ink-muted sm:text-sm ${
                              showSwing ? "px-2.5" : "pl-2.5 pr-0"
                            }`}
                          >
                            {row.voteShare}%
                          </td>
                          {showSwing && (
                            <td className="font-mono-num whitespace-nowrap pl-2.5 pr-0 py-3 text-right text-xs font-bold">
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

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-muted px-4 py-3 text-xs text-ink-muted">
              <span>
                {isTe
                  ? "మూలాలు: విశ్వసనీయ మీడియా మూలాలు & ఎన్నికల సంఘం (TSEC / ECI):"
                  : "Sources: Trusted media sources & Election Commission (TSEC / ECI):"}
              </span>
              <div className="flex flex-wrap gap-3 font-bold">
                <a
                  href="https://tsec.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-link hover:underline"
                >
                  tsec.gov.in <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="https://results.eci.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-link hover:underline"
                >
                  results.eci.gov.in <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 4-LEVEL TELANGANA SARPANCH EXPLORER (Exact UI parity with AP SarpanchExplorer) */}
        {tab === "panchayat" && (
          <TelanganaSarpanchExplorer
            gpBundle={gpBundle}
            lang={lang}
            phase={gpPhase}
            onPhaseChange={setGpPhase}
            externalDistrict={selectedDistrictForExplorer}
            externalJump={explorerJump}
            onJumpConsumed={() => setExplorerJump(null)}
          />
        )}

        {/* TELANGANA ANALYTICS SUITE: Phase 1/2/3 Stacked Chart + 4-Region Breakdown */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Phase 1/2/3 Breakdown (when Panchayat) OR Marquee Highlights */}
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm lg:col-span-6">
            <div className="text-xs font-bold uppercase tracking-wider text-link">
              {isTe ? "దశల వారీగా పంచాయతీ విశ్లేషణ (డిసెం 2025)" : "Phase-Wise Gram Panchayat Analytics (Dec 2025)"}
            </div>
            <h3 className="mt-0.5 text-lg font-black text-ink">
              {isTe
                ? "3 దశల్లో 12,727 పంచాయతీలు · 1,205 ఏకగ్రీవాలు"
                : "12,727 Gram Panchayats Across 3 Phases · 1,205 Unopposed"}
            </h3>
            <div className="mt-4 space-y-3">
              {TG_PANCHAYAT_2025_PHASES.map((p) => {
                const total = p.inc + p.brs + p.bjp + p.oth;
                return (
                  <div key={p.phase} className="rounded-2xl border border-line bg-surface-muted/70 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-ink">
                        {isTe ? `దశ ${p.phase}` : `Phase ${p.phase}`} · {isTe ? p.dateTe : p.dateEn}
                      </span>
                      <span className="font-mono-num font-bold text-ink-muted">{formatNumber(total)} GPs</span>
                    </div>
                    <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-surface-strong">
                      <div style={{ width: `${(p.inc / total) * 100}%`, backgroundColor: PARTIES.INC.color }} />
                      <div style={{ width: `${(p.brs / total) * 100}%`, backgroundColor: PARTIES.BRS.color }} />
                      <div style={{ width: `${(p.bjp / total) * 100}%`, backgroundColor: PARTIES.BJP.color }} />
                      <div style={{ width: `${(p.oth / total) * 100}%`, backgroundColor: PARTIES.OTH.color }} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                      <span style={{ color: PARTIES.INC.color }}>INC: {formatNumber(p.inc)}</span>
                      <span style={{ color: PARTIES.BRS.color }}>BRS: {formatNumber(p.brs)}</span>
                      <span style={{ color: PARTIES.BJP.color }}>BJP: {formatNumber(p.bjp)}</span>
                      <span className="text-ink-muted">OTH: {formatNumber(p.oth)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Region Telangana Breakdown (North · Central · South · Greater Hyderabad) */}
          <div className="rounded-3xl border border-line bg-surface p-6 shadow-sm lg:col-span-6">
            <div className="text-xs font-bold uppercase tracking-wider text-link">
              {isTe ? "ప్రాంతాల వారీగా తెలంగాణ బలాబలాలు" : "Telangana Regional Breakdown"}
            </div>
            <h3 className="mt-0.5 text-lg font-black text-ink">
              {tab === "panchayat"
                ? isTe
                  ? "ఉత్తర · మధ్య · దక్షిణ · గ్రేటర్ హైదరాబాద్ (2025 పంచాయతీలు)"
                  : "North · Central · South · Greater Hyderabad (2025 GPs)"
                : isTe
                ? "ఉత్తర · మధ్య · దక్షిణ · గ్రేటర్ హైదరాబాద్ (2023 అసెంబ్లీ)"
                : "North · Central · South · Greater Hyderabad (2023 Assembly)"}
            </h3>
            <div className="mt-4 space-y-3">
              {regionStats.map((r) => {
                const denom = Math.max(r.total, 1);
                const topParties: PartyCode[] = ["INC", "BRS", "BJP", "AIMIM", "CPI", "OTH"];
                return (
                  <div key={r.key} className="rounded-2xl border border-line bg-surface-muted/70 p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-ink">{isTe ? r.te : r.key}</span>
                      <span className="font-mono-num font-bold text-ink-muted">
                        {formatNumber(r.total)} {tab === "panchayat" ? "GPs" : "MLAs"}
                      </span>
                    </div>
                    <div className="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-surface-strong">
                      {topParties.map((p) => {
                        const n = r.counts[p] ?? 0;
                        if (n === 0) return null;
                        return (
                          <div
                            key={p}
                            style={{ width: `${(n / denom) * 100}%`, backgroundColor: PARTIES[p].color }}
                            title={`${p}: ${n}`}
                          />
                        );
                      })}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
                      {topParties
                        .filter((p) => (r.counts[p] ?? 0) > 0)
                        .map((p) => (
                          <span key={p} style={{ color: PARTIES[p].color }}>
                            {p}: {formatNumber(r.counts[p])}
                          </span>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7 Municipal Corporations (Feb 2026) OR Full 150 GHMC Wards Table */}
        {tab === "municipal" && municipalMode === "ulb2026" && (
          <section className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-link">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{isTe ? "7 మున్సిపల్ కార్పొరేషన్లు (ఫిబ్రవరి 2026)" : "7 Municipal Corporations (Feb 2026)"}</span>
                </div>
                <h3 className="mt-0.5 text-lg font-black text-ink">
                  {isTe
                    ? "116 మున్సిపాలిటీలు & 7 కార్పొరేషన్ల ఫలితాల ముఖ్యాంశాలు"
                    : "Highlights Across 7 Municipal Corporations (414 Wards)"}
                </h3>
              </div>
              <span className="text-xs font-semibold text-ink-muted">
                {isTe ? "116 మున్సిపాలిటీల్లో కాంగ్రెస్ ~82 గెలిచింది · BRS 18" : "116 Municipalities: INC won ~82 · BRS 18"}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {TG_MUNICIPAL_2026_CORPORATIONS.map((c) => (
                <div key={c.nameEn} className="overflow-hidden rounded-2xl border border-line bg-surface-muted/70">
                  <div className="h-1.5 w-full" style={{ backgroundColor: PARTIES[c.leaderParty].color }} />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-ink">{isTe ? c.nameTe : c.nameEn}</div>
                        <div className="text-[11px] font-semibold text-ink-muted">
                          {c.totalWards} {isTe ? "వార్డులు" : "Wards"}
                        </div>
                      </div>
                      <PartyFlag party={c.leaderParty} size="sm" />
                    </div>
                    <div className="mt-2.5 text-xs font-bold text-ink-muted">
                      {isTe ? c.summaryTe : c.summaryEn}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "municipal" && municipalMode === "ulb2026" && <TgUlbTable />}

        {tab === "municipal" && municipalMode === "ghmc2020" && (
          <section className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-link">
                  {isTe ? "గ్రేటర్ హైదరాబాద్ · మొత్తం 150 వార్డులు (TSEC 2020)" : "Greater Hyderabad · All 150 Wards (TSEC 2020)"}
                </div>
                <h3 className="mt-0.5 text-lg font-black text-ink">
                  {isTe ? "GHMC వార్డుల వారీగా విజేతలు & ఓట్లు" : "GHMC Ward-Wise Corporator Winners & Votes"}
                </h3>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  value={ghmcSearch}
                  onChange={(e) => setGhmcSearch(e.target.value)}
                  placeholder={isTe ? "వార్డు పేరు, నంబర్ లేదా విజేత…" : "Search 150 GHMC wards or winners…"}
                  className="w-full rounded-xl border border-line-strong bg-surface-muted py-2 pl-9 pr-3 text-xs font-semibold text-ink outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className="mt-4 max-h-[28rem] overflow-y-auto rounded-2xl border border-line">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-surface-muted text-[11px] font-extrabold uppercase text-ink-muted">
                  <tr>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">{isTe ? "వార్డు" : "Ward"}</th>
                    <th className="px-3 py-2.5">{isTe ? "విజేత" : "Winner"}</th>
                    <th className="px-3 py-2.5">{isTe ? "పార్టీ" : "Party"}</th>
                    <th className="px-3 py-2.5 text-right">{isTe ? "ఓట్లు" : "Votes"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredGhmcWards.map((w) => (
                    <tr key={w.no} className="hover:bg-surface-muted/50">
                      <td className="font-mono-num px-3 py-2 font-bold text-ink-muted">{w.no}</td>
                      <td className="px-3 py-2 font-extrabold text-ink">{w.name}</td>
                      <td className="px-3 py-2 font-semibold text-ink">{w.winner}</td>
                      <td className="px-3 py-2">
                        <span
                          className="rounded px-2 py-0.5 text-[10px] font-black"
                          style={{ backgroundColor: PARTIES[w.party].softBg, color: PARTIES[w.party].tintText }}
                        >
                          {w.party}
                        </span>
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right font-bold text-ink">
                        {formatNumber(w.votes)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Key Marquee Seats + FULL 119 Assembly Directory (on Assembly tab) */}
        {tab === "assembly" && (
          <section
            id="tg-assembly-directory"
            className="scroll-mt-24 rounded-3xl border border-line bg-surface p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-link">
                  {isTe ? "మొత్తం 119 తెలంగాణ అసెంబ్లీ నియోజకవర్గాలు (2023 ECI)" : "All 119 Telangana Assembly Constituencies (2023 ECI)"}
                </div>
                <h2 className="mt-0.5 text-lg font-black text-ink">
                  {isTe ? "నియోజకవర్గాల వారీగా 2023 ఎమ్మెల్యే విజేతలు" : "Constituency-Wise 2023 MLA Winners"}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(["all", "INC", "BRS", "BJP", "AIMIM", "CPI"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAcPartyFilter(p)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                      acPartyFilter === p
                        ? "bg-accent text-accent-fg"
                        : "bg-surface-muted text-ink-muted hover:text-ink"
                    }`}
                  >
                    {p === "all" ? (isTe ? "అన్నీ (119)" : "All (119)") : p}
                  </button>
                ))}
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                  <input
                    value={acSearch}
                    onChange={(e) => setAcSearch(e.target.value)}
                    placeholder={isTe ? "నియోజకవర్గం / ఎమ్మెల్యే…" : "Filter 119 MLAs…"}
                    className="w-full rounded-xl border border-line-strong bg-surface-muted py-1.5 pl-8 pr-3 text-xs font-semibold text-ink outline-none focus:border-accent"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredAcs.map((ac) => (
                <div
                  key={ac.acNo}
                  className="overflow-hidden rounded-2xl border border-line bg-surface-muted/60"
                >
                  <div className="h-1 w-full" style={{ backgroundColor: PARTIES[ac.party].color }} />
                  <div className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-ink">
                          #{ac.acNo} {isTe ? ac.nameTe : ac.nameEn}
                          {ac.reserved ? ` (${ac.reserved})` : ""}
                        </div>
                        <div className="truncate text-[11px] font-semibold text-ink-muted">
                          {ac.winnerEn}
                        </div>
                      </div>
                      <PartyFlag party={ac.party} size="xs" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ALL 17 Lok Sabha Constituencies (on Lok Sabha tab) */}
        {tab === "loksabha" && (
          <section className="rounded-3xl border border-line bg-surface p-6 shadow-sm">
            <div className="mb-4">
              <div className="text-xs font-bold uppercase tracking-wider text-link">
                {isTe ? "మొత్తం 17 తెలంగాణ లోక్‌సభ స్థానాలు (2024 ECI)" : "All 17 Telangana Lok Sabha Constituencies (2024 ECI)"}
              </div>
              <h2 className="mt-0.5 text-lg font-black text-ink">
                {isTe ? "2024 ఎంపీ విజేతలు & మెజారిటీలు" : "2024 MP Winners & Victory Margins"}
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {TG_LOKSABHA_17.map((ls) => (
                <div key={ls.lsNo} className="overflow-hidden rounded-2xl border border-line bg-surface-muted/60">
                  <div className="h-1.5 w-full" style={{ backgroundColor: PARTIES[ls.party].color }} />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-ink">
                          #{ls.lsNo} {isTe ? ls.nameTe : ls.nameEn}
                          {ls.reserved ? ` (${ls.reserved})` : ""}
                        </div>
                        <div className="text-xs font-semibold text-ink-muted">{ls.winnerEn}</div>
                      </div>
                      <PartyFlag party={ls.party} size="sm" />
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span
                        className="rounded px-2 py-0.5 font-black"
                        style={{ backgroundColor: PARTIES[ls.party].softBg, color: PARTIES[ls.party].tintText }}
                      >
                        {ls.party}
                      </span>
                      <span className="font-mono-num font-extrabold text-emerald-700 dark:text-emerald-400">
                        +{formatNumber(ls.margin)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Key Marquee Seats */}
        {marqueeRaces.length > 0 && (
          <section>
            <div className="mb-4">
              <div className="text-xs font-bold uppercase tracking-wider text-link">
                {isTe ? "తెలంగాణ ప్రముఖ నియోజకవర్గాలు" : "High-Profile Telangana Contests"}
              </div>
              <h2 className="mt-0.5 text-xl font-black text-ink">
                {tab === "assembly"
                  ? isTe ? "2023 అసెంబ్లీ ప్రముఖ స్థానాలు" : "2023 Assembly Marquee Seats"
                  : isTe ? "2024 లోక్‌సభ ప్రముఖ స్థానాలు" : "2024 Lok Sabha Marquee Seats"}
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {marqueeRaces.map((r) => (
                <div
                  key={r.id}
                  className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="h-1.5 w-full" style={{ backgroundColor: PARTIES[r.party].color }} />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-black text-ink">{isTe ? r.nameTe : r.nameEn}</div>
                        <div className="text-[11px] font-semibold text-ink-muted">
                          {isTe ? r.districtTe : r.districtEn} · {r.year}
                        </div>
                      </div>
                      <PartyFlag party={r.party} size="md" />
                    </div>
                    <div className="mt-3 rounded-xl bg-surface-muted p-3">
                      <div className="text-xs font-black text-ink">{isTe ? r.winnerTe : r.winnerEn}</div>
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
                    <div className="mt-2 truncate text-[11px] text-ink-muted">
                      {isTe ? "సమీప ప్రత్యర్థి:" : "Runner-up:"} {r.runnerUpEn} ({PARTIES[r.runnerUpParty].shortEn})
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Interactive All 33 Telangana Districts Directory (Click any District to filter Explorer!) */}
        <section
          id="tg-districts"
          className="scroll-mt-24 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-link">
                <MapPin className="h-3.5 w-3.5" />
                <span>{isTe ? "తెలంగాణ 33 జిల్లాలు (క్లిక్ చేసి ఫలితాలు చూడండి)" : "All 33 Telangana Districts (Click to Filter Explorer)"}</span>
              </div>
              <h2 className="mt-0.5 text-lg font-black text-ink">
                {tab === "panchayat"
                  ? isTe ? "జిల్లాల వారీగా 2025 గ్రామ పంచాయతీ ఫలితాలు" : "District-Wise 2025 Gram Panchayat Standings"
                  : isTe ? "జిల్లాల వారీగా అసెంబ్లీ స్థానాలు & 2023 ఆధిక్యం" : "District-Wise Assembly Seats & 2023 Dominant Party"}
              </h2>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                value={districtSearch}
                onChange={(e) => setDistrictSearch(e.target.value)}
                placeholder={isTe ? "జిల్లా పేరు వెతకండి…" : "Filter 33 districts…"}
                className="w-full rounded-xl border border-line-strong bg-surface-muted py-2 pl-9 pr-3 text-xs font-semibold text-ink outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {filteredDistricts.map((d) => {
              const dGp = gpBundle.byDistrict[d.slug]?.[0];
              let leadParty: PartyCode = d.dominant2023;
              if (tab === "panchayat" && dGp) {
                const top = (Object.entries(dGp.byParty) as Array<[PartyCode, number]>).sort(
                  (a, b) => b[1] - a[1]
                )[0];
                if (top) leadParty = top[0];
              }
              return (
                <button
                  key={d.slug}
                  type="button"
                  onClick={() => jumpToDistrict(d.slug)}
                  className="rounded-2xl border border-line bg-surface-muted/70 p-3 text-left transition hover:border-link hover:bg-surface-muted"
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="truncate text-xs font-black text-ink">
                      {isTe ? d.nameTe : d.nameEn}
                    </div>
                    <PartyFlag party={leadParty} size="xs" />
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-ink-muted">
                    {tab === "panchayat" && dGp
                      ? `${dGp.total} GPs · ${leadParty} ${dGp.byParty[leadParty] ?? 0}`
                      : `${d.assemblySeats} ${isTe ? "అసెంబ్లీ" : "MLAs"} · ${PARTIES[d.dominant2023].shortEn}`}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5-STATE DATA STATUS & ACCURACY LEGEND */}
        <DataStatusLegend state="TG" />

        {/* Optional bottom AdSense slot (renders nothing until configured in Vercel env) */}
        <AdSlot position="bottom" />

        {/* Bottom Verdict AI Banner (Mirrors AP Bottom AI CTA) */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#5D36FF] via-[#7858FF] to-[#A100C2] p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isTe ? "తీర్పు AI · తెలంగాణ విశ్లేషణ" : "Verdict AI · Telangana Analyst"}</span>
              </div>
              <h2 className="mt-2.5 text-2xl font-black tracking-tight sm:text-3xl">
                {isTe
                  ? "తెలంగాణ గ్రామాలు, మండలాలు, GHMC & అసెంబ్లీ గురించి AI ని అడగండి"
                  : "Ask Verdict AI about any Telangana village, mandal, GHMC ward or MLA"}
              </h2>
              <p className="mt-1.5 text-sm text-white/85">
                {isTe
                  ? "ఉదా: 'తెలంగాణ 31 జిల్లాల పంచాయతీ 2025 శాతం చూపించు', 'సిద్దిపేట జిల్లా ఫలితాలు', 'కొడంగల్ ఎమ్మెల్యే ఎవరు?'"
                  : "Try: 'Telangana district-wise 2025 panchayat percentages', 'Siddipet district results', 'Who won Kodangal?'"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() =>
                  openAI(
                    isTe
                      ? "తెలంగాణ జిల్లాల వారీగా 2025 పంచాయతీ ఫలితాల శాతం చూపించు"
                      : "Show Telangana district-wise 2025 gram panchayat percentages"
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#4a25ea] shadow-sm transition hover:bg-white/90"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isTe ? "AI చాట్ ప్రారంభించండి" : "Open Verdict AI"}</span>
              </button>
              <Link
                href="/ai"
                className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
              >
                <span>{isTe ? "ఫుల్ పేజీ" : "Full AI View"}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
