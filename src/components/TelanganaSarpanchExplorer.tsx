"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, MapPin, Search, Share2, Sparkles, X } from "lucide-react";
import type { TgGpRow, TgGpTreeDistrict } from "@/lib/tg-gp";
import { TG_ASSEMBLY_119 } from "@/data/tg-constituencies";
import { formatNumber, PARTIES } from "@/lib/parties";
import { PartyFlag } from "@/components/PartyFlag";
import { PartySymbol } from "@/components/PartySymbol";
import { usePortal } from "@/components/PortalProvider";
import type { PartyCode } from "@/types/election";

interface Props {
  tree: TgGpTreeDistrict[];
  totalGps: number;
  declaredGps: number;
  unopposedGps: number;
  externalDistrict?: string;
  externalJump?: TgGpRow | null;
  onJumpConsumed?: () => void;
}

const TG_PARTIES: PartyCode[] = ["INC", "BRS", "BJP", "CPI", "CPM", "OTH"];

export function TelanganaSarpanchExplorer({
  tree,
  totalGps,
  declaredGps,
  unopposedGps,
  externalDistrict,
  externalJump,
  onJumpConsumed,
}: Props) {
  const { lang, openAI } = usePortal();
  const isTe = lang === "te";

  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const [districtSlug, setDistrictSlug] = useState<string>(tree[0]?.slug ?? "nalgonda");
  const [acFilter, setAcFilter] = useState<string>("all");
  const [mandalName, setMandalName] = useState<string>(tree[0]?.mandals[0]?.en ?? "");
  const [selectedVillageKey, setSelectedVillageKey] = useState<string>("all");
  const [partyFilter, setPartyFilter] = useState<PartyCode | "all">("all");
  const [unopposedOnly, setUnopposedOnly] = useState(false);

  const [rows, setRows] = useState<TgGpRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [searchHits, setSearchHits] = useState<TgGpRow[]>([]);
  const [searching, setSearching] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeDistrict = useMemo(
    () => tree.find((d) => d.slug === districtSlug) ?? tree[0],
    [tree, districtSlug]
  );

  const districtAcs = useMemo(
    () => TG_ASSEMBLY_119.filter((a) => a.districtSlug === activeDistrict?.slug),
    [activeDistrict]
  );

  const selectedAcObj = useMemo(
    () => (acFilter === "all" ? null : districtAcs.find((a) => String(a.acNo) === acFilter) ?? null),
    [acFilter, districtAcs]
  );

  const availableMandals = useMemo(() => {
    const all = activeDistrict?.mandals ?? [];
    if (phase === 0) return all;
    return all.filter((m) => m.phases.includes(phase));
  }, [activeDistrict, phase]);

  // Sync external district selection (from 33-district grid click)
  useEffect(() => {
    if (!externalDistrict || externalDistrict === "all") return;
    const match = tree.find((d) => d.slug === externalDistrict);
    if (match) {
      setDistrictSlug(match.slug);
      setAcFilter("all");
      setMandalName(match.mandals[0]?.en ?? "");
      setSelectedVillageKey("all");
    }
  }, [externalDistrict, tree]);

  // Sync external hero-search village jump
  useEffect(() => {
    if (!externalJump) return;
    setPhase(0);
    setDistrictSlug(externalJump.districtSlug);
    setAcFilter("all");
    setMandalName(externalJump.mandalEn);
    setSelectedVillageKey(externalJump.villageEn);
    setPartyFilter("all");
    setUnopposedOnly(false);
    onJumpConsumed?.();
  }, [externalJump, onJumpConsumed]);

  // Ensure mandalName stays valid when district/phase changes
  useEffect(() => {
    if (availableMandals.length === 0) {
      setMandalName("");
      return;
    }
    if (!availableMandals.some((m) => m.en === mandalName)) {
      setMandalName(availableMandals[0].en);
      setSelectedVillageKey("all");
    }
  }, [availableMandals, mandalName]);

  // Fetch village rows for selected district + mandal from edge-cached /api/tg-sarpanch
  useEffect(() => {
    if (!activeDistrict || !mandalName) {
      setRows([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({
      district: activeDistrict.slug,
      mandal: mandalName,
      phase: String(phase),
    });
    fetch(`/api/tg-sarpanch?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && Array.isArray(j?.rows)) {
          setRows(j.rows);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeDistrict, mandalName, phase]);

  // Debounced instant search across ALL 12,727 Telangana Gram Panchayats
  useEffect(() => {
    const q = searchQ.trim();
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
          if (!cancelled && Array.isArray(j?.hits)) {
            setSearchHits(j.hits);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [searchQ, phase]);

  const displayedRows = useMemo(() => {
    let list = searchQ.trim().length >= 2 ? searchHits : rows;
    if (selectedVillageKey !== "all" && searchQ.trim().length < 2) {
      list = list.filter((r) => r.villageEn === selectedVillageKey);
    }
    if (partyFilter !== "all") {
      list = list.filter((r) => r.party === partyFilter);
    }
    if (unopposedOnly) {
      list = list.filter((r) => r.unopposed);
    }
    return list;
  }, [rows, searchHits, searchQ, selectedVillageKey, partyFilter, unopposedOnly]);

  const mandalTally = useMemo(() => {
    const counts: Partial<Record<PartyCode, number>> = {};
    let unop = 0;
    for (const r of rows) {
      if (r.party) counts[r.party] = (counts[r.party] ?? 0) + 1;
      if (r.unopposed) unop += 1;
    }
    return { counts, unop, total: rows.length };
  }, [rows]);

  const handleShareVillage = (r: TgGpRow, mode: "wa" | "copy") => {
    const pInfo = r.party ? PARTIES[r.party] : PARTIES.OTH;
    const distObj = tree.find((d) => d.slug === r.districtSlug);
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/telangana?d=${encodeURIComponent(r.districtSlug)}&m=${encodeURIComponent(r.mandalEn)}&v=${encodeURIComponent(r.villageEn)}`
        : "https://teluguelectionresults.com/telangana";
    const text = isTe
      ? `🗳️ తెలంగాణ పంచాయతీ 2025: ${r.villageTe} (${r.mandalTe} మండలం, ${distObj?.nameTe ?? r.districtSlug}) — సర్పంచ్ విజేత: ${r.winnerTe || r.winnerEn} (${pInfo.shortTe})${r.unopposed ? " [ఏకగ్రీవం]" : ""} · TeluguElectionResults.com: ${url}`
      : `🗳️ Telangana Gram Panchayat 2025: ${r.villageEn} (${r.mandalEn} Mandal, ${distObj?.nameEn ?? r.districtSlug}) — Sarpanch: ${r.winnerEn || r.winnerTe} (${pInfo.shortEn})${r.unopposed ? " [Unopposed]" : ""} · TeluguElectionResults.com: ${url}`;
    if (mode === "wa") {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
      const id = `${r.districtSlug}-${r.mandalEn}-${r.villageEn}`;
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  return (
    <section
      id="tg-sarpanch-explorer"
      className="scroll-mt-24 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"
    >
      {/* Header + Stats + Instant Village Search */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-link">
            <MapPin className="h-3.5 w-3.5" />
            <span>
              {isTe
                ? `తెలంగాణ 4-దశల గ్రామ పంచాయతీ అన్వేషణ · ${formatNumber(totalGps)} గ్రామాలు`
                : `Telangana 4-Level Gram Panchayat Explorer · ${formatNumber(totalGps)} Villages`}
            </span>
          </div>
          <h2 className="mt-1 text-xl font-black tracking-tight text-ink">
            {isTe
              ? "జిల్లా → నియోజకవర్గం → మండలం → మీ గ్రామం సర్పంచ్ ఫలితం"
              : "District → Constituency → Mandal → Village Sarpanch Lookup"}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {isTe
              ? `${formatNumber(declaredGps)} ప్రకటించబడినవి · ${formatNumber(unopposedGps)} ఏకగ్రీవాలు · 31 గ్రామీణ జిల్లాలు · 563 మండలాలు (TSEC & మీడియా గణాంకాలు)`
              : `${formatNumber(declaredGps)} declared · ${formatNumber(unopposedGps)} unopposed · 31 rural districts · 563 mandals (TSEC & media tallies)`}
          </p>
        </div>

        {/* Instant 12,727-Village Search */}
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder={
              isTe
                ? "12,727 గ్రామాలు / మండలాలు / విజేత వెతకండి…"
                : "Search 12,727 villages, mandals or winners…"
            }
            className="w-full rounded-xl border border-line-strong bg-surface-muted py-2 pl-9 pr-8 text-xs font-semibold text-ink outline-none focus:border-accent"
          />
          {searchQ && (
            <button
              type="button"
              onClick={() => setSearchQ("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Phase + Party + Unopposed Filters */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-line pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {([0, 1, 2, 3] as const).map((ph) => (
            <button
              key={ph}
              type="button"
              onClick={() => setPhase(ph)}
              className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                phase === ph
                  ? "bg-accent text-accent-fg shadow-xs"
                  : "border border-line bg-surface-muted text-ink-muted hover:text-ink"
              }`}
            >
              {ph === 0
                ? isTe ? "అన్ని దశలు (3)" : "All 3 Phases"
                : isTe ? `దశ ${ph}` : `Phase ${ph}`}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setUnopposedOnly((v) => !v)}
            className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
              unopposedOnly
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            {isTe ? `ఏకగ్రీవాలు (${formatNumber(unopposedGps)})` : `Unopposed (${formatNumber(unopposedGps)})`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setPartyFilter("all")}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
              partyFilter === "all"
                ? "bg-inverse text-inverse-fg"
                : "bg-surface-muted text-ink-muted hover:text-ink"
            }`}
          >
            {isTe ? "అన్నీ" : "All"}
          </button>
          {TG_PARTIES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPartyFilter(p)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                partyFilter === p
                  ? "text-white shadow-xs"
                  : "bg-surface-muted text-ink-muted hover:text-ink"
              }`}
              style={partyFilter === p ? { backgroundColor: PARTIES[p].color } : undefined}
            >
              {isTe ? PARTIES[p].shortTe : PARTIES[p].shortEn}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Cascading Dropdowns (District -> Constituency -> Mandal -> Village) */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* Level 1: District */}
        <label className="block">
          <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            {isTe ? "1. జిల్లా (31 గ్రామీణ జిల్లాలు)" : "1. District (31 Rural)"}
          </span>
          <select
            value={districtSlug}
            onChange={(e) => {
              setDistrictSlug(e.target.value);
              setAcFilter("all");
              setSelectedVillageKey("all");
              setSearchQ("");
            }}
            className="w-full rounded-xl border border-line-strong bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink outline-none focus:border-accent"
          >
            {tree.map((d) => (
              <option key={d.slug} value={d.slug}>
                {isTe ? `${d.nameTe} (${d.total})` : `${d.nameEn} (${d.total})`}
              </option>
            ))}
          </select>
        </label>

        {/* Level 2: Assembly Constituency (Context & MLA Reference) */}
        <label className="block">
          <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            {isTe ? `2. నియోజకవర్గం (${districtAcs.length})` : `2. Constituency (${districtAcs.length})`}
          </span>
          <select
            value={acFilter}
            onChange={(e) => setAcFilter(e.target.value)}
            className="w-full rounded-xl border border-line-strong bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink outline-none focus:border-accent"
          >
            <option value="all">
              {isTe ? "జిల్లాలోని అన్ని నియోజకవర్గాలు" : "All Constituencies in District"}
            </option>
            {districtAcs.map((ac) => (
              <option key={ac.acNo} value={String(ac.acNo)}>
                {isTe
                  ? `${ac.nameTe} — ${ac.winnerEn} (${ac.party})`
                  : `${ac.nameEn} — ${ac.winnerEn} (${ac.party})`}
              </option>
            ))}
          </select>
        </label>

        {/* Level 3: Mandal */}
        <label className="block">
          <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            {isTe ? `3. మండలం (${availableMandals.length})` : `3. Mandal (${availableMandals.length})`}
          </span>
          <select
            value={mandalName}
            onChange={(e) => {
              setMandalName(e.target.value);
              setSelectedVillageKey("all");
              setSearchQ("");
            }}
            className="w-full rounded-xl border border-line-strong bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink outline-none focus:border-accent"
          >
            {availableMandals.map((m) => (
              <option key={m.en} value={m.en}>
                {isTe ? `${m.te} · ${m.en} (${m.total})` : `${m.en} · ${m.te} (${m.total})`}
              </option>
            ))}
          </select>
        </label>

        {/* Level 4: Panchayat / Village */}
        <label className="block">
          <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            {isTe ? `4. పంచాయతీ / గ్రామం (${rows.length})` : `4. Panchayat / Village (${rows.length})`}
          </span>
          <select
            value={selectedVillageKey}
            onChange={(e) => setSelectedVillageKey(e.target.value)}
            disabled={rows.length === 0}
            className="w-full rounded-xl border border-line-strong bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink outline-none focus:border-accent disabled:opacity-60"
          >
            <option value="all">
              {isTe ? `అన్ని గ్రామాలు (${rows.length})` : `All Villages in Mandal (${rows.length})`}
            </option>
            {rows.map((r, i) => (
              <option key={`${r.villageEn}-${i}`} value={r.villageEn}>
                {isTe ? `${r.villageTe} (${r.party ?? "—"})` : `${r.villageEn} (${r.party ?? "—"})`}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Selected Constituency MLA Banner + Mandal Summary Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface-muted px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {selectedAcObj && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1 font-bold text-ink ring-1 ring-line">
              <PartyFlag party={selectedAcObj.party} size="xs" />
              <span>
                {isTe ? selectedAcObj.nameTe : selectedAcObj.nameEn} MLA:{" "}
                <strong>{selectedAcObj.winnerEn}</strong> ({selectedAcObj.party})
              </span>
            </span>
          )}
          {searchQ.trim().length >= 2 ? (
            <span className="font-bold text-ink">
              {isTe
                ? `"${searchQ}" కోసం ${displayedRows.length} ఫలితాలు`
                : `${displayedRows.length} matches for "${searchQ}" across 12,727 GPs`}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-black text-ink">
                {mandalName} ({mandalTally.total} GPs):
              </span>
              {TG_PARTIES.filter((p) => (mandalTally.counts[p] ?? 0) > 0).map((p) => (
                <span
                  key={p}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono-num text-[11px] font-black"
                  style={{ backgroundColor: PARTIES[p].softBg, color: PARTIES[p].tintText }}
                >
                  {isTe ? PARTIES[p].shortTe : PARTIES[p].shortEn}: {mandalTally.counts[p]}
                </span>
              ))}
              {mandalTally.unop > 0 && (
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  {isTe ? `ఏకగ్రీవాలు: ${mandalTally.unop}` : `Unopposed: ${mandalTally.unop}`}
                </span>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            openAI(
              isTe
                ? `${activeDistrict?.nameTe ?? ""} జిల్లా ${mandalName} మండలం పంచాయతీ 2025 ఫలితాలు చూపించు`
                : `Summarize Telangana 2025 Sarpanch results for ${mandalName} mandal in ${activeDistrict?.nameEn ?? ""}`
            )
          }
          className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#5D36FF] via-[#7858FF] to-[#A100C2] px-3 py-1 text-[11px] font-extrabold text-white shadow-xs transition hover:brightness-110"
        >
          <Sparkles className="h-3 w-3" />
          <span>{isTe ? "AI మండల విశ్లేషణ" : "Ask AI About Mandal"}</span>
        </button>
      </div>

      {/* Level-4 Village Cards Grid */}
      <div className="mt-4">
        {loading || searching ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-surface-muted" />
            ))}
          </div>
        ) : displayedRows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line-strong py-10 text-center text-sm font-semibold text-ink-muted">
            {isTe ? "ఈ ఫిల్టర్‌కు గ్రామాలు కనుగొనబడలేదు." : "No Gram Panchayats match the current filter."}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayedRows.slice(0, 60).map((r, idx) => {
              const pCode: PartyCode = r.party ?? "OTH";
              const pInfo = PARTIES[pCode];
              const cardId = `${r.districtSlug}-${r.mandalEn}-${r.villageEn}`;
              const isCopied = copiedId === cardId;
              return (
                <div
                  key={`${cardId}-${idx}`}
                  className="overflow-hidden rounded-2xl border border-line bg-surface-muted/60 transition hover:border-line-strong hover:shadow-sm"
                >
                  <div className="h-1 w-full" style={{ backgroundColor: pInfo.color }} />
                  <div className="p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-black text-ink">
                          {isTe ? r.villageTe : r.villageEn}
                        </div>
                        <div className="truncate text-[11px] font-semibold text-ink-muted">
                          {isTe ? `${r.villageEn} · ${r.mandalTe}` : `${r.villageTe} · ${r.mandalEn}`}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <PartyFlag party={pCode} size="sm" />
                        <PartySymbol party={pCode} size="xs" />
                      </div>
                    </div>

                    <div className="mt-2.5 rounded-xl bg-surface p-2.5 ring-1 ring-line">
                      <div className="flex items-center justify-between gap-2">
                        <div className="truncate text-xs font-extrabold text-ink">
                          {isTe ? r.winnerTe || r.winnerEn || "—" : r.winnerEn || r.winnerTe || "—"}
                        </div>
                        <span
                          className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black"
                          style={{ backgroundColor: pInfo.softBg, color: pInfo.tintText }}
                        >
                          {isTe ? pInfo.shortTe : pInfo.shortEn}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-ink-muted">
                        <span className="rounded bg-surface-muted px-1.5 py-0.5">
                          {isTe ? `దశ ${r.phase}` : `Phase ${r.phase}`}
                        </span>
                        {r.unopposed && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                            {isTe ? "ఏకగ్రీవం" : "Unopposed"}
                          </span>
                        )}
                        {r.reserved && (
                          <span className="rounded bg-surface-muted px-1.5 py-0.5">{r.reserved}</span>
                        )}
                        {r.votes > 0 && (
                          <span className="font-mono-num">
                            {formatNumber(r.votes)} {isTe ? "ఓట్లు" : "votes"}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleShareVillage(r, "copy")}
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-bold text-ink-muted transition hover:text-ink"
                      >
                        {isCopied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        <span>{isCopied ? (isTe ? "కాపీ అయింది" : "Copied") : isTe ? "లింక్" : "Copy"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShareVillage(r, "wa")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-extrabold text-white transition hover:bg-emerald-700"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>WhatsApp</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
