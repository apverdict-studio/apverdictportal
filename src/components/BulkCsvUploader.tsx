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
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  PartyCode,
  ResultStatus,
} from "@/types/election";

interface Props {
  districts: DistrictInfo[];
  pin: string;
  onImported: (count: number) => void;
}

const VALID_TYPES: ElectionType[] = [
  "panchayat",
  "municipal",
  "mptc_zptc",
  "assembly",
  "loksabha",
];

const VALID_STATUS: ResultStatus[] = [
  "declared",
  "leading",
  "counting",
  "unopposed",
  "upcoming",
];

const VALID_PARTIES: PartyCode[] = [
  "TDP",
  "YSRCP",
  "JSP",
  "BJP",
  "INC",
  "CPM",
  "IND",
  "OTH",
];

const SAMPLE_CSV = `type,year,district,mandal_en,mandal_te,title_en,title_te,status,total_voters,c1_name_en,c1_name_te,c1_party,c1_votes,c2_name_en,c2_name_te,c2_party,c2_votes,c3_name_en,c3_name_te,c3_party,c3_votes
panchayat,2026,guntur,Tenali,తెనాలి,Angalakuduru Gram Panchayat,అంగలకుదురు గ్రామ పంచాయతీ,declared,7850,K. Venkata Rao,కె. వెంకట రావు,TDP,3840,M. Srinivas Reddy,ఎం. శ్రీనివాస్ రెడ్డి,YSRCP,2610,P. Lakshmi,పి. లక్ష్మి,IND,280
panchayat,2026,kakinada,Pithapuram,పిఠాపురం,Uppada Gram Panchayat,ఉప్పాడ గ్రామ పంచాయతీ,leading,9200,Ch. Ramakrishna,సిహెచ్. రామకృష్ణ,JSP,4120,B. Suryanarayana,బి. సూర్యనారాయణ,YSRCP,3290,S. Apparao,ఎస్. అప్పారావు,IND,310
panchayat,2026,krishna,Gudivada,గుడివాడ,Lingavaram Gram Panchayat,లింగవరం గ్రామ పంచాయతీ,declared,5400,G. Padmavathi,జి. పద్మావతి,TDP,2680,N. Raju,ఎన్. రాజు,YSRCP,1890,,,
`;

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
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
    const blob = new Blob(["\uFEFF" + SAMPLE_CSV], {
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
    const text = (await file.text()).replace(/^\uFEFF/, "");
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length < 2) {
      setErrors(["CSV must include a header row and at least one data row."]);
      setParsedRaces([]);
      return;
    }

    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idx = (name: string) => headers.indexOf(name);

    const rowErrors: string[] = [];
    const races: ElectionRace[] = [];

    for (let r = 1; r < lines.length; r++) {
      const cols = parseCsvLine(lines[r]);
      const get = (name: string) => {
        const i = idx(name);
        return i >= 0 ? (cols[i] ?? "").trim() : "";
      };

      const rawType = get("type").toLowerCase() as ElectionType;
      const type: ElectionType = VALID_TYPES.includes(rawType)
        ? rawType
        : "panchayat";
      const year = Number(get("year")) || 2026;
      const rawDist = get("district").toLowerCase();
      const dist = districts.find(
        (d) =>
          d.slug === rawDist ||
          d.nameEn.toLowerCase() === rawDist ||
          d.nameTe === get("district")
      );
      if (!dist) {
        rowErrors.push(`Row ${r + 1}: Unknown district "${get("district")}".`);
        continue;
      }

      const titleEn = get("title_en");
      const titleTe = get("title_te") || titleEn;
      if (!titleEn) {
        rowErrors.push(`Row ${r + 1}: Missing title_en.`);
        continue;
      }

      const rawStatus = get("status").toLowerCase() as ResultStatus;
      const status: ResultStatus = VALID_STATUS.includes(rawStatus)
        ? rawStatus
        : "declared";

      const mandalEn = get("mandal_en") || undefined;
      const mandalTe = get("mandal_te") || mandalEn;

      const candsRaw = [1, 2, 3]
        .map((n) => {
          const nameEn = get(`c${n}_name_en`);
          const nameTe = get(`c${n}_name_te`) || nameEn;
          const pRaw = get(`c${n}_party`).toUpperCase() as PartyCode;
          const party: PartyCode = VALID_PARTIES.includes(pRaw) ? pRaw : "IND";
          const votes = Math.max(0, Number(get(`c${n}_votes`)) || 0);
          return { nameEn, nameTe, party, votes };
        })
        .filter((c) => c.nameEn.length > 0);

      if (candsRaw.length === 0) {
        rowErrors.push(`Row ${r + 1} (${titleEn}): Needs at least Candidate 1.`);
        continue;
      }

      const votesPolled = candsRaw.reduce((acc, c) => acc + c.votes, 0);
      const totalVoters = Math.max(
        Number(get("total_voters")) || votesPolled,
        votesPolled,
        1
      );
      const turnout = Number(
        Math.min(100, (votesPolled / totalVoters) * 100).toFixed(2)
      );

      const candidates = [...candsRaw]
        .sort((a, b) => b.votes - a.votes)
        .map((c, i) => ({
          id: `cand-${i + 1}`,
          nameEn: c.nameEn,
          nameTe: c.nameTe,
          party: c.party,
          votes: c.votes,
          voteShare:
            votesPolled > 0
              ? Number(((c.votes / votesPolled) * 100).toFixed(2))
              : 0,
          isWinner: status === "declared" && i === 0,
          isLeading: status === "leading" && i === 0,
        }));

      const slug = slugify(`${titleEn}-${year}`);
      races.push({
        id: `race-${slug}`,
        slug,
        type,
        year,
        titleEn,
        titleTe,
        subtitleEn: `${mandalEn ? `${mandalEn} Mandal · ` : ""}${dist.nameEn} District`,
        subtitleTe: `${mandalTe ? `${mandalTe} మండలం · ` : ""}${dist.nameTe} జిల్లా`,
        districtSlug: dist.slug,
        districtEn: dist.nameEn,
        districtTe: dist.nameTe,
        mandalEn,
        mandalTe,
        villageEn: type === "panchayat" ? titleEn : undefined,
        villageTe: type === "panchayat" ? titleTe : undefined,
        totalVoters,
        votesPolled,
        turnout,
        status,
        isSampleData: false,
        updatedAt: new Date().toISOString(),
        candidates,
      });
    }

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
                        {r.turnout}%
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
