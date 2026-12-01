import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Newspaper, RefreshCw, ShieldCheck } from "lucide-react";
import credits from "@/data/party-image-credits.json";

export const metadata: Metadata = {
  title: "About TeluguElectionResults.com · మా గురించి",
  description:
    "TeluguElectionResults.com is an independent, non-partisan Andhra Pradesh & Telangana election results portal — 2026 AP local body results, Telangana Assembly/Lok Sabha/GHMC, and 2014–2024 ECI results, with every figure labelled by source.",
};

const X_URL = "https://x.com/rangasayz";

const SOURCES: Array<{ name: string; nameTe: string; url: string; what: string; kind: "official" | "unofficial" }> = [
  {
    name: "Election Commission of India — Statistical Reports",
    nameTe: "భారత ఎన్నికల సంఘం — గణాంక నివేదికలు",
    url: "https://www.eci.gov.in/statistical-reports",
    what: "AP (175 Assembly, 25 Lok Sabha) & Telangana (119 Assembly, 17 Lok Sabha) certified results (2014–2024)",
    kind: "official",
  },
  {
    name: "State Election Commission, Andhra Pradesh (APSEC)",
    nameTe: "రాష్ట్ర ఎన్నికల సంఘం, ఆంధ్రప్రదేశ్",
    url: "https://sec.ap.gov.in/",
    what: "Official AP local body results, schedules and notifications (the final word on any AP local result)",
    kind: "official",
  },
  {
    name: "Telangana State Election Commission (TSEC)",
    nameTe: "తెలంగాణ రాష్ట్ర ఎన్నికల సంఘం",
    url: "https://tsec.gov.in/",
    what: "Official Telangana local body & GHMC results, schedules and notifications",
    kind: "official",
  },
  {
    name: "Wikipedia (ECI figures, CC BY-SA 4.0)",
    nameTe: "వికీపీడియా",
    url: "https://en.wikipedia.org/wiki/Elections_in_Andhra_Pradesh",
    what: "2014–2024 Assembly & Lok Sabha constituency tables, mandals in each constituency, urban body compilations",
    kind: "official",
  },
  {
    name: "Telugu & national news media",
    nameTe: "తెలుగు & జాతీయ వార్తా మాధ్యమాలు",
    url: "https://www.etvbharat.com/",
    what: "2026 ZPTC / MPTC results by mandal (ETV Bharat), party-backed sarpanch tallies and early municipal counts (Eenadu, The Hindu, NationPress, ap7am and others)",
    kind: "unofficial",
  },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-wider text-[#0070f2] dark:text-[#4da6ff]">About · మా గురించి</span>
      <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
        TeluguElectionResults.com · <span className="text-[#0070f2] dark:text-[#4da6ff]">ప్రజాతీర్పు</span>
      </h1>

      <section className="mt-5 space-y-3 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
        <p>
          TeluguElectionResults.com is an independent results portal for both Telugu states — Andhra Pradesh and Telangana.
          It puts the 2026 AP local body elections — sarpanch, MPTC, ZPTC, municipal wards, mayors and chairpersons —
          alongside AP &amp; Telangana Assembly, Lok Sabha, and GHMC results from 2014 to 2024, letting you go from a
          district to its constituencies, mandals, and villages in a few taps.
        </p>
        <p>
          We are not part of APSEC, TSEC, the Election Commission of India, or any political party,
          and we do not take sides. Every number on the site says where it came from.
        </p>
        <p lang="te" className="rounded-xl bg-slate-50 px-4 py-3 text-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
          ఆంధ్రప్రదేశ్ &amp; తెలంగాణ ఎన్నికల ఫలితాలను — 2026 స్థానిక సంస్థల నుండి 2014–2024 అసెంబ్లీ, లోక్‌సభ, GHMC వరకు — ఒకే చోట,
          తెలుగులో, సులభంగా చూపించే స్వతంత్ర వేదిక TeluguElectionResults.com. మాకు రాష్ట్ర ఎన్నికల సంఘాలతో గానీ, భారత ఎన్నికల సంఘంతో
          గానీ, ఏ రాజకీయ పార్టీతో గానీ సంబంధం లేదు. ప్రతి సంఖ్యకు దాని మూలాన్ని స్పష్టంగా చూపిస్తాము.
        </p>
      </section>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/60 p-4 dark:bg-emerald-950/20">
          <div className="flex items-center gap-2 font-black text-emerald-800 dark:text-emerald-300">
            <BadgeCheck className="h-5 w-5" /> Official · అధికారికం
          </div>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            Figures published by the Election Commission of India or declared by the State Election Commission. Only
            these are counted in the official totals.
          </p>
        </div>
        <div className="rounded-2xl border border-amber-500/40 bg-amber-50/60 p-4 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 font-black text-amber-800 dark:text-amber-300">
            <Newspaper className="h-5 w-5" /> Unofficial · అనధికారికం
          </div>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            Results compiled from news reports while official figures are pending. Always labelled, linked to the
            source, and never mixed into official totals.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
            <RefreshCw className="h-5 w-5 text-[#0070f2] dark:text-[#4da6ff]" /> How fresh is it?
          </div>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            Sources are re-checked once a day, and every 5 minutes on counting days. Open pages update themselves.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
            <ShieldCheck className="h-5 w-5 text-[#0070f2] dark:text-[#4da6ff]" /> Sarpanch polls
          </div>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
            Gram panchayat elections have no party symbols. Party figures for sarpanches are party-backed winners as
            reported by the media.
          </p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">Where the data comes from · సమాచార మూలాలు</h2>
        <ul className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0f203d]">
          {SOURCES.map((s) => (
            <li key={s.name} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
              <div>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-bold text-slate-900 underline-offset-2 hover:underline dark:text-white">
                  {s.name}
                </a>
                <span className="ml-1.5 text-xs text-slate-500">{s.nameTe}</span>
                <div className="text-xs text-slate-500 dark:text-slate-400">{s.what}</div>
              </div>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                  s.kind === "official" ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" : "bg-amber-500 text-slate-950"
                }`}
              >
                {s.kind === "official" ? "Official" : "Unofficial"}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
          For the final, legally valid result, always check the{" "}
          <a href="https://sec.ap.gov.in/" target="_blank" rel="noopener noreferrer" className="underline">
            State Election Commission
          </a>{" "}
          (local bodies) or the{" "}
          <a href="https://www.eci.gov.in/" target="_blank" rel="noopener noreferrer" className="underline">
            Election Commission of India
          </a>{" "}
          (Assembly, Lok Sabha). · అధికారిక ఫలితం కోసం ఎల్లప్పుడూ ఎన్నికల సంఘం వెబ్‌సైట్‌నే చూడండి.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">Spotted a mistake? · పొరపాటు కనిపించిందా?</h2>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          Send the correct figure and a link to its source on X —{" "}
          <a href={X_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-amber-700 underline dark:text-amber-300">
            @rangasayz
          </a>
          . Corrections backed by an official source are applied first.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-black text-slate-900 dark:text-white">Credits · క్రెడిట్స్</h2>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
          Built and maintained by <strong>Chinthamreddy Rangareddy</strong> ·{" "}
          <a href={X_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-amber-700 underline dark:text-amber-300">
            @rangasayz on X
          </a>
        </p>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
          Co-authored by <strong>Sravanthi Reddy Kancharla</strong>
        </p>

        <h3 className="mt-6 text-sm font-black uppercase tracking-wider text-slate-500">Party flags &amp; election symbols</h3>
        <p className="mt-1 text-xs text-slate-500">
          Party names, flags and election symbols are the trademarks of their respective parties and are shown only to
          identify them. Images are from Wikimedia Commons under the licences below.
        </p>
        <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
          {credits.map((c) => (
            <li key={c.key} className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/parties/${c.key}.png`} alt="" className="h-4 w-6 rounded-sm bg-white object-contain ring-1 ring-black/10" />
              <a href={c.page} target="_blank" rel="noopener noreferrer" className="underline">
                {c.file}
              </a>
              <span>· {c.author || "Wikimedia Commons"} ·</span>
              {c.licenseUrl ? (
                <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">
                  {c.license}
                </a>
              ) : (
                <span>{c.license}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">
          Constituency and mandal data derived from Wikipedia is used under{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="underline">
            CC BY-SA 4.0
          </a>
          .
        </p>
      </section>

      <div className="mt-10">
        <Link href="/" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white dark:bg-amber-500 dark:text-slate-950">
          ← Back to results · ఫలితాలకు తిరిగి
        </Link>
      </div>
    </div>
  );
}
