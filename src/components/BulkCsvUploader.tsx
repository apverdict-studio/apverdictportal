"use client";

import { useState } from "react";
import {
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  RefreshCw,
} from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import { CSV_TEMPLATE, parseRaceCsv } from "@/lib/csv-races";
import type { DistrictInfo, ElectionRace } from "@/types/election";

interface Props {
  districts: DistrictInfo[];
  pin: string;
  onImported: (count: number) => void;
}

export function BulkCsvUploader({ districts, pin, onImported }: Props) {
  const [parsedRaces, setParsedRaces] = useState<ElectionRace[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [resultMsg, setResultMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const downloadTemplate = () => {
    // Prefix UTF-8 BOM so Telugu characters open cleanly in Microsoft Excel
    const blob = new Blob(["\uFEFF" + CSV_TEMPLATE], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "apverdict-bulk-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFile = async (file: File) => {
    setResultMsg(null);
    const text = await file.text();
    const { races, errors: rowErrors } = parseRaceCsv(text, districts, { maxRows: 500 });
    setErrors(rowErrors);
    setParsedRaces(races);
  };

  const handlePublishBatch = async () => {
    if (parsedRaces.length === 0) return;
    setUploading(true);
    setResultMsg(null);
    try {
      const res = await fetch("/api/races/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, races: parsedRaces }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResultMsg({ type: "err", text: json.error || "Bulk publish failed" });
      } else {
        setResultMsg({
          type: "ok",
          text: `Published ${json.count} races live to ${json.savedTo === "supabase" ? "Supabase PostgreSQL" : "Local Free DB"} and refreshed edge caches!`,
        });
        onImported(json.count);
      }
    } catch {
      setResultMsg({ type: "err", text: "Network error during bulk upload." });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0e1525]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <FileSpreadsheet className="h-5 w-5 text-emerald-500" />
            <span>Bulk CSV / Excel Importer (Up to 500 Villages per Upload)</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Prepare Sarpanch, Ward, or Mandal counts in Excel / Google Sheets, export as CSV, and publish all at once.
          </p>
          <p className="mt-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Every row needs <code>source_kind</code> (<b>official</b> = SEC / Returning Officer, <b>media</b> = news report)
            and <code>source_label</code>; add <code>source_url</code> where possible. 2026 rows also need{" "}
            <code>phase</code> (panchayat) or <code>sub_type</code> (mayor / corporator / ward / zptc / mptc). Only
            official rows are counted in totals. Leave <code>total_voters</code> blank if unknown — never estimate.
          </p>
        </div>

        <button
          type="button"
          onClick={downloadTemplate}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          <Download className="h-4 w-4 text-amber-500" />
          <span>Download Sample CSV Template</span>
        </button>
      </div>

      {/* File Dropzone */}
      <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-8 text-center transition hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900/50">
        <Upload className="h-7 w-7 text-amber-500" />
        <span className="mt-2 text-sm font-extrabold text-slate-800 dark:text-white">
          Click to choose a `.csv` file
        </span>
        <span className="mt-1 text-xs text-slate-500">
          UTF-8 CSV with Telugu &amp; English columns · Auto-calculates margins, vote %, and turnout
        </span>
        <input
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
      </label>

      {errors.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <div className="font-extrabold">Skipped {errors.length} row(s):</div>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {errors.slice(0, 5).map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {resultMsg && (
        <div
          className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
            resultMsg.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          {resultMsg.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{resultMsg.text}</span>
        </div>
      )}

      {/* Preview Table */}
      {parsedRaces.length > 0 && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-800 dark:text-white">
              Ready to Publish: {parsedRaces.length} race(s)
            </span>
            <button
              type="button"
              disabled={uploading}
              onClick={handlePublishBatch}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {uploading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>
                {uploading
                  ? "Publishing..."
                  : `Publish All ${parsedRaces.length} Races Live`}
              </span>
            </button>
          </div>

          <div className="max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-100 text-[11px] font-bold uppercase text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="px-3 py-2">Village / Seat</th>
                  <th className="px-3 py-2">District</th>
                  <th className="px-3 py-2">Leader</th>
                  <th className="px-3 py-2 text-right">Margin</th>
                  <th className="px-3 py-2 text-right">Turnout</th>
                  <th className="px-3 py-2">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {parsedRaces.map((r) => {
                  const leader = r.candidates[0];
                  const runner = r.candidates[1];
                  const margin =
                    leader && runner ? leader.votes - runner.votes : leader?.votes ?? 0;
                  return (
                    <tr key={r.slug}>
                      <td className="px-3 py-2 font-bold text-slate-900 dark:text-white">
                        {r.titleEn}
                        <div className="text-[10px] font-medium text-slate-500">
                          {r.titleTe}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                        {r.districtEn}
                      </td>
                      <td className="px-3 py-2">
                        {leader && (
                          <span className="font-semibold">
                            {leader.nameEn}{" "}
                            <span
                              className="rounded px-1 py-0.5 text-[10px] font-extrabold"
                              style={{
                                backgroundColor: PARTIES[leader.party].softBg,
                                color: PARTIES[leader.party].color,
                              }}
                            >
                              {leader.party}
                            </span>
                          </span>
                        )}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        +{formatNumber(margin)}
                      </td>
                      <td className="font-mono-num px-3 py-2 text-right font-semibold">
                        {r.turnout > 0 ? `${r.turnout}%` : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                            r.source?.kind === "official"
                              ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                              : "bg-amber-500/15 text-amber-900 dark:text-amber-300"
                          }`}
                        >
                          {r.source?.kind === "official" ? "Official" : "Media"}
                        </span>{" "}
                        <span className="text-[10px] text-slate-500">{r.source?.label}</span>
                        <div className="text-[10px] font-semibold text-slate-400">
                          {r.status}
                          {r.phase ? ` · Phase ${r.phase}` : ""}
                          {r.subType ? ` · ${r.subType}` : ""}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
