"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { TG_ULB_2026, TG_ULB_2026_SOURCE, type TgUlbRow } from "@/data/tg-ulb-2026.data";
import { WARD_BODY_INDEX } from "@/data/ward-bodies.index";
import { TG_DISTRICTS } from "@/data/telangana-elections";
import { formatNumber, PARTIES } from "@/lib/parties";
import { usePortal } from "@/components/PortalProvider";
import { tgBodySlug } from "@/lib/body-slug";
import type { PartyCode } from "@/types/election";

/** Column order of TgUlbRow seats (index 4..11). AIFB has no party code of its own. */
const COLS: Array<{ key: string; party: PartyCode | null; label: string }> = [
  { key: "INC", party: "INC", label: "INC" },
  { key: "BRS", party: "BRS", label: "BRS" },
  { key: "BJP", party: "BJP", label: "BJP" },
  { key: "AIMIM", party: "AIMIM", label: "AIMIM" },
  { key: "CPI", party: "CPI", label: "CPI" },
  { key: "CPM", party: "CPM", label: "CPI(M)" },
  { key: "AIFB", party: null, label: "AIFB" },
  { key: "OTH", party: "OTH", label: "Others" },
];
// TgUlbRow seat order: INC, BRS, BJP, AIMIM, AIFB, CPI, CPM, Others
const SEAT_INDEX: Record<string, number> = { INC: 4, BRS: 5, BJP: 6, AIMIM: 7, AIFB: 8, CPI: 9, CPM: 10, OTH: 11 };

const TG_WARD_PAGES: ReadonlySet<string> = new Set(WARD_BODY_INDEX.filter((b) => b.state === "TG").map((b) => b.slug));

function leader(r: TgUlbRow): { key: string; n: number; majority: boolean } | null {
  let best: { key: string; n: number } | null = null;
  let tie = false;
  for (const c of COLS) {
    const n = r[SEAT_INDEX[c.key]] as number;
    if (c.key === "OTH") continue; // "Others" is a mix of independents and small parties, not one bloc
    if (!best || n > best.n) {
      best = { key: c.key, n };
      tie = false;
    } else if (n === best.n) tie = true;
  }
  if (!best || best.n === 0 || tie) return null;
  return { ...best, majority: best.n >= Math.floor(r[3] / 2) + 1 };
}

export function TgUlbTable() {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [q, setQ] = useState("");
  const [district, setDistrict] = useState("all");
  const [kind, setKind] = useState<"all" | "C" | "M">("all");

  const districtName = (slug: string) => {
    const d = TG_DISTRICTS.find((x) => x.slug === slug);
    return d ? (isTe ? d.nameTe : d.nameEn) : slug;
  };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return TG_ULB_2026.filter(
      (r) =>
        (kind === "all" || r[0] === kind) &&
        (district === "all" || r[2] === district) &&
        (!needle || r[1].toLowerCase().includes(needle) || districtName(r[2]).toLowerCase().includes(needle))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, district, kind, isTe]);

  // How many bodies each party controls outright / leads.
  const control = useMemo(() => {
    const c: Record<string, { majority: number; largest: number }> = {};
    let hung = 0;
    for (const r of TG_ULB_2026) {
      const l = leader(r);
      if (!l) {
        hung++;
        continue;
      }
      c[l.key] ??= { majority: 0, largest: 0 };
      if (l.majority) c[l.key].majority++;
      else c[l.key].largest++;
    }
    return { byParty: Object.entries(c).sort((a, b) => b[1].majority + b[1].largest - (a[1].majority + a[1].largest)), hung };
  }, []);

  const districtsWithBodies = useMemo(
    () => TG_DISTRICTS.filter((d) => TG_ULB_2026.some((r) => r[2] === d.slug)),
    []
  );

  return (
    <section className="mt-6 rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-link">
            {isTe ? "అన్ని 123 పట్టణ స్థానిక సంస్థలు · 2026" : "All 123 urban local bodies · 2026"}
          </div>
          <h3 className="mt-0.5 text-lg font-black text-ink">
            {isTe ? "కార్పొరేషన్ & మున్సిపాలిటీ వారీగా వార్డు ఫలితాలు" : "Corporation & Municipality-wise Ward Results"}
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            <span className="mr-1.5 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-black uppercase text-slate-950">
              {isTe ? "అనధికారికం" : "Unofficial"}
            </span>
            {isTe ? "వార్తా నివేదికల ఆధారంగా · " : "Compiled from news reports · "}
            <a href={TG_ULB_2026_SOURCE.url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-link underline">
              {TG_ULB_2026_SOURCE.label}
            </a>
          </p>
        </div>
      </div>

      {/* who controls how many bodies */}
      <div className="mt-4 flex flex-wrap gap-2">
        {control.byParty.map(([key, v]) => {
          const p = PARTIES[key as PartyCode];
          return (
            <span key={key} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-muted px-3 py-1 text-xs font-bold text-ink">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p?.color ?? "#94a3b8" }} />
              {p ? (isTe ? p.shortTe : p.shortEn) : key}
              <span className="font-mono-num">{v.majority}</span>
              <span className="font-semibold text-ink-muted">{isTe ? "మెజారిటీ" : "majority"}</span>
              {v.largest > 0 && (
                <span className="font-semibold text-ink-muted">
                  + <span className="font-mono-num text-ink">{v.largest}</span> {isTe ? "అతిపెద్ద పార్టీ" : "largest"}
                </span>
              )}
            </span>
          );
        })}
        {control.hung > 0 && (
          <span className="inline-flex items-center rounded-full border border-line bg-surface-muted px-3 py-1 text-xs font-bold text-ink-muted">
            {isTe ? "సమానం" : "Tied"} · <span className="ml-1 font-mono-num text-ink">{control.hung}</span>
          </span>
        )}
      </div>

      {/* filters */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={isTe ? "మున్సిపాలిటీ / జిల్లా వెతకండి" : "Search municipality or district"}
            className="w-full rounded-xl border border-line bg-surface-muted py-2 pl-9 pr-3 text-xs font-semibold text-ink outline-none focus:border-accent"
          />
        </div>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink outline-none focus:border-accent"
        >
          <option value="all">{isTe ? "అన్ని జిల్లాలు" : "All districts"}</option>
          {districtsWithBodies.map((d) => (
            <option key={d.slug} value={d.slug}>
              {isTe ? d.nameTe : d.nameEn}
            </option>
          ))}
        </select>
        {(["all", "C", "M"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              kind === k ? "bg-accent text-accent-fg" : "border border-line bg-surface text-ink-muted hover:bg-surface-muted"
            }`}
          >
            {k === "all" ? (isTe ? "అన్నీ" : "All") : k === "C" ? (isTe ? "కార్పొరేషన్లు (7)" : "Corporations (7)") : isTe ? "మున్సిపాలిటీలు (116)" : "Municipalities (116)"}
          </button>
        ))}
        <span className="ml-auto text-xs font-semibold text-ink-muted">
          {formatNumber(rows.length)} {isTe ? "సంస్థలు" : "bodies"} · {formatNumber(rows.reduce((a, r) => a + r[3], 0))} {isTe ? "వార్డులు" : "wards"}
        </span>
      </div>

      <div className="mt-3 max-h-[560px] overflow-auto rounded-2xl border border-line">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="sticky top-0 z-10 bg-surface-muted text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            <tr>
              <th className="px-3 py-2">{isTe ? "సంస్థ" : "Body"}</th>
              <th className="px-3 py-2">{isTe ? "జిల్లా" : "District"}</th>
              <th className="px-3 py-2 text-right">{isTe ? "వార్డులు" : "Wards"}</th>
              {COLS.map((c) => (
                <th key={c.key} className="px-2 py-2 text-right" style={{ color: c.party ? PARTIES[c.party]?.color : undefined }}>
                  {c.label}
                </th>
              ))}
              <th className="px-3 py-2">{isTe ? "ఫలితం" : "Outcome"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => {
              const l = leader(r);
              const bodySlug = tgBodySlug(r[0], r[1]);
              const hasWards = TG_WARD_PAGES.has(bodySlug);
              const lp = l ? PARTIES[l.key as PartyCode] : null;
              return (
                <tr key={bodySlug} className="hover:bg-surface-muted">
                  <td className="px-3 py-2 font-bold text-ink">
                    <Link href={`/municipal/${bodySlug}`} className="hover:text-accent-text hover:underline">
                      {r[1]}
                    </Link>
                    <span className="ml-1 text-[10px] font-semibold text-ink-muted">{r[0] === "C" ? (isTe ? "కార్పొ." : "Corp.") : isTe ? "మున్సి." : "Mun."}</span>
                    {hasWards && (
                      <Link
                        href={`/municipal/${bodySlug}`}
                        className="ml-2 inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold text-accent-text hover:bg-accent hover:text-accent-fg"
                      >
                        {isTe ? "వార్డుల వారీ →" : "Ward-wise →"}
                      </Link>
                    )}
                  </td>
                  <td className="px-3 py-2 text-ink-muted">{districtName(r[2])}</td>
                  <td className="font-mono-num px-3 py-2 text-right font-semibold text-ink">{r[3]}</td>
                  {COLS.map((c) => {
                    const n = r[SEAT_INDEX[c.key]] as number;
                    return (
                      <td key={c.key} className={`font-mono-num px-2 py-2 text-right ${l?.key === c.key ? "font-black text-ink" : n ? "text-ink-muted" : "text-ink-muted/40"}`}>
                        {n}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2">
                    {l ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-ink">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: lp?.color ?? "#94a3b8" }} />
                        {lp ? (isTe ? lp.shortTe : lp.shortEn) : l.key}{" "}
                        <span className="font-semibold text-ink-muted">{l.majority ? (isTe ? "మెజారిటీ" : "majority") : isTe ? "అతిపెద్ద పార్టీ" : "largest"}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-ink-muted">{isTe ? "సమానం" : "Tied"}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
