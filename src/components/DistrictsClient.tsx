"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Search, ArrowRight } from "lucide-react";
import { PARTIES } from "@/lib/parties";
import type { DistrictInfo, PartyCode } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";

const REGIONS = [
  { id: "all", en: "All 26 Districts", te: "అన్ని 26 జిల్లాలు" },
  { id: "North Andhra", en: "North Andhra (6)", te: "ఉత్తరాంధ్ర (6)" },
  { id: "Coastal Andhra", en: "Coastal Andhra (12)", te: "కోస్తా ఆంధ్ర (12)" },
  { id: "Rayalaseema", en: "Rayalaseema (8)", te: "రాయలసీమ (8)" },
] as const;

export function DistrictsClient({ districts }: { districts: DistrictInfo[] }) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [region, setRegion] = useState<string>("all");
  const [q, setQ] = useState("");

  const filtered = districts.filter((d) => {
    if (region !== "all" && d.regionEn !== region) return false;
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      return (
        d.nameEn.toLowerCase().includes(s) ||
        d.nameTe.includes(s) ||
        d.hqEn.toLowerCase().includes(s)
      );
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-text">
            <MapPin className="h-3.5 w-3.5" />
            <span>{isTe ? "ఆంధ్రప్రదేశ్" : "Andhra Pradesh"}</span>
          </div>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-ink sm:text-3xl">
            {isTe ? "26 జిల్లాల ఎన్నికల వివరాలు" : "All 26 Districts Directory"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isTe
              ? "జిల్లా ఎంచుకుని మండలాలు, పంచాయతీలు మరియు 2024 అసెంబ్లీ ఫలితాలు చూడండి."
              : "Pick a district to explore mandals, gram panchayats, and 2024–2026 election results."}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={isTe ? "జిల్లా వెతకండి..." : "Filter district..."}
            className="w-44 bg-transparent text-xs font-medium text-ink outline-none"
          />
        </div>
      </div>

      {/* Region Tabs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {REGIONS.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRegion(r.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              region === r.id
                ? "bg-accent text-accent-fg"
                : "border border-line bg-surface text-slate-700 hover:border-slate-300 dark:text-slate-300"
            }`}
          >
            {isTe ? r.te : r.en}
          </button>
        ))}
      </div>

      {/* District Cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((d) => {
          const seatEntries = Object.entries(d.seats2024) as Array<[PartyCode, number]>;
          return (
            <Link
              key={d.slug}
              href={`/districts/${d.slug}`}
              className="group rounded-2xl border border-line bg-surface p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {isTe ? d.regionTe : d.regionEn}
                  </span>
                  <h2 className="mt-0.5 text-lg font-extrabold text-ink group-hover:text-accent-text">
                    {isTe ? d.nameTe : d.nameEn}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    HQ: {isTe ? d.hqTe : d.hqEn}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-accent" />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-surface-muted p-3 text-center">
                <div>
                  <div className="font-mono-num text-sm font-black text-ink">
                    {d.assemblySeats}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-500">
                    {isTe ? "అసెంబ్లీ" : "MLAs"}
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-sm font-black text-ink">
                    {d.mandals}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-500">
                    {isTe ? "మండలాలు" : "Mandals"}
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-sm font-black text-ink">
                    {d.panchayats}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-500">
                    {isTe ? "పంచాయతీలు" : "GPs"}
                  </div>
                </div>
              </div>

              {/* 2024 MLA party pills */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400">2024 MLA:</span>
                {seatEntries.map(([party, count]) => (
                  <span
                    key={party}
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-black"
                    style={{
                      backgroundColor: PARTIES[party].badgeBg,
                      color: PARTIES[party].badgeText,
                    }}
                  >
                    {isTe ? PARTIES[party].shortTe : PARTIES[party].shortEn} {count}
                  </span>
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
