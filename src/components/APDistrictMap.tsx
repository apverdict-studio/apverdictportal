"use client";

import { useState } from "react";
import { Download, Map as MapIcon } from "lucide-react";
import { ELECTION_TYPE_LABELS, formatNumber, PARTIES } from "@/lib/parties";
import type { DistrictInfo, ElectionType, PartyCode } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";
import { topParty, type DistrictLeadMap, type LeadBasis } from "@/lib/tally";

/** Neutral tile style for districts with no recorded results. */
const NO_DATA_STYLE = { badgeBg: "#CBD5E1", badgeText: "#334155" };

/**
 * Geographic Hex-Tile Cartogram of Andhra Pradesh's 26 Districts
 * positioned anatomically from North Andhra (top-right) down through Coastal Andhra to Rayalaseema (bottom-left).
 */
const AP_MAP_POSITIONS: Record<string, { col: number; row: number; code: string }> = {
  // North Andhra (Top-Right Coast)
  "srikakulam": { col: 7, row: 0, code: "SKL" },
  "parvathipuram-manyam": { col: 6, row: 0, code: "PVM" },
  "vizianagaram": { col: 6, row: 1, code: "VZM" },
  "visakhapatnam": { col: 7, row: 1, code: "VSP" },
  "alluri-sitharama-raju": { col: 5, row: 1, code: "ASR" },
  "anakapalli": { col: 6, row: 2, code: "AKP" },
  // Godavari & Central Coastal
  "kakinada": { col: 5, row: 2, code: "KKD" },
  "east-godavari": { col: 4, row: 2, code: "EGD" },
  "konaseema": { col: 5, row: 3, code: "KSM" },
  "west-godavari": { col: 4, row: 3, code: "WGD" },
  "eluru": { col: 3, row: 2, code: "ELR" },
  "ntr": { col: 3, row: 3, code: "NTR" },
  "krishna": { col: 4, row: 4, code: "KRS" },
  "guntur": { col: 3, row: 4, code: "GNT" },
  "palnadu": { col: 2, row: 4, code: "PLN" },
  "bapatla": { col: 3, row: 5, code: "BPT" },
  "prakasam": { col: 2, row: 5, code: "PKM" },
  "nellore": { col: 3, row: 6, code: "NLR" },
  // Rayalaseema (South-West)
  "kurnool": { col: 0, row: 4, code: "KNL" },
  "nandyal": { col: 1, row: 4, code: "NDL" },
  "ananthapuramu": { col: 0, row: 5, code: "ATP" },
  "sri-sathya-sai": { col: 0, row: 6, code: "SSS" },
  "ysr-kadapa": { col: 1, row: 5, code: "KDP" },
  "annamayya": { col: 1, row: 6, code: "ANM" },
  "tirupati": { col: 2, row: 6, code: "TPT" },
  "chittoor": { col: 1, row: 7, code: "CTR" },
};

export function APDistrictMap({
  districts,
  selectedSlug,
  activeTab,
  year,
  districtLeads,
  leadBasis,
  isSample,
  onSelect,
}: {
  districts: DistrictInfo[];
  selectedSlug: string;
  activeTab: ElectionType;
  year: number;
  districtLeads: DistrictLeadMap;
  leadBasis: LeadBasis;
  isSample: boolean;
  onSelect: (slug: string) => void;
}) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const getLeadParty = (d: DistrictInfo): PartyCode | null => topParty(districtLeads[d.slug]);
  const tileStyle = (d: DistrictInfo) => {
    const lead = getLeadParty(d);
    return lead ? PARTIES[lead] : NO_DATA_STYLE;
  };
  const mapTitleEn = `Andhra Pradesh 26 Districts · ${ELECTION_TYPE_LABELS[activeTab].en} ${year}`;

  const activeDistrict =
    districts.find((d) => d.slug === hoveredSlug) ??
    districts.find((d) => d.slug === selectedSlug) ??
    null;

  const exportMapPng = () => {
    const canvas = document.createElement("canvas");
    const W = 1200;
    const H = 900;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#070b14");
    bg.addColorStop(1, "#111827");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#F5C400";
    ctx.font = "900 34px system-ui, sans-serif";
    ctx.fillText("APVerdict.com · ప్రజాతీర్పు", 56, 72);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText(mapTitleEn, 56, 108);
    ctx.fillStyle = isSample ? "#f87171" : "#94a3b8";
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillText(
      isSample ? "SAMPLE DATA — NOT REAL RESULTS" : `${leadBasis.en} · Grey = no results yet or tied`,
      56,
      134
    );

    const tileW = 124;
    const tileH = 74;
    const gap = 12;
    const startX = 64;
    const startY = 156;

    for (const d of districts) {
      const pos = AP_MAP_POSITIONS[d.slug];
      if (!pos) continue;
      const party = tileStyle(d);
      const x = startX + pos.col * (tileW + gap);
      const y = startY + pos.row * (tileH + gap);

      ctx.fillStyle = party.badgeBg;
      ctx.beginPath();
      ctx.roundRect(x, y, tileW, tileH, 14);
      ctx.fill();

      ctx.fillStyle = party.badgeText;
      ctx.font = "900 22px system-ui, sans-serif";
      ctx.fillText(pos.code, x + 14, y + 34);
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText(d.nameEn.slice(0, 14), x + 14, y + 58);
    }

    // Legend
    let lx = 56;
    (["TDP", "YSRCP", "JSP", "BJP", "IND"] as const).forEach((code) => {
      const p = PARTIES[code];
      ctx.fillStyle = p.badgeBg;
      ctx.beginPath();
      ctx.roundRect(lx, H - 68, 22, 22, 6);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 18px system-ui, sans-serif";
      ctx.fillText(p.shortEn, lx + 30, H - 51);
      lx += 128;
    });

    ctx.fillStyle = "#F5C400";
    ctx.font = "800 20px system-ui, sans-serif";
    ctx.fillText("APVerdict.com", W - 200, H - 51);

    const a = document.createElement("a");
    a.download = `apverdict-ap-26-districts-map.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  };

  return (
    <section className="mt-8 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0f203d] sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
            <MapIcon className="h-3.5 w-3.5" />
            <span>{isTe ? "ఆంధ్రప్రదేశ్ 26 జిల్లాల మ్యాప్" : "Interactive AP 26-District Map"}</span>
          </span>
          <h2 className="mt-0.5 text-lg font-black text-slate-900 dark:text-white">
            {isTe
              ? "మ్యాప్‌లో మీ జిల్లాపై క్లిక్ చేసి ఫలితాలు చూడండి"
              : "Tap Any District on the AP Map to Filter Results"}
          </h2>
        </div>

        <button
          type="button"
          onClick={exportMapPng}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-slate-800 dark:bg-[#F5C400] dark:text-slate-950"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isTe ? "మ్యాప్ ఇమేజ్ షేర్ (PNG)" : "Download Map PNG"}</span>
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Interactive Geographic Tile Map */}
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60 lg:col-span-8">
          <div className="relative mx-auto min-w-[540px] max-w-[660px]">
            <div className="grid grid-cols-8 gap-1.5">
              {Array.from({ length: 8 * 8 }).map((_, idx) => {
                const col = idx % 8;
                const row = Math.floor(idx / 8);
                const match = districts.find((d) => {
                  const p = AP_MAP_POSITIONS[d.slug];
                  return p && p.col === col && p.row === row;
                });

                if (!match) {
                  return <div key={idx} className="h-12 sm:h-14" aria-hidden="true" />;
                }

                const pos = AP_MAP_POSITIONS[match.slug];
                const leadParty = tileStyle(match);
                const isSelected = selectedSlug === match.slug;

                return (
                  <button
                    key={match.slug}
                    type="button"
                    onMouseEnter={() => setHoveredSlug(match.slug)}
                    onMouseLeave={() => setHoveredSlug(null)}
                    onClick={() => onSelect(isSelected ? "all" : match.slug)}
                    className={`flex h-12 flex-col items-center justify-center rounded-xl px-1 text-center shadow-2xs transition sm:h-14 ${
                      isSelected
                        ? "scale-105 ring-2 ring-slate-950 ring-offset-2 dark:ring-white dark:ring-offset-slate-950"
                        : "hover:scale-105 hover:shadow-md"
                    }`}
                    style={{
                      backgroundColor: leadParty.badgeBg,
                      color: leadParty.badgeText,
                    }}
                    title={`${match.nameEn} (${match.nameTe})`}
                  >
                    <span className="text-[11px] font-black tracking-tight sm:text-xs">
                      {pos.code}
                    </span>
                    <span className="max-w-full truncate text-[9px] font-bold opacity-90">
                      {isTe ? match.nameTe.slice(0, 7) : match.nameEn.slice(0, 8)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Map District Inspector Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900/60 lg:col-span-4">
          {activeDistrict ? (
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                {isTe ? activeDistrict.regionTe : activeDistrict.regionEn}
              </span>
              <h3 className="mt-1 text-xl font-black text-slate-950 dark:text-white">
                {isTe ? activeDistrict.nameTe : activeDistrict.nameEn}
              </h3>
              <p className="text-xs font-medium text-slate-500">
                {activeDistrict.mandals} {isTe ? "మండలాలు" : "Mandals"} ·{" "}
                {activeDistrict.panchayats} {isTe ? "పంచాయతీలు" : "GPs"} ·{" "}
                {activeDistrict.assemblySeats} {isTe ? "అసెంబ్లీ" : "MLAs"}
              </p>

              {(districtLeads[activeDistrict.slug]?.counted ?? 0) > 0 ? (
                <div className="mt-4 space-y-2">
                  {(Object.entries(districtLeads[activeDistrict.slug].counts) as Array<[PartyCode, number]>)
                    .filter(([, n]) => n > 0)
                    .sort((a, b) => b[1] - a[1])
                    .map(([code, count]) => {
                      const p = PARTIES[code];
                      const pct = (count / Math.max(districtLeads[activeDistrict.slug].counted, 1)) * 100;
                      return (
                        <div key={code}>
                          <div className="mb-0.5 flex justify-between text-xs font-bold">
                            <span className="text-slate-700 dark:text-slate-200">
                              {isTe ? p.shortTe : p.shortEn}
                            </span>
                            <span className="font-mono-num text-slate-900 dark:text-white">
                              {formatNumber(count)} ({pct.toFixed(0)}%)
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: p.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <p className="mt-4 rounded-lg bg-white/70 px-3 py-2 text-xs font-semibold text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
                  {isTe
                    ? "ఈ జిల్లాకు ఇంకా ఫలితాలు నమోదు కాలేదు."
                    : "No results recorded for this district yet."}
                </p>
              )}
            </div>
          ) : (
            <div className="flex h-full flex-col justify-center text-center">
              <p className="text-sm font-extrabold text-slate-800 dark:text-white">
                {isTe
                  ? "మ్యాప్‌లో ఏ జిల్లాపైనైనా మౌస్ ఉంచండి లేదా క్లిక్ చేయండి"
                  : "Hover or tap any district tile on the map"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {isTe
                  ? "తక్షణమే ఆ జిల్లా పార్టీల వారీగా ఫలితాలు & మండల జాబితా చూడండి."
                  : "Instantly inspect party-wise standings and jump into its Mandals & Gram Panchayats."}
              </p>
            </div>
          )}

          {/* Legend */}
          <p
            className={`mt-5 border-t border-slate-200 pt-3 text-[11px] font-semibold dark:border-slate-800 ${
              isSample ? "text-rose-600 dark:text-rose-400" : "text-slate-500 dark:text-slate-400"
            }`}
          >
            {isTe ? leadBasis.te : leadBasis.en}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span
              className="rounded px-2 py-0.5 text-[10px] font-black"
              style={{ backgroundColor: NO_DATA_STYLE.badgeBg, color: NO_DATA_STYLE.badgeText }}
            >
              {isTe ? "ఫలితాలు లేవు / సమానం" : "No results / tied"}
            </span>
            {(["TDP", "YSRCP", "JSP", "BJP", "IND"] as const).map((code) => (
              <span
                key={code}
                className="rounded px-2 py-0.5 text-[10px] font-black"
                style={{
                  backgroundColor: PARTIES[code].badgeBg,
                  color: PARTIES[code].badgeText,
                }}
              >
                {isTe ? PARTIES[code].shortTe : PARTIES[code].shortEn}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
