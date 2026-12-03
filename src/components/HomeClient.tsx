"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Sparkles,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Info,
  LayoutGrid,
  TableProperties,
  X,
  RefreshCw,
  ExternalLink,
  Newspaper,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import {
  ELECTION_TYPE_LABELS,
  formatNumber,
  PARTIES,
  STATUS_LABELS,
} from "@/lib/parties";
import {
  deriveTally,
  deriveTallyFromSummaries,
  districtLeadsFromPanchayatSeed,
  districtLeadsFromSummaries,
  districtLeadsFromRaces,
  districtLeadsFromSeats2024,
  isCountable,
  isFinalStatus,
  topParty,
  type DistrictLeadMap,
  type LeadBasis,
} from "@/lib/tally";
import type { LiveWebUpdate } from "@/lib/live-feed";
import { activeLiveWindow, clientPollMs } from "@/lib/live-schedule";
import { foldIntoMapDistricts } from "@/lib/panchayat-districts";
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  MunicipalSubType,
  ParishadSubType,
  PartyCode,
  StatewideTally,
  TallyBook,
  WardSummary,
} from "@/types/election";
import { usePortal } from "@/components/PortalProvider";
import { BreakingTicker } from "@/components/BreakingTicker";
import { HemicycleChart } from "@/components/HemicycleChart";
import { RaceCard } from "@/components/RaceCard";
import { PartyScoreboardCards } from "@/components/PartyScoreboardCards";
import { SarpanchExplorer } from "@/components/SarpanchExplorer";
import { SarpanchInsights } from "@/components/SarpanchInsights";
import { AdSlot } from "@/components/AdSlot";
import type { SarpanchTreeDistrict } from "@/types/election";
import type { GpTallyBucket, GpVillageRow } from "@/lib/unofficial/gp-feed";
import {
  AnalyticsSuite,
  Phase3Countdown,
  PHASE3_POLL_START_MS,
} from "@/components/AnalyticsSuite";
import { APDistrictMap } from "@/components/APDistrictMap";
import { PartyFlag } from "@/components/PartyFlag";
import { PartySymbol } from "@/components/PartySymbol";
import { WARD_BODY_INDEX } from "@/data/ward-bodies.index";
import { ZpChairsSection } from "@/components/ZpChairsSection";
import { MunicipalTreeExplorer } from "@/components/MunicipalTreeExplorer";
import { DataStatusLegend } from "@/components/DataStatusLegend";

/** Urban bodies with a ward-by-ward page (/municipal/[slug]); slugs match the per-body summary slugs. */
const AP_WARD_PAGES: ReadonlySet<string> = new Set(WARD_BODY_INDEX.filter((b) => b.state === "AP").map((b) => b.slug));

interface Props {
  races: ElectionRace[];
  tallies: Record<ElectionType, StatewideTally>;
  tallyBook: TallyBook;
  /** 2026 per-body results: urban wards, ZPTC, MPTC (unofficial, refreshed daily) */
  wardSummaries: WardSummary[];
  unofficialStatus: {
    refreshedAt: string;
    sources: Array<{ name: string; url: string; ok: boolean; mode: "live" | "snapshot" | "manual"; upstreamUpdated?: string | null }>;
  };
  districts: DistrictInfo[];
  bulletins: Array<{
    id: string;
    textEn: string;
    textTe: string;
    raceSlug?: string;
  }>;
  liveWebUpdates: LiveWebUpdate[];
  sarpanchTree: SarpanchTreeDistrict[];
  gpDistrictSummaries: {
    updated: string | null;
    byDistrict: Record<string, Record<0 | 1 | 2 | 3, GpTallyBucket>>;
  };
}

/**
 * Tabs grouped the way voters think about them: local bodies are run by the
 * AP State Election Commission (APSEC); Assembly & Lok Sabha by the ECI.
 */
const ELECTION_TAB_GROUPS: Array<{
  key: "local" | "general";
  en: string;
  te: string;
  authorityShort: string;
  authorityEn: string;
  authorityTe: string;
  tabs: ElectionType[];
}> = [
  {
    key: "local",
    en: "Local Bodies",
    te: "స్థానిక సంస్థలు",
    authorityShort: "APSEC",
    authorityEn: "Conducted by the AP State Election Commission",
    authorityTe: "రాష్ట్ర ఎన్నికల సంఘం నిర్వహణ",
    tabs: ["panchayat", "municipal", "mptc_zptc"],
  },
  {
    key: "general",
    en: "General Elections",
    te: "సాధారణ ఎన్నికలు",
    authorityShort: "ECI",
    authorityEn: "Conducted by the Election Commission of India",
    authorityTe: "భారత ఎన్నికల సంఘం నిర్వహణ",
    tabs: ["assembly", "loksabha"],
  },
];

const PARTY_FILTER_LIST: PartyCode[] = ["TDP", "YSRCP", "JSP", "BJP", "IND"];


const QUICK_SEARCH_CHIPS = [
  { en: "Undavalli", te: "ఉండవల్లి", q: "Undavalli" },
  { en: "Mangalagiri", te: "మంగళగిరి", q: "Mangalagiri" },
  { en: "Pithapuram", te: "పిఠాపురం", q: "Pithapuram" },
  { en: "Vizag Mayor", te: "విశాఖ మేయర్", q: "Visakhapatnam" },
  { en: "Kuppam", te: "కుప్పం", q: "Kuppam" },
  { en: "Pulivendula", te: "పులివెందుల", q: "Pulivendula" },
  { en: "Renigunta", te: "రేణిగుంట", q: "Renigunta" },
  { en: "Hindupur", te: "హిందూపురం", q: "Hindupur" },
];

export function HomeClient({
  races: initialRaces,
  tallies,
  tallyBook,
  wardSummaries: initialWardSummaries,
  unofficialStatus: initialUnofficialStatus,
  districts,
  bulletins,
  liveWebUpdates: initialWebUpdates,
  sarpanchTree,
  gpDistrictSummaries: initialGpDistrictSummaries,
}: Props) {
  const sampleMode = tallyBook.sampleMode;
  const { lang, openAI } = usePortal();
  const isTe = lang === "te";

  const [races, setRaces] = useState<ElectionRace[]>(initialRaces);
  const [loadedHistoricalKeys, setLoadedHistoricalKeys] = useState<Record<string, boolean>>({});
  const [loadingHistorical, setLoadingHistorical] = useState(false);
  const [wardSummaries, setWardSummaries] = useState<WardSummary[]>(initialWardSummaries);
  const [gpDistrictSummaries, setGpDistrictSummaries] = useState(initialGpDistrictSummaries);
  const [unofficialStatus, setUnofficialStatus] = useState(initialUnofficialStatus);
  const [liveWindow, setLiveWindow] = useState<ReturnType<typeof activeLiveWindow>>(null);
  const [liveUpdates, setLiveUpdates] = useState<LiveWebUpdate[]>(initialWebUpdates);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedLabel, setLastSyncedLabel] = useState<string>("");

  const [query, setQuery] = useState("");
  const [heroGpHits, setHeroGpHits] = useState<GpVillageRow[]>([]);
  const [heroGpSearching, setHeroGpSearching] = useState(false);
  const [heroGpJump, setHeroGpJump] = useState<GpVillageRow | null>(null);
  const [activeTab, setActiveTab] = useState<ElectionType>("panchayat");
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [municipalSubTab, setMunicipalSubTab] = useState<"all" | MunicipalSubType>("all");
  const [bodyKindFilter, setBodyKindFilter] = useState<"all" | "C" | "M" | "NP">("all");
  const [urbanPhaseFilter, setUrbanPhaseFilter] = useState<0 | 1 | 2>(0);
  const [urbanQuery, setUrbanQuery] = useState("");
  const [parishadSubTab, setParishadSubTab] = useState<"all" | ParishadSubType>("all");
  const [districtFilter, setDistrictFilter] = useState<string>("all");
  const [districtOpenNonce, setDistrictOpenNonce] = useState(0);
  const [insightScope, setInsightScope] = useState<{ districtSlug: string; acSlug?: string; mandalId?: string; nonce: number } | null>(null);
  const [mandalFilter, setMandalFilter] = useState<string>("all");
  const [partyFilter, setPartyFilter] = useState<PartyCode | "all">("all");
  const [phaseFilter, setPhaseFilter] = useState<0 | 1 | 2 | 3>(0);
  // Shared Sarpanch Insight links carry ?phase=0..3
  useEffect(() => {
    const ph = new URLSearchParams(window.location.search).get("phase");
    if (ph === "0" || ph === "1" || ph === "2" || ph === "3") setPhaseFilter(Number(ph) as 0 | 1 | 2 | 3);
  }, []);
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [showAllRaces, setShowAllRaces] = useState(false);
  const [combineAlliance, setCombineAlliance] = useState(false);

  // Automatic 60-second background live refresh (hits edge-cached /api/races & /api/live-feed)
  const refreshLiveData = async () => {
    setRefreshing(true);
    try {
      const [liveRes, feedRes] = await Promise.all([fetch("/api/live"), fetch("/api/live-feed")]);
      if (liveRes.ok) {
        const j = await liveRes.json();
        if (Array.isArray(j.races)) {
          // Historical results never change; replace only the live 2026 records.
          const live: ElectionRace[] = j.races;
          setRaces((prev) => [...prev.filter((r) => r.year !== 2026), ...live]);
        }
        if (Array.isArray(j.summaries)) setWardSummaries(j.summaries);
        if (j.gpDistrictSummaries?.byDistrict && Object.keys(j.gpDistrictSummaries.byDistrict).length > 0) {
          setGpDistrictSummaries(j.gpDistrictSummaries);
        }
        if (j.unofficialStatus?.refreshedAt) setUnofficialStatus(j.unofficialStatus);
        setLiveWindow(j.liveWindow ?? null);
      }
      if (feedRes.ok) {
        const f = await feedRes.json();
        if (Array.isArray(f.updates) && f.updates.length > 0) {
          setLiveUpdates(f.updates);
        }
      }
      setLastSyncedLabel(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } catch {
      // Keep current rendered data cleanly on transient network blip
    } finally {
      setRefreshing(false);
    }
  };

  // Keep open tabs current: every 30 s on counting days, every 5 h otherwise (lib/live-schedule.ts), and immediately
  // when someone comes back to the tab. Responses are CDN-cached, so many open tabs stay cheap.
  useEffect(() => {
    setLiveWindow(activeLiveWindow());
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(async () => {
        if (!document.hidden) await refreshLiveData();
        schedule();
      }, clientPollMs());
    };
    schedule();
    const onVisible = () => {
      if (!document.hidden) refreshLiveData();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedDistrict = useMemo(
    () => districts.find((d) => d.slug === districtFilter) ?? null,
    [districts, districtFilter]
  );

  // Lazy-load 2014/2019 historical races on demand when a user picks an older year pill
  // (keeps initial `/` payload ~750KB lighter on rural 4G mobile networks).
  useEffect(() => {
    if (selectedYear >= 2024) return;
    const key = `${activeTab}:${selectedYear}`;
    if (loadedHistoricalKeys[key]) return;
    let cancelled = false;
    setLoadingHistorical(true);
    fetch(`/api/races?type=${encodeURIComponent(activeTab)}&year=${selectedYear}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && Array.isArray(j?.races)) {
          setRaces((prev) => {
            const seen = new Set(prev.map((x) => x.id));
            const merged = [...prev];
            for (const item of j.races as ElectionRace[]) {
              if (!seen.has(item.id)) {
                seen.add(item.id);
                merged.push(item);
              }
            }
            return merged;
          });
          setLoadedHistoricalKeys((prev) => ({ ...prev, [key]: true }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingHistorical(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, selectedYear, loadedHistoricalKeys]);

  // Debounced live search across all 13,208 Gram Panchayats for the Hero Search box
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHeroGpHits([]);
      setHeroGpSearching(false);
      return;
    }
    let cancelled = false;
    setHeroGpSearching(true);
    const t = setTimeout(() => {
      fetch(`/api/sarpanch?q=${encodeURIComponent(q)}&phase=0`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!cancelled && Array.isArray(j?.hits)) setHeroGpHits(j.hits.slice(0, 6));
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setHeroGpSearching(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  // Instant Urban Local Body matches (all 123 Corporations, Municipalities & Nagar Panchayats)
  const urbanSearchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return wardSummaries
      .filter((w) => {
        if (w.level !== "urban") return false;
        const dist = districts.find((d) => d.slug === w.districtSlug);
        return [w.nameEn, w.nameTe, w.winnerName, w.winnerNameTe, dist?.nameEn, dist?.nameTe]
          .filter(Boolean)
          .some((s) => s!.toLowerCase().includes(q));
      })
      .slice(0, 4);
  }, [query, wardSummaries, districts]);

  // Instant mandal matches (all 656 ZPTC/MPTC mandals)
  const mandalSearchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const seen = new Set<string>();
    const out: Array<{ id: string; nameEn: string; districtSlug: string; party?: PartyCode; winnerName?: string }> = [];
    for (const w of wardSummaries) {
      if (w.level !== "zptc") continue;
      const id = w.slug.replace(/-zptc-2026$/, "");
      if (seen.has(id)) continue;
      if (w.nameEn.toLowerCase().includes(q) || id.includes(q)) {
        seen.add(id);
        const party = w.won ? (Object.keys(w.won)[0] as PartyCode | undefined) : undefined;
        out.push({ id, nameEn: w.nameEn, districtSlug: w.districtSlug, party, winnerName: w.winnerName });
        if (out.length >= 4) break;
      }
    }
    return out;
  }, [query, wardSummaries]);

  // Instant 1-box search across all villages, mandals, districts, constituencies & candidates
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
      .slice(0, 7);
  }, [query, races]);

  // Only suggest searches that actually return a recorded result.
  const quickChips = useMemo(
    () =>
      QUICK_SEARCH_CHIPS.filter((chip) => {
        const q = chip.q.toLowerCase();
        return races.some((r) =>
          [r.titleEn, r.villageEn, r.mandalEn, r.districtEn]
            .filter(Boolean)
            .some((v) => v!.toLowerCase().includes(q))
        );
      }).slice(0, 7),
    [races]
  );

  const availableYears = tallyBook.availableYears[activeTab];

  // Races in the current tab / year / sub-tab / phase scope (before district, mandal & party filters).
  const scopeRaces = useMemo(
    () =>
      races.filter((r) => {
        if (r.type !== activeTab || r.year !== selectedYear) return false;
        if (selectedYear === 2026 && activeTab === "municipal" && municipalSubTab !== "all" && r.subType !== municipalSubTab) {
          return false;
        }
        if (selectedYear === 2026 && activeTab === "mptc_zptc" && parishadSubTab !== "all" && r.subType !== parishadSubTab) {
          return false;
        }
        if (selectedYear === 2026 && activeTab === "panchayat" && phaseFilter !== 0 && r.phase !== phaseFilter) {
          return false;
        }
        return true;
      }),
    [races, activeTab, selectedYear, municipalSubTab, parishadSubTab, phaseFilter]
  );

  // Ward results for municipal 2026 (published per body): Corporators = corporations, Ward members = the rest.
  const scopeWardSummaries = useMemo((): WardSummary[] | null => {
    if (selectedYear !== 2026) return null;
    if (activeTab === "panchayat") {
      const gp = wardSummaries.filter((w) => w.level === "gp");
      return phaseFilter === 0 ? gp : gp.filter((w) => w.gpPhase === phaseFilter);
    }
    if (activeTab === "mptc_zptc") {
      if (parishadSubTab === "zptc") return wardSummaries.filter((w) => w.level === "zptc");
      if (parishadSubTab === "mptc") return wardSummaries.filter((w) => w.level === "mptc");
      return wardSummaries.filter((w) => w.level === "zptc" || w.level === "mptc");
    }
    if (activeTab !== "municipal" || municipalSubTab === "mayor") return null;
    const urban = wardSummaries.filter((w) => w.level === "urban");
    if (municipalSubTab === "corporator") return urban.filter((w) => w.kind === "C");
    if (municipalSubTab === "ward") return urban.filter((w) => w.kind !== "C");
    return urban;
  }, [activeTab, selectedYear, municipalSubTab, parishadSubTab, phaseFilter, wardSummaries]);

  // Real body / ward counts for the 2026 urban polls (both phases), from the per-body results.
  const urbanCounts = useMemo(() => {
    const urban = wardSummaries.filter((w) => w.level === "urban");
    const c = { bodies: urban.length, corps: 0, munis: 0, nps: 0, wards: 0, corpWards: 0, otherWards: 0 };
    for (const w of urban) {
      c.wards += w.wards;
      if (w.kind === "C") {
        c.corps += 1;
        c.corpWards += w.wards;
      } else {
        c.otherWards += w.wards;
        if (w.kind === "M") c.munis += 1;
        else c.nps += 1;
      }
    }
    return c;
  }, [wardSummaries]);

  const activeTally: StatewideTally = useMemo(() => {
    const histKey = `${activeTab}:${selectedYear}`;
    let base: StatewideTally | undefined = tallyBook.historical[histKey];
    if (!base) {
      if (activeTab === "panchayat") base = tallyBook.panchayatPhases[phaseFilter];
      else if (activeTab === "municipal") base = tallyBook.municipalSubs[municipalSubTab];
      else if (activeTab === "mptc_zptc") base = tallyBook.parishadSubs[parishadSubTab];
      else base = tallies[activeTab];
    }
    if (!base.deriveFromRaces) return base;
    // Live local-body tallies are always recomputed from the latest recorded results.
    // Official results win; if none exist yet, fall back to a clearly labelled UNOFFICIAL tally.
    const official = deriveTally(base, scopeRaces, "official");
    if ((official.recordedCount ?? 0) > 0) return official;

    const unofficial = scopeWardSummaries
      ? deriveTallyFromSummaries(base, scopeWardSummaries, { useTemplateTotal: activeTab !== "municipal" })
      : deriveTally(base, scopeRaces, "unofficial");

    // For 2026 Panchayat, merge live 13,208-GP district summaries per phase with any fresher
    // manual Counting Room (reported_tallies) entry so Phase 3 updates show on both Phase 3 & All Phases.
    if (activeTab === "panchayat" && selectedYear === 2026 && Object.keys(gpDistrictSummaries.byDistrict).length > 0) {
      const phasesToSum: Array<1 | 2 | 3> = phaseFilter === 0 ? [1, 2, 3] : [phaseFilter];
      let total = 0;
      let declared = 0;
      const partyTotals: Partial<Record<PartyCode, number>> = {};

      for (const ph of phasesToSum) {
        let phTotal = 0;
        let phDeclared = 0;
        const phParty: Partial<Record<PartyCode, number>> = {};
        for (const dPhases of Object.values(gpDistrictSummaries.byDistrict)) {
          const b = dPhases[ph];
          if (!b) continue;
          phTotal += b.total;
          phDeclared += b.declared;
          for (const [p, n] of Object.entries(b.byParty) as Array<[PartyCode, number]>) {
            phParty[p] = (phParty[p] ?? 0) + n;
          }
        }
        const manual = wardSummaries.find((w) => w.level === "gp" && w.gpPhase === ph && w.won);
        const manualDeclared = manual ? manual.wards : 0;
        if (manual && manual.won && manualDeclared > phDeclared) {
          total += phTotal || manualDeclared;
          declared += manualDeclared;
          for (const [p, n] of Object.entries(manual.won) as Array<[PartyCode, number]>) {
            if (n > 0) partyTotals[p] = (partyTotals[p] ?? 0) + n;
          }
        } else {
          total += phTotal;
          declared += phDeclared;
          for (const [p, n] of Object.entries(phParty) as Array<[PartyCode, number]>) {
            partyTotals[p] = (partyTotals[p] ?? 0) + n;
          }
        }
      }

      if (declared > 0) {
        const standings = (Object.entries(partyTotals) as Array<[PartyCode, number]>)
          .filter(([, n]) => n > 0)
          .sort((a, b) => b[1] - a[1])
          .map(([party, won]) => ({
            party,
            won,
            leading: 0,
            voteShare: Math.round((won / declared) * 1000) / 10,
            prevSeats: 0,
          }));
        return {
          ...base,
          totalSeats: total || base.totalSeats,
          declaredSeats: declared,
          majorityMark: Math.floor((total || base.totalSeats) / 2) + 1,
          isUnofficial: true,
          recordedCount: declared,
          hasBaseline: false,
          standings,
        };
      }
    }

    return (unofficial.recordedCount ?? 0) > 0 ? unofficial : official;
  }, [activeTab, selectedYear, phaseFilter, municipalSubTab, parishadSubTab, tallies, tallyBook, scopeRaces, scopeWardSummaries, gpDistrictSummaries, wardSummaries]);

  // Per-district party lead for map / region chart / district grid — with an explicit basis label.
  const { districtLeads, leadBasis } = useMemo((): {
    districtLeads: DistrictLeadMap;
    leadBasis: LeadBasis;
  } => {
    if (activeTab === "assembly" && selectedYear === 2024) {
      return {
        districtLeads: districtLeadsFromSeats2024(districts),
        leadBasis: {
          en: "2024 Assembly seats won per district (ECI certified)",
          te: "2024 అసెంబ్లీ — జిల్లాల వారీగా గెలిచిన స్థానాలు (ఈసీఐ ధృవీకరణ)",
        },
      };
    }
    if (sampleMode && activeTab === "panchayat" && selectedYear === 2026) {
      return {
        districtLeads: districtLeadsFromPanchayatSeed(districts),
        leadBasis: { en: "SAMPLE DATA — not real results", te: "నమూనా డేటా — నిజమైన ఫలితాలు కావు" },
      };
    }
    if (activeTab === "panchayat" && selectedYear === 2026 && Object.keys(gpDistrictSummaries.byDistrict).length > 0) {
      const map: DistrictLeadMap = {};
      let totalDeclared = 0;
      // This grid follows the 26-district map: fold Markapuram / Polavaram back into Prakasam / ASR.
      const onMap = foldIntoMapDistricts(gpDistrictSummaries.byDistrict);
      for (const d of districts) {
        const b = onMap[d.slug]?.[phaseFilter];
        const counted = b?.declared ?? 0;
        totalDeclared += counted;
        map[d.slug] = {
          counted,
          final: counted,
          total: b?.total ?? d.panchayats,
          counts: { ...(b?.byParty ?? {}) },
        };
      }
      if (totalDeclared > 0) {
        return {
          districtLeads: map,
          leadBasis: {
            en: `UNOFFICIAL — ${formatNumber(totalDeclared)} party-backed Sarpanch results across 26 districts (Trusted media sources)`,
            te: `అనధికారికం — 26 జిల్లాల్లో ${formatNumber(totalDeclared)} సర్పంచ్ ఫలితాలు (విశ్వసనీయ మీడియా మూలాలు)`,
          },
        };
      }
    }
    if (activeTally.isUnofficial && scopeWardSummaries) {
      const wards = activeTally.declaredSeats;
      return {
        districtLeads: districtLeadsFromSummaries(districts, scopeWardSummaries),
        leadBasis: {
          en:
            activeTab === "panchayat"
              ? "UNOFFICIAL — sarpanch tallies are reported statewide only; no district breakdown is published"
              : `UNOFFICIAL — ${formatNumber(wards)} results compiled from news reports (not SEC-certified)`,
          te:
            activeTab === "panchayat"
              ? "అనధికారికం — సర్పంచ్ ఫలితాలు రాష్ట్ర స్థాయిలో మాత్రమే నివేదించబడ్డాయి; జిల్లాల వారీ వివరాలు అందుబాటులో లేవు"
              : `అనధికారికం — వార్తా నివేదికల ఆధారంగా ${formatNumber(wards)} ఫలితాలు (SEC ధృవీకరణ కాదు)`,
        },
      };
    }
    const mode = activeTally.isUnofficial ? "unofficial" : "official";
    const recorded = scopeRaces.filter(
      (r) => isCountable(r, mode) && (isFinalStatus(r.status) || r.status === "leading" || r.status === "counting")
    ).length;
    return {
      districtLeads: districtLeadsFromRaces(
        districts,
        scopeRaces,
        activeTab === "panchayat" ? (d) => d.panchayats : () => 0,
        mode
      ),
      leadBasis: activeTally.isUnofficial
        ? {
            en: `UNOFFICIAL — ${formatNumber(recorded)} ${selectedYear} results compiled from news reports (not SEC-certified)`,
            te: `అనధికారికం — వార్తా నివేదికల ఆధారంగా ${formatNumber(recorded)} ${selectedYear} ఫలితాలు (SEC ధృవీకరణ కాదు)`,
          }
        : {
            en: `Based on ${formatNumber(recorded)} officially declared ${selectedYear} result${recorded === 1 ? "" : "s"}`,
            te: `అధికారికంగా ప్రకటించిన ${formatNumber(recorded)} ${selectedYear} ఫలితాల ఆధారంగా`,
          },
    };
  }, [activeTab, selectedYear, phaseFilter, districts, scopeRaces, sampleMode, activeTally, scopeWardSummaries, gpDistrictSummaries]);

  // Precompute statewide Phase 1 / 2 / 3 GP totals + active phase unopposed count for charts
  const { gpPhaseTotals, gpUnopposedForPhase } = useMemo(() => {
    const empty = (): GpTallyBucket => ({ total: 0, declared: 0, unopposed: 0, byParty: {} });
    const totals: Record<1 | 2 | 3, GpTallyBucket> = { 1: empty(), 2: empty(), 3: empty() };
    let unop = 0;
    for (const dPhases of Object.values(gpDistrictSummaries.byDistrict)) {
      unop += dPhases[phaseFilter]?.unopposed ?? 0;
      for (const ph of [1, 2, 3] as const) {
        const b = dPhases[ph];
        if (!b) continue;
        totals[ph].total += b.total;
        totals[ph].declared += b.declared;
        totals[ph].unopposed += b.unopposed;
        for (const [p, n] of Object.entries(b.byParty) as Array<[PartyCode, number]>) {
          totals[ph].byParty[p] = (totals[ph].byParty[p] ?? 0) + n;
        }
      }
    }
    for (const ph of [1, 2, 3] as const) {
      const manual = wardSummaries.find((w) => w.level === "gp" && w.gpPhase === ph && w.won);
      if (manual && manual.won && manual.wards > totals[ph].declared) {
        totals[ph].declared = manual.wards;
        totals[ph].byParty = { ...manual.won };
      }
    }
    return { gpPhaseTotals: totals, gpUnopposedForPhase: unop };
  }, [gpDistrictSummaries, phaseFilter, wardSummaries]);

  // The 26-district sarpanch grid is only useful when some district actually has results.
  const hasDistrictPanchayatData = useMemo(
    () => sampleMode || Object.values(districtLeads).some((l) => l.counted > 0),
    [sampleMode, districtLeads]
  );

  // Sarpanch results so far exist only as statewide phase totals: no district map, no village cards.
  // In that state the empty map / explorer are hidden and one notice explains what is available.
  const panchayatStatewideOnly =
    activeTab === "panchayat" && selectedYear === 2026 && !hasDistrictPanchayatData && scopeRaces.length === 0;

  // Declared / in-progress counts per panchayat phase, from recorded races + live GP phase totals.
  const phaseProgress = useMemo(() => {
    const out: Record<0 | 1 | 2 | 3, { declared: number; counting: number; reported?: boolean }> = {
      0: { declared: 0, counting: 0 },
      1: { declared: 0, counting: 0 },
      2: { declared: 0, counting: 0 },
      3: { declared: 0, counting: 0 },
    };
    for (const r of races) {
      if (r.type !== "panchayat" || r.year !== 2026 || !isCountable(r)) continue;
      const bucketKeys: Array<0 | 1 | 2 | 3> = r.phase ? [0, r.phase] : [0];
      for (const k of bucketKeys) {
        if (isFinalStatus(r.status)) out[k].declared += 1;
        else if (r.status === "leading" || r.status === "counting") out[k].counting += 1;
      }
    }
    if (out[0].declared === 0 && out[0].counting === 0) {
      let sumDeclared = 0;
      for (const ph of [1, 2, 3] as const) {
        const gpDec = gpPhaseTotals[ph]?.declared ?? 0;
        if (gpDec > 0) {
          out[ph].declared = gpDec;
          out[ph].reported = true;
          sumDeclared += gpDec;
        }
      }
      if (sumDeclared > 0) {
        out[0].declared = sumDeclared;
        out[0].reported = true;
      } else {
        for (const w of wardSummaries) {
          if (w.level !== "gp" || !w.gpPhase || !w.won) continue;
          const n = Object.values(w.won).reduce((a, b) => a + (b ?? 0), 0);
          out[w.gpPhase].declared += n;
          out[0].declared += n;
          out[w.gpPhase].reported = true;
          out[0].reported = true;
        }
      }
    }
    return out;
  }, [races, wardSummaries, gpPhaseTotals]);

  // All Mandals available inside the currently selected district (for selected phase)
  const districtMandals = useMemo(() => {
    if (districtFilter === "all") return [];
    const map = new Map<
      string,
      {
        key: string;
        en: string;
        te: string;
        phase?: 1 | 2 | 3;
        count: number;
        partyCounts: Partial<Record<PartyCode, number>>;
      }
    >();
    for (const r of scopeRaces) {
      if (r.districtSlug !== districtFilter) continue;
      const mEn = r.mandalEn || r.districtEn;
      const mTe = r.mandalTe || mEn;
      const key = mEn.toLowerCase();
      const top = [...r.candidates].sort((a, b) => b.votes - a.votes)[0];
      const existing = map.get(key) ?? {
        key,
        en: mEn,
        te: mTe,
        phase: r.phase,
        count: 0,
        partyCounts: {},
      };
      existing.count += 1;
      if (top) {
        existing.partyCounts[top.party] = (existing.partyCounts[top.party] ?? 0) + 1;
      }
      map.set(key, existing);
    }
    return Array.from(map.values()).sort((a, b) => (a.phase ?? 9) - (b.phase ?? 9));
  }, [scopeRaces, districtFilter]);

  const filteredRaces = useMemo(() => {
    return scopeRaces.filter((r) => {
      if (districtFilter !== "all" && r.districtSlug !== districtFilter) {
        return false;
      }
      if (mandalFilter !== "all") {
        const mKey = (r.mandalEn || r.districtEn).toLowerCase();
        if (mKey !== mandalFilter) return false;
      }
      if (partyFilter !== "all") {
        const top = [...r.candidates].sort((a, b) => b.votes - a.votes)[0];
        if (!top || top.party !== partyFilter) return false;
      }
      return true;
    });
  }, [scopeRaces, districtFilter, mandalFilter, partyFilter]);

  // Group filtered panchayat races by Mandal for crisp Mandal -> Village/Sarpanch viewing
  const mandalGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        mandalEn: string;
        mandalTe: string;
        districtEn: string;
        districtTe: string;
        phase?: 1 | 2 | 3;
        races: ElectionRace[];
      }
    >();
    for (const r of filteredRaces) {
      const mEn = r.mandalEn || r.districtEn;
      const mTe = r.mandalTe || mEn;
      const key = `${r.districtSlug}::${mEn.toLowerCase()}`;
      const existing = groups.get(key) ?? {
        mandalEn: mEn,
        mandalTe: mTe,
        districtEn: r.districtEn,
        districtTe: r.districtTe,
        phase: r.phase,
        races: [],
      };
      existing.races.push(r);
      groups.set(key, existing);
    }
    return Array.from(groups.values());
  }, [filteredRaces]);

  const visibleRaces = useMemo(() => {
    if (districtFilter !== "all" || showAllRaces) return filteredRaces;
    return filteredRaces.slice(0, 12);
  }, [filteredRaces, districtFilter, showAllRaces]);

  const standingsDisplay = useMemo(() => {
    if (!combineAlliance) {
      // Merge IND into OTH so there is always a single clean "Others & Independents" row/card
      const merged = new Map<
        PartyCode,
        { party: PartyCode; won: number; leading: number; voteShare: number; prevSeats: number }
      >();
      for (const s of activeTally.standings) {
        const key: PartyCode = s.party === "IND" ? "OTH" : s.party;
        const cur = merged.get(key) ?? { party: key, won: 0, leading: 0, voteShare: 0, prevSeats: 0 };
        cur.won += s.won;
        cur.leading += s.leading;
        cur.voteShare = Math.round((cur.voteShare + s.voteShare) * 10) / 10;
        cur.prevSeats += s.prevSeats;
        merged.set(key, cur);
      }
      return Array.from(merged.values())
        .sort((a, b) => b.won + b.leading - (a.won + a.leading))
        .map((s) => ({
          key: s.party,
          party: s.party,
          labelEn: PARTIES[s.party].nameEn,
          labelTe: PARTIES[s.party].nameTe,
          shortEn: PARTIES[s.party].shortEn,
          shortTe: PARTIES[s.party].shortTe,
          color: PARTIES[s.party].color,
          badgeBg: PARTIES[s.party].badgeBg,
          badgeText: PARTIES[s.party].badgeText,
          won: s.won,
          leading: s.leading,
          voteShare: s.voteShare,
          swing: s.won + s.leading - s.prevSeats,
        }));
    }

    const groups = {
      NDA: {
        key: "NDA",
        party: "TDP" as PartyCode,
        labelEn: "NDA Alliance (TDP + JSP + BJP)",
        labelTe: "ఎన్డీఏ కూటమి (టీడీపీ + జనసేన + బీజేపీ)",
        shortEn: "Kutami · NDA",
        shortTe: "కూటమి (NDA)",
        color: "#F5C400",
        badgeBg: "#F5C400",
        badgeText: "#111827",
        won: 0,
        leading: 0,
        voteShare: 0,
        prevSeats: 0,
      },
      YSRCP: {
        key: "YSRCP",
        party: "YSRCP" as PartyCode,
        labelEn: "YSR Congress Party",
        labelTe: "వైఎస్ఆర్ కాంగ్రెస్ పార్టీ",
        shortEn: "YSRCP",
        shortTe: "వైఎస్ఆర్సీపీ",
        color: "#0B5ED7",
        badgeBg: "#0B5ED7",
        badgeText: "#FFFFFF",
        won: 0,
        leading: 0,
        voteShare: 0,
        prevSeats: 0,
      },
      OTH: {
        key: "OTH",
        party: "OTH" as PartyCode,
        labelEn: "Others & Independents",
        labelTe: "స్వతంత్ర అభ్యర్థులు · ఇతరులు",
        shortEn: "Others",
        shortTe: "ఇతరులు",
        color: "#334155",
        badgeBg: "#334155",
        badgeText: "#FFFFFF",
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

  // Swing needs a verified previous-election baseline; derived live tallies don't have one.
  const showSwing = activeTally.hasBaseline !== false;

  const handleSelectDistrict = (slug: string) => {
    setDistrictFilter(slug);
    setMandalFilter("all");
    setPartyFilter("all");
    const el = document.getElementById("results-explorer");
    if (el && slug !== "all") {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div>
      <BreakingTicker bulletins={bulletins} />

      {sampleMode && (
        <div
          role="alert"
          className="border-b-2 border-rose-600 bg-rose-50 px-4 py-2.5 text-center text-xs font-extrabold text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 sm:text-sm"
        >
          <AlertTriangle className="mr-1.5 inline h-4 w-4 -translate-y-px" />
          {isTe
            ? "నమూనా (డెమో) మోడ్ — 2026 & 2021 స్థానిక సంస్థల సంఖ్యలు కల్పితమైనవి, నిజమైన ఫలితాలు కావు. ప్రజలకు చూపించవద్దు."
            : "SAMPLE / DEMO MODE — 2026 & 2021 local-body numbers on this page are made up and are NOT real results. Do not share."}
        </div>
      )}

      {/* HERO + INSTANT 1-BOX VILLAGE SEARCH (Personal Portal Ice-Blue / Sapphire-Violet Aurora Theme) */}
      <section className="relative z-20 border-b border-line/80 bg-gradient-to-b from-[#e9eef7]/90 via-[#f4f7fc] to-[#f4f7fc] py-9 dark:from-[#0b1a33] dark:via-[#071226] dark:to-[#071226] sm:py-13">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-28 left-1/3 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-[#0070f2]/12 blur-3xl dark:bg-[#2e9bff]/15" />
          <div className="absolute -top-20 left-2/3 h-72 w-[30rem] -translate-x-1/2 rounded-full bg-[#7a3fe0]/12 blur-3xl dark:bg-[#8f5cff]/16" />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#0070f2]/20 bg-surface/90 px-3.5 py-1 text-xs font-bold text-[#121a2e] shadow-xs backdrop-blur-sm dark:border-[#4da6ff]/25 dark:text-[#eef2fa]">
            <span className="live-dot h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              {isTe
                ? "ఆంధ్రప్రదేశ్ లైవ్ · 26 జిల్లాలు · 656 మండలాలు · 13,208 పంచాయతీలు"
                : "Andhra Pradesh Live · 26 Districts · 656 Mandals · 13,208 Panchayats"}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-black leading-snug tracking-tight text-[#121a2e] dark:text-[#eef2fa] sm:text-5xl sm:leading-snug">
            {isTe ? (
              <>
                <span className="font-telugu">ఆంధ్రప్రదేశ్ ఎన్నికల ఫలితాలు — </span>
                <span className="inline-block bg-gradient-to-r from-[#0070f2] via-[#5b5ef2] to-[#b83adb] bg-clip-text py-2 leading-normal text-transparent dark:from-[#2e9bff] dark:via-[#8f5cff] dark:to-[#d25bef]">
                  మన ఊరి తీర్పు
                </span>
              </>
            ) : (
              <>
                Andhra Pradesh{" "}
                <span className="bg-gradient-to-r from-[#0070f2] via-[#5b5ef2] to-[#b83adb] bg-clip-text text-transparent dark:from-[#2e9bff] dark:via-[#8f5cff] dark:to-[#d25bef]">
                  Election Results
                </span>
              </>
            )}
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm font-medium text-[#434f68] dark:text-[#b2bdd2] sm:text-base">
            {isTe
              ? "మీ గ్రామం, సర్పంచ్, మండలం, మున్సిపాలిటీ లేదా నియోజకవర్గం ఫలితాన్ని సెకన్లలో చూడండి — పార్టీల వారీగా ఓట్లు, మెజారిటీ & WhatsApp రిజల్ట్ కార్డ్."
              : "Search your village Sarpanch, Municipal Mayor, ZPTC, MLA, or MP result in seconds — authentic party tallies, margins & WhatsApp result cards."}
          </p>

          {/* 1-Box Instant Search Bar */}
          <div className="mx-auto mt-7 max-w-2xl text-left">
            <div className="relative">
            <div className="flex items-center gap-2 rounded-2xl border-2 border-[#14213a]/15 bg-surface px-4 py-2.5 shadow-lg shadow-[#14213a]/8 transition focus-within:border-[#0070f2] focus-within:ring-4 focus-within:ring-[#0070f2]/15 dark:border-white/15 dark:shadow-black/40 dark:focus-within:border-[#4da6ff]">
              <Search className="h-5 w-5 shrink-0 text-[#0070f2] dark:text-[#4da6ff]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isTe
                    ? "మీ ఊరు, మండలం, జిల్లా లేదా అభ్యర్థి పేరు టైప్ చేయండి (ఉదా: కుప్పం, మంగళగిరి, పిఠాపురం)..."
                    : "Search village, Sarpanch, mandal, district, or constituency (e.g. Kuppam, Mangalagiri)..."
                }
                className="w-full bg-transparent py-1 text-base font-medium text-ink outline-none placeholder:text-slate-400"
                aria-label="Search village or constituency"
              />
              <button
                type="button"
                onClick={() => openAI(query.trim() || undefined)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5D36FF] via-[#7858FF] to-[#A100C2] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm shadow-[#5D36FF]/30 transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5 text-white" />
                <span className="hidden sm:inline">
                  {isTe ? "AI అడగండి" : "Ask AI"}
                </span>
              </button>
            </div>

            {/* Instant Search Dropdown (13,208 Villages + 656 Mandals + 175 Constituencies) */}
            {query.trim().length > 0 && (
              <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[420px] overflow-y-auto rounded-2xl border border-line bg-surface shadow-2xl ring-1 ring-black/5">
                {searchMatches.length > 0 || heroGpHits.length > 0 || mandalSearchMatches.length > 0 || urbanSearchMatches.length > 0 ? (
                  <div className="divide-y divide-line">
                    {/* 123 Urban Local Bodies (Municipal Corporations, Municipalities & NPs) */}
                    {urbanSearchMatches.length > 0 && (
                      <div>
                        <div className="bg-surface-strong px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          {isTe ? "పట్టణ స్థానిక సంస్థలు — వార్డులు & మేయర్ (2026)" : "Urban Local Bodies — Wards & Mayor (2026)"}
                        </div>
                        {urbanSearchMatches.map((u) => {
                          const dist = districts.find((d) => d.slug === u.districtSlug);
                          const hasWardTable = AP_WARD_PAGES.has(u.slug);
                          return (
                            <Link
                              key={u.slug}
                              href={`/municipal/${u.slug}`}
                              onClick={() => setQuery("")}
                              className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 transition hover:bg-surface-muted"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  {u.winnerParty && <PartyFlag party={u.winnerParty} size="xs" />}
                                  <span className="truncate text-sm font-extrabold text-ink">
                                    {isTe ? (u.nameTe || u.nameEn) : u.nameEn}
                                  </span>
                                  <span className="rounded bg-surface-strong px-1.5 py-0.5 text-[10px] font-bold text-ink-muted">
                                    {u.wards} {u.kind === "C" ? (isTe ? "డివిజన్లు" : "Divs") : isTe ? "వార్డులు" : "Wards"}
                                  </span>
                                  {hasWardTable && (
                                    <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent-text">
                                      {isTe ? "వార్డుల వారీ" : "Ward-wise"}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 truncate text-xs text-ink-muted">
                                  {(u.winnerNameTe || u.winnerName)
                                    ? `${u.kind === "C" ? (isTe ? "మేయర్" : "Mayor") : isTe ? "ఛైర్‌పర్సన్" : "Chair"}: ${isTe ? (u.winnerNameTe || u.winnerName) : (u.winnerName || u.winnerNameTe)} · `
                                    : ""}
                                  {dist ? (isTe ? dist.nameTe : dist.nameEn) : u.districtSlug}
                                </p>
                              </div>
                              <span className="shrink-0 text-[11px] font-bold text-[#0064d9] dark:text-[#4da6ff]">
                                {isTe ? "వార్డులు →" : "Wards →"}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                    {/* Gram Panchayat Sarpanch 2026 village hits */}
                    {heroGpHits.length > 0 && (
                      <div>
                        <div className="bg-surface-strong px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                          {isTe ? "పంచాయతీ · సర్పంచ్ 2026 (13,208 గ్రామాలు)" : "Gram Panchayat · Sarpanch 2026 (13,208 Villages)"}
                        </div>
                        {heroGpHits.map((gp) => {
                          const dist = districts.find((d) => d.slug === gp.districtSlug);
                          return (
                            <button
                              key={gp.id}
                              type="button"
                              onClick={() => {
                                setActiveTab("panchayat");
                                setSelectedYear(2026);
                                setPhaseFilter(0);
                                setHeroGpJump({ ...gp });
                                setQuery("");
                                setTimeout(() => {
                                  document.getElementById("sarpanch-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
                                }, 80);
                              }}
                              className="flex w-full items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-left transition hover:bg-surface-muted"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  {gp.party && <PartyFlag party={gp.party} size="xs" />}
                                  <span className="truncate text-sm font-extrabold text-ink">
                                    {isTe ? gp.villageTe : gp.villageEn}
                                  </span>
                                  <span className="shrink-0 rounded bg-surface-strong px-1.5 py-0.5 text-[10px] font-bold text-ink-muted">
                                    P{gp.phase}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs text-ink-muted">
                                  {gp.winnerTe ? `${gp.winnerTe} · ` : ""}
                                  {gp.mandalSlug} {isTe ? "మండలం" : "Mandal"} · {dist ? (isTe ? dist.nameTe : dist.nameEn) : gp.districtSlug}
                                </p>
                              </div>
                              <div className="shrink-0 text-right">
                                {gp.party ? (
                                  <span
                                    className="rounded px-1.5 py-0.5 text-[10px] font-black"
                                    style={{ backgroundColor: PARTIES[gp.party].softBg, color: PARTIES[gp.party].tintText }}
                                  >
                                    {isTe ? PARTIES[gp.party].shortTe : PARTIES[gp.party].shortEn}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-400">{isTe ? "వేచి ఉంది" : "Awaited"}</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* 656 ZPTC / MPTC Mandal hits */}
                    {mandalSearchMatches.length > 0 && (
                      <div>
                        <div className="bg-surface-muted px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-ink-muted">
                          {isTe ? "మండలాలు (ZPTC · MPTC 2026)" : "Mandals (ZPTC · MPTC 2026)"}
                        </div>
                        {mandalSearchMatches.map((m) => {
                          const dist = districts.find((d) => d.slug === m.districtSlug);
                          return (
                            <Link
                              key={m.id}
                              href={`/mandal/${m.id}`}
                              onClick={() => setQuery("")}
                              className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 transition hover:bg-surface-muted"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  {m.party && <PartyFlag party={m.party} size="xs" />}
                                  <span className="truncate text-sm font-extrabold text-ink">
                                    {m.nameEn} {isTe ? "మండలం" : "Mandal"}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs text-ink-muted">
                                  {m.winnerName ? `ZPTC: ${m.winnerName} · ` : ""}
                                  {dist ? (isTe ? dist.nameTe : dist.nameEn) : m.districtSlug}
                                </p>
                              </div>
                              <span className="shrink-0 text-[11px] font-bold text-[#0064d9] dark:text-[#4da6ff]">
                                {isTe ? "తెరవండి →" : "Open →"}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    )}

                    {/* Assembly / Lok Sabha / Municipal Race hits */}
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
                          className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-surface-muted"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black"
                                style={{ backgroundColor: p.badgeBg, color: p.badgeText }}
                              >
                                {isTe ? p.shortTe : p.shortEn}
                              </span>
                              <span className="truncate text-sm font-extrabold text-ink">
                                {isTe ? r.titleTe : r.titleEn}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-ink-muted">
                              {leader
                                ? `${isTe ? leader.nameTe : leader.nameEn} · ${isTe ? r.subtitleTe : r.subtitleEn}`
                                : isTe
                                  ? r.subtitleTe
                                  : r.subtitleEn}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="font-mono-num text-xs font-black text-emerald-600 dark:text-emerald-400">
                              +{formatNumber(margin)}
                            </div>
                            {r.turnout > 0 && (
                              <div className="text-[10px] text-slate-400">
                                {r.turnout}%
                              </div>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : heroGpSearching ? (
                  <div className="px-4 py-4 text-xs text-slate-500">
                    {isTe ? "13,208 గ్రామాల్లో వెతుకుతోంది…" : "Searching 13,208 villages…"}
                  </div>
                ) : (
                  <div className="flex items-center justify-between px-4 py-4 text-xs text-slate-500">
                    <span>
                      {isTe
                        ? `"${query}" కోసం డైరెక్ట్ మ్యాచ్ లేదు — తీర్పు AI ని అడగండి.`
                        : `No exact match for "${query}" — try asking Verdict AI.`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const prompt = query;
                        setQuery("");
                        openAI(prompt);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 font-bold text-accent-fg"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{isTe ? "AI లో వెతకండి" : "Ask Verdict AI"}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
            </div>

            {/* Quick-jump chips */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400">
                {isTe ? "త్వరిత శోధన:" : "Trending:"}
              </span>
              {quickChips.map((chip) => (
                <button
                  key={chip.q}
                  type="button"
                  onClick={() => setQuery(chip.q)}
                  className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-[#0070f2]/50 hover:text-[#0070f2] dark:text-slate-300"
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
          <div
            className="flex flex-wrap items-stretch gap-2"
            role="tablist"
            aria-label={isTe ? "ఎన్నికల రకం" : "Election type"}
          >
            {ELECTION_TAB_GROUPS.map((group) => {
              const groupActive = group.tabs.includes(activeTab);
              const groupYear = tallyBook.availableYears[group.tabs[0]][0];
              return (
                <div
                  key={group.key}
                  className={`rounded-2xl border bg-surface p-1.5 shadow-xs transition ${
                    groupActive
                      ? "border-line-strong"
                      : "border-line"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-0.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-ink-muted">
                      {isTe ? group.te : group.en}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                        group.key === "local"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-surface-strong/80 text-ink-muted"
                      }`}
                      title={isTe ? group.authorityTe : group.authorityEn}
                    >
                      {groupYear} · {group.authorityShort}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {group.tabs.map((tab) => {
                      const active = activeTab === tab;
                      const label = ELECTION_TYPE_LABELS[tab];
                      return (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setActiveTab(tab);
                            setSelectedYear(tallyBook.availableYears[tab][0]);
                            setMunicipalSubTab("all");
                            setParishadSubTab("all");
                            setDistrictFilter("all");
                            setMandalFilter("all");
                            setPartyFilter("all");
                            setPhaseFilter(0);
                            setShowAllRaces(false);
                          }}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                            active
                              ? "bg-accent text-accent-fg shadow-sm shadow-accent/25"
                              : "text-ink-muted hover:bg-surface-strong hover:text-slate-900"
                          }`}
                        >
                          {isTe ? label.te : label.en}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Election Year Switcher (2024 · 2019 · 2014 or 2026 · 2021) + Live Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1 shadow-xs"
              role="tablist"
              aria-label="Election Year"
            >
              <span className="pl-2 pr-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                {isTe ? "సంవత్సరం" : "Year"}
                {loadingHistorical ? " · …" : ""}
              </span>
              {availableYears.map((yr) => {
                const active = selectedYear === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      setSelectedYear(yr);
                      setPhaseFilter(0);
                      setMandalFilter("all");
                      setPartyFilter("all");
                    }}
                    className={`font-mono-num rounded-full px-3 py-1 text-xs font-black transition ${
                      active
                        ? "bg-accent text-accent-fg shadow-2xs"
                        : "text-ink-muted hover:bg-surface-strong"
                    }`}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={refreshLiveData}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 ${refreshing ? "animate-spin" : ""}`}
              />
              <span>
                {liveWindow
                  ? isTe
                    ? "లైవ్ · ప్రతి 30 సె. ఆటో-అప్‌డేట్"
                    : "LIVE · auto-updates every 30 s"
                  : isTe
                    ? "లైవ్ అప్‌డేట్"
                    : "Live Refresh"}
                {lastSyncedLabel ? ` · ${lastSyncedLabel}` : ""}
              </span>
            </button>
          </div>
        </div>

        {/* TOP-LEVEL PANCHAYAT PHASE 1 / 2 / 3 SELECTOR */}
        {activeTab === "panchayat" && selectedYear === 2026 && (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(
              [
                { id: 0 as const, titleTe: "అన్ని దశలు (1 + 2 + 3)", titleEn: "All 3 Phases" },
                { id: 1 as const, titleTe: "1వ దశ · నవం 26", titleEn: "Phase 1 · 26 Nov" },
                { id: 2 as const, titleTe: "2వ దశ · నవం 29", titleEn: "Phase 2 · 29 Nov" },
                { id: 3 as const, titleTe: "3వ దశ · డిసెం 2", titleEn: "Phase 3 · 2 Dec" },
              ]
            ).map((base) => {
              const total = tallyBook.panchayatPhases[base.id].totalSeats;
              const prog = phaseProgress[base.id];
              const notPolledYet = base.id === 3 && Date.now() < PHASE3_POLL_START_MS;
              const ph = {
                ...base,
                dateTe: `${formatNumber(total)} పంచాయతీలు`,
                dateEn: `${formatNumber(total)} Panchayats`,
                badgeTe: notPolledYet
                  ? "డిసెం 2 పోలింగ్"
                  : prog.reported
                    ? `${formatNumber(prog.declared)} నివేదిత`
                    : `${formatNumber(prog.declared)} వెల్లడి`,
                badgeEn: notPolledYet
                  ? "Polling 2 Dec"
                  : prog.reported
                    ? `${formatNumber(prog.declared)} reported`
                    : `${formatNumber(prog.declared)} Declared`,
              };
              return { ph, notPolledYet };
            }).map(({ ph, notPolledYet }) => {
              const active = phaseFilter === ph.id;
              return (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => {
                    setPhaseFilter(ph.id);
                    setMandalFilter("all");
                  }}
                  className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition sm:p-3.5 ${
                    active
                      ? "border-[#0070f2] bg-gradient-to-br from-[#0070f2] to-[#4b5ef2] text-white shadow-md shadow-[#0070f2]/20 dark:border-[#4da6ff] dark:from-[#0070f2] dark:to-[#6b3ff0]"
                      : "border-line bg-surface text-ink hover:border-[#0070f2]/50"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-1.5">
                    <span className="text-xs font-black sm:text-sm">
                      {isTe ? ph.titleTe : ph.titleEn}
                    </span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : notPolledYet
                            ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {isTe ? ph.badgeTe : ph.badgeEn}
                    </span>
                  </div>
                  <div
                    className={`mt-1.5 text-[11px] font-semibold ${
                      active
                        ? "text-white/85"
                        : "text-ink-muted"
                    }`}
                  >
                    {isTe ? ph.dateTe : ph.dateEn}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* TOP-LEVEL MUNICIPAL SUB-SECTIONS: MAYOR · CORPORATOR · WARD (STRICTLY 2026) */}
        {activeTab === "municipal" && selectedYear === 2026 && (
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              {
                id: "all" as const,
                titleTe: "అన్ని విభాగాలు (2026)",
                titleEn: "All Urban Polls (2026)",
                subTe: `${formatNumber(urbanCounts.bodies)} పట్టణ సంస్థలు`,
                subEn: `${formatNumber(urbanCounts.bodies)} Urban Bodies`,
                badgeTe: `${formatNumber(urbanCounts.wards)} వార్డులు`,
                badgeEn: `${formatNumber(urbanCounts.wards)} Wards`,
              },
              {
                id: "mayor" as const,
                titleTe: "మేయర్ · ఛైర్‌పర్సన్",
                titleEn: "Mayor & Chairperson",
                subTe: `${urbanCounts.corps} కార్పొరేషన్లు + ${urbanCounts.munis} మున్సిపాలిటీలు + ${urbanCounts.nps} నగర పంచాయతీలు`,
                subEn: `${urbanCounts.corps} Corps + ${urbanCounts.munis} Municipalities + ${urbanCounts.nps} NPs`,
                badgeTe: `${formatNumber(urbanCounts.bodies)} స్థానాలు`,
                badgeEn: `${formatNumber(urbanCounts.bodies)} Posts`,
              },
              {
                id: "corporator" as const,
                titleTe: "కార్పొరేటర్లు (డివిజన్లు)",
                titleEn: "Corporators (Divisions)",
                subTe: `${urbanCounts.corps} కార్పొరేషన్ల డివిజన్లు`,
                subEn: `${urbanCounts.corps} Municipal Corporations`,
                badgeTe: `${formatNumber(urbanCounts.corpWards)} డివిజన్లు`,
                badgeEn: `${formatNumber(urbanCounts.corpWards)} Divisions`,
              },
              {
                id: "ward" as const,
                titleTe: "వార్డు సభ్యులు",
                titleEn: "Ward Members",
                subTe: "మున్సిపాలిటీలు & నగర పంచాయతీలు",
                subEn: "Municipalities & Nagar Panchayats",
                badgeTe: `${formatNumber(urbanCounts.otherWards)} వార్డులు`,
                badgeEn: `${formatNumber(urbanCounts.otherWards)} Wards`,
              },
            ].map((sub) => {
              const active = municipalSubTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setMunicipalSubTab(sub.id);
                    setBodyKindFilter("all");
                    setUrbanPhaseFilter(0);
                    setUrbanQuery("");
                    setPartyFilter("all");
                  }}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? "border-[#0070f2] bg-gradient-to-br from-[#0070f2] to-[#4b5ef2] text-white shadow-md shadow-[#0070f2]/20 dark:border-[#4da6ff] dark:from-[#0070f2] dark:to-[#6b3ff0]"
                      : "border-line bg-surface text-ink hover:border-[#0070f2]/50"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-1.5">
                    <span className="text-xs font-black sm:text-sm">
                      {isTe ? sub.titleTe : sub.titleEn}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      }`}
                    >
                      {isTe ? sub.badgeTe : sub.badgeEn}
                    </span>
                  </div>
                  <div
                    className={`mt-1 text-[11px] font-semibold ${
                      active
                        ? "text-white/85"
                        : "text-ink-muted"
                    }`}
                  >
                    {isTe ? sub.subTe : sub.subEn}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* LIVE PHASE 3 COUNTDOWN (Dec 2, 2026) */}
        {activeTab === "panchayat" && selectedYear === 2026 && (
          <Phase3Countdown isTe={isTe} />
        )}

        {/* TOP-LEVEL MPTC / ZPTC SUB-SECTIONS (STRICTLY 2026) */}
        {activeTab === "mptc_zptc" && selectedYear === 2026 && (
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {[
              {
                id: "all" as const,
                titleTe: "అన్ని పరిషత్ ఫలితాలు (2026)",
                titleEn: "All Parishad Polls (2026)",
                subTe: "659 జెడ్పీటీసీ + 9,829 ఎంపీటీసీ",
                subEn: "659 ZPTC + 9,829 MPTC",
              },
              {
                id: "zptc" as const,
                titleTe: "జెడ్పీటీసీ (ZPTC)",
                titleEn: "ZPTC (Zilla Parishad)",
                subTe: "659 జిల్లా పరిషత్ స్థానాలు",
                subEn: "659 District Segments",
              },
              {
                id: "mptc" as const,
                titleTe: "ఎంపీటీసీ (MPTC)",
                titleEn: "MPTC (Mandal Parishad)",
                subTe: "9,829 మండల పరిషత్ స్థానాలు",
                subEn: "9,829 Mandal Segments",
              },
            ].map((sub) => {
              const active = parishadSubTab === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => {
                    setParishadSubTab(sub.id);
                    setPartyFilter("all");
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? "border-[#0070f2] bg-gradient-to-br from-[#0070f2] to-[#4b5ef2] text-white shadow-md shadow-[#0070f2]/20 dark:border-[#4da6ff] dark:from-[#0070f2] dark:to-[#6b3ff0]"
                      : "border-line bg-surface text-ink hover:border-[#0070f2]/50"
                  }`}
                >
                  <div className="text-sm font-black">
                    {isTe ? sub.titleTe : sub.titleEn}
                  </div>
                  <div
                    className={`mt-1 text-xs font-semibold ${
                      active
                        ? "text-slate-300 dark:text-slate-800"
                        : "text-ink-muted"
                    }`}
                  >
                    {isTe ? sub.subTe : sub.subEn}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {activeTally.isUnofficial && (
          <div
            role="note"
            className="mt-6 rounded-2xl border border-[#0070f2]/20 bg-surface/90 px-5 py-3.5 text-xs font-semibold text-[#121a2e] shadow-xs dark:border-[#4da6ff]/20 dark:text-[#eef2fa]"
          >
            <div className="text-sm font-black">
              {isTe
                ? "అనధికారిక ఫలితాలు — రాష్ట్ర ఎన్నికల సంఘం (SEC) ధృవీకరించలేదు"
                : "UNOFFICIAL RESULTS — not certified by the State Election Commission"}
            </div>
            <p className="mt-1 leading-relaxed">
              {isTe
                ? "ఈ సంఖ్యలు విశ్వసనీయ మీడియా మూలాలు మరియు ఎన్నికల సంఘం (SEC / ECI) వివరాల ఆధారంగా సంకలనం చేయబడ్డాయి. అధికారిక పత్రాలు అందిన వెంటనే వాటితో నవీకరిస్తాము."
                : "These figures are compiled from trusted media sources and Election Commission (SEC / ECI) updates. Preliminary counts are replaced with official certified sheets as soon as published."}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
              <span className="font-bold text-ink" suppressHydrationWarning>
                {isTe ? "చివరి నవీకరణ:" : "Last refreshed:"}{" "}
                {new Date(unofficialStatus.refreshedAt).toLocaleString(isTe ? "te-IN" : "en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "Asia/Kolkata",
                })}{" "}
                IST
              </span>
              <span>·</span>
              <span>
                {isTe ? "మూలాలు: విశ్వసనీయ మీడియా మూలాలు · " : "Sources: Trusted Media Sources · "}
                <a
                  href="https://sec.ap.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-link underline"
                >
                  APSEC
                </a>
                {" · "}
                <a
                  href="https://results.eci.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-link underline"
                >
                  ECI
                </a>
              </span>
            </div>
          </div>
        )}

        {/* BROADCAST-GRADE PARTY SCOREBOARD CARDS */}
        {standingsDisplay.length > 0 && (
          <div className="mt-6">
            <PartyScoreboardCards
              rows={standingsDisplay}
              totalSeats={activeTally.totalSeats}
              declaredSeats={activeTally.declaredSeats}
              activeTab={activeTab}
              combineAlliance={combineAlliance}
              isTe={isTe}
            />
          </div>
        )}

        {/* STATEWIDE SCOREBOARD + HEMICYCLE */}
        <section className="mt-4 grid gap-6 lg:grid-cols-12">
          {/* Left: Hemicycle Visualization */}
          <div className="flex flex-col justify-between rounded-2xl border border-line/90 bg-surface p-6 shadow-sm lg:col-span-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                {activeTally.isSample ? (
                  <span className="rounded bg-rose-600 px-1.5 py-0.5 text-white">
                    {isTe ? "నమూనా డేటా — నిజం కాదు" : "Sample data — not real results"}
                  </span>
                ) : activeTally.isUnofficial ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/10 px-2.5 py-0.5 text-teal-800 dark:text-teal-300">
                    <span className="live-dot h-2 w-2 rounded-full bg-emerald-500" />
                    {isTe ? "లైవ్ మీడియా లెక్కలు" : "Live Media Tally"}
                  </span>
                ) : activeTally.isLivePreview ? (
                  <>
                    <span className="live-dot h-2 w-2 rounded-full bg-rose-500" />
                    {isTe
                      ? `${activeTally.year} ఫలితాలు · ఇప్పటివరకు నమోదైనవి`
                      : `${activeTally.year} Results · Recorded So Far`}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {isTe
                      ? `${activeTally.year} అధికారిక ఫలితాలు (ఈసీఐ)`
                      : `${activeTally.year} Certified Results (ECI)`}
                  </>
                )}
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-ink">
                {isTe ? activeTally.titleTe : activeTally.titleEn}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isTe ? activeTally.subtitleTe : activeTally.subtitleEn}
              </p>

              <div className="mt-6">
                {activeTally.deriveFromRaces && activeTally.standings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-line-strong bg-surface-muted/80 px-5 py-8 text-center">
                    <div className="text-sm font-black text-ink">
                      {isTe ? "అధికారిక ఫలితాలు ఇంకా ఇక్కడ నమోదు కాలేదు" : "Official results not yet added here"}
                    </div>
                    <p className="mx-auto mt-1.5 max-w-sm text-xs font-medium leading-relaxed text-ink-muted">
                      {isTe
                        ? "రాష్ట్ర ఎన్నికల సంఘం (APSEC) ప్రకటించిన ఫలితాలను మాత్రమే మేము చూపిస్తాము — అంచనాలు లేదా ఊహించిన సంఖ్యలు చూపించము. ఫలితాలు నమోదైన వెంటనే ఇక్కడ కనిపిస్తాయి."
                        : "We only show results declared by the AP State Election Commission — never estimates. They appear here as soon as they are entered."}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <a
                        href="https://sec.ap.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-accent-fg"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {isTe ? "SEC అధికారిక వెబ్‌సైట్" : "Official SEC website"}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("assembly");
                          setSelectedYear(tallyBook.availableYears.assembly[0]);
                          setDistrictFilter("all");
                          setMandalFilter("all");
                          setPartyFilter("all");
                          setPhaseFilter(0);
                        }}
                        className="rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:text-slate-100"
                      >
                        {isTe ? "2024 అసెంబ్లీ ఫలితాలు చూడండి →" : "See 2024 Assembly results →"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <HemicycleChart
                    tally={activeTally}
                    combineAlliance={combineAlliance}
                  />
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs">
              {activeTab === "panchayat" && gpUnopposedForPhase > 0 ? (
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {isTe ? "ఏకగ్రీవ సర్పంచ్‌లు:" : "Unopposed Sarpanches:"}{" "}
                  <strong className="font-mono-num">{formatNumber(gpUnopposedForPhase)}</strong>
                </span>
              ) : activeTally.turnoutPct > 0 ? (
                <span className="font-semibold text-ink-muted">
                  {isTe ? "రాష్ట్ర పోలింగ్ శాతం:" : "Statewide Turnout:"}{" "}
                  <strong className="font-mono-num text-ink">{activeTally.turnoutPct}%</strong>
                </span>
              ) : (
                // Local-body results publish seats only — no turnout figure to show.
                <span className="font-semibold text-ink-muted">
                  {isTe ? "ఫలితాలు వెల్లడి:" : "Declared:"}{" "}
                  <strong className="font-mono-num text-ink">
                    {formatNumber(activeTally.declaredSeats)} / {formatNumber(activeTally.totalSeats)}
                  </strong>
                </span>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 font-bold text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={combineAlliance}
                  onChange={(e) => setCombineAlliance(e.target.checked)}
                  className="h-4 w-4 accent-accent"
                />
                <span>{isTe ? "కూటమి (NDA) కలిపి" : "Combine Kutami (NDA)"}</span>
              </label>
            </div>
          </div>

          {/* Right: Party Standings Table with Authentic AP Party Badges */}
          <div className="flex flex-col justify-between rounded-2xl border border-line/90 bg-surface p-6 shadow-sm lg:col-span-7">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-extrabold text-ink">
                  {isTe ? "పార్టీల వారీగా ఫలితాలు & ఓటు శాతం" : "Party-Wise Standings & Vote Share"}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    openAI(
                      isTe
                        ? `${activeTally.titleTe} జిల్లాల వారీగా పార్టీల శాతం చూపించు`
                        : `District-wise party percentages for ${activeTally.titleEn}`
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
                    <tr className="border-b border-line text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-2.5 pr-2">{isTe ? "పార్టీ" : "Party"}</th>
                      <th className="hidden whitespace-nowrap px-2 pb-2.5 text-right sm:table-cell">{isTe ? "గెలుపు" : "Won"}</th>
                      <th className="hidden whitespace-nowrap px-2 pb-2.5 text-right sm:table-cell">{isTe ? "ఆధిక్యం" : "Lead"}</th>
                      <th className="whitespace-nowrap px-2.5 pb-2.5 text-right">{isTe ? "మొత్తం" : "Total"}</th>
                      <th className="whitespace-nowrap pl-2.5 pb-2.5 text-right">{isTe ? "ఓటు %" : "Vote %"}</th>
                      {showSwing && (
                        <th className="whitespace-nowrap pl-2.5 pb-2.5 text-right">{isTe ? "మార్పు" : "Swing"}</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {standingsDisplay.length === 0 && (
                      <tr>
                        <td colSpan={showSwing ? 6 : 5} className="py-8 text-center">
                          <div className="text-sm font-extrabold text-slate-800 dark:text-white">
                            {isTe
                              ? "ఇంకా ఫలితాలు నమోదు కాలేదు"
                              : "No results recorded yet"}
                          </div>
                          <div className="mx-auto mt-1 max-w-md text-xs text-ink-muted">
                            {isTe
                              ? "రాష్ట్ర ఎన్నికల సంఘం (APSEC) అధికారికంగా ప్రకటించిన ఫలితాలు మాత్రమే ఇక్కడ చూపబడతాయి. అప్పటివరకు sec.ap.gov.in చూడండి."
                              : "Only results officially declared by the AP State Election Commission are shown here. Until then, check sec.ap.gov.in."}
                          </div>
                        </td>
                      </tr>
                    )}
                    {standingsDisplay.map((row) => {
                      const total = row.won + row.leading;
                      const barPct = Math.min(
                        100,
                        (total / Math.max(activeTally.totalSeats, 1)) * 100
                      );
                      return (
                        <tr key={row.key}>
                          <td className="py-3 pr-2 sm:pr-3">
                            <div className="flex items-center gap-2 sm:gap-2.5">
                              <PartyFlag party={row.party} size="md" />
                              {!combineAlliance && <PartySymbol party={row.party} size="md" />}
                              <div className="min-w-0">
                                <div className="truncate text-xs font-black text-ink">
                                  {isTe ? row.shortTe : row.shortEn}
                                </div>
                                <div className="hidden text-[11px] font-medium text-ink-muted sm:block">
                                  {isTe ? row.labelTe : row.labelEn}
                                </div>
                              </div>
                            </div>
                            <div className="mt-2 h-2 w-24 overflow-hidden rounded-full bg-surface-strong sm:w-44">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(4, barPct)}%`,
                                  backgroundColor: row.color,
                                }}
                              />
                            </div>
                          </td>
                          <td className="font-mono-num hidden whitespace-nowrap px-2 py-3 text-right font-semibold text-slate-700 dark:text-slate-300 sm:table-cell">
                            {formatNumber(row.won)}
                          </td>
                          <td className="font-mono-num hidden whitespace-nowrap px-2 py-3 text-right font-semibold text-accent-text sm:table-cell">
                            {row.leading > 0 ? `+${formatNumber(row.leading)}` : "—"}
                          </td>
                          <td className="font-mono-num whitespace-nowrap px-2.5 py-3 text-right text-sm font-black text-ink sm:text-base">
                            {formatNumber(total)}
                            {row.leading > 0 && (
                              <div className="text-[10px] font-bold text-accent-text sm:hidden">
                                +{formatNumber(row.leading)}
                              </div>
                            )}
                          </td>
                          <td className="font-mono-num whitespace-nowrap pl-2.5 py-3 text-right text-xs font-semibold text-ink-muted sm:text-sm">
                            {row.voteShare > 0 ? `${row.voteShare}%` : "—"}
                          </td>
                          {showSwing && (
                          <td className="font-mono-num whitespace-nowrap pl-2.5 py-3 text-right text-xs font-bold">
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
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {(activeTally.mediaReportedCount || activeTally.unsourcedCount || activeTally.deferredCount) ? (
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                {isTe ? "లెక్కలో చేర్చనివి: " : "Not counted above: "}
                {[
                  activeTally.mediaReportedCount
                    ? isTe
                      ? `${formatNumber(activeTally.mediaReportedCount)} మీడియా నివేదికలు (అధికారిక ప్రకటన కోసం వేచి ఉంది)`
                      : `${formatNumber(activeTally.mediaReportedCount)} media-reported result(s) awaiting official declaration`
                    : "",
                  activeTally.unsourcedCount
                    ? isTe
                      ? `${formatNumber(activeTally.unsourcedCount)} మూలం నమోదు కాని ఫలితాలు`
                      : `${formatNumber(activeTally.unsourcedCount)} result(s) with no source recorded`
                    : "",
                  activeTally.deferredCount
                    ? isTe
                      ? `${formatNumber(activeTally.deferredCount)} ఎన్నిక వాయిదా పడినవి`
                      : `${formatNumber(activeTally.deferredCount)} poll(s) deferred`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            ) : null}

            {/* Authentic AP Civic Disclaimer (Zero tech jargon!) */}
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-surface-muted px-4 py-3 text-xs text-ink-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" />
              <span>
                {activeTab === "panchayat"
                  ? isTe
                    ? "గమనిక: పంచాయతీ ఎన్నికలు పార్టీ గుర్తులపై జరగవు — ఇక్కడ రంగులు విజేత సర్పంచ్ అభ్యర్థికి మద్దతు ఇచ్చిన పార్టీ / కూటమిని సూచిస్తాయి."
                    : "Note: Gram Panchayat polls are non-party symbol elections; party colours indicate the political party or alliance backing the winning Sarpanch."
                  : isTe
                    ? "పైన చూపిన రంగులు ఆంధ్రప్రదేశ్ రాజకీయ పార్టీల అధికారిక రంగుల ఆధారంగా రూపొందించబడ్డాయి. ఏ జిల్లానైనా ఎంచుకుని పూర్తి వివరాలు చూడండి."
                    : "Tap any district below to inspect party-wise standings, mandal winners, and downloadable WhatsApp result cards."}
              </span>
            </div>
          </div>
        </section>

        {/* Optional non-political sponsor / AdSense slot (renders nothing unless configured in env) */}
        <AdSlot position="mid" />

        {/* ANALYTICS SUITE: PIE/DONUT CHARTS, REGIONAL BARS & KEY INSIGHTS */}
        <AnalyticsSuite
          tally={activeTally}
          races={filteredRaces}
          districts={districts}
          activeTab={activeTab}
          districtLeads={districtLeads}
          leadBasis={leadBasis}
          gpPhaseTotals={activeTab === "panchayat" && selectedYear === 2026 ? gpPhaseTotals : undefined}
        />

        {/* INTERACTIVE 26-DISTRICT AP GEO-MAP + 1-CLICK PNG SHARE (hidden when it could only be all grey) */}
        {!panchayatStatewideOnly && (
          <APDistrictMap
            districts={districts}
            selectedSlug={districtFilter}
            activeTab={activeTab}
            year={selectedYear}
            districtLeads={districtLeads}
            leadBasis={leadBasis}
            isSample={Boolean(activeTally.isSample)}
            onSelect={handleSelectDistrict}
          />
        )}

        {/* District → Constituency → Mandal drill-down entry point (all tabs) */}
        {selectedDistrict && (
          <Link
            href={`/districts/${selectedDistrict.slug}`}
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-accent/40 bg-accent-soft px-5 py-3.5 transition hover:border-accent/70"
          >
            <span className="text-sm font-black text-ink">
              {isTe
                ? `${selectedDistrict.nameTe}: నియోజకవర్గాలు → మండలాలు → ఫలితాలు`
                : `${selectedDistrict.nameEn}: constituencies → mandals → results`}
            </span>
            <span className="rounded-xl bg-accent px-3.5 py-1.5 text-xs font-bold text-accent-fg">
              {isTe ? "తెరవండి →" : "Open →"}
            </span>
          </Link>
        )}

        {/* PANCHAYAT · SARPANCH INSIGHTS: public colour cards (district / constituency / mandal highlights) */}
        {activeTab === "panchayat" && selectedYear === 2026 && (
          <SarpanchInsights
            tree={sarpanchTree}
            byDistrict={gpDistrictSummaries.byDistrict}
            phase={phaseFilter}
            lang={lang}
            onOpenDistrict={(slug) => {
              setDistrictFilter(slug);
              setDistrictOpenNonce((n) => n + 1);
              setMandalFilter("all");
              setPartyFilter("all");
              document.getElementById("sarpanch-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            onOpenScope={(target) => {
              setDistrictFilter(target.districtSlug);
              setInsightScope({ ...target, nonce: Date.now() });
              setMandalFilter("all");
              setPartyFilter("all");
              document.getElementById("sarpanch-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          />
        )}

        {/* PANCHAYAT · SARPANCH: District → Constituency → Mandal → Panchayat drill-down */}
        {activeTab === "panchayat" && selectedYear === 2026 && (
          <SarpanchExplorer
            tree={sarpanchTree}
            races={races}
            gpDistrictSummaries={gpDistrictSummaries}
            lang={lang}
            phase={phaseFilter}
            onPhaseChange={setPhaseFilter}
            externalDistrict={districtFilter}
            externalDistrictNonce={districtOpenNonce}
            externalScope={insightScope}
            externalJump={heroGpJump}
          />
        )}

        {/* INTERACTIVE 26-DISTRICT PARTY LEADERBOARD (only in sample mode; live 2026 uses SarpanchExplorer above) */}
        {activeTab === "panchayat" && selectedYear === 2026 && sampleMode && hasDistrictPanchayatData && (
          <section className="mt-8 rounded-3xl border border-line/90 bg-surface p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{isTe ? "జిల్లా వారీగా పంచాయతీ ఫలితాలు" : "District-Wise Panchayat Standings"}</span>
                </div>
                <h2 className="mt-0.5 text-lg font-black text-ink">
                  {isTe
                    ? "మీ జిల్లాపై క్లిక్ చేసి సర్పంచ్ విజేతలను చూడండి (26 జిల్లాలు)"
                    : "Tap Your District to View Village Sarpanch Winners (All 26 Districts)"}
                </h2>
              </div>
              {districtFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setDistrictFilter("all")}
                  className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-fg"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{isTe ? "అన్ని జిల్లాలు చూపించు" : "Show All 26 Districts"}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {districts.map((d) => {
                const lead = districtLeads[d.slug];
                const isSelected = districtFilter === d.slug;
                const counted = lead?.counted ?? 0;
                const denom = Math.max(counted, 1);
                const pctOf = (code: PartyCode) => ((lead?.counts[code] ?? 0) / denom) * 100;
                const leadParty = topParty(lead);

                return (
                  <button
                    key={d.slug}
                    type="button"
                    onClick={() => handleSelectDistrict(isSelected ? "all" : d.slug)}
                    className={`rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-accent bg-accent-soft ring-2 ring-accent/60"
                        : "border-line/80 bg-surface-muted/70 hover:border-slate-400 hover:bg-white dark:hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-extrabold text-ink">
                        {isTe ? d.nameTe : d.nameEn}
                      </span>
                      {leadParty ? (
                        <span
                          className="shrink-0 rounded px-1 py-0.5 text-[9px] font-black"
                          style={{
                            backgroundColor: PARTIES[leadParty].badgeBg,
                            color: PARTIES[leadParty].badgeText,
                          }}
                        >
                          {isTe ? PARTIES[leadParty].shortTe : PARTIES[leadParty].shortEn}
                        </span>
                      ) : (
                        <span className="shrink-0 rounded bg-surface-strong px-1 py-0.5 text-[9px] font-black text-ink-muted">
                          —
                        </span>
                      )}
                    </div>

                    {/* Stacked party bar (recorded results only) */}
                    <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-surface-strong">
                      {(["TDP", "JSP", "BJP", "YSRCP", "IND", "OTH"] as const).map((code) => (
                        <div
                          key={code}
                          style={{ width: `${pctOf(code)}%`, backgroundColor: PARTIES[code].color }}
                        />
                      ))}
                    </div>
                    <div className="font-mono-num mt-1.5 flex items-center justify-between text-[10px] font-bold text-ink-muted">
                      <span>
                        {formatNumber(counted)}/{formatNumber(lead?.total || d.panchayats)}
                      </span>
                      <span>
                        {counted > 0
                          ? `${isTe ? "టీడీపీ" : "TDP"} ${lead?.counts.TDP ?? 0} · ${isTe ? "వైఎస్" : "YSR"} ${lead?.counts.YSRCP ?? 0}`
                          : isTe
                            ? "ఫలితాలు లేవు"
                            : "No results yet"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* SELECTED DISTRICT SUMMARY BANNER (Strictly matches activeTab & selectedYear — ZERO mixing!) */}
        {selectedDistrict && activeTab === "panchayat" && selectedYear === 2026 && (
          <section
            id="results-explorer"
            className="mt-6 rounded-2xl border-2 border-accent/40 bg-surface p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                  {isTe ? selectedDistrict.regionTe : selectedDistrict.regionEn} ·{" "}
                  {selectedDistrict.mandals} {isTe ? "మండలాలు" : "Mandals"} ·{" "}
                  {selectedDistrict.panchayats} {isTe ? "పంచాయతీలు" : "Gram Panchayats"}
                </div>
                <h3 className="mt-0.5 text-xl font-black text-ink">
                  {isTe
                    ? `${selectedDistrict.nameTe} జిల్లా — పార్టీల వారీగా సర్పంచ్ ఫలితాలు`
                    : `${selectedDistrict.nameEn} District — Party-Wise Sarpanch Breakdown`}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/districts/${selectedDistrict.slug}`}
                  className="rounded-xl border border-line px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:text-slate-200"
                >
                  {isTe ? "జిల్లా పూర్తి పేజీ →" : "Full District Page →"}
                </Link>
                <button
                  type="button"
                  onClick={() => setDistrictFilter("all")}
                  className="rounded-xl bg-surface-strong px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:text-slate-200"
                >
                  {isTe ? "అన్ని జిల్లాలు" : "All Districts"}
                </button>
              </div>
            </div>

            <p className="mt-2 text-xs font-semibold text-ink-muted">
              {isTe
                ? `${formatNumber(districtLeads[selectedDistrict.slug]?.counted ?? 0)} / ${formatNumber(selectedDistrict.panchayats)} పంచాయతీల ఫలితాలు నమోదయ్యాయి · ${leadBasis.te}`
                : `${formatNumber(districtLeads[selectedDistrict.slug]?.counted ?? 0)} of ${formatNumber(selectedDistrict.panchayats)} Gram Panchayat results recorded · ${leadBasis.en}`}
            </p>
            {(districtLeads[selectedDistrict.slug]?.counted ?? 0) > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {(["TDP", "YSRCP", "JSP", "BJP", "IND"] as const).map((code) => {
                  const p = PARTIES[code];
                  const val = districtLeads[selectedDistrict.slug]?.counts[code] ?? 0;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() =>
                        setPartyFilter(partyFilter === code ? "all" : code)
                      }
                      className={`rounded-xl border p-3 text-left transition ${
                        partyFilter === code
                          ? "ring-2 ring-slate-900 dark:ring-white"
                          : "border-line/80"
                      }`}
                      style={{ backgroundColor: p.softBg }}
                    >
                      <div className="flex items-center gap-2">
                        <PartyFlag party={code} size="md" />
                        <span className="text-xs font-black text-ink">
                          {isTe ? p.shortTe : p.shortEn}
                        </span>
                      </div>
                      <div className="font-mono-num mt-1.5 text-2xl font-black text-ink">
                        {formatNumber(val)}
                      </div>
                      <div className="text-[10px] font-semibold text-ink-muted">
                        {isTe ? "పంచాయతీలు" : "Panchayats"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            {/* MANDALS DRILL-DOWN BAR INSIDE SELECTED DISTRICT */}
            {districtMandals.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                    {isTe
                      ? `${selectedDistrict.nameTe} జిల్లా మండలాలు (${districtMandals.length}) — మండలం ఎంచుకోండి:`
                      : `${selectedDistrict.nameEn} District Mandals (${districtMandals.length}) — Select Mandal:`}
                  </span>
                  {phaseFilter !== 0 && (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                      {isTe ? `${phaseFilter}వ దశ మండలాలు` : `Phase ${phaseFilter} Mandals`}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setMandalFilter("all")}
                    className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      mandalFilter === "all"
                        ? "bg-accent text-accent-fg"
                        : "border border-line bg-surface-muted text-slate-700 hover:bg-slate-100 dark:text-slate-200"
                    }`}
                  >
                    {isTe ? "అన్ని మండలాలు" : "All Mandals"} ({filteredRaces.length})
                  </button>
                  {districtMandals.map((m) => {
                    const active = mandalFilter === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setMandalFilter(active ? "all" : m.key)}
                        className={`inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? "bg-accent text-accent-fg"
                            : "border border-line bg-surface text-slate-800 hover:border-[#0070f2]/50 dark:text-slate-200"
                        }`}
                      >
                        <span>{isTe ? m.te : m.en}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                            active
                              ? "bg-surface/20 text-white dark:text-slate-950"
                              : "bg-surface-strong text-ink-muted"
                          }`}
                        >
                          {m.count} {isTe ? "గ్రా." : "GPs"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 2026 ZILLA PARISHAD CHAIRPERSONS (elected by ZPTC members) */}
        {activeTab === "mptc_zptc" && selectedYear === 2026 && <ZpChairsSection districtFilter={districtFilter} />}

        {/* 2026 MUNICIPAL CASCADING TREE NAVIGATOR (State -> District -> Body Type -> Body -> Mayor & Wards) */}
        {activeTab === "municipal" && selectedYear === 2026 && (
          <MunicipalTreeExplorer
            districts={districts}
            urbanBodies={wardSummaries.filter((w) => w.level === "urban")}
            mayorRaces={races.filter((r) => r.type === "municipal" && r.year === 2026 && r.subType === "mayor")}
            initialKind={municipalSubTab === "corporator" ? "C" : "all"}
          />
        )}

        {/* 2026 URBAN WARD RESULTS PER BODY (unofficial, published per body rather than ward-by-ward) */}
        {scopeWardSummaries && scopeWardSummaries.length > 0 && (
          <section className="mt-8 rounded-3xl border border-amber-500/40 bg-surface p-5 shadow-sm sm:p-6">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black uppercase text-slate-950">
                  {isTe ? "అనధికారికం" : "Unofficial"}
                </span>
                <h2 className="mt-1 text-lg font-black text-ink">
                  {activeTab === "panchayat"
                    ? isTe
                      ? "దశల వారీగా సర్పంచ్ ఫలితాలు — పార్టీ మద్దతు (2026)"
                      : "Sarpanch Results by Phase — party-backed (2026)"
                    : activeTab === "mptc_zptc"
                    ? isTe
                      ? "మండలాల వారీగా పరిషత్ ఫలితాలు (2026)"
                      : "Parishad Results by Mandal (2026)"
                    : activeTab === "municipal" && municipalSubTab === "corporator"
                    ? isTe
                      ? `17 మున్సిపల్ కార్పొరేషన్లు — ${formatNumber(urbanCounts.corpWards)} డివిజన్ల ఫలితాలు (2026)`
                      : `17 Municipal Corporations — ${formatNumber(urbanCounts.corpWards)} Division Results (2026)`
                    : activeTab === "municipal" && municipalSubTab === "ward"
                    ? isTe
                      ? `మున్సిపాలిటీలు & నగర పంచాయతీలు — ${formatNumber(urbanCounts.otherWards)} వార్డుల ఫలితాలు (2026)`
                      : `Municipalities & Nagar Panchayats — ${formatNumber(urbanCounts.otherWards)} Ward Results (2026)`
                    : isTe
                      ? `అన్ని ${formatNumber(urbanCounts.bodies)} పట్టణ సంస్థలు — ${formatNumber(urbanCounts.wards)} వార్డు & డివిజన్ ఫలితాలు (2026)`
                      : `All ${formatNumber(urbanCounts.bodies)} Urban Bodies — ${formatNumber(urbanCounts.wards)} Ward & Division Results (2026)`}
                </h2>
                <p className="text-xs text-ink-muted">
                  {activeTab === "panchayat"
                    ? isTe
                      ? "సర్పంచ్ ఎన్నికలు పార్టీ గుర్తులు లేకుండా జరుగుతాయి — ఇవి మీడియా నివేదించిన పార్టీ మద్దతు విజేతలు; జిల్లాల వారీ వివరాలు ప్రచురించబడలేదు"
                      : "Sarpanch polls are held without party symbols — these are party-backed winners as reported by the media; no district breakdown is published"
                    : activeTab === "mptc_zptc"
                    ? isTe
                      ? "విశ్వసనీయ మీడియా మూలాల ఆధారంగా సంకలనం · ప్రతిరోజూ నవీకరణ"
                      : "Compiled from trusted media sources · refreshed daily"
                    : isTe
                      ? "దశ 1 & దశ 2 (అన్ని 123 పట్టణ సంస్థలు) · విశ్వసనీయ మీడియా మూలాలు · ఏ సంస్థనైనా నొక్కితే మేయర్/ఛైర్‌పర్సన్ & వార్డుల వివరాలు"
                      : "Phase 1 & Phase 2 (all 123 urban bodies) · Trusted media sources · Tap any body for Mayor/Chair and ward details"}
                </p>
              </div>
              <a
                href={scopeWardSummaries[0]?.source.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-xs font-bold text-link underline"
              >
                {isTe ? "మూలం (APSEC)" : "Source (APSEC)"}
              </a>
            </div>
            {activeTab === "municipal" && (
              <div className="mb-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {municipalSubTab !== "corporator" &&
                      (
                        [
                          { id: "all", en: "All bodies", te: "అన్నీ" },
                          { id: "C", en: "Corporations", te: "కార్పొరేషన్లు" },
                          { id: "M", en: "Municipalities", te: "మున్సిపాలిటీలు" },
                          { id: "NP", en: "Nagar Panchayats", te: "నగర పంచాయతీలు" },
                        ] as const
                      ).map((k) => {
                        const n =
                          k.id === "all"
                            ? scopeWardSummaries.length
                            : scopeWardSummaries.filter((w) => w.kind === k.id).length;
                        if (k.id !== "all" && n === 0) return null;
                        return (
                          <button
                            key={k.id}
                            type="button"
                            onClick={() => setBodyKindFilter(k.id)}
                            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                              bodyKindFilter === k.id
                                ? "bg-accent text-accent-fg"
                                : "border border-line bg-surface text-ink-muted hover:bg-surface-muted"
                            }`}
                          >
                            {isTe ? k.te : k.en} <span className="font-mono-num opacity-80">{n}</span>
                          </button>
                        );
                      })}
                    {(
                      [
                        { id: 0 as const, en: "All Phases", te: "అన్ని దశలు" },
                        { id: 1 as const, en: "Phase 1", te: "1వ దశ" },
                        { id: 2 as const, en: "Phase 2", te: "2వ దశ" },
                      ] as const
                    ).map((ph) => {
                      const n =
                        ph.id === 0
                          ? scopeWardSummaries.length
                          : scopeWardSummaries.filter((w) => w.urbanPhase === ph.id).length;
                      return (
                        <button
                          key={ph.id}
                          type="button"
                          onClick={() => setUrbanPhaseFilter(ph.id)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                            urbanPhaseFilter === ph.id
                              ? "bg-amber-500 text-slate-950"
                              : "border border-line bg-surface text-ink-muted hover:bg-surface-muted"
                          }`}
                        >
                          {isTe ? ph.te : ph.en} <span className="font-mono-num opacity-80">{n}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                    <div className="relative w-full sm:w-60">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                      <input
                        type="search"
                        value={urbanQuery}
                        onChange={(e) => setUrbanQuery(e.target.value)}
                        placeholder={isTe ? "పట్టణం / కార్పొరేషన్ వెతకండి..." : "Search city / municipality..."}
                        className="min-h-[40px] w-full rounded-xl border border-line bg-surface-muted py-1.5 pl-8 pr-3 text-sm font-semibold text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none sm:min-h-0 sm:text-xs"
                      />
                    </div>
                    <select
                      value={districtFilter}
                      onChange={(e) => setDistrictFilter(e.target.value)}
                      aria-label="Filter urban bodies by district"
                      className="min-h-[40px] w-full rounded-xl border border-line bg-surface px-2.5 py-1.5 text-sm font-bold text-ink focus:border-accent focus:outline-none sm:min-h-0 sm:w-auto sm:text-xs"
                    >
                      <option value="all">{isTe ? "అన్ని 26 జిల్లాలు" : "All 26 Districts"}</option>
                      {districts.map((d) => (
                        <option key={d.slug} value={d.slug}>
                          {isTe ? d.nameTe : d.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
            <div className="max-h-[34rem] overflow-auto rounded-xl border border-line">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-surface-strong text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">
                      {activeTab === "panchayat"
                        ? isTe
                          ? "దశ"
                          : "Phase"
                        : activeTab === "mptc_zptc"
                          ? isTe
                            ? "మండలం"
                            : "Mandal"
                          : isTe
                            ? "సంస్థ · మేయర్ / ఛైర్‌పర్సన్"
                            : "Urban Body · Mayor / Chair"}
                    </th>
                    <th className="px-3 py-2">{isTe ? "జిల్లా" : "District"}</th>
                    <th className="px-3 py-2 text-right">
                      {activeTab !== "municipal"
                        ? isTe
                          ? "స్థానాలు"
                          : "Seats"
                        : municipalSubTab === "corporator"
                          ? isTe
                            ? "డివిజన్లు"
                            : "Divisions"
                          : isTe
                            ? "వార్డులు"
                            : "Wards"}
                    </th>
                    {(["TDP", "JSP", "BJP", "YSRCP", "OTH"] as const).map((code) => (
                      <th key={code} className="px-2 py-2 text-right" style={{ color: PARTIES[code].color }}>
                        {isTe ? PARTIES[code].shortTe : PARTIES[code].shortEn}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {scopeWardSummaries
                    .filter((w) => districtFilter === "all" || w.districtSlug === districtFilter)
                    .filter((w) => activeTab !== "municipal" || bodyKindFilter === "all" || w.kind === bodyKindFilter)
                    .filter((w) => activeTab !== "municipal" || urbanPhaseFilter === 0 || w.urbanPhase === urbanPhaseFilter)
                    .filter((w) => {
                      if (activeTab !== "municipal") return true;
                      const needle = urbanQuery.trim().toLowerCase();
                      if (!needle) return true;
                      const dist = districts.find((d) => d.slug === w.districtSlug);
                      return [w.nameEn, w.nameTe, w.winnerName, w.winnerNameTe, dist?.nameEn, dist?.nameTe]
                        .filter(Boolean)
                        .some((s) => s!.toLowerCase().includes(needle));
                    })
                    .map((w) => {
                      const dist = districts.find((d) => d.slug === w.districtSlug);
                      const top = w.won
                        ? (Object.entries(w.won) as Array<[PartyCode, number]>).sort((a, b) => b[1] - a[1])[0]?.[0]
                        : null;
                      const headPartyMeta = w.winnerParty ? PARTIES[w.winnerParty] : null;
                      return (
                        <tr key={w.slug} className="hover:bg-surface-muted/60">
                          <td className="px-3 py-2 font-bold text-ink">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {w.level === "urban" ? (
                                <Link href={`/municipal/${w.slug}`} className="hover:text-accent-text hover:underline">
                                  {isTe ? (w.nameTe || w.nameEn) : w.nameEn}
                                </Link>
                              ) : (
                                w.nameEn
                              )}
                              <span className="text-[10px] font-semibold text-slate-400">
                                {w.level === "zptc"
                                  ? "ZPTC"
                                  : w.level === "mptc"
                                    ? "MPTC"
                                    : w.kind === "C"
                                      ? isTe
                                        ? "కార్పొరేషన్"
                                        : "Corp."
                                      : w.kind === "NP"
                                        ? isTe
                                          ? "నగర పం."
                                          : "NP"
                                        : isTe
                                          ? "మున్సి."
                                          : "Mun."}
                              </span>
                              {w.level === "urban" && w.urbanPhase && (
                                <span className="rounded bg-surface-strong px-1.5 py-0.5 text-[9px] font-bold text-ink-muted">
                                  {isTe ? `దశ ${w.urbanPhase}` : `Ph ${w.urbanPhase}`}
                                </span>
                              )}
                              {AP_WARD_PAGES.has(w.slug) && (
                                <Link
                                  href={`/municipal/${w.slug}`}
                                  className="inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent-text hover:bg-accent hover:text-accent-fg"
                                >
                                  {isTe ? "వార్డుల వారీ →" : "Ward-wise →"}
                                </Link>
                              )}
                            </div>
                            {(w.winnerNameTe || w.winnerName) && (
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-ink-muted">
                                <span>
                                  {w.level === "urban"
                                    ? w.kind === "C"
                                      ? isTe
                                        ? "మేయర్:"
                                        : "Mayor:"
                                      : isTe
                                        ? "ఛైర్‌పర్సన్:"
                                        : "Chair:"
                                    : null}{" "}
                                  {isTe ? (w.winnerNameTe || w.winnerName) : (w.winnerName || w.winnerNameTe)}
                                </span>
                                {headPartyMeta && (
                                  <span
                                    className="rounded px-1 py-0.2 text-[9px] font-black"
                                    style={{ backgroundColor: headPartyMeta.badgeBg, color: headPartyMeta.badgeText }}
                                  >
                                    {isTe ? headPartyMeta.shortTe : headPartyMeta.shortEn}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2 text-ink-muted">
                            {w.districtSlug === "statewide"
                              ? isTe
                                ? "రాష్ట్ర వ్యాప్తం"
                                : "Statewide"
                              : isTe
                                ? dist?.nameTe
                                : dist?.nameEn}
                          </td>
                          <td className="font-mono-num px-3 py-2 text-right font-semibold">{w.wards}</td>
                          {w.won ? (
                            (["TDP", "JSP", "BJP", "YSRCP", "OTH"] as const).map((code) => (
                              <td
                                key={code}
                                className={`font-mono-num px-2 py-2 text-right ${top === code ? "font-black text-ink" : "text-ink-muted"}`}
                              >
                                {w.won?.[code] ?? 0}
                              </td>
                            ))
                          ) : (
                            <td colSpan={5} className="px-2 py-2 text-right text-[11px] font-semibold text-slate-400">
                              {isTe ? "ఫలితాలు ఇంకా అందలేదు" : "Results awaited"}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {!(activeTab === "panchayat" && selectedYear === 2026) &&
          !(activeTab === "municipal" && selectedYear === 2026 && (municipalSubTab === "corporator" || municipalSubTab === "ward")) &&
          !(activeTab === "mptc_zptc" && selectedYear === 2026 && scopeRaces.length === 0) && (<>
        {/* RESULTS EXPLORER (Filters + Party Pills + Phase Pills + Card/Table Switcher) */}
        <section
          id={selectedDistrict && activeTab === "panchayat" ? undefined : "results-explorer"}
          className="mt-8"
        >
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-black tracking-tight text-ink">
                {selectedDistrict
                  ? isTe
                    ? `${selectedDistrict.nameTe} జిల్లా — ${ELECTION_TYPE_LABELS[activeTab].te}`
                    : `${selectedDistrict.nameEn} District — ${ELECTION_TYPE_LABELS[activeTab].en}`
                  : isTe
                    ? `${ELECTION_TYPE_LABELS[activeTab].te} — గ్రామ & స్థానాల ఫలితాలు`
                    : `${ELECTION_TYPE_LABELS[activeTab].en} — Village & Seat Results`}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-ink-muted">
                {selectedDistrict && activeTab === "panchayat"
                  ? isTe
                    ? `${selectedDistrict.nameTe} జిల్లాలో నమోదైన ${filteredRaces.length} గ్రామ పంచాయతీ ఫలితాలు (జిల్లాలో మొత్తం ${formatNumber(selectedDistrict.panchayats)} పంచాయతీలు).`
                    : `Showing ${filteredRaces.length} recorded Gram Panchayat result(s) across ${districtMandals.length} Mandal(s) in ${selectedDistrict.nameEn} (district has ${formatNumber(selectedDistrict.panchayats)} GPs).`
                  : isTe
                    ? `${filteredRaces.length} ఫలితాలు చూపబడుతున్నాయి · ఏ గ్రామాన్నైనా క్లిక్ చేసి పూర్తి ఓట్లు & WhatsApp కార్డ్ చూడండి.`
                    : `Showing ${filteredRaces.length} result(s) · Tap any village or seat for full votes & WhatsApp card.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={districtFilter}
                onChange={(e) => {
                  setDistrictFilter(e.target.value);
                  setMandalFilter("all");
                  setPartyFilter("all");
                }}
                aria-label="Filter by district"
                className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-accent dark:text-slate-200"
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

              {/* Cards vs Compact Table Toggle */}
              <div className="inline-flex rounded-xl border border-line bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                    viewMode === "cards"
                      ? "bg-accent text-accent-fg"
                      : "text-ink-muted"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>{isTe ? "కార్డులు" : "Cards"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                    viewMode === "table"
                      ? "bg-accent text-accent-fg"
                      : "text-ink-muted"
                  }`}
                >
                  <TableProperties className="h-3.5 w-3.5" />
                  <span>{isTe ? "పట్టిక" : "Table"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Party Filter Pills + Phase Filter Pills */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPartyFilter("all")}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  partyFilter === "all"
                    ? "bg-accent text-accent-fg"
                    : "border border-line bg-surface text-ink-muted hover:bg-surface-muted"
                }`}
              >
                {isTe ? "అన్ని పార్టీలు" : "All Parties"}
              </button>
              {PARTY_FILTER_LIST.map((code) => {
                const p = PARTIES[code];
                const active = partyFilter === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setPartyFilter(active ? "all" : code)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold transition ${
                      active
                        ? "border-accent bg-accent text-accent-fg shadow-xs"
                        : "border-line bg-surface text-ink hover:border-line-strong"
                    }`}
                  >
                    <PartyFlag party={code} size="xs" />
                    <span>{isTe ? p.shortTe : p.shortEn}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === "panchayat" && (
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 0 as const, en: "All Phases", te: "అన్ని దశలు" },
                  { id: 1 as const, en: "Phase 1 · 26 Nov", te: "1వ దశ · నవం 26" },
                  { id: 2 as const, en: "Phase 2 · 29 Nov", te: "2వ దశ · నవం 29" },
                  { id: 3 as const, en: "Phase 3 · 2 Dec", te: "3వ దశ · డిసెం 2" },
                ].map((ph) => (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => setPhaseFilter(ph.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      phaseFilter === ph.id
                        ? "bg-accent text-accent-fg"
                        : "border border-line bg-surface text-ink-muted hover:bg-surface-muted"
                    }`}
                  >
                    {isTe ? ph.te : ph.en}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Results Display: Mandal-Grouped Panchayat View OR Cards OR Fast Table */}
          {filteredRaces.length > 0 ? (
            activeTab === "panchayat" && selectedDistrict && viewMode === "cards" ? (
              <div className="space-y-6">
                {mandalGroups.map((grp) => {
                  const partyTally: Partial<Record<PartyCode, number>> = {};
                  for (const r of grp.races) {
                    const top = [...r.candidates].sort((a, b) => b.votes - a.votes)[0];
                    if (top) {
                      partyTally[top.party] = (partyTally[top.party] ?? 0) + 1;
                    }
                  }
                  return (
                    <div
                      key={`${grp.districtEn}-${grp.mandalEn}`}
                      className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm"
                    >
                      {/* Mandal Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-muted px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <h3 className="text-base font-black text-ink">
                            {isTe
                              ? `${grp.mandalTe} మండలం`
                              : `${grp.mandalEn} Mandal`}
                          </h3>
                          {grp.phase && (
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                              {isTe ? `${grp.phase}వ దశ` : `Phase ${grp.phase}`}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-slate-500">
                            · {grp.races.length} {isTe ? "గ్రామ పంచాయతీలు" : "Gram Panchayats"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(Object.entries(partyTally) as Array<[PartyCode, number]>).map(
                            ([party, cnt]) => (
                              <span
                                key={party}
                                className="rounded-md px-2 py-0.5 text-[11px] font-black"
                                style={{
                                  backgroundColor: PARTIES[party].badgeBg,
                                  color: PARTIES[party].badgeText,
                                }}
                              >
                                {isTe ? PARTIES[party].shortTe : PARTIES[party].shortEn}: {cnt}
                              </span>
                            )
                          )}
                        </div>
                      </div>

                      {/* Mandal's Gram Panchayats Grid */}
                      <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                        {grp.races.map((race) => (
                          <RaceCard key={race.slug} race={race} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : viewMode === "cards" ? (
              <>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleRaces.map((race) => (
                    <RaceCard key={race.slug} race={race} />
                  ))}
                </div>
                {visibleRaces.length < filteredRaces.length && (
                  <div className="mt-6 text-center">
                    <button
                      type="button"
                      onClick={() => setShowAllRaces(true)}
                      className="inline-flex items-center gap-2 rounded-xl border border-line-strong bg-surface px-5 py-2.5 text-xs font-extrabold text-ink shadow-xs transition hover:border-[#0070f2]/60"
                    >
                      <span>
                        {isTe
                          ? `అన్ని ${filteredRaces.length} ఫలితాలు చూడండి`
                          : `Show All ${filteredRaces.length} Results`}
                      </span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-xs">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-line bg-surface-muted text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">{isTe ? "గ్రామం / స్థానం" : "Village / Seat"}</th>
                      <th className="px-4 py-3">{isTe ? "జిల్లా · మండలం" : "District · Mandal"}</th>
                      <th className="px-4 py-3">{isTe ? "విజేత / ఆధిక్యం" : "Winner / Leader"}</th>
                      <th className="px-4 py-3">{isTe ? "పార్టీ" : "Party"}</th>
                      <th className="px-4 py-3 text-right">{isTe ? "ఓట్లు" : "Votes"}</th>
                      <th className="px-4 py-3 text-right">{isTe ? "మెజారిటీ" : "Margin"}</th>
                      <th className="px-4 py-3 text-right">{isTe ? "స్థితి" : "Status"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredRaces.map((r) => {
                      const sorted = [...r.candidates].sort((a, b) => b.votes - a.votes);
                      const leader = sorted[0];
                      const runner = sorted[1];
                      const margin = leader && runner ? leader.votes - runner.votes : leader?.votes ?? 0;
                      const p = leader ? PARTIES[leader.party] : PARTIES.OTH;
                      const st = STATUS_LABELS[r.status];
                      return (
                        <tr
                          key={r.slug}
                          className="transition hover:bg-surface-muted"
                        >
                          <td className="px-4 py-3 font-extrabold text-ink">
                            <Link
                              href={`/result/${r.slug}`}
                              className="hover:text-accent-text"
                            >
                              {isTe ? r.titleTe : r.titleEn}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-ink-muted">
                            {isTe ? r.districtTe : r.districtEn}
                            {r.mandalEn && (
                              <span className="text-slate-400">
                                {" "}
                                · {isTe ? r.mandalTe ?? r.mandalEn : r.mandalEn}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-bold text-ink">
                            {leader ? (isTe ? leader.nameTe : leader.nameEn) : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink">
                              {leader && <PartyFlag party={leader.party} size="sm" />}
                              <span>{isTe ? p.shortTe : p.shortEn}</span>
                            </span>
                          </td>
                          <td className="font-mono-num px-4 py-3 text-right font-bold text-ink">
                            {formatNumber(leader?.votes ?? 0)}
                          </td>
                          <td className="font-mono-num px-4 py-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                            +{formatNumber(margin)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.pillClass}`}
                            >
                              {isTe ? st.te : st.en}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {scopeRaces.length === 0
                  ? isTe
                    ? "ఈ విభాగానికి ఇంకా అధికారిక ఫలితాలు నమోదు కాలేదు."
                    : "No officially declared results have been recorded for this section yet."
                  : isTe
                    ? "ఈ ఫిల్టర్‌కు సరిపోయే ఫలితాలు ప్రస్తుతం లేవు."
                    : "No matching results for this combination of filters."}
              </p>
              {scopeRaces.length === 0 && (
                <p className="mx-auto mt-1 max-w-lg text-xs text-ink-muted">
                  {isTe
                    ? "ManaElectionResults కల్పిత లేదా అంచనా సంఖ్యలను చూపదు. రాష్ట్ర ఎన్నికల సంఘం ప్రకటించిన వెంటనే ఫలితాలు ఇక్కడ కనిపిస్తాయి — అప్పటివరకు sec.ap.gov.in చూడండి."
                    : "ManaElectionResults never shows estimated or made-up numbers. Results appear here as soon as the State Election Commission declares them — meanwhile, see sec.ap.gov.in."}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setDistrictFilter("all");
                  setPartyFilter("all");
                  setPhaseFilter(0);
                }}
                className="mt-4 rounded-xl bg-accent px-4 py-2 text-xs font-bold text-accent-fg"
              >
                {isTe ? "అన్ని ఫిల్టర్లు తొలగించు" : "Reset All Filters"}
              </button>
            </div>
          )}
        </section>
        </>)}

        {/* LIVE WEB ELECTION UPDATES & OFFICIAL SOURCES */}
        <section className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border border-line/90 bg-surface p-6 shadow-sm lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                  <Newspaper className="h-3.5 w-3.5" />
                  <span>{isTe ? "వెబ్ నుండి లైవ్ అప్‌డేట్స్" : "Live Web Election Desk"}</span>
                </div>
                <h2 className="mt-0.5 text-lg font-black text-ink">
                  {isTe
                    ? "తాజా ఆంధ్రప్రదేశ్ ఎన్నికల వార్తలు & ఫలితాల అప్‌డేట్స్"
                    : "Latest Live AP Election & Panchayat Updates"}
                </h2>
              </div>
              <button
                type="button"
                onClick={refreshLiveData}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:text-slate-200"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                <span>{isTe ? "రిఫ్రెష్" : "Refresh"}</span>
              </button>
            </div>

            {liveUpdates.length > 0 ? (
              <div className="divide-y divide-line">
                {liveUpdates.slice(0, 6).map((u) => (
                  <a
                    key={u.id}
                    href={u.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start justify-between gap-3 py-3 transition hover:text-accent-text"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 group-hover:text-accent-text dark:text-slate-100">
                        {u.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-ink-muted">
                        <span className="rounded bg-surface-strong px-1.5 py-0.5 text-slate-700 dark:text-slate-300">
                          {u.source}
                        </span>
                        <span suppressHydrationWarning>
                          {new Date(u.publishedAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Asia/Kolkata",
                          })}
                        </span>
                      </div>
                    </div>
                    <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-slate-400 group-hover:text-[#0070f2] dark:text-[#4da6ff]" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="py-4 text-xs text-slate-500">
                {isTe
                  ? "లైవ్ అప్‌డేట్స్ త్వరలో ఇక్కడ కనిపిస్తాయి."
                  : "Live updates refresh automatically every 3 minutes."}
              </p>
            )}
          </div>

          {/* Official Government Verification Sources */}
          <div className="flex flex-col justify-between rounded-3xl border border-line/90 bg-surface p-6 shadow-sm lg:col-span-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>{isTe ? "అధికారిక వనరులు" : "Official Verification"}</span>
              </div>
              <h3 className="mt-1 text-base font-black text-ink">
                {isTe
                  ? "ప్రభుత్వ అధికారిక ఎన్నికల పోర్టల్స్"
                  : "Official Election Commission Portals"}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {isTe
                  ? "అధికారిక ధృవీకరించబడిన గెజిట్ ఫలితాల కోసం క్రింది ప్రభుత్వ పోర్టల్స్‌ను నేరుగా పరిశీలించవచ్చు:"
                  : "Cross-check official certified gazettes directly on Andhra Pradesh and India Election Commission portals:"}
              </p>

              <div className="mt-4 space-y-2.5">
                {[
                  {
                    nameEn: "AP State Election Commission (APSEC)",
                    nameTe: "ఏపీ రాష్ట్ర ఎన్నికల సంఘం (sec.ap.gov.in)",
                    desc: isTe ? "పంచాయతీ, సర్పంచ్, మున్సిపల్, జెడ్పీటీసీ" : "Panchayat, Sarpanch, Municipal & ZPTC",
                    href: "https://sec.ap.gov.in",
                  },
                  {
                    nameEn: "APSEC Election Management (EMS)",
                    nameTe: "ఏపీఎస్‌ఈసీ ఈఎంఎస్ పోర్టల్ (sec-ems.ap.gov.in)",
                    desc: isTe ? "మండల & గ్రామ స్థాయి అధికారిక జాబితాలు" : "District, Mandal & GP official lists",
                    href: "https://sec-ems.ap.gov.in",
                  },
                  {
                    nameEn: "Election Commission of India (ECI)",
                    nameTe: "భారత ఎన్నికల సంఘం (results.eci.gov.in)",
                    desc: isTe ? "అసెంబ్లీ (175) & లోక్‌సభ (25) అధికారిక ఫలితాలు" : "Assembly (175) & Lok Sabha (25) results",
                    href: "https://results.eci.gov.in",
                  },
                ].map((src) => (
                  <a
                    key={src.href}
                    href={src.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between rounded-xl border border-line/80 bg-surface-muted/80 p-3 transition hover:border-[#0070f2]/50 hover:bg-white"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-xs font-extrabold text-ink group-hover:text-accent-text">
                        {isTe ? src.nameTe : src.nameEn}
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        {src.desc}
                      </div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#0070f2] dark:text-[#4da6ff]" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5-STATE DATA STATUS & ACCURACY LEGEND */}
        <DataStatusLegend state="AP" />

        {/* Optional bottom AdSense slot (renders nothing until configured in Vercel env) */}
        <AdSlot position="bottom" />

        {/* VERDICT AI SPOTLIGHT BANNER (Zero tech jargon!) */}
        <section className="mt-10 overflow-hidden rounded-3xl bg-[image:var(--brand-grad)] p-6 text-white shadow-xl shadow-[#5d36ff]/20 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isTe ? "తీర్పు AI అసిస్టెంట్" : "Verdict AI Assistant"}</span>
              </div>
              <h2 className="mt-3 text-2xl font-black tracking-tight">
                {isTe
                  ? "ఏ గ్రామం, మండలం లేదా నియోజకవర్గానైనా సెకన్లలో అడగండి"
                  : "Ask Anything About Andhra Pradesh Election Results"}
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">
                {isTe
                  ? "తెలుగు లేదా ఇంగ్లీషులో అడగండి: మీ ఊరి సర్పంచ్ ఫలితం, 2019 vs 2024 ఓటు మార్పులు, అతి తక్కువ మెజారిటీ స్థానాలు."
                  : "Ask naturally in Telugu or English — village Sarpanch results, 2019 vs 2024 swings, biggest margins, and district trends."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => openAI()}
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
