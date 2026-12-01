"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Database,
  Lock,
  PlusCircle,
  Save,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  FileSpreadsheet,
} from "lucide-react";
import { ELECTION_TYPE_LABELS, formatNumber, PARTIES } from "@/lib/parties";
import { raceSlug } from "@/lib/csv-races";
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  MunicipalSubType,
  ParishadSubType,
  PartyCode,
  ResultStatus,
} from "@/types/election";
import { usePortal } from "@/components/PortalProvider";
import { BulkCsvUploader } from "@/components/BulkCsvUploader";
import { ReportedTallyForm } from "@/components/ReportedTallyForm";
import { SecProbe } from "@/components/SecProbe";

interface Props {
  initialRaces: ElectionRace[];
  districts: DistrictInfo[];
  dbMode: "supabase" | "local-json";
  dbHealth: { ok: boolean; rows: number | null; error: string | null };
}

const PARTY_OPTIONS: PartyCode[] = [
  "TDP",
  "YSRCP",
  "JSP",
  "BJP",
  "INC",
  "CPM",
  "IND",
  "OTH",
];

export function AdminCountingRoom({ initialRaces, districts, dbMode, dbHealth }: Props) {
  const { lang } = usePortal();
  const isTe = lang === "te";

  const [races, setRaces] = useState<ElectionRace[]>(initialRaces);
  const [pin, setPin] = useState("");
  const [adminTab, setAdminTab] = useState<"single" | "bulk" | "sync" | "tally">("single");
  const [syncUrl, setSyncUrl] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>("__new__");

  // Editable race fields
  const [type, setType] = useState<ElectionType>("panchayat");
  const [year, setYear] = useState<number>(2026);
  const [titleEn, setTitleEn] = useState("");
  const [titleTe, setTitleTe] = useState("");
  const [mandalEn, setMandalEn] = useState("");
  const [mandalTe, setMandalTe] = useState("");
  const [districtSlug, setDistrictSlug] = useState(districts[13]?.slug || "guntur");
  const [status, setStatus] = useState<ResultStatus>("leading");
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const [subType, setSubType] = useState<"" | MunicipalSubType | ParishadSubType>("");
  const [sourceKind, setSourceKind] = useState<"official" | "media">("official");
  const [sourceLabel, setSourceLabel] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  // 0 = not known. Never pre-fill or estimate.
  const [totalVoters, setTotalVoters] = useState(0);
  const [roundsCounted, setRoundsCounted] = useState(3);
  const [totalRounds, setTotalRounds] = useState(5);

  const [c1NameEn, setC1NameEn] = useState("");
  const [c1NameTe, setC1NameTe] = useState("");
  const [c1Party, setC1Party] = useState<PartyCode>("TDP");
  const [c1Votes, setC1Votes] = useState(0);

  const [c2NameEn, setC2NameEn] = useState("");
  const [c2NameTe, setC2NameTe] = useState("");
  const [c2Party, setC2Party] = useState<PartyCode>("YSRCP");
  const [c2Votes, setC2Votes] = useState(0);

  const [c3NameEn, setC3NameEn] = useState("");
  const [c3NameTe, setC3NameTe] = useState("");
  const [c3Party, setC3Party] = useState<PartyCode>("IND");
  const [c3Votes, setC3Votes] = useState(0);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
    slug?: string;
  } | null>(null);

  const loadRaceIntoForm = (slug: string) => {
    setSelectedSlug(slug);
    setFeedback(null);
    if (slug === "__new__") {
      setType("panchayat");
      setYear(2026);
      setTitleEn("");
      setTitleTe("");
      setMandalEn("");
      setMandalTe("");
      setStatus("leading");
      setPhase(0);
      setSubType("");
      setSourceKind("official");
      setSourceLabel("");
      setSourceUrl("");
      setTotalVoters(0);
      setRoundsCounted(3);
      setTotalRounds(5);
      setC1NameEn("");
      setC1NameTe("");
      setC1Party("TDP");
      setC1Votes(0);
      setC2NameEn("");
      setC2NameTe("");
      setC2Party("YSRCP");
      setC2Votes(0);
      setC3NameEn("");
      setC3NameTe("");
      setC3Party("IND");
      setC3Votes(0);
      return;
    }

    const r = races.find((x) => x.slug === slug);
    if (!r) return;
    setType(r.type);
    setYear(r.year);
    setTitleEn(r.titleEn);
    setTitleTe(r.titleTe);
    setMandalEn(r.mandalEn || "");
    setMandalTe(r.mandalTe || "");
    setDistrictSlug(r.districtSlug);
    setStatus(r.status);
    setPhase(r.phase ?? 0);
    setSubType((r.subType as "" | MunicipalSubType | ParishadSubType) ?? "");
    setSourceKind(r.source?.kind ?? "official");
    setSourceLabel(r.source?.label ?? "");
    setSourceUrl(r.source?.url ?? "");
    setTotalVoters(r.totalVoters);
    setRoundsCounted(r.roundsCounted ?? 1);
    setTotalRounds(r.totalRounds ?? 1);

    const [a, b, c] = r.candidates;
    setC1NameEn(a?.nameEn || "");
    setC1NameTe(a?.nameTe || "");
    setC1Party(a?.party || "TDP");
    setC1Votes(a?.votes || 0);

    setC2NameEn(b?.nameEn || "");
    setC2NameTe(b?.nameTe || "");
    setC2Party(b?.party || "YSRCP");
    setC2Votes(b?.votes || 0);

    setC3NameEn(c?.nameEn || "");
    setC3NameTe(c?.nameTe || "");
    setC3Party(c?.party || "IND");
    setC3Votes(c?.votes || 0);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const dist = districts.find((d) => d.slug === districtSlug) ?? districts[0];
    const cleanTitleEn = titleEn.trim();
    const cleanTitleTe = titleTe.trim() || cleanTitleEn;
    const rawCandidates = [
      { nameEn: c1NameEn.trim(), nameTe: c1NameTe.trim() || c1NameEn.trim(), party: c1Party, votes: Number(c1Votes) || 0 },
      { nameEn: c2NameEn.trim(), nameTe: c2NameTe.trim() || c2NameEn.trim(), party: c2Party, votes: Number(c2Votes) || 0 },
      { nameEn: c3NameEn.trim(), nameTe: c3NameTe.trim() || c3NameEn.trim(), party: c3Party, votes: Number(c3Votes) || 0 },
    ].filter((c) => c.nameEn.length > 0);

    const needsCandidates = status !== "deferred" && status !== "upcoming";
    const problem = !cleanTitleEn
      ? "Enter the village / seat name."
      : needsCandidates && rawCandidates.length < 1
        ? "Enter at least one candidate."
        : sourceLabel.trim().length < 2
          ? "Enter the source (e.g. 'SEC AP bulletin 03-11-2026' or the newspaper name)."
          : sourceUrl.trim() && !/^https:\/\/\S+$/i.test(sourceUrl.trim())
            ? "Source link must start with https://"
            : year === 2026 && type === "panchayat" && !phase
              ? "Choose the panchayat phase (1, 2 or 3)."
              : year === 2026 && (type === "municipal" || type === "mptc_zptc") && !subType
                ? "Choose the post (Mayor / Corporator / Ward, or ZPTC / MPTC)."
                : null;
    if (problem) {
      setSaving(false);
      setFeedback({ type: "err", msg: problem });
      return;
    }
    const validSub =
      type === "municipal" && ["mayor", "corporator", "ward"].includes(subType)
        ? subType
        : type === "mptc_zptc" && ["zptc", "mptc"].includes(subType)
          ? subType
          : undefined;

    const totalVotesPolled = rawCandidates.reduce((s, c) => s + c.votes, 0);
    const turnout =
      totalVoters > 0
        ? Number(Math.min(100, (totalVotesPolled / totalVoters) * 100).toFixed(2))
        : 0;

    const sortedCandidates = [...rawCandidates]
      .sort((a, b) => b.votes - a.votes)
      .map((c, idx) => ({
        id: `cand-${idx + 1}`,
        nameEn: c.nameEn,
        nameTe: c.nameTe,
        party: c.party,
        votes: c.votes,
        voteShare:
          totalVotesPolled > 0
            ? Number(((c.votes / totalVotesPolled) * 100).toFixed(2))
            : 0,
        isWinner: (status === "declared" || status === "unopposed") && idx === 0,
        isLeading: (status === "leading" || status === "counting") && idx === 0,
      }));

    const slug =
      selectedSlug === "__new__"
        ? raceSlug(cleanTitleEn, type, year, validSub)
        : selectedSlug;

    const existing = races.find((r) => r.slug === slug);

    const payloadRace = {
      id: existing?.id || `race-${slug}`,
      slug,
      type,
      subType: validSub,
      year,
      phase: type === "panchayat" && phase ? phase : undefined,
      titleEn: cleanTitleEn,
      titleTe: cleanTitleTe,
      subtitleEn: `${mandalEn ? `${mandalEn} Mandal · ` : ""}${dist.nameEn} District`,
      subtitleTe: `${mandalTe ? `${mandalTe} మండలం · ` : ""}${dist.nameTe} జిల్లా`,
      districtSlug: dist.slug,
      districtEn: dist.nameEn,
      districtTe: dist.nameTe,
      mandalEn: mandalEn || undefined,
      mandalTe: mandalTe || undefined,
      villageEn: type === "panchayat" ? cleanTitleEn : undefined,
      villageTe: type === "panchayat" ? cleanTitleTe : undefined,
      totalVoters: Math.max(0, totalVoters),
      votesPolled: totalVotesPolled,
      turnout,
      status,
      roundsCounted,
      totalRounds,
      isSampleData: false as const,
      source: {
        kind: sourceKind,
        label: sourceLabel.trim(),
        url: sourceUrl.trim() || undefined,
      },
      candidates: sortedCandidates,
    };

    try {
      const res = await fetch("/api/races", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, race: payloadRace }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error || "Save failed" });
      } else {
        const savedRace = json.race as ElectionRace;
        setRaces((prev) => {
          const rest = prev.filter((r) => r.slug !== savedRace.slug);
          return [savedRace, ...rest];
        });
        setSelectedSlug(savedRace.slug);
        setFeedback({
          type: "ok",
          msg: `Published to ${json.savedTo === "supabase" ? "Supabase PostgreSQL" : "Local Free DB"}! Live immediately on /result/${savedRace.slug}`,
          slug: savedRace.slug,
        });
      }
    } catch {
      setFeedback({ type: "err", msg: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
            <Lock className="h-3.5 w-3.5" />
            <span>{isTe ? "పర్సనల్ కౌంటింగ్ రూమ్" : "Personal Portal Counting Room"}</span>
          </span>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            {isTe ? "లైవ్ ఫలితాలు పబ్లిష్ & అప్‌డేట్ చేయండి" : "Publish & Update Live Election Results"}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isTe
              ? "కొత్త గ్రామ సర్పంచ్ ఫలితం జోడించండి లేదా లైవ్ ఓట్లు అప్‌డేట్ చేయండి — వెంటనే వెబ్‌సైట్ & WhatsApp కార్డులో కనిపిస్తుంది."
              : "Add any village Sarpanch, Municipal Ward, ZPTC, or Assembly update — it goes live immediately with its own SEO URL & WhatsApp OG card."}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#0e1525]">
          <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white">
            <Database className="h-4 w-4 text-emerald-500" />
            <span>
              {dbMode === "supabase"
                ? "Connected: Supabase PostgreSQL (Free)"
                : "Active: Free Local JSON Store"}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {dbMode === "supabase"
              ? "Realtime PostgreSQL persistence enabled."
              : "Add NEXT_PUBLIC_SUPABASE_URL in .env.local anytime to switch to free cloud PostgreSQL."}
          </p>
          {dbMode === "supabase" && (
            <p
              className={`mt-1.5 rounded-lg px-2 py-1 text-[11px] font-bold ${
                dbHealth.ok
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-600 text-white"
              }`}
            >
              {dbHealth.ok
                ? `Public site can read results ✓ (${dbHealth.rows ?? 0} rows)`
                : `PUBLIC SITE CANNOT READ RESULTS — saved results will not appear. ${dbHealth.error ?? ""} Fix: run supabase/fix-public-read.sql in the Supabase SQL Editor.`}
            </p>
          )}
        </div>
      </div>

      {/* Mode Switcher: Single Live Editor vs Bulk CSV Upload */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-[#0e1525]">
          <button
            type="button"
            onClick={() => setAdminTab("single")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              adminTab === "single"
                ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{isTe ? "సింగిల్ ఎడిటర్" : "Single Live Editor"}</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab("bulk")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              adminTab === "bulk"
                ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>{isTe ? "బల్క్ CSV అప్‌లోడ్" : "Bulk CSV Upload"}</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab("sync")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              adminTab === "sync"
                ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isTe ? "లైవ్ ఆటో-సింక్ (Google Sheet)" : "Live Auto-Sync"}</span>
          </button>
          <button
            type="button"
            onClick={() => setAdminTab("tally")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
              adminTab === "tally"
                ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <span>{isTe ? "సర్పంచ్ లెక్క (దశల వారీగా)" : "Sarpanch Tally"}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-[#0e1525]">
          <label className="text-xs font-bold text-slate-500">Admin PIN:</label>
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      {adminTab === "tally" ? (
        <div className="mt-6">
          <ReportedTallyForm pin={pin} />
          <SecProbe pin={pin} />
        </div>
      ) : adminTab === "sync" ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0e1525]">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Live Auto-Sync from Google Sheets / Published CSV URL
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Maintain live counting data with volunteers in Google Sheets (File → Share → Publish to web → CSV), paste the HTTPS link below (or set{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono dark:bg-slate-800">LIVE_SHEET_CSV_URL</code>{" "}
            in Vercel), and sync straight into Supabase + Edge Cache in 1 click.
          </p>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="url"
              value={syncUrl}
              onChange={(e) => setSyncUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv (leave blank to refresh live web news & cache)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="button"
              disabled={syncing}
              onClick={async () => {
                setSyncing(true);
                setSyncFeedback(null);
                try {
                  const res = await fetch("/api/sync", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ pin, url: syncUrl.trim() }),
                  });
                  const j = await res.json();
                  if (!res.ok) {
                    setSyncFeedback({ type: "err", text: j.error || "Sync failed" });
                  } else {
                    setSyncFeedback({ type: "ok", text: j.message || "Synced!" });
                    const r = await fetch("/api/races");
                    const d = await r.json();
                    if (Array.isArray(d.races)) setRaces(d.races);
                  }
                } catch {
                  setSyncFeedback({ type: "err", text: "Network error during sync." });
                } finally {
                  setSyncing(false);
                }
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing..." : "Sync Now"}</span>
            </button>
          </div>

          {syncFeedback && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
                syncFeedback.type === "ok"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              }`}
            >
              {syncFeedback.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{syncFeedback.text}</span>
            </div>
          )}
        </div>
      ) : adminTab === "bulk" ? (
        <div className="mt-6">
          <BulkCsvUploader
            districts={districts}
            pin={pin}
            onImported={async () => {
              try {
                const r = await fetch("/api/races");
                const j = await r.json();
                if (Array.isArray(j.races)) setRaces(j.races);
              } catch {
                // Ignore refresh failure
              }
            }}
          />
        </div>
      ) : (
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Race Selector List */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#0e1525] lg:col-span-4">
          <button
            type="button"
            onClick={() => loadRaceIntoForm("__new__")}
            className={`mb-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
              selectedSlug === "__new__"
                ? "bg-amber-500 text-slate-950"
                : "border border-amber-500/40 bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            <span>{isTe ? "+ కొత్త గ్రామం / స్థానం జోడించండి" : "+ Publish New Village / Seat"}</span>
          </button>

          <div className="max-h-[520px] space-y-1.5 overflow-y-auto pr-1">
            {races.map((r) => {
              const active = selectedSlug === r.slug;
              const top = [...r.candidates].sort((a, b) => b.votes - a.votes)[0];
              return (
                <button
                  key={r.slug}
                  type="button"
                  onClick={() => loadRaceIntoForm(r.slug)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                    active
                      ? "bg-slate-900 text-white dark:bg-slate-800"
                      : "hover:bg-slate-50 dark:hover:bg-slate-900/80"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-xs font-bold">
                      {isTe ? r.titleTe : r.titleEn}
                    </div>
                    <div
                      className={`text-[10px] ${active ? "text-slate-300" : "text-slate-500"}`}
                    >
                      {ELECTION_TYPE_LABELS[r.type].badgeEn} · {r.districtEn} · {r.year}
                    </div>
                  </div>
                  {top && (
                    <span
                      className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: PARTIES[top.party].softBg,
                        color: PARTIES[top.party].color,
                      }}
                    >
                      {top.party} {formatNumber(top.votes)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Editor Form */}
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0e1525] lg:col-span-8"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              {selectedSlug === "__new__"
                ? isTe
                  ? "కొత్త ఫలితం పబ్లిష్ చేయండి"
                  : "Create New Election Result"
                : `Editing: ${titleEn}`}
            </h2>
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-500">
                Admin PIN:
              </label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {feedback && (
            <div
              className={`mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
                feedback.type === "ok"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.msg}</span>
              </div>
              {feedback.slug && (
                <Link
                  href={`/result/${feedback.slug}`}
                  className="inline-flex items-center gap-1 underline"
                >
                  <span>View Live Page</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}

          {/* Basic Metadata Grid */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Election Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ElectionType)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="panchayat">Panchayat / Sarpanch</option>
                <option value="municipal">Municipal / Mayor</option>
                <option value="mptc_zptc">MPTC / ZPTC</option>
                <option value="assembly">Assembly (MLA)</option>
                <option value="loksabha">Lok Sabha (MP)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                District (26 AP Districts)
              </label>
              <select
                value={districtSlug}
                onChange={(e) => setDistrictSlug(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {districts.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.nameEn} ({d.nameTe})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ResultStatus)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="leading">Leading · Live</option>
                <option value="declared">Declared Winner</option>
                <option value="counting">Counting Live</option>
                <option value="unopposed">Unopposed</option>
                <option value="upcoming">Upcoming</option>
                <option value="deferred">Poll Deferred (not held)</option>
              </select>
            </div>
          </div>

          {(type === "panchayat" || type === "municipal" || type === "mptc_zptc") && (
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {type === "panchayat" ? (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Phase {year === 2026 ? "*" : ""}
                  </label>
                  <select
                    value={phase}
                    onChange={(e) => setPhase(Number(e.target.value) as 0 | 1 | 2 | 3)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value={0}>— choose —</option>
                    <option value={1}>Phase 1 · 26 Nov</option>
                    <option value={2}>Phase 2 · 29 Nov</option>
                    <option value={3}>Phase 3 · 2 Dec</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                    Post {year === 2026 ? "*" : ""}
                  </label>
                  <select
                    value={subType}
                    onChange={(e) => setSubType(e.target.value as "" | MunicipalSubType | ParishadSubType)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="">— choose —</option>
                    {type === "municipal" ? (
                      <>
                        <option value="mayor">Mayor / Chairperson</option>
                        <option value="corporator">Corporator (division)</option>
                        <option value="ward">Ward Member</option>
                      </>
                    ) : (
                      <>
                        <option value="zptc">ZPTC</option>
                        <option value="mptc">MPTC</option>
                      </>
                    )}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Source of this result — required. Only official results count in totals. */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Source of this result *
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Type</label>
                <select
                  value={sourceKind}
                  onChange={(e) => setSourceKind(e.target.value as "official" | "media")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="official">Official — SEC / Returning Officer / ECI</option>
                  <option value="media">Media report — newspaper / TV</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Source name *</label>
                <input
                  value={sourceLabel}
                  onChange={(e) => setSourceLabel(e.target.value)}
                  placeholder={sourceKind === "official" ? "e.g. SEC AP result bulletin, 03-11-2026" : "e.g. Eenadu, 03-11-2026"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Link (https)</label>
                <input
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 outline-none focus:border-amber-500"
                />
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Media reports are shown with an amber “Media report” label and are <b>not</b> counted in totals, maps or
              charts until you switch them to Official.
            </p>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Village / Seat Name (English) *
              </label>
              <input
                required
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g. Tenali Rural Gram Panchayat"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Village / Seat Name (తెలుగు)
              </label>
              <input
                value={titleTe}
                onChange={(e) => setTitleTe(e.target.value)}
                placeholder="ఉదా: తెనాలి రూరల్ గ్రామ పంచాయతీ"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Mandal (EN)
              </label>
              <input
                value={mandalEn}
                onChange={(e) => setMandalEn(e.target.value)}
                placeholder="e.g. Tenali"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Year
              </label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Total Voters (0 = not known)
              </label>
              <input
                type="number"
                value={totalVoters}
                onChange={(e) => setTotalVoters(Number(e.target.value))}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Rounds (Done / Total)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  value={roundsCounted}
                  onChange={(e) => setRoundsCounted(Number(e.target.value))}
                  className="font-mono-num w-1/2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
                <input
                  type="number"
                  value={totalRounds}
                  onChange={(e) => setTotalRounds(Number(e.target.value))}
                  className="font-mono-num w-1/2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Candidates */}
          <div className="mt-6">
            <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Candidates &amp; Live Votes
            </h3>
            <div className="space-y-3">
              {[
                {
                  label: "Candidate #1 *",
                  en: c1NameEn,
                  setEn: setC1NameEn,
                  te: c1NameTe,
                  setTe: setC1NameTe,
                  party: c1Party,
                  setParty: setC1Party,
                  votes: c1Votes,
                  setVotes: setC1Votes,
                },
                {
                  label: "Candidate #2",
                  en: c2NameEn,
                  setEn: setC2NameEn,
                  te: c2NameTe,
                  setTe: setC2NameTe,
                  party: c2Party,
                  setParty: setC2Party,
                  votes: c2Votes,
                  setVotes: setC2Votes,
                },
                {
                  label: "Candidate #3 (Optional)",
                  en: c3NameEn,
                  setEn: setC3NameEn,
                  te: c3NameTe,
                  setTe: setC3NameTe,
                  party: c3Party,
                  setParty: setC3Party,
                  votes: c3Votes,
                  setVotes: setC3Votes,
                },
              ].map((row, idx) => (
                <div
                  key={idx}
                  className="grid gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <input
                      value={row.en}
                      onChange={(e) => row.setEn(e.target.value)}
                      placeholder={`${row.label} (English)`}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      value={row.te}
                      onChange={(e) => row.setTe(e.target.value)}
                      placeholder="తెలుగు పేరు"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <select
                      value={row.party}
                      onChange={(e) => row.setParty(e.target.value as PartyCode)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                    >
                      {PARTY_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="number"
                      value={row.votes}
                      onChange={(e) => row.setVotes(Number(e.target.value))}
                      placeholder="Votes"
                      className="font-mono-num w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              {saving ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{saving ? "Publishing..." : "Publish Live Result"}</span>
            </button>
          </div>
        </form>
      </div>
      )}

      {/* Free Cloud DB Setup Instructions */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0e1525]">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
          Connect Free Cloud PostgreSQL (Supabase Free Tier — $0/month)
        </h3>
        <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs text-slate-600 dark:text-slate-300">
          <li>
            Create a free project at <strong>supabase.com</strong> (includes 500MB PostgreSQL + Realtime WebSockets).
          </li>
          <li>
            Open <strong>SQL Editor</strong> in Supabase and run{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">
              supabase/schema.sql
            </code>
            .
          </li>
          <li>
            Add <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">SUPABASE_SERVICE_ROLE_KEY</code> to{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">.env.local</code> (or Vercel Environment Variables).
          </li>
          <li>
            Optional: Add a free{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono dark:bg-slate-800">GOOGLE_GENERATIVE_AI_API_KEY</code>{" "}
            from Google AI Studio to upgrade Verdict AI from the built-in local stream engine to Gemini 2.5 Flash.
          </li>
        </ol>
      </section>
    </div>
  );
}
