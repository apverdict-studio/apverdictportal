"use client";

import { useState } from "react";
import { BarChart3, CheckCircle2, AlertCircle } from "lucide-react";
import { PARTIES } from "@/lib/parties";

const PHASES = [
  { phase: 1 as const, polledOn: "2026-11-26", notified: 3949, label: "Phase 1 · 26 Nov" },
  { phase: 2 as const, polledOn: "2026-11-29", notified: 4975, label: "Phase 2 · 29 Nov" },
  { phase: 3 as const, polledOn: "2026-12-02", notified: 4243, label: "Phase 3 · 2 Dec" },
];
const PARTY_FIELDS = ["TDP", "JSP", "BJP", "YSRCP", "OTH"] as const;
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

/**
 * Counting-day entry for statewide party-backed sarpanch tallies (per phase), from media reports.
 * Goes live on the site within seconds (unofficial label), no redeploy needed.
 */
export function ReportedTallyForm({ pin }: { pin: string }) {
  const [phase, setPhase] = useState<1 | 2 | 3>(3);
  const meta = PHASES.find((p) => p.phase === phase)!;
  const [notified, setNotified] = useState<number>(meta.notified);
  const [won, setWon] = useState<Record<string, number>>({ TDP: 0, JSP: 0, BJP: 0, YSRCP: 0, OTH: 0 });
  const [src1, setSrc1] = useState({ label: "", url: "" });
  const [src2, setSrc2] = useState({ label: "", url: "" });
  const [asOf, setAsOf] = useState(todayIST());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const counted = Object.values(won).reduce((a, n) => a + (Number(n) || 0), 0);
  const field = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900";

  const publish = async () => {
    setBusy(true);
    setMsg(null);
    const sources = [src1, src2]
      .map((s) => ({ label: s.label.trim(), url: s.url.trim() }))
      .filter((s) => s.label || s.url);
    try {
      const res = await fetch("/api/reported-tallies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          tally: { electionType: "panchayat", year: 2026, phase, polledOn: meta.polledOn, notified, won, sources, asOf },
        }),
      });
      const j = await res.json();
      setMsg(res.ok ? { ok: true, text: `${j.message} Visible on the site within a minute.` } : { ok: false, text: j.error || "Save failed" });
    } catch {
      setMsg({ ok: false, text: "Network error while saving." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0e1525]">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
        <BarChart3 className="h-5 w-5 text-amber-500" />
        Sarpanch tally — party-backed winners per phase (unofficial)
      </h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Sarpanch polls have no party symbols, so these are party-backed winners as reported by the media. Enter the
        latest statewide figures and at least one source (two that agree is best). Shown on the site with an
        “Unofficial” label; re-publish as counting progresses — each save replaces that phase.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Phase</label>
          <select
            value={phase}
            onChange={(e) => {
              const p = Number(e.target.value) as 1 | 2 | 3;
              setPhase(p);
              setNotified(PHASES.find((x) => x.phase === p)!.notified);
            }}
            className={field}
          >
            {PHASES.map((p) => (
              <option key={p.phase} value={p.phase}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Panchayats in phase (SEC)</label>
          <input type="number" value={notified} onChange={(e) => setNotified(Number(e.target.value))} className={field} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">Figures as of (date)</label>
          <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className={field} />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {PARTY_FIELDS.map((code) => (
          <div key={code}>
            <label className="mb-1 block text-xs font-black" style={{ color: PARTIES[code].color }}>
              {code === "OTH" ? "Others / IND" : `${PARTIES[code].shortEn}-backed`}
            </label>
            <input
              type="number"
              min={0}
              value={won[code]}
              onChange={(e) => setWon((w) => ({ ...w, [code]: Math.max(0, Number(e.target.value) || 0) }))}
              className={`${field} font-mono-num`}
            />
          </div>
        ))}
      </div>
      <p className={`mt-2 text-xs font-bold ${counted > notified ? "text-rose-600" : "text-slate-600 dark:text-slate-300"}`}>
        Total: {counted.toLocaleString("en-IN")} of {notified.toLocaleString("en-IN")} panchayats
        {counted > notified ? " — more than the panchayats in this phase" : ""}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[
          [src1, setSrc1, "Source 1 *"] as const,
          [src2, setSrc2, "Source 2 (recommended)"] as const,
        ].map(([v, set, lbl]) => (
          <div key={lbl} className="grid gap-2">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">{lbl}</label>
            <input
              placeholder="Name, e.g. NationPress"
              value={v.label}
              onChange={(e) => set({ ...v, label: e.target.value })}
              className={field}
            />
            <input placeholder="https://…" value={v.url} onChange={(e) => set({ ...v, url: e.target.value })} className={field} />
          </div>
        ))}
      </div>

      <button
        type="button"
        disabled={busy || !pin || counted === 0}
        onClick={publish}
        className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950"
      >
        {busy ? "Publishing…" : `Publish Phase ${phase} tally`}
      </button>
      {!pin && <p className="mt-2 text-xs text-slate-500">Enter the Admin PIN above first.</p>}
      {msg && (
        <p
          className={`mt-3 flex items-start gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
            msg.ok ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300" : "bg-rose-500/10 text-rose-800 dark:text-rose-300"
          }`}
        >
          {msg.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {msg.text}
        </p>
      )}
    </div>
  );
}
