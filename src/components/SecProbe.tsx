"use client";

import { useState } from "react";
import { Globe } from "lucide-react";

type ProbeResult = {
  url: string;
  ok: boolean;
  status: number;
  ms: number;
  title?: string | null;
  error?: string;
  resultLinks?: Array<{ href: string; text: string }>;
};

/** Counting Room: checks whether our Mumbai-region server can reach sec.ap.gov.in and lists result links. */
export function SecProbe({ pin }: { pin: string }) {
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [data, setData] = useState<{ region: string; results: ProbeResult[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/sec-probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin, url: url.trim() || undefined }),
      });
      const j = await res.json();
      if (!res.ok) setErr(j.error || "Check failed");
      else setData(j);
    } catch {
      setErr("Network error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0e1525]">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
        <Globe className="h-5 w-5 text-amber-500" />
        Official SEC website — access check (runs from Mumbai)
      </h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        sec.ap.gov.in blocks connections from outside India. This asks our server in Vercel&apos;s Mumbai region to open it
        and lists any result pages or files it finds — the first step to importing village-wise sarpanch results from the
        official source. Optionally paste a specific sec.ap.gov.in page to inspect.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="(optional) https://sec.ap.gov.in/…"
          className="min-w-[16rem] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
        />
        <button
          type="button"
          onClick={run}
          disabled={busy || !pin}
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50 dark:bg-amber-500 dark:text-slate-950"
        >
          {busy ? "Checking…" : "Check SEC website"}
        </button>
      </div>
      {err && <p className="mt-3 text-xs font-semibold text-rose-600">{err}</p>}
      {data && (
        <div className="mt-4 space-y-3 text-xs">
          <div className="font-bold text-slate-600 dark:text-slate-300">Server region: {data.region}</div>
          {data.results.map((r) => (
            <div key={r.url} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
              <div className="font-mono font-bold">
                {r.ok ? "✅" : "❌"} {r.url} — {r.status || r.error} · {r.ms} ms
              </div>
              {r.title && <div className="mt-1 text-slate-500">Title: {r.title}</div>}
              {r.resultLinks && r.resultLinks.length > 0 && (
                <ul className="mt-2 max-h-56 space-y-0.5 overflow-auto">
                  {r.resultLinks.map((l) => (
                    <li key={l.href} className="truncate">
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-amber-700 underline dark:text-amber-300">
                        {l.text || l.href}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
