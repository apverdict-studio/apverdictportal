"use client";

import Link from "next/link";
import { Landmark } from "lucide-react";
import { ZP_CHAIRS_2026, ZP_CHAIRS_2026_AS_OF, type ZpChairRow } from "@/data/zp-chairs-2026.data";
import { PARTIES } from "@/lib/parties";
import { PartyFlag } from "@/components/PartyFlag";
import { usePortal } from "@/components/PortalProvider";
import type { PartyCode } from "@/types/election";

const NDA: PartyCode[] = ["TDP", "JSP", "BJP"];

function PartyTag({ party }: { party: PartyCode }) {
  const p = PARTIES[party] ?? PARTIES.OTH;
  return (
    <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-black" style={{ backgroundColor: p.badgeBg, color: p.badgeText }}>
      {p.shortEn}
    </span>
  );
}

/** One Zilla Parishad's chairperson + vice-chairperson (used on district pages too). */
export function ZpChairCard({ row, compact = false }: { row: ZpChairRow; compact?: boolean }) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const color = PARTIES[row.chair.party]?.color ?? "#94a3b8";
  const title = isTe ? `${row.nameTe} జిల్లా పరిషత్` : `${row.nameEn} Zilla Parishad`;
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="h-1.5" style={{ backgroundColor: color }} />
      <div className={compact ? "p-4" : "p-3.5"}>
        <div className="flex items-start justify-between gap-2">
          <div className="text-xs font-black text-ink">
            {row.districtSlug ? (
              <Link href={`/districts/${row.districtSlug}`} className="hover:text-accent-text">
                {title}
              </Link>
            ) : (
              title
            )}
          </div>
          <PartyFlag party={row.chair.party} size="xs" />
        </div>
        <div className="mt-2 text-[10px] font-bold uppercase tracking-wider text-ink-muted">{isTe ? "ఛైర్‌పర్సన్" : "Chairperson"}</div>
        <div className="flex items-center gap-1.5">
          <span lang="te" className="font-telugu text-sm font-extrabold text-ink">{row.chair.name}</span>
          <PartyTag party={row.chair.party} />
        </div>
        <div className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted">{isTe ? "వైస్ ఛైర్‌పర్సన్" : "Vice-chairperson"}</div>
        <div className="flex items-center gap-1.5">
          <span lang="te" className="font-telugu text-xs font-semibold text-ink-muted">{row.vice.name}</span>
          <PartyTag party={row.vice.party} />
        </div>
      </div>
    </div>
  );
}

export function ZpChairsSection({ districtFilter = "all" }: { districtFilter?: string }) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const rows = districtFilter === "all" ? ZP_CHAIRS_2026 : ZP_CHAIRS_2026.filter((r) => r.districtSlug === districtFilter);

  const count = (pick: (r: ZpChairRow) => PartyCode) => {
    const c = new Map<PartyCode, number>();
    for (const r of ZP_CHAIRS_2026) c.set(pick(r), (c.get(pick(r)) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  };
  const chairs = count((r) => r.chair.party);
  const nda = ZP_CHAIRS_2026.filter((r) => NDA.includes(r.chair.party)).length;

  return (
    <section className="mt-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-text">
            <Landmark className="h-3.5 w-3.5" />
            {isTe ? "జిల్లా పరిషత్ ఛైర్‌పర్సన్లు 2026" : "Zilla Parishad Chairpersons 2026"}
          </div>
          <h3 className="mt-0.5 text-lg font-black text-ink">
            {isTe
              ? `${ZP_CHAIRS_2026.length} జిల్లా పరిషత్‌లు — ఛైర్‌పర్సన్ & వైస్ ఛైర్‌పర్సన్`
              : `All ${ZP_CHAIRS_2026.length} Zilla Parishads — Chairperson & Vice-chairperson`}
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            {isTe
              ? `ZPTC సభ్యులు ఎన్నుకున్నారు · ${ZP_CHAIRS_2026_AS_OF}`
              : `Elected by each Zilla Parishad's ZPTC members · ${ZP_CHAIRS_2026_AS_OF}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {chairs.map(([p, n]) => (
            <span key={p} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-muted px-3 py-1 text-xs font-bold text-ink">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PARTIES[p]?.color }} />
              {isTe ? PARTIES[p]?.shortTe : PARTIES[p]?.shortEn}
              <span className="font-mono-num">{n}</span>
            </span>
          ))}
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent-text">
            {isTe ? "కూటమి (NDA)" : "NDA"} {nda}/{ZP_CHAIRS_2026.length}
          </span>
        </div>
      </div>

      <p className="mt-3 rounded-xl border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
        <span className="mr-1.5 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black uppercase text-slate-950">{isTe ? "అనధికారికం" : "Unofficial"}</span>
        {isTe
          ? "రాష్ట్ర ఎన్నికల సంఘం విడుదల చేసిన జాబితాపై మీడియా నివేదికల ఆధారంగా. పేర్లు ప్రచురించిన విధంగా తెలుగులో. పోలవరం, మార్కాపురం కొత్త జిల్లా పరిషత్‌లు."
          : "Based on media reports of the list released by the State Election Commission. Names are shown in Telugu as published. Polavaram and Markapuram are new Zilla Parishads."}
      </p>

      {rows.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((r) => (
            <ZpChairCard key={r.zp} row={r} />
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-muted">{isTe ? "ఈ జిల్లాకు ZP వివరాలు లేవు." : "No Zilla Parishad listed for this district."}</p>
      )}
    </section>
  );
}
