"use client";

/**
 * Telangana Panchayat · Sarpanch 4-Level Explorer — exact UI parity with AP's SarpanchExplorer.tsx:
 *   Level 1: All 31 Rural Districts table (District | Mandals | Declared/Total | Party-backed tally)
 *   Level 2: All Mandals in selected District table (Mandal | Declared/Total | Unopposed | Party-backed tally)
 *   Level 3: All Gram Panchayats in selected Mandal table (Panchayat | Phase | Sarpanch winner | Backed by | Status)
 *   Level 4: Single Village Hero Result Card with WhatsApp Share + Copy Link + URL sync (?d=&ac=&m=&v=)
 *
 * Data: 12,727 Telangana Dec 2025 Gram Panchayats (TSEC official Sarpanch results + Eenadu / ETV Bharat party backing).
 */
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight, Copy, Loader2, MapPin, Search, Share2, X } from "lucide-react";
import { PartyFlag } from "@/components/PartyFlag";
import { VillageShareCardButton } from "@/components/VillageShareCardButton";
import { PARTIES, formatNumber } from "@/lib/parties";
import { TG_ASSEMBLY_119 } from "@/data/tg-constituencies";
import type { PartyCode } from "@/types/election";
import type { TgGpRow, TgGpSummaryBundle, TgGpTallyBucket } from "@/lib/tg-gp";
import { SITE_URL } from "@/lib/site";

type Phase = 0 | 1 | 2 | 3;

interface Props {
  gpBundle: TgGpSummaryBundle;
  lang: "te" | "en";
  phase: Phase;
  onPhaseChange: (p: Phase) => void;
  externalDistrict?: string;
  externalJump?: TgGpRow | null;
  onJumpConsumed?: () => void;
}

const PARTY_ORDER: PartyCode[] = ["INC", "BRS", "BJP", "CPI", "CPM", "TDP", "OTH"];
const PHASES: Array<{ id: Phase; en: string; te: string }> = [
  { id: 0, en: "All phases", te: "అన్ని దశలు" },
  { id: 1, en: "Phase 1 · 11 Dec", te: "1వ దశ · డిసెం 11" },
  { id: 2, en: "Phase 2 · 14 Dec", te: "2వ దశ · డిసెం 14" },
  { id: 3, en: "Phase 3 · 17 Dec", te: "3వ దశ · డిసెం 17" },
];

function PartyCounts({
  byParty,
  te,
  total,
}: {
  byParty: Partial<Record<PartyCode, number>>;
  te: boolean;
  /** GPs in this phase; 0 means no panchayat polling here in the selected phase */
  total?: number;
}) {
  const entries = PARTY_ORDER.filter((p) => (byParty[p] ?? 0) > 0);
  if (total === 0) {
    return <span className="text-xs text-slate-400">{te ? "ఈ దశలో పంచాయతీలు లేవు" : "No panchayats in this phase"}</span>;
  }
  if (!entries.length) {
    return <span className="text-xs text-slate-400">{te ? "ఫలితాలు ఇంకా అందలేదు" : "Results awaited"}</span>;
  }
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {entries.map((p) => (
        <span
          key={p}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-black"
          style={{ background: PARTIES[p].softBg, color: PARTIES[p].tintText }}
        >
          <PartyFlag party={p} size="xs" />
          {te ? PARTIES[p].shortTe : PARTIES[p].shortEn} {formatNumber(byParty[p] ?? 0)}
        </span>
      ))}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  disabled,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-line-strong bg-surface px-3 py-2.5 text-sm font-bold text-ink outline-none focus:border-[#0070f2] focus:ring-2 focus:ring-[#0070f2]/20 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {children}
      </select>
    </label>
  );
}

export function TelanganaSarpanchExplorer({
  gpBundle,
  lang,
  phase,
  onPhaseChange,
  externalDistrict,
  externalJump,
  onJumpConsumed,
}: Props) {
  const te = lang === "te";
  const { tree, byDistrict } = gpBundle;

  const [district, setDistrict] = useState("all");
  const [ac, setAc] = useState("all");
  const [mandal, setMandal] = useState("all");
  const [village, setVillage] = useState("all");
  const [villageQuery, setVillageQuery] = useState("");

  const [mandalTallies, setMandalTallies] = useState<Record<string, TgGpTallyBucket>>({});
  const [loadingMandals, setLoadingMandals] = useState(false);
  const [gpVillages, setGpVillages] = useState<TgGpRow[]>([]);
  const [loadingVillages, setLoadingVillages] = useState(false);
  const [searchHits, setSearchHits] = useState<TgGpRow[]>([]);
  const [searching, setSearching] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Sync external district tap from 33-District Grid
  useEffect(() => {
    if (externalDistrict && externalDistrict !== "all") {
      setDistrict(externalDistrict);
      setAc("all");
      setMandal("all");
      setVillage("all");
    }
  }, [externalDistrict]);

  // Jump straight to a village selected from Hero Search
  useEffect(() => {
    if (!externalJump) return;
    setDistrict(externalJump.districtSlug);
    setAc("all");
    setMandal(externalJump.mandalEn);
    setVillage(externalJump.villageEn);
    onPhaseChange(0);
    onJumpConsumed?.();
  }, [externalJump, onPhaseChange, onJumpConsumed]);

  // Restore shared URL params (?d=&ac=&m=&v=) once on mount
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("d")) setDistrict(q.get("d")!);
    if (q.get("ac")) setAc(q.get("ac")!);
    if (q.get("m")) setMandal(q.get("m")!);
    if (q.get("v")) setVillage(q.get("v")!);
  }, []);

  // Keep URL shareable (?d=&ac=&m=&v=)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const set = (k: string, v: string) => (v === "all" ? q.delete(k) : q.set(k, v));
    set("d", district);
    set("ac", ac);
    set("m", mandal);
    set("v", village);
    const s = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${s ? `?${s}` : ""}${window.location.hash}`);
  }, [district, ac, mandal, village]);

  // Fetch per-mandal party tallies when a district is selected
  useEffect(() => {
    if (district === "all") {
      setMandalTallies({});
      return;
    }
    let cancelled = false;
    setLoadingMandals(true);
    fetch(`/api/tg-sarpanch?district=${encodeURIComponent(district)}&phase=${phase}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && j?.mandals) setMandalTallies(j.mandals);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingMandals(false);
      });
    return () => {
      cancelled = true;
    };
  }, [district, phase]);

  // Fetch villages when a mandal is selected
  useEffect(() => {
    if (district === "all" || mandal === "all") {
      setGpVillages([]);
      return;
    }
    let cancelled = false;
    setLoadingVillages(true);
    fetch(
      `/api/tg-sarpanch?district=${encodeURIComponent(district)}&mandal=${encodeURIComponent(mandal)}&phase=${phase}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && Array.isArray(j?.rows)) setGpVillages(j.rows);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingVillages(false);
      });
    return () => {
      cancelled = true;
    };
  }, [district, mandal, phase]);

  // Instant search across all 12,727 Telangana GPs (debounced 200ms)
  useEffect(() => {
    const q = villageQuery.trim();
    if (q.length < 2) {
      setSearchHits([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(() => {
      fetch(`/api/tg-sarpanch?q=${encodeURIComponent(q)}&phase=${phase}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!cancelled && Array.isArray(j?.hits)) setSearchHits(j.hits);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [villageQuery, phase]);

  const dNode = tree.find((d) => d.slug === district) ?? null;
  // A specific phase lists only districts that polled in it; "All phases" lists every district.
  const districtsInPhase =
    phase === 0 ? tree : tree.filter((d) => (byDistrict[d.slug]?.[phase]?.total ?? 0) > 0 || d.slug === district);
  const districtAcs = useMemo(
    () => (dNode ? TG_ASSEMBLY_119.filter((a) => a.districtSlug === dNode.slug) : []),
    [dNode]
  );
  const acNode = districtAcs.find((c) => String(c.acNo) === ac) ?? null;
  const mandalOptions = useMemo(() => {
    if (!dNode) return [];
    if (phase === 0) return dNode.mandals;
    return dNode.mandals.filter((m) => m.phases.includes(phase));
  }, [dNode, phase]);
  const mNode = mandalOptions.find((m) => m.en === mandal) ?? null;

  const selectedGpVillage = useMemo(
    () => gpVillages.find((v) => v.villageEn === village) ?? null,
    [gpVillages, village]
  );

  const jumpToGp = (row: TgGpRow) => {
    setDistrict(row.districtSlug);
    setAc("all");
    setMandal(row.mandalEn);
    setVillage(row.villageEn);
    setVillageQuery("");
  };

  // Statewide declared + unopposed totals for active phase
  const stateTotals = gpBundle.byPhase[phase];
  const phaseLabel = PHASES.find((p) => p.id === phase)!;

  const crumbs: Array<{ label: string; onClick: () => void }> = [
    {
      label: te ? "తెలంగాణ" : "Telangana",
      onClick: () => {
        setDistrict("all");
        setAc("all");
        setMandal("all");
        setVillage("all");
      },
    },
  ];
  if (dNode) {
    crumbs.push({
      label: te ? dNode.nameTe : dNode.nameEn,
      onClick: () => {
        setAc("all");
        setMandal("all");
        setVillage("all");
      },
    });
  }
  if (acNode) {
    crumbs.push({
      label: te ? acNode.nameTe : acNode.nameEn,
      onClick: () => {
        setMandal("all");
        setVillage("all");
      },
    });
  }
  if (mNode) {
    crumbs.push({
      label: te ? `${mNode.te} (${mNode.en})` : mNode.en,
      onClick: () => setVillage("all"),
    });
  }
  if (selectedGpVillage) {
    crumbs.push({
      label: te ? selectedGpVillage.villageTe : selectedGpVillage.villageEn,
      onClick: () => {},
    });
  }

  const th = "px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wider text-ink-muted";
  const td = "px-3 py-2.5 align-middle";
  const rowBtn = "cursor-pointer border-t border-line transition hover:bg-surface-muted";

  return (
    <section
      id="tg-sarpanch-explorer"
      className="scroll-mt-24 rounded-3xl border border-line/90 bg-surface p-5 shadow-sm sm:p-6"
    >
      {/* Header + Phase Pills (Exact AP SarpanchExplorer Layout) */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
            <MapPin className="h-3.5 w-3.5" />
            {te ? "మీ ఊరి సర్పంచ్ ఫలితం" : "Find your village sarpanch"}
          </div>
          <h2 className="mt-1 text-xl font-black text-ink">
            {te ? "జిల్లా → నియోజకవర్గం → మండలం → పంచాయతీ" : "District → Constituency → Mandal → Panchayat"}
          </h2>
          {stateTotals.total > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full bg-surface-strong px-2.5 py-0.5 text-slate-700 dark:text-slate-200">
                {te
                  ? `వెల్లడి: ${formatNumber(stateTotals.declared)} / ${formatNumber(stateTotals.total)}`
                  : `Declared: ${formatNumber(stateTotals.declared)} / ${formatNumber(stateTotals.total)}`}
              </span>
              {stateTotals.unopposed > 0 && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {te
                    ? `ఏకగ్రీవాలు: ${formatNumber(stateTotals.unopposed)}`
                    : `Unopposed: ${formatNumber(stateTotals.unopposed)}`}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PHASES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                onPhaseChange(p.id);
                setVillage("all");
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                phase === p.id
                  ? "bg-gradient-to-r from-[#0070f2] to-[#4b5ef2] text-white shadow-sm shadow-[#0070f2]/25"
                  : "border border-[#14213a]/15 bg-surface text-[#434f68] hover:border-[#0070f2]/40 hover:bg-[#f4f7fc] dark:border-white/15 dark:text-slate-200"
              }`}
            >
              {te ? p.te : p.en}
            </button>
          ))}
        </div>
      </div>

      {/* Whole-state village search (12,727 GPs in Telugu or English) */}
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={villageQuery}
          onChange={(e) => setVillageQuery(e.target.value)}
          placeholder={
            te
              ? "గ్రామం / పంచాయతీ / విజేత పేరు టైప్ చేయండి (12,727 గ్రామాలు)…"
              : "Search any Telangana village, panchayat or winner (12,727 GPs)…"
          }
          className="w-full rounded-xl border border-line-strong bg-surface py-2.5 pl-9 pr-9 text-base font-semibold text-ink outline-none focus:border-[#0070f2] focus:ring-2 focus:ring-[#0070f2]/20 sm:text-sm"
        />
        {villageQuery && (
          <button
            type="button"
            onClick={() => setVillageQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {villageQuery.trim().length >= 2 && (
          <div className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border border-line bg-surface shadow-lg">
            {searching ? (
              <div className="flex items-center gap-2 px-4 py-3 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {te ? "వెతుకుతోంది…" : "Searching…"}
              </div>
            ) : searchHits.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500">
                {te
                  ? "ఈ పేరుతో గ్రామం కనబడలేదు. కింద జిల్లా → మండలం ఎంచుకోండి."
                  : "No matching village found. Pick district → mandal below."}
              </div>
            ) : (
              searchHits.map((r, i) => {
                const dist = tree.find((d) => d.slug === r.districtSlug);
                return (
                  <button
                    key={`${r.districtSlug}-${r.mandalEn}-${r.villageEn}-${i}`}
                    type="button"
                    onClick={() => jumpToGp(r)}
                    className="flex w-full items-center justify-between gap-2 border-b border-line px-4 py-2.5 text-left text-sm last:border-0 hover:bg-surface-muted"
                  >
                    <span className="min-w-0">
                      <span className="font-bold text-ink">{te ? r.villageTe : r.villageEn}</span>
                      <span className="ml-2 text-xs text-slate-500">
                        {te ? r.mandalTe : r.mandalEn} · {dist ? (te ? dist.nameTe : dist.nameEn) : r.districtSlug} · P{r.phase}
                      </span>
                      {(r.winnerTe || r.winnerEn) && (
                        <span className="block text-xs text-ink-muted">
                          {te ? "విజేత" : "Winner"}: {te ? r.winnerTe || r.winnerEn : r.winnerEn || r.winnerTe}
                        </span>
                      )}
                    </span>
                    {r.party ? (
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-black"
                        style={{ background: PARTIES[r.party].softBg, color: PARTIES[r.party].tintText }}
                      >
                        <PartyFlag party={r.party} size="xs" />
                        {te ? PARTIES[r.party].shortTe : PARTIES[r.party].shortEn}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">{te ? "ఫలితం వేచి ఉంది" : "Awaited"}</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 4 cascading drop-downs (Exact AP Layout) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label={te ? "1. జిల్లా" : "1. District"}
          value={district}
          onChange={(v) => {
            setDistrict(v);
            setAc("all");
            setMandal("all");
            setVillage("all");
          }}
        >
          <option value="all">{te ? "అన్ని 31 గ్రామీణ జిల్లాలు" : "All 31 rural districts"}</option>
          {districtsInPhase.map((d) => {
            const b = byDistrict[d.slug]?.[phase];
            return (
              <option key={d.slug} value={d.slug}>
                {te ? d.nameTe : d.nameEn}
                {b?.declared ? ` (${b.declared}/${b.total})` : ""}
              </option>
            );
          })}
        </Select>
        <Select
          label={te ? "2. నియోజకవర్గం" : "2. Constituency"}
          value={ac}
          disabled={!dNode}
          onChange={(v) => {
            setAc(v);
          }}
        >
          <option value="all">
            {dNode
              ? te
                ? `అన్ని నియోజకవర్గాలు (${districtAcs.length})`
                : `All constituencies (${districtAcs.length})`
              : te
              ? "ముందు జిల్లా ఎంచుకోండి"
              : "Select a district first"}
          </option>
          {districtAcs.map((c) => (
            <option key={c.acNo} value={String(c.acNo)}>
              {c.acNo}. {te ? c.nameTe : c.nameEn} ({c.party})
            </option>
          ))}
        </Select>
        <Select
          label={te ? "3. మండలం" : "3. Mandal"}
          value={mNode ? mandal : "all"}
          disabled={!dNode}
          onChange={(v) => {
            setMandal(v);
            setVillage("all");
          }}
        >
          <option value="all">
            {dNode
              ? te
                ? `అన్ని మండలాలు (${mandalOptions.length})`
                : `All mandals (${mandalOptions.length})`
              : te
              ? "ముందు జిల్లా ఎంచుకోండి"
              : "Select a district first"}
          </option>
          {mandalOptions.map((m) => {
            const b = mandalTallies[m.en];
            return (
              <option key={m.en} value={m.en}>
                {te ? `${m.te} (${m.en})` : m.en}
                {b?.total ? ` (${b.declared}/${b.total})` : ` (${m.total})`}
              </option>
            );
          })}
        </Select>
        <Select
          label={te ? "4. పంచాయతీ / గ్రామం" : "4. Panchayat / Village"}
          value={selectedGpVillage ? village : "all"}
          disabled={!mNode || loadingVillages || gpVillages.length === 0}
          onChange={setVillage}
        >
          <option value="all">
            {!mNode
              ? te
                ? "ముందు మండలం ఎంచుకోండి"
                : "Select a mandal first"
              : loadingVillages
              ? te
                ? "లోడ్ అవుతోంది…"
                : "Loading…"
              : gpVillages.length
              ? te
                ? `అన్ని పంచాయతీలు (${gpVillages.length})`
                : `All panchayats (${gpVillages.length})`
              : te
              ? "ఈ దశలో పంచాయతీలు లేవు"
              : "No panchayats in this phase"}
          </option>
          {gpVillages.map((v, i) => (
            <option key={`${v.villageEn}-${i}`} value={v.villageEn}>
              {te ? `${v.villageTe} (${v.villageEn})` : v.villageEn}
            </option>
          ))}
        </Select>
      </div>

      {/* Selected Constituency MLA Context Chip (if Level 2 chosen) */}
      {acNode && (
        <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-muted px-3 py-1.5 text-xs font-bold text-ink">
          <PartyFlag party={acNode.party} size="xs" />
          <span>
            {te ? acNode.nameTe : acNode.nameEn} (2023 MLA):{" "}
            <strong>{acNode.winnerEn}</strong> ({acNode.party})
          </span>
        </div>
      )}

      {/* Breadcrumb + phase filter (Exact AP Layout; same phase as the pills at the top) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <nav className="flex flex-wrap items-center gap-1 text-xs font-bold">
        {crumbs.map((c, i) => (
          <span key={i} className="inline-flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3 w-3 text-slate-400" />}
            <button
              type="button"
              onClick={c.onClick}
              className={
                i === crumbs.length - 1
                  ? "text-ink"
                  : "text-[#0070f2] hover:underline dark:text-[#4da6ff]"
              }
            >
              {c.label}
            </button>
          </span>
        ))}
        </nav>
        <label className="inline-flex items-center gap-2 text-xs font-bold text-ink-muted">
          {te ? "దశ" : "Phase"}
          <select
            value={phase}
            onChange={(e) => {
              onPhaseChange(Number(e.target.value) as Phase);
              setVillage("all");
            }}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink outline-none focus:border-accent"
          >
            {PHASES.map((p) => {
              const scope = dNode ? [dNode.slug] : tree.map((d) => d.slug);
              let declared = 0;
              let total = 0;
              for (const slug of scope) {
                const b = byDistrict[slug]?.[p.id];
                declared += b?.declared ?? 0;
                total += b?.total ?? 0;
              }
              return (
                <option key={p.id} value={p.id}>
                  {te ? p.te : p.en}
                  {total > 0 ? ` (${formatNumber(declared)}/${formatNumber(total)})` : te ? " (పంచాయతీలు లేవు)" : " (no panchayats)"}
                </option>
              );
            })}
          </select>
        </label>
      </div>

      {/* Results panel (Exact 4-Level AP Drill-Down Table & Hero Card) */}
      <div className="mt-3 overflow-x-auto rounded-2xl border border-line">
        {/* LEVEL 4: single village hero card */}
        {selectedGpVillage ? (
          <div className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                    {te ? `${selectedGpVillage.phase}వ దశ · సర్పంచ్ 2025` : `Phase ${selectedGpVillage.phase} · Sarpanch 2025`}
                  </span>
                  {selectedGpVillage.unopposed ? (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                      {te ? "ఏకగ్రీవం" : "Unopposed"}
                    </span>
                  ) : selectedGpVillage.party ? (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                      {te ? "ఫలితం వెల్లడి" : "Declared"}
                    </span>
                  ) : (
                    <span className="rounded-full bg-surface-strong px-2.5 py-0.5 text-[11px] font-bold text-ink-muted">
                      {te ? "ఫలితం వేచి ఉంది" : "Result awaited"}
                    </span>
                  )}
                  {selectedGpVillage.reserved && (
                    <span className="rounded-full bg-surface-strong px-2.5 py-0.5 text-[11px] font-bold text-ink-muted">
                      {selectedGpVillage.reserved}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-xl font-black text-ink">
                  {selectedGpVillage.villageTe}
                  {selectedGpVillage.villageEn && selectedGpVillage.villageEn !== selectedGpVillage.villageTe && (
                    <span className="ml-2 text-base font-bold text-ink-muted">
                      ({selectedGpVillage.villageEn})
                    </span>
                  )}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {mNode ? (te ? `${mNode.te} (${mNode.en})` : mNode.en) : selectedGpVillage.mandalEn}{" "}
                  {te ? "మండలం" : "Mandal"} · {dNode ? (te ? dNode.nameTe : dNode.nameEn) : selectedGpVillage.districtSlug}
                </p>
              </div>
              {selectedGpVillage.party && (
                <div
                  className="inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-black"
                  style={{
                    background: PARTIES[selectedGpVillage.party].softBg,
                    color: PARTIES[selectedGpVillage.party].tintText,
                  }}
                >
                  <PartyFlag party={selectedGpVillage.party} size="md" />
                  <span>
                    {te ? PARTIES[selectedGpVillage.party].nameTe : PARTIES[selectedGpVillage.party].nameEn}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-4 rounded-2xl border border-line bg-surface-muted p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {te ? "సర్పంచ్ విజేత" : "Sarpanch Winner"}
              </div>
              <div className="mt-1 text-lg font-black text-ink">
                {te
                  ? selectedGpVillage.winnerTe || selectedGpVillage.winnerEn || "ఫలితం ఇంకా ప్రకటించబడలేదు"
                  : selectedGpVillage.winnerEn || selectedGpVillage.winnerTe || "Result not declared yet"}
              </div>
              {selectedGpVillage.winnerEn &&
                selectedGpVillage.winnerTe &&
                selectedGpVillage.winnerEn !== selectedGpVillage.winnerTe && (
                  <div className="mt-0.5 text-xs font-semibold text-ink-muted">
                    {te ? selectedGpVillage.winnerEn : selectedGpVillage.winnerTe}
                  </div>
                )}
              {selectedGpVillage.votes > 0 && (
                <div className="mt-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {te ? "చెల్లుబాటు ఓట్లు (TSEC)" : "Total Valid Votes (TSEC)"}:{" "}
                  {formatNumber(selectedGpVillage.votes)}
                </div>
              )}
            </div>

            {/* 1-Tap Village WhatsApp Share & Copy Link */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  te
                    ? `${selectedGpVillage.villageTe} (${mNode?.te ?? selectedGpVillage.mandalTe} మండలం, ${dNode?.nameTe ?? selectedGpVillage.districtSlug}) తెలంగాణ సర్పంచ్ ఫలితం 2025: ${
                        selectedGpVillage.winnerTe || selectedGpVillage.winnerEn || "ఫలితం వేచి ఉంది"
                      }${selectedGpVillage.party ? ` (${PARTIES[selectedGpVillage.party].shortTe})` : ""}${
                        selectedGpVillage.unopposed ? " · ఏకగ్రీవం" : ""
                      }\nమీ ఊరి ఫలితం చూడండి: ${typeof window !== "undefined" ? window.location.href : `${SITE_URL}/telangana`}`
                    : `${selectedGpVillage.villageEn} (${mNode?.en ?? selectedGpVillage.mandalEn} Mandal, ${dNode?.nameEn ?? selectedGpVillage.districtSlug}) Telangana Sarpanch Result 2025: ${
                        selectedGpVillage.winnerEn || selectedGpVillage.winnerTe || "Result awaited"
                      }${selectedGpVillage.party ? ` (${PARTIES[selectedGpVillage.party].shortEn})` : ""}${
                        selectedGpVillage.unopposed ? " · Unopposed" : ""
                      }\nCheck your village result: ${typeof window !== "undefined" ? window.location.href : `${SITE_URL}/telangana`}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{te ? "WhatsApp లో షేర్ చేయండి" : "Share Village Result on WhatsApp"}</span>
              </a>
              <VillageShareCardButton
                stateLabelEn="Telangana"
                stateLabelTe="తెలంగాణ"
                year={2025}
                phase={selectedGpVillage.phase}
                villageEn={selectedGpVillage.villageEn}
                villageTe={selectedGpVillage.villageTe}
                mandalLabel={`${mNode ? (te ? mNode.te : mNode.en) : selectedGpVillage.mandalEn} ${te ? "మండలం" : "Mandal"}`}
                districtLabel={dNode ? (te ? dNode.nameTe : dNode.nameEn) : selectedGpVillage.districtSlug}
                winnerName={te ? selectedGpVillage.winnerTe || selectedGpVillage.winnerEn : selectedGpVillage.winnerEn || selectedGpVillage.winnerTe}
                party={selectedGpVillage.party}
                unopposed={selectedGpVillage.unopposed}
                votes={selectedGpVillage.votes}
                reserved={selectedGpVillage.reserved}
                isTe={te}
              />
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== "undefined" && navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href).catch(() => {});
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 2000);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:text-slate-200"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? (te ? "లింక్ కాపీ అయింది" : "Link Copied") : te ? "లింక్ కాపీ" : "Copy Link"}</span>
              </button>
            </div>
          </div>
        ) : mNode ? (
          /* LEVEL 3: all panchayats in a mandal */
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className={th}>{te ? "పంచాయతీ / గ్రామం" : "Panchayat / Village"}</th>
                <th className={th}>{te ? "దశ" : "Phase"}</th>
                <th className={th}>{te ? "సర్పంచ్ విజేత" : "Sarpanch winner"}</th>
                <th className={th}>{te ? "మద్దతు పార్టీ" : "Backed by"}</th>
                <th className={th}>{te ? "స్థితి" : "Status"}</th>
              </tr>
            </thead>
            <tbody>
              {loadingVillages ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {te ? `${mNode.te} పంచాయతీలు లోడ్ అవుతున్నాయి…` : `Loading ${mNode.en} panchayats…`}
                    </span>
                  </td>
                </tr>
              ) : gpVillages.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                    {te
                      ? `${mNode.te} మండలంలో ${phaseLabel.te} లో పంచాయతీలు లేవు. "అన్ని దశలు" ఎంచుకోండి.`
                      : `No panchayats in ${mNode.en} for ${phaseLabel.en}. Try selecting "All phases".`}
                  </td>
                </tr>
              ) : (
                gpVillages.map((v, i) => (
                  <tr
                    key={`${v.villageEn}-${i}`}
                    className={rowBtn}
                    onClick={() => setVillage(v.villageEn)}
                  >
                    <td className={`${td} font-bold text-ink`}>
                      <div>{te ? v.villageTe : v.villageEn}</div>
                      {v.villageEn !== v.villageTe && (
                        <div className="text-[11px] font-medium text-slate-500">
                          {te ? v.villageEn : v.villageTe}
                        </div>
                      )}
                    </td>
                    <td className={td}>P{v.phase}</td>
                    <td className={td}>
                      {v.winnerTe || v.winnerEn ? (
                        <span className="font-semibold text-ink">
                          {te ? v.winnerTe || v.winnerEn : v.winnerEn || v.winnerTe}
                        </span>
                      ) : (
                        <span className="text-slate-400">{te ? "ఫలితం వేచి ఉంది" : "Awaited"}</span>
                      )}
                    </td>
                    <td className={td}>
                      {v.party ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-black"
                          style={{ background: PARTIES[v.party].softBg, color: PARTIES[v.party].tintText }}
                        >
                          <PartyFlag party={v.party} size="xs" />
                          {te ? PARTIES[v.party].shortTe : PARTIES[v.party].shortEn}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={td}>
                      {v.unopposed ? (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                          {te ? "ఏకగ్రీవం" : "Unopposed"}
                        </span>
                      ) : v.party ? (
                        <span className="rounded bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                          {te ? "గెలుపు" : "Won"}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">{te ? "వేచి ఉంది" : "Awaited"}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : dNode ? (
          /* LEVEL 2: all mandals of selected district */
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className={th}>{te ? "మండలం" : "Mandal"}</th>
                <th className={th}>{te ? "ఫలితాలు / మొత్తం" : "Declared / Total"}</th>
                <th className={th}>{te ? "ఏకగ్రీవాలు" : "Unopposed"}</th>
                <th className={th}>{te ? "పార్టీల వారీగా సర్పంచ్‌లు" : "Sarpanch by party"}</th>
              </tr>
            </thead>
            <tbody>
              {loadingMandals ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {te ? "మండల ఫలితాలు లోడ్ అవుతున్నాయి…" : "Loading mandal results…"}
                    </span>
                  </td>
                </tr>
              ) : (
                mandalOptions.map((m) => {
                  const b = mandalTallies[m.en];
                  return (
                    <tr
                      key={m.en}
                      className={rowBtn}
                      onClick={() => {
                        setMandal(m.en);
                        setVillage("all");
                      }}
                    >
                      <td className={`${td} font-bold text-ink`}>
                        <div>{te ? m.te : m.en}</div>
                        <div className="text-[11px] font-medium text-slate-500">
                          {te ? m.en : m.te}
                        </div>
                      </td>
                      <td className={`${td} font-mono text-xs`}>
                        {b ? `${formatNumber(b.declared)} / ${formatNumber(b.total)}` : `${m.declared} / ${m.total}`}
                      </td>
                      <td className={`${td} font-mono text-xs text-emerald-700 dark:text-emerald-400`}>
                        {b ? formatNumber(b.unopposed) : formatNumber(m.unopposed)}
                      </td>
                      <td className={td}>
                        <PartyCounts byParty={b?.byParty ?? {}} te={te} total={b?.total} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        ) : (
          /* LEVEL 1: all 31 rural districts */
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className={th}>{te ? "జిల్లా" : "District"}</th>
                <th className={th}>{te ? "మండలాలు" : "Mandals"}</th>
                <th className={th}>{te ? "ఫలితాలు / మొత్తం" : "Declared / Total"}</th>
                <th className={th}>{te ? "పార్టీల వారీగా సర్పంచ్‌లు" : "Sarpanch by party"}</th>
              </tr>
            </thead>
            <tbody>
              {districtsInPhase.map((d) => {
                const b = byDistrict[d.slug]?.[phase];
                return (
                  <tr
                    key={d.slug}
                    className={rowBtn}
                    onClick={() => {
                      setDistrict(d.slug);
                      setAc("all");
                      setMandal("all");
                      setVillage("all");
                    }}
                  >
                    <td className={`${td} font-bold text-ink`}>{te ? d.nameTe : d.nameEn}</td>
                    <td className={`${td} font-mono`}>{d.mandals.length}</td>
                    <td className={`${td} font-mono text-xs`}>
                      {b && b.total > 0 ? `${formatNumber(b.declared)} / ${formatNumber(b.total)}` : "—"}
                    </td>
                    <td className={td}>
                      <PartyCounts byParty={b?.byParty ?? {}} te={te} total={b?.total} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
        {te
          ? `ఫలితాలు వెల్లడి: ${formatNumber(stateTotals.declared)} / ${formatNumber(stateTotals.total)} పంచాయతీలు (${phaseLabel.te}). విజేతల వివరాలు ఎన్నికల సంఘం (TSEC / ECI) మరియు విశ్వసనీయ మీడియా మూలాల నుండి సంకలనం చేయబడ్డాయి. సర్పంచ్ ఎన్నికలు పార్టీ గుర్తులు లేకుండా జరుగుతాయి; TSEC ప్రకటనే తుది.`
          : `Declared: ${formatNumber(stateTotals.declared)} / ${formatNumber(stateTotals.total)} Gram Panchayats (${phaseLabel.en}). Compiled from Telangana SEC (TSEC / ECI) records and trusted media sources. Sarpanch polls are held without official party symbols; the TSEC declaration is final.`}
      </p>
    </section>
  );
}
