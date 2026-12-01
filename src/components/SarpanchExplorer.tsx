"use client";

/**
 * Panchayat · Sarpanch drill-down: District → Constituency → Mandal → Gram Panchayat (village).
 *
 * The tree (districts, constituencies, mandals) is always complete. Village rows come only from recorded
 * results (Counting Room / CSV / Google Sheet sync) — nothing is invented. Every level shows what has been
 * loaded and says plainly what is still awaited.
 */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, MapPin, Search, X } from "lucide-react";
import { PartyFlag } from "@/components/PartyFlag";
import { RaceCard } from "@/components/RaceCard";
import { PARTIES, formatNumber } from "@/lib/parties";
import { slugifyRace } from "@/lib/csv-races";
import type { CandidateResult, ElectionRace, PartyCode, SarpanchTreeDistrict } from "@/types/election";

type Phase = 0 | 1 | 2 | 3;

interface Props {
  tree: SarpanchTreeDistrict[];
  races: ElectionRace[];
  lang: "te" | "en";
  phase: Phase;
  onPhaseChange: (p: Phase) => void;
}

const PARTY_ORDER: PartyCode[] = ["TDP", "JSP", "BJP", "YSRCP", "INC", "CPM", "IND", "OTH"];
const PHASES: Array<{ id: Phase; en: string; te: string }> = [
  { id: 0, en: "All phases", te: "అన్ని దశలు" },
  { id: 1, en: "Phase 1 · 26 Nov", te: "1వ దశ · నవం 26" },
  { id: 2, en: "Phase 2 · 29 Nov", te: "2వ దశ · నవం 29" },
  { id: 3, en: "Phase 3 · 2 Dec", te: "3వ దశ · డిసెం 2" },
];

const mandalIdOf = (r: ElectionRace) => `${r.districtSlug}-${slugifyRace(r.mandalEn ?? "")}`;
const villageNameOf = (r: ElectionRace, te: boolean) =>
  (te ? r.villageTe || r.titleTe : "") || r.villageEn || r.titleEn;

function winnerOf(r: ElectionRace): CandidateResult | null {
  if (!r.candidates?.length) return null;
  const flagged = r.candidates.find((c) => c.isWinner) ?? r.candidates.find((c) => c.isLeading);
  if (flagged) return flagged;
  if (r.status !== "declared" && r.status !== "unopposed" && r.status !== "leading") return null;
  return [...r.candidates].sort((a, b) => b.votes - a.votes)[0] ?? null;
}

function marginOf(r: ElectionRace): number | null {
  if (r.status === "unopposed" || (r.candidates?.length ?? 0) < 2) return null;
  const v = [...r.candidates].map((c) => c.votes).sort((a, b) => b - a);
  return v[0] > 0 ? v[0] - v[1] : null;
}

type Tally = { results: number; byParty: Partial<Record<PartyCode, number>> };
function tallyOf(rs: ElectionRace[]): Tally {
  const t: Tally = { results: 0, byParty: {} };
  for (const r of rs) {
    const w = winnerOf(r);
    if (!w) continue;
    t.results += 1;
    t.byParty[w.party] = (t.byParty[w.party] ?? 0) + 1;
  }
  return t;
}

function PartyCounts({ t, te }: { t: Tally; te: boolean }) {
  const entries = PARTY_ORDER.filter((p) => (t.byParty[p] ?? 0) > 0);
  if (!entries.length) return <span className="text-xs text-slate-400">{te ? "ఫలితాలు ఇంకా అందలేదు" : "Results awaited"}</span>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {entries.map((p) => (
        <span
          key={p}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-black"
          style={{ background: PARTIES[p].softBg, color: PARTIES[p].tintText }}
        >
          <PartyFlag party={p} size="xs" />
          {te ? PARTIES[p].shortTe : PARTIES[p].shortEn} {t.byParty[p]}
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
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
      >
        {children}
      </select>
    </label>
  );
}

export function SarpanchExplorer({ tree, races, lang, phase, onPhaseChange }: Props) {
  const te = lang === "te";
  const [district, setDistrict] = useState("all");
  const [ac, setAc] = useState("all");
  const [mandal, setMandal] = useState("all");
  const [village, setVillage] = useState("all");
  const [villageQuery, setVillageQuery] = useState("");

  // Restore a shared selection (?d=&ac=&m=&v=) once on load.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("d")) setDistrict(q.get("d")!);
    if (q.get("ac")) setAc(q.get("ac")!);
    if (q.get("m")) setMandal(q.get("m")!);
    if (q.get("v")) setVillage(q.get("v")!);
  }, []);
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

  /** 2026 sarpanch results for the chosen phase. */
  const gpRaces = useMemo(
    () =>
      races.filter(
        (r) => r.type === "panchayat" && r.year === 2026 && !r.isSampleData && (phase === 0 || r.phase === phase)
      ),
    [races, phase]
  );

  /** Tree plus any mandal that appears in results but not in the master list (never drop a result). */
  const fullTree = useMemo(() => {
    const extra = new Map<string, Map<string, string>>();
    for (const d of tree) extra.set(d.slug, new Map());
    for (const r of gpRaces) {
      if (!r.mandalEn) continue;
      const d = tree.find((x) => x.slug === r.districtSlug);
      if (!d) continue;
      const id = mandalIdOf(r);
      if (!d.mandals.some((m) => m.id === id)) extra.get(d.slug)!.set(id, r.mandalEn);
    }
    return tree.map((d) => {
      const add = [...extra.get(d.slug)!.entries()].map(([id, nameEn]) => ({ id, nameEn }));
      return add.length
        ? { ...d, mandals: [...d.mandals, ...add].sort((a, b) => a.nameEn.localeCompare(b.nameEn)) }
        : d;
    });
  }, [tree, gpRaces]);

  const racesByMandal = useMemo(() => {
    const m = new Map<string, ElectionRace[]>();
    for (const r of gpRaces) {
      const id = mandalIdOf(r);
      m.set(id, [...(m.get(id) ?? []), r]);
    }
    return m;
  }, [gpRaces]);

  const dNode = fullTree.find((d) => d.slug === district) ?? null;
  const acNode = dNode?.constituencies.find((c) => c.slug === ac) ?? null;
  const mandalOptions = dNode
    ? acNode
      ? dNode.mandals.filter((m) => acNode.mandalIds.includes(m.id))
      : dNode.mandals
    : [];
  const mNode = mandalOptions.find((m) => m.id === mandal) ?? null;
  const villageRaces = useMemo(
    () =>
      (mNode ? racesByMandal.get(mNode.id) ?? [] : []).sort((a, b) =>
        villageNameOf(a, false).localeCompare(villageNameOf(b, false))
      ),
    [mNode, racesByMandal]
  );
  const vRace = villageRaces.find((r) => r.slug === village) ?? null;

  const acsOfMandal = (id: string) => (dNode?.constituencies ?? []).filter((c) => c.mandalIds.includes(id));

  // Whole-state village search (fastest path for a voter who knows their village name).
  const searchHits = useMemo(() => {
    const q = villageQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return gpRaces
      .filter((r) =>
        [r.villageEn, r.villageTe, r.titleEn, r.titleTe, r.mandalEn, r.mandalTe]
          .filter(Boolean)
          .some((s) => s!.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [villageQuery, gpRaces]);

  const jumpTo = (r: ElectionRace) => {
    setDistrict(r.districtSlug);
    const d = fullTree.find((x) => x.slug === r.districtSlug);
    const id = mandalIdOf(r);
    const c = d?.constituencies.find((x) => x.mandalIds.includes(id));
    setAc(c?.slug ?? "all");
    setMandal(id);
    setVillage(r.slug);
    setVillageQuery("");
  };

  const stateTally = tallyOf(gpRaces);
  const phaseLabel = PHASES.find((p) => p.id === phase)!;

  const crumbs: Array<{ label: string; onClick: () => void }> = [
    {
      label: te ? "ఆంధ్రప్రదేశ్" : "Andhra Pradesh",
      onClick: () => { setDistrict("all"); setAc("all"); setMandal("all"); setVillage("all"); },
    },
  ];
  if (dNode) crumbs.push({ label: te ? dNode.nameTe : dNode.nameEn, onClick: () => { setAc("all"); setMandal("all"); setVillage("all"); } });
  if (acNode) crumbs.push({ label: te ? acNode.nameTe : acNode.nameEn, onClick: () => { setMandal("all"); setVillage("all"); } });
  if (mNode) crumbs.push({ label: mNode.nameEn, onClick: () => setVillage("all") });
  if (vRace) crumbs.push({ label: villageNameOf(vRace, te), onClick: () => {} });

  const th = "px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400";
  const td = "px-3 py-2.5 align-middle";
  const rowBtn = "cursor-pointer border-t border-slate-100 transition hover:bg-amber-50 dark:border-slate-800 dark:hover:bg-amber-950/20";

  return (
    <section
      id="sarpanch-explorer"
      className="mt-8 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0e1525] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-[#F5C400]">
            <MapPin className="h-3.5 w-3.5" />
            {te ? "మీ ఊరి సర్పంచ్ ఫలితం" : "Find your village sarpanch"}
          </div>
          <h2 className="mt-1 text-xl font-black text-slate-900 dark:text-white">
            {te ? "జిల్లా → నియోజకవర్గం → మండలం → పంచాయతీ" : "District → Constituency → Mandal → Panchayat"}
          </h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PHASES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { onPhaseChange(p.id); setVillage("all"); }}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                phase === p.id
                  ? "bg-amber-500 text-slate-950"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              {te ? p.te : p.en}
            </button>
          ))}
        </div>
      </div>

      {/* Village search */}
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={villageQuery}
          onChange={(e) => setVillageQuery(e.target.value)}
          placeholder={te ? "గ్రామం / పంచాయతీ పేరు టైప్ చేయండి…" : "Type a village / panchayat name…"}
          className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-9 text-sm font-semibold text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-300 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        {villageQuery && (
          <button type="button" onClick={() => setVillageQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
            <X className="h-4 w-4" />
          </button>
        )}
        {villageQuery.trim().length >= 2 && (
          <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
            {searchHits.length === 0 ? (
              <div className="px-4 py-3 text-xs text-slate-500">
                {te
                  ? "ఈ పేరుతో ఫలితం ఇంకా నమోదు కాలేదు. కింద జిల్లా → మండలం ఎంచుకోండి."
                  : "No result recorded under this name yet. Pick district → mandal below."}
              </div>
            ) : (
              searchHits.map((r) => {
                const w = winnerOf(r);
                return (
                  <button
                    key={r.slug}
                    type="button"
                    onClick={() => jumpTo(r)}
                    className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm hover:bg-amber-50 dark:hover:bg-amber-950/20"
                  >
                    <span>
                      <span className="font-bold text-slate-900 dark:text-white">{villageNameOf(r, te)}</span>
                      <span className="ml-2 text-xs text-slate-500">{r.mandalEn} · {te ? r.districtTe : r.districtEn}</span>
                    </span>
                    {w && <PartyFlag party={w.party} size="xs" />}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 4 cascading drop-downs */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label={te ? "1. జిల్లా" : "1. District"}
          value={district}
          onChange={(v) => { setDistrict(v); setAc("all"); setMandal("all"); setVillage("all"); }}
        >
          <option value="all">{te ? "అన్ని 26 జిల్లాలు" : "All 26 districts"}</option>
          {fullTree.map((d) => (
            <option key={d.slug} value={d.slug}>{te ? d.nameTe : d.nameEn}</option>
          ))}
        </Select>
        <Select
          label={te ? "2. నియోజకవర్గం" : "2. Constituency"}
          value={ac}
          disabled={!dNode}
          onChange={(v) => { setAc(v); setMandal("all"); setVillage("all"); }}
        >
          <option value="all">
            {dNode ? (te ? `అన్ని నియోజకవర్గాలు (${dNode.constituencies.length})` : `All constituencies (${dNode.constituencies.length})`) : te ? "ముందు జిల్లా ఎంచుకోండి" : "Select a district first"}
          </option>
          {dNode?.constituencies.map((c) => (
            <option key={c.slug} value={c.slug}>{c.no}. {te ? c.nameTe : c.nameEn}</option>
          ))}
        </Select>
        <Select
          label={te ? "3. మండలం" : "3. Mandal"}
          value={mNode ? mandal : "all"}
          disabled={!dNode}
          onChange={(v) => { setMandal(v); setVillage("all"); }}
        >
          <option value="all">
            {dNode ? (te ? `అన్ని మండలాలు (${mandalOptions.length})` : `All mandals (${mandalOptions.length})`) : te ? "ముందు జిల్లా ఎంచుకోండి" : "Select a district first"}
          </option>
          {mandalOptions.map((m) => {
            const n = racesByMandal.get(m.id)?.length ?? 0;
            return (
              <option key={m.id} value={m.id}>{m.nameEn}{n ? ` (${n})` : ""}</option>
            );
          })}
        </Select>
        <Select
          label={te ? "4. పంచాయతీ / గ్రామం" : "4. Panchayat / Village"}
          value={vRace ? village : "all"}
          disabled={!mNode || villageRaces.length === 0}
          onChange={setVillage}
        >
          <option value="all">
            {!mNode
              ? te ? "ముందు మండలం ఎంచుకోండి" : "Select a mandal first"
              : villageRaces.length
              ? te ? `అన్ని పంచాయతీలు (${villageRaces.length})` : `All panchayats (${villageRaces.length})`
              : te ? "ఫలితాలు ఇంకా అందలేదు" : "Results awaited"}
          </option>
          {villageRaces.map((r) => (
            <option key={r.slug} value={r.slug}>{villageNameOf(r, te)}</option>
          ))}
        </Select>
      </div>

      {/* Breadcrumb */}
      <nav className="mt-4 flex flex-wrap items-center gap-1 text-xs font-bold">
        {crumbs.map((c, i) => (
          <span key={i} className="inline-flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3 w-3 text-slate-400" />}
            <button
              type="button"
              onClick={c.onClick}
              className={i === crumbs.length - 1 ? "text-slate-900 dark:text-white" : "text-amber-700 hover:underline dark:text-[#F5C400]"}
            >
              {c.label}
            </button>
          </span>
        ))}
        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {te ? phaseLabel.te : phaseLabel.en}
        </span>
      </nav>

      {/* Results panel */}
      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
        {/* LEVEL 4: one village */}
        {vRace ? (
          <div className="p-4">
            <RaceCard race={vRace} />
            <Link href={`/result/${vRace.slug}`} className="mt-3 inline-block text-xs font-bold text-amber-700 hover:underline dark:text-[#F5C400]">
              {te ? "పూర్తి ఫలితం & WhatsApp కార్డ్ →" : "Full result & WhatsApp card →"}
            </Link>
          </div>
        ) : mNode ? (
          /* LEVEL 3: all panchayats in a mandal */
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60">
              <tr>
                <th className={th}>{te ? "పంచాయతీ" : "Panchayat"}</th>
                <th className={th}>{te ? "దశ" : "Phase"}</th>
                <th className={th}>{te ? "సర్పంచ్ విజేత" : "Sarpanch winner"}</th>
                <th className={th}>{te ? "మద్దతు పార్టీ" : "Backed by"}</th>
                <th className={th}>{te ? "మెజారిటీ" : "Margin"}</th>
              </tr>
            </thead>
            <tbody>
              {villageRaces.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                    {te
                      ? `${mNode.nameEn} మండలంలో పంచాయతీల వారీ ఫలితాలు ఇంకా నమోదు కాలేదు (${phaseLabel.te}).`
                      : `Panchayat-wise results for ${mNode.nameEn} mandal haven't been recorded yet (${phaseLabel.en}).`}
                  </td>
                </tr>
              ) : (
                villageRaces.map((r) => {
                  const w = winnerOf(r);
                  const m = marginOf(r);
                  return (
                    <tr key={r.slug} className={rowBtn} onClick={() => setVillage(r.slug)}>
                      <td className={`${td} font-bold text-slate-900 dark:text-white`}>{villageNameOf(r, te)}</td>
                      <td className={td}>{r.phase ?? "—"}</td>
                      <td className={td}>
                        {w ? (te && w.nameTe ? w.nameTe : w.nameEn) : <span className="text-slate-400">{te ? "లెక్కింపు జరుగుతోంది" : "Counting"}</span>}
                        {r.status === "unopposed" && (
                          <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                            {te ? "ఏకగ్రీవం" : "Unopposed"}
                          </span>
                        )}
                      </td>
                      <td className={td}>
                        {w ? (
                          <span className="inline-flex items-center gap-1.5 font-bold">
                            <PartyFlag party={w.party} size="xs" />
                            {te ? PARTIES[w.party].shortTe : PARTIES[w.party].shortEn}
                          </span>
                        ) : "—"}
                      </td>
                      <td className={`${td} font-mono`}>{m != null ? `+${formatNumber(m)}` : "—"}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        ) : dNode ? (
          /* LEVEL 2: all mandals of a district (or of one constituency) */
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60">
              <tr>
                <th className={th}>{te ? "మండలం" : "Mandal"}</th>
                <th className={th}>{te ? "నియోజకవర్గం" : "Constituency"}</th>
                <th className={th}>{te ? "ఫలితాలు" : "Results"}</th>
                <th className={th}>{te ? "పార్టీల వారీగా సర్పంచ్‌లు" : "Sarpanch by party"}</th>
              </tr>
            </thead>
            <tbody>
              {mandalOptions.map((m) => {
                const rs = racesByMandal.get(m.id) ?? [];
                const t = tallyOf(rs);
                return (
                  <tr key={m.id} className={rowBtn} onClick={() => { setMandal(m.id); setVillage("all"); }}>
                    <td className={`${td} font-bold text-slate-900 dark:text-white`}>{m.nameEn}</td>
                    <td className={`${td} text-xs text-slate-600 dark:text-slate-300`}>
                      {acsOfMandal(m.id).map((c) => (te ? c.nameTe : c.nameEn)).join(", ") || "—"}
                    </td>
                    <td className={`${td} font-mono`}>{t.results}</td>
                    <td className={td}><PartyCounts t={t} te={te} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          /* LEVEL 1: all 26 districts */
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/60">
              <tr>
                <th className={th}>{te ? "జిల్లా" : "District"}</th>
                <th className={th}>{te ? "మండలాలు" : "Mandals"}</th>
                <th className={th}>{te ? "ఫలితాలు" : "Results"}</th>
                <th className={th}>{te ? "పార్టీల వారీగా సర్పంచ్‌లు" : "Sarpanch by party"}</th>
              </tr>
            </thead>
            <tbody>
              {fullTree.map((d) => {
                const t = tallyOf(gpRaces.filter((r) => r.districtSlug === d.slug));
                return (
                  <tr key={d.slug} className={rowBtn} onClick={() => { setDistrict(d.slug); setAc("all"); setMandal("all"); setVillage("all"); }}>
                    <td className={`${td} font-bold text-slate-900 dark:text-white`}>{te ? d.nameTe : d.nameEn}</td>
                    <td className={`${td} font-mono`}>{d.mandals.length}</td>
                    <td className={`${td} font-mono`}>{t.results}</td>
                    <td className={td}><PartyCounts t={t} te={te} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        {te
          ? `నమోదైన పంచాయతీ ఫలితాలు: ${formatNumber(stateTally.results)}. సర్పంచ్ ఎన్నికలు పార్టీ గుర్తులు లేకుండా జరుగుతాయి — "మద్దతు పార్టీ" అనేది నివేదికల ప్రకారం. ప్రతి ఫలితానికి మూలం దాని పేజీలో ఉంటుంది; రాష్ట్ర ఎన్నికల సంఘం ప్రకటనే తుది.`
          : `Panchayat results recorded: ${formatNumber(stateTally.results)}. Sarpanch polls are held without party symbols — "Backed by" is as reported. Each result's source is shown on its page; the State Election Commission's declaration is final.`}
      </p>
    </section>
  );
}
