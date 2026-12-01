"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, ChevronRight, MapPin, Share2, RotateCcw } from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import { PartyFlag } from "@/components/PartyFlag";
import { usePortal } from "@/components/PortalProvider";
import { WARD_BODY_INDEX } from "@/data/ward-bodies.index";
import type { DistrictInfo, ElectionRace, PartyCode, WardSummary } from "@/types/election";

const AP_WARD_PAGES: ReadonlySet<string> = new Set(
  WARD_BODY_INDEX.filter((b) => b.state === "AP").map((b) => b.slug)
);

const KIND_LABELS = {
  C: { en: "Municipal Corporation", te: "మున్సిపల్ కార్పొరేషన్", unitEn: "Divisions", unitTe: "డివిజన్లు", headEn: "Mayor", headTe: "మేయర్" },
  M: { en: "Municipality", te: "మున్సిపాలిటీ", unitEn: "Wards", unitTe: "వార్డులు", headEn: "Chairperson", headTe: "ఛైర్‌పర్సన్" },
  NP: { en: "Nagar Panchayat", te: "నగర పంచాయతీ", unitEn: "Wards", unitTe: "వార్డులు", headEn: "Chairperson", headTe: "ఛైర్‌పర్సన్" },
} as const;

export function MunicipalTreeExplorer({
  districts,
  urbanBodies,
  mayorRaces,
  initialKind = "all",
}: {
  districts: DistrictInfo[];
  urbanBodies: WardSummary[];
  mayorRaces: ElectionRace[];
  initialKind?: "all" | "C" | "M" | "NP";
}) {
  const { lang } = usePortal();
  const isTe = lang === "te";

  const [districtSlug, setDistrictSlug] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<"all" | "C" | "M" | "NP">(initialKind);
  const [bodySlug, setBodySlug] = useState<string>("all");

  const mayorByBase = useMemo(() => {
    const map = new Map<string, ElectionRace>();
    for (const r of mayorRaces) {
      map.set(r.slug.replace(/-mayor-2026$/, ""), r);
    }
    return map;
  }, [mayorRaces]);

  const districtsWithBodies = useMemo(() => {
    const set = new Set(urbanBodies.map((b) => b.districtSlug));
    return districts.filter((d) => set.has(d.slug));
  }, [districts, urbanBodies]);

  const matchingBodies = useMemo(() => {
    return urbanBodies
      .filter((b) => districtSlug === "all" || b.districtSlug === districtSlug)
      .filter((b) => kindFilter === "all" || b.kind === kindFilter)
      .sort((a, b) => (isTe ? (a.nameTe || a.nameEn).localeCompare(b.nameTe || b.nameEn) : a.nameEn.localeCompare(b.nameEn)));
  }, [urbanBodies, districtSlug, kindFilter, isTe]);

  const selectedDistrict = districts.find((d) => d.slug === districtSlug) ?? null;
  const selectedBody = urbanBodies.find((b) => b.slug === bodySlug) ?? null;
  const selectedBodyDistrict = selectedBody
    ? districts.find((d) => d.slug === selectedBody.districtSlug) ?? null
    : null;
  const selectedMayorRace = selectedBody
    ? mayorByBase.get(selectedBody.slug.replace(/-(c|m|np)-2026$/, "")) ?? null
    : null;

  const resetTree = () => {
    setDistrictSlug("all");
    setKindFilter("all");
    setBodySlug("all");
  };

  return (
    <section className="mt-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-text">
            <Building2 className="h-3.5 w-3.5" />
            <span>
              {isTe
                ? "పట్టణ స్థానిక సంస్థల ట్రీ నావిగేటర్ · 2026"
                : "Urban Local Body Tree Navigator · 2026"}
            </span>
          </div>
          <h2 className="mt-0.5 text-lg font-black text-ink">
            {isTe
              ? "జిల్లా → సంస్థ రకం → కార్పొరేషన్ / మున్సిపాలిటీ → మేయర్ & వార్డులు"
              : "District → Body Type → Corporation / Municipality → Mayor & Wards"}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {isTe
              ? "మీ జిల్లా మరియు పట్టణాన్ని ఎంచుకుని మేయర్/ఛైర్‌పర్సన్ + వార్డుల వారీ పార్టీ బలాన్ని ట్రీ రూపంలో చూడండి."
              : "Pick your district and town to drill straight into its Mayor/Chairperson result and party-wise ward breakdown."}
          </p>
        </div>
        {(districtSlug !== "all" || kindFilter !== "all" || bodySlug !== "all") && (
          <button
            type="button"
            onClick={resetTree}
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface-muted px-3 py-1.5 text-xs font-bold text-ink-muted hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isTe ? "రీసెట్" : "Reset"}</span>
          </button>
        )}
      </div>

      {/* Interactive Breadcrumb Tree */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-xl bg-surface-muted/80 px-3 py-2 text-xs font-semibold text-ink-muted">
        <button type="button" onClick={resetTree} className="font-bold text-ink hover:text-accent-text">
          {isTe ? "ఆంధ్రప్రదేశ్ (123 సంస్థలు)" : "Andhra Pradesh (123 ULBs)"}
        </button>
        {(selectedDistrict || selectedBodyDistrict) && (
          <>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <button
              type="button"
              onClick={() => {
                setDistrictSlug((selectedDistrict || selectedBodyDistrict)!.slug);
                setBodySlug("all");
              }}
              className="font-bold text-ink hover:text-accent-text"
            >
              {isTe
                ? `${(selectedDistrict || selectedBodyDistrict)!.nameTe} జిల్లా`
                : `${(selectedDistrict || selectedBodyDistrict)!.nameEn} District`}
            </button>
          </>
        )}
        {selectedBody && (
          <>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <span className="font-black text-accent-text">
              {isTe ? (selectedBody.nameTe || selectedBody.nameEn) : selectedBody.nameEn} ({selectedBody.wards}{" "}
              {selectedBody.kind === "C" ? (isTe ? "డివిజన్లు" : "Divs") : isTe ? "వార్డులు" : "Wards"})
            </span>
          </>
        )}
      </div>

      {/* 3 Cascading Tree Dropdowns */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            {isTe ? "1. జిల్లా ఎంచుకోండి" : "1. Select District"}
          </span>
          <select
            value={districtSlug}
            onChange={(e) => {
              setDistrictSlug(e.target.value);
              setBodySlug("all");
            }}
            className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink focus:border-accent focus:outline-none"
          >
            <option value="all">
              {isTe ? `అన్ని ${districtsWithBodies.length} జిల్లాలు` : `All ${districtsWithBodies.length} Districts`}
            </option>
            {districtsWithBodies.map((d) => (
              <option key={d.slug} value={d.slug}>
                {isTe ? d.nameTe : d.nameEn}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            {isTe ? "2. పట్టణ సంస్థ రకం" : "2. Urban Body Type"}
          </span>
          <select
            value={kindFilter}
            onChange={(e) => {
              setKindFilter(e.target.value as "all" | "C" | "M" | "NP");
              setBodySlug("all");
            }}
            className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink focus:border-accent focus:outline-none"
          >
            <option value="all">{isTe ? "అన్నీ (కార్పొరేషన్లు · మున్సిపాలిటీలు · NP)" : "All Types (Corps · Munis · NPs)"}</option>
            <option value="C">{isTe ? "మున్సిపల్ కార్పొరేషన్లు (17)" : "Municipal Corporations (17)"}</option>
            <option value="M">{isTe ? "మున్సిపాలిటీలు (92)" : "Municipalities (92)"}</option>
            <option value="NP">{isTe ? "నగర పంచాయతీలు (14)" : "Nagar Panchayats (14)"}</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-ink-muted">
            {isTe ? `3. పట్టణం / కార్పొరేషన్ (${matchingBodies.length})` : `3. City / Municipality (${matchingBodies.length})`}
          </span>
          <select
            value={bodySlug}
            onChange={(e) => {
              const val = e.target.value;
              setBodySlug(val);
              const found = urbanBodies.find((b) => b.slug === val);
              if (found && districtSlug === "all") setDistrictSlug(found.districtSlug);
            }}
            className="w-full rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink focus:border-accent focus:outline-none"
          >
            <option value="all">
              {isTe ? "— పట్టణం ఎంచుకోండి —" : "— Choose Corporation / Town —"}
            </option>
            {matchingBodies.map((b) => (
              <option key={b.slug} value={b.slug}>
                {isTe ? (b.nameTe || b.nameEn) : b.nameEn} ({b.wards})
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Selected Urban Body Tree Card */}
      {selectedBody && (() => {
        const k = KIND_LABELS[selectedBody.kind ?? "M"];
        const seats = selectedBody.won
          ? (Object.entries(selectedBody.won) as Array<[PartyCode, number]>)
              .filter(([, n]) => n > 0)
              .sort((a, b) => b[1] - a[1])
          : [];
        const majority = Math.floor(selectedBody.wards / 2) + 1;
        const headWinner = selectedMayorRace?.candidates.find((c) => c.isWinner) ?? null;
        const headRunner = selectedMayorRace?.candidates.find((c) => !c.isWinner) ?? null;
        const headParty = selectedBody.winnerParty ? PARTIES[selectedBody.winnerParty] : null;
        const hasWardTable = AP_WARD_PAGES.has(selectedBody.slug);
        const shareMsg = isTe
          ? `🗳️ ${selectedBody.nameTe || selectedBody.nameEn} (${k.te} · ${selectedBody.wards} ${k.unitTe})\n${k.headTe}: ${selectedBody.winnerNameTe || selectedBody.winnerName || "—"} (${headParty?.shortTe ?? ""})\n${seats.map(([p, n]) => `${PARTIES[p].shortTe}: ${n}`).join(" · ")}\nhttps://apverdictportal.vercel.app/municipal/${selectedBody.slug}`
          : `🗳️ ${selectedBody.nameEn} (${k.en} · ${selectedBody.wards} ${k.unitEn})\n${k.headEn}: ${selectedBody.winnerName || "—"} (${headParty?.shortEn ?? ""})\n${seats.map(([p, n]) => `${PARTIES[p].shortEn}: ${n}`).join(" · ")}\nhttps://apverdictportal.vercel.app/municipal/${selectedBody.slug}`;

        return (
          <div className="mt-5 rounded-2xl border-2 border-accent/35 bg-surface-muted/50 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-ink-muted">
                  <span>{isTe ? k.te : k.en}</span>
                  <span>·</span>
                  <span>{selectedBody.urbanPhase === 2 ? (isTe ? "2వ దశ" : "Phase 2") : isTe ? "1వ దశ" : "Phase 1"}</span>
                  <span>·</span>
                  <span>
                    {selectedBody.wards} {isTe ? k.unitTe : k.unitEn} ({isTe ? `మెజారిటీ ${majority}` : `Majority ${majority}`})
                  </span>
                </div>
                <h3 className="mt-1 text-xl font-black text-ink">
                  {isTe ? (selectedBody.nameTe || selectedBody.nameEn) : selectedBody.nameEn}
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareMsg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
                <Link
                  href={`/municipal/${selectedBody.slug}`}
                  className="inline-flex items-center gap-1 rounded-xl bg-accent px-3 py-1.5 text-xs font-extrabold text-accent-fg hover:bg-accent-hover"
                >
                  <span>{hasWardTable ? (isTe ? "వార్డుల వారీ విజేతలు →" : "Ward-by-Ward Winners →") : isTe ? "పూర్తి పేజీ →" : "Full Body Page →"}</span>
                </Link>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {/* Branch 1: Mayor / Chairperson */}
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {isTe ? `${k.headTe} విజేత (2026)` : `${k.headEn} Winner (2026)`}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {selectedBody.winnerParty && <PartyFlag party={selectedBody.winnerParty} size="sm" />}
                  <span className="text-base font-black text-ink">
                    {isTe ? (selectedBody.winnerNameTe || selectedBody.winnerName || "—") : (selectedBody.winnerName || "—")}
                  </span>
                  {headParty && (
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-black"
                      style={{ backgroundColor: headParty.badgeBg, color: headParty.badgeText }}
                    >
                      {isTe ? headParty.shortTe : headParty.shortEn}
                    </span>
                  )}
                </div>
                {headWinner && headWinner.votes > 0 && (
                  <p className="mt-1.5 text-xs text-ink-muted">
                    <span className="font-mono-num font-bold text-ink">{formatNumber(headWinner.votes)}</span>{" "}
                    {isTe ? "ఓట్లు" : "votes"} ({headWinner.voteShare}%)
                    {headRunner && headRunner.votes > 0 && (
                      <>
                        {" "}· {isTe ? "మెజారిటీ" : "margin"}{" "}
                        <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                          +{formatNumber(headWinner.votes - headRunner.votes)}
                        </span>
                      </>
                    )}
                  </p>
                )}
                {selectedMayorRace && (
                  <Link href={`/result/${selectedMayorRace.slug}`} className="mt-2 inline-block text-xs font-bold text-link underline">
                    {isTe ? `${k.headTe} పూర్తి ఓట్లు చూడండి →` : `View full ${k.headEn} scorecard →`}
                  </Link>
                )}
              </div>

              {/* Branch 2: Council Wards / Divisions */}
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {isTe ? `${selectedBody.wards} ${k.unitTe} — పార్టీల వారీ బలం` : `${selectedBody.wards} ${k.unitEn} — Party Strength`}
                </div>
                {seats.length > 0 ? (
                  <>
                    <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-surface-strong">
                      {seats.map(([p, n]) => (
                        <div
                          key={p}
                          title={`${PARTIES[p].shortEn}: ${n}`}
                          style={{ width: `${(n / Math.max(1, selectedBody.wards)) * 100}%`, backgroundColor: PARTIES[p].color }}
                        />
                      ))}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {seats.map(([p, n]) => (
                        <span
                          key={p}
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-muted px-2.5 py-0.5 text-xs font-bold text-ink"
                        >
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PARTIES[p].color }} />
                          <span>{isTe ? PARTIES[p].shortTe : PARTIES[p].shortEn}</span>
                          <span className="font-mono-num font-black">{n}</span>
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-ink-muted">{isTe ? "ఫలితాలు ఇంకా అందలేదు." : "Results awaited."}</p>
                )}
                <p className="mt-2 text-[11px] text-ink-muted">
                  {hasWardTable
                    ? isTe
                      ? `✅ అన్ని ${selectedBody.wards} ${k.unitTe} వ్యక్తిగత విజేతల జాబితా అందుబాటులో ఉంది.`
                      : `✅ Individual winner list for all ${selectedBody.wards} ${k.unitEn.toLowerCase()} is live.`
                    : isTe
                      ? `ℹ️ వ్యక్తిగత వార్డు 1–${selectedBody.wards} అభ్యర్థుల జాబితాను APSEC ఇంకా విడుదల చేయలేదు.`
                      : `ℹ️ Individual Ward 1–${selectedBody.wards} winner names not yet published by APSEC.`}
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* District Selected (No Body Picked Yet): Quick Clickable Child Nodes */}
      {selectedDistrict && !selectedBody && matchingBodies.length > 0 && (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {matchingBodies.map((b) => {
            const k = KIND_LABELS[b.kind ?? "M"];
            const top = b.won
              ? (Object.entries(b.won) as Array<[PartyCode, number]>).sort((a, c) => c[1] - a[1])[0]
              : null;
            return (
              <button
                key={b.slug}
                type="button"
                onClick={() => setBodySlug(b.slug)}
                className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-muted/60 px-3.5 py-2.5 text-left transition hover:border-accent/60 hover:bg-surface-muted"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-text" />
                    <span className="truncate text-xs font-extrabold text-ink">
                      {isTe ? (b.nameTe || b.nameEn) : b.nameEn}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] font-semibold text-ink-muted">
                    {isTe ? k.te : k.en} · {b.wards} {isTe ? k.unitTe : k.unitEn}
                  </div>
                </div>
                {top && (
                  <span
                    className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-black"
                    style={{ backgroundColor: PARTIES[top[0]].badgeBg, color: PARTIES[top[0]].badgeText }}
                  >
                    {isTe ? PARTIES[top[0]].shortTe : PARTIES[top[0]].shortEn} {top[1]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
