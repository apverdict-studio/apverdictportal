"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Search, Share2 } from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import { usePortal } from "@/components/PortalProvider";
import type { WardRow } from "@/lib/ward-results";
import type { PartyCode } from "@/types/election";
import { SITE_URL } from "@/lib/site";

export function MunicipalShareBar({
  slug,
  nameEn,
  nameTe,
  kindEn,
  kindTe,
  districtName,
  wards,
  summaryLine,
}: {
  slug: string;
  nameEn: string;
  nameTe?: string;
  kindEn: string;
  kindTe: string;
  districtName: string;
  wards: number;
  summaryLine: string;
}) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/municipal/${slug}`
      : `${SITE_URL}/municipal/${slug}`;

  const shareText = isTe
    ? `🗳️ ${nameTe || nameEn} ${kindTe} 2026 ఫలితాలు (${wards} వార్డులు · ${districtName})\n${summaryLine}\nపూర్తి వివరాలు: ${shareUrl}`
    : `🗳️ ${nameEn} ${kindEn} 2026 Results (${wards} wards · ${districtName})\n${summaryLine}\nFull results: ${shareUrl}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700"
      >
        <Share2 className="h-3.5 w-3.5" />
        <span>{isTe ? "WhatsApp లో షేర్ చేయండి" : "Share on WhatsApp"}</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs font-bold text-ink transition hover:bg-surface-strong"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? (isTe ? "లింక్ కాపీ అయింది" : "Link Copied") : isTe ? "లింక్ కాపీ" : "Copy Link"}</span>
      </button>
    </div>
  );
}

const partyLabel = (p: string) => (p === "AIFB" ? "AIFB" : (PARTIES[p as PartyCode]?.shortEn ?? p));
const partyColor = (p: string) => (p === "AIFB" ? "#b91c1c" : (PARTIES[p as PartyCode]?.color ?? "#94a3b8"));

export function MunicipalWardTable({
  wards,
  seatEn,
  seatTe,
}: {
  wards: WardRow[];
  seatEn: string;
  seatTe: string;
}) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [q, setQ] = useState("");
  const [partyFilter, setPartyFilter] = useState<string>("all");

  const partyCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of wards) {
      map.set(w.party, (map.get(w.party) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [wards]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return wards.filter((w) => {
      if (partyFilter !== "all" && w.party !== partyFilter) return false;
      if (!needle) return true;
      return (
        String(w.no) === needle ||
        `ward ${w.no}`.includes(needle) ||
        w.winner.toLowerCase().includes(needle) ||
        (w.runner?.toLowerCase().includes(needle) ?? false) ||
        (w.seat?.toLowerCase().includes(needle) ?? false) ||
        w.party.toLowerCase().includes(needle)
      );
    });
  }, [wards, q, partyFilter]);

  const wardName = (code: string | null, label: string | null) => label ?? (code ? partyLabel(code) : "—");

  return (
    <section className="mt-6 overflow-hidden rounded-3xl border border-line bg-surface shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="text-sm font-black text-ink">
          {isTe
            ? `వార్డుల వారీ ఫలితాలు (${filtered.length} / ${wards.length})`
            : `Ward-wise results (${filtered.length} of ${wards.length})`}
        </h2>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={isTe ? "వార్డు నం. లేదా విజేత పేరు..." : "Ward no. or candidate name..."}
              className="min-h-[40px] w-full rounded-xl border border-line bg-surface-muted py-1.5 pl-8 pr-3 text-base font-semibold text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none sm:min-h-0 sm:text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setPartyFilter("all")}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                partyFilter === "all"
                  ? "bg-accent text-accent-fg"
                  : "border border-line bg-surface-muted text-ink-muted hover:text-ink"
              }`}
            >
              {isTe ? "అన్నీ" : "All"}
            </button>
            {partyCounts.map(([p, n]) => (
              <button
                key={p}
                type="button"
                onClick={() => setPartyFilter(partyFilter === p ? "all" : p)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  partyFilter === p
                    ? "bg-accent text-accent-fg"
                    : "border border-line bg-surface-muted text-ink-muted hover:text-ink"
                }`}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: partyColor(p) }} />
                <span>{partyLabel(p)}</span>
                <span className="font-mono-num opacity-80">{n}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="border-b border-line bg-surface-muted/60 px-4 py-1.5 text-[10px] font-semibold text-ink-muted sm:hidden">
        {isTe ? "← పక్కకు స్వైప్ చేసి ఓట్లు & మెజారిటీ చూడండి →" : "← Swipe left/right to see votes & margins →"}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-surface-muted text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            <tr>
              <th className="px-3 py-2.5">{isTe ? "వార్డు" : "Ward"}</th>
              <th className="px-3 py-2.5">{isTe ? `విజేత · ${seatTe}` : `Winner · ${seatEn}`}</th>
              <th className="px-3 py-2.5 text-right">{isTe ? "ఓట్లు" : "Votes"}</th>
              <th className="px-3 py-2.5">{isTe ? "ద్వితీయ స్థానం" : "Runner-up"}</th>
              <th className="px-3 py-2.5 text-right">{isTe ? "ఓట్లు" : "Votes"}</th>
              <th className="px-3 py-2.5 text-right">{isTe ? "మెజారిటీ" : "Margin"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((w) => {
              const wp = PARTIES[w.party];
              const rp = w.runnerParty ? PARTIES[w.runnerParty] : null;
              return (
                <tr key={w.no} id={`ward-${w.no}`} className="hover:bg-surface-muted">
                  <td className="px-3 py-2 align-top">
                    <div className="font-mono-num font-black text-ink">{w.no}</div>
                    {w.seat && !/^(ward|no\.?)\s*\d+$/i.test(w.seat) && (
                      <div className="text-[10px] font-semibold text-ink-muted">{w.seat}</div>
                    )}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <div className="font-bold text-ink">{w.winner}</div>
                    <span
                      className="mt-0.5 inline-flex rounded px-1.5 py-0.5 text-[10px] font-black"
                      style={{
                        backgroundColor: wp?.badgeBg ?? "#e2e8f0",
                        color: wp?.badgeText ?? "#0f172a",
                      }}
                    >
                      {wardName(w.party, w.partyLabel)}
                    </span>
                    {w.unopposed && (
                      <span className="ml-1 text-[10px] font-bold text-ink-muted">
                        {isTe ? "ఏకగ్రీవం" : "unopposed"}
                      </span>
                    )}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right align-top font-semibold text-ink">
                    {w.votes !== null ? formatNumber(w.votes) : "—"}
                  </td>
                  <td className="px-3 py-2 align-top">
                    {w.runner ? (
                      <>
                        <div className="text-ink-muted">{w.runner}</div>
                        {w.runnerParty && (
                          <span
                            className="mt-0.5 inline-flex rounded px-1.5 py-0.5 text-[10px] font-black"
                            style={{
                              backgroundColor: rp?.badgeBg ?? "#e2e8f0",
                              color: rp?.badgeText ?? "#0f172a",
                            }}
                          >
                            {wardName(w.runnerParty, w.runnerPartyLabel)}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-ink-muted">—</span>
                    )}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right align-top text-ink-muted">
                    {w.runnerVotes !== null ? formatNumber(w.runnerVotes) : "—"}
                  </td>
                  <td className="font-mono-num px-3 py-2 text-right align-top font-bold text-ink">
                    {w.margin !== null ? formatNumber(w.margin) : "—"}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs font-semibold text-ink-muted">
                  {isTe ? "ఈ శోధనకు వార్డులు లేవు." : "No matching wards found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
