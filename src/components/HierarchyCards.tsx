import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { ElectionRace, PartyCode } from "@/types/election";
import type { ConstituencyRef, MandalResult } from "@/lib/hierarchy";

export function PartyPill({ party, children }: { party: PartyCode; children?: React.ReactNode }) {
  const p = PARTIES[party] ?? PARTIES.OTH;
  return (
    <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-black" style={{ backgroundColor: p.badgeBg, color: p.badgeText }}>
      {children ?? p.shortEn}
    </span>
  );
}

export function Breadcrumb({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
          {it.href ? (
            <Link href={it.href} className="hover:text-amber-600 dark:hover:text-amber-400">
              {it.label}
            </Link>
          ) : (
            <span className="text-slate-800 dark:text-slate-200">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/** One Assembly constituency with its latest (2024) result. */
export function ConstituencyCard({ c, latest }: { c: ConstituencyRef; latest?: ElectionRace }) {
  const [w, r] = latest?.candidates ?? [];
  return (
    <Link
      href={`/constituency/${c.slug}`}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-slate-800 dark:bg-[#0e1525]"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">AC #{c.no}</div>
          <div className="font-extrabold text-slate-900 group-hover:text-amber-600 dark:text-white">{c.nameEn}</div>
          <div className="text-xs font-semibold text-slate-500">{c.nameTe}</div>
        </div>
        {w && <PartyPill party={w.party} />}
      </div>
      {w && (
        <div className="mt-3 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-bold">2024:</span> {w.nameEn}
          {r && <span className="text-slate-400"> · +{formatNumber(w.votes - r.votes)}</span>}
        </div>
      )}
      <div className="mt-2 text-[11px] font-bold text-amber-700 dark:text-amber-300">Mandals & results →</div>
    </Link>
  );
}

/** One mandal with its 2026 ZPTC winner and MPTC seats (unofficial). */
export function MandalCard({ m }: { m: MandalResult }) {
  const zParty = m.zptc?.won ? (Object.keys(m.zptc.won)[0] as PartyCode) : null;
  const mptc = (m.mptc?.won ? (Object.entries(m.mptc.won) as Array<[PartyCode, number]>) : []).sort((a, b) => b[1] - a[1]);
  const mTotal = mptc.reduce((a, [, n]) => a + n, 0);
  return (
    <Link
      href={`/mandal/${m.id}`}
      className="group rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-amber-400 hover:shadow-md dark:border-slate-800 dark:bg-[#0e1525]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="font-extrabold text-slate-900 group-hover:text-amber-600 dark:text-white">{m.nameEn}</div>
        {zParty && <PartyPill party={zParty}>ZPTC · {PARTIES[zParty]?.shortEn}</PartyPill>}
      </div>
      {m.zptc?.winnerName && <div className="mt-0.5 text-[11px] text-slate-500">ZPTC: {m.zptc.winnerName}</div>}
      {mTotal > 0 && (
        <>
          <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {mptc.map(([p, n]) => (
              <div key={p} style={{ width: `${(n / mTotal) * 100}%`, backgroundColor: PARTIES[p]?.color }} />
            ))}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-slate-500">
            MPTC: {mptc.map(([p, n]) => `${PARTIES[p]?.shortEn ?? p} ${n}`).join(" · ")}
          </div>
        </>
      )}
    </Link>
  );
}

export function UnofficialNote({ text }: { text: string }) {
  return (
    <p className="rounded-xl border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
      <span className="mr-1.5 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black uppercase text-slate-950">Unofficial</span>
      {text}
    </p>
  );
}
