"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AtSign,
  ExternalLink,
  Heart,
  MapPin,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { usePortal } from "@/components/PortalProvider";
import { SITE_URL } from "@/lib/site";
import { formatNumber } from "@/lib/parties";

const FEATURED_AP_DISTRICTS: Array<{ slug: string; en: string; te: string }> = [
  { slug: "visakhapatnam", en: "Visakhapatnam", te: "విశాఖపట్నం" },
  { slug: "ntr", en: "NTR (Vijayawada)", te: "ఎన్టీఆర్ (విజయవాడ)" },
  { slug: "guntur", en: "Guntur", te: "గుంటూరు" },
  { slug: "tirupati", en: "Tirupati", te: "తిరుపతి" },
  { slug: "kurnool", en: "Kurnool", te: "కర్నూలు" },
  { slug: "east-godavari", en: "East Godavari", te: "తూర్పు గోదావరి" },
];

const FEATURED_TG_HUBS: Array<{ query: string; en: string; te: string }> = [
  { query: "Hyderabad", en: "Hyderabad (GHMC)", te: "హైదరాబాద్ (GHMC)" },
  { query: "Warangal", en: "Warangal", te: "వరంగల్" },
  { query: "Karimnagar", en: "Karimnagar", te: "కరీంనగర్" },
  { query: "Nizamabad", en: "Nizamabad", te: "నిజామాబాద్" },
  { query: "Khammam", en: "Khammam", te: "ఖమ్మం" },
  { query: "Nalgonda", en: "Nalgonda", te: "నల్గొండ" },
];

const OFFICIAL_LINKS = [
  {
    href: "https://sec.ap.gov.in/",
    en: "AP State Election Commission (APSEC)",
    te: "ఆంధ్రప్రదేశ్ రాష్ట్ర ఎన్నికల సంఘం (APSEC)",
  },
  {
    href: "https://tsec.gov.in/",
    en: "Telangana State Election Commission (TSEC)",
    te: "తెలంగాణ రాష్ట్ర ఎన్నికల సంఘం (TSEC)",
  },
  {
    href: "https://results.eci.gov.in/",
    en: "Election Commission of India (ECI)",
    te: "భారత ఎన్నికల సంఘం (ECI)",
  },
];

export function SiteFooter() {
  const { lang, openAI } = usePortal();
  const isTe = lang === "te";
  const [siteVisits, setSiteVisits] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/analytics")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && typeof j?.totalViews === "number" && j.totalViews > 0) {
          setSiteVisits(j.totalViews);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const shareText = isTe
    ? `మన ఎన్నికల ఫలితాలు (ఆంధ్రప్రదేశ్ & తెలంగాణ) — పంచాయతీ నుండి పార్లమెంట్ వరకు ఒకే చోట: ${SITE_URL}`
    : `ManaElectionResults.com — Andhra Pradesh & Telangana Election Results in one place: ${SITE_URL}`;

  const stats = [
    { value: "59", en: "Districts (26 AP + 33 TG)", te: "జిల్లాలు (26 ఏపీ + 33 తెలం)" },
    { value: "25,936", en: "Panchayats (AP + TG)", te: "పంచాయతీలు (ఏపీ + తెలం)" },
    { value: "294", en: "Assembly (175 AP + 119 TG)", te: "అసెంబ్లీ (175 + 119)" },
    { value: "42", en: "Lok Sabha (25 AP + 17 TG)", te: "లోక్‌సభ (25 + 17)" },
    { value: "3,146+", en: "TG Municipal & GHMC Wards", te: "తెలంగాణ మున్సిపల్ & GHMC" },
  ];

  return (
    <footer className="mt-20 border-t border-[#14213a]/10 bg-surface-strong text-[#434f68] dark:border-white/10 dark:text-[#b2bdd2]">
      {/* Top gradient brand accent bar (SAP Blue -> Joule Violet -> Magenta) */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0070f2] via-[#7a3fe0] to-[#d25bef]" />

      <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6">
        {/* Coverage Metrics Bar */}
        <div className="mb-10 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map((s) => (
            <div
              key={s.en}
              className="rounded-2xl border border-[#14213a]/10 bg-surface/90 px-4 py-3 text-center shadow-xs dark:border-white/10"
            >
              <div className="font-mono-num text-xl font-black tracking-tight text-[#121a2e] dark:text-white">
                {s.value}
              </div>
              <div className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-[#6b7489] dark:text-[#7f8ba3]">
                {isTe ? s.te : s.en}
              </div>
            </div>
          ))}
        </div>

        {/* 4-Column Main Footer Grid */}
        <div className="grid gap-10 border-b border-[#14213a]/10 pb-10 dark:border-white/10 md:grid-cols-2 lg:grid-cols-12">
          {/* Col 1: Brand & Mission + Support CTA */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0070f2] via-[#5b5ef2] to-[#9b3fe0] text-white shadow-sm ring-1 ring-white/20">
                <span className="text-sm font-black tracking-tight">ME</span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-black tracking-tight text-[#121a2e] dark:text-white">ManaElectionResults</span>
                  <span className="rounded-full bg-[#0070f2]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#0064d9] dark:bg-[#4da6ff]/15 dark:text-[#4da6ff]">
                    .com
                  </span>
                </div>
                <div className="font-telugu text-xs font-semibold text-[#6b7489] dark:text-[#7f8ba3]">
                  మన ఎన్నికల ఫలితాలు · ప్రజల తీర్పు, ప్రజల కోసం.
                </div>
              </div>
            </Link>

            <p className="mt-4 text-xs leading-relaxed text-[#434f68] dark:text-[#b2bdd2]">
              {isTe
                ? "100% స్వతంత్ర & నిష్పక్షపాత తెలుగు ఎన్నికల ఫలితాల పోర్టల్ (ఆంధ్రప్రదేశ్ & తెలంగాణ). పంచాయతీ సర్పంచ్, మున్సిపల్, GHMC, ఎంపీటీసీ/జెడ్పీటీసీ, అసెంబ్లీ & లోక్‌సభ ఫలితాలను తెలుగు మరియు ఇంగ్లీష్‌లో వేగంగా చూడండి."
                : "100% independent, non-partisan Telugu election results portal for Andhra Pradesh & Telangana — covering Gram Panchayat Sarpanch, Municipal, GHMC, MPTC/ZPTC, Assembly (294) and Lok Sabha (42) elections in Telugu and English."}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href="/support"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <Heart className="h-3.5 w-3.5 fill-white text-white" />
                <span>{isTe ? "మద్దతు ఇవ్వండి (UPI)" : "Support Portal (UPI)"}</span>
              </Link>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#14213a]/15 bg-surface px-3.5 py-2 text-xs font-bold text-[#121a2e] transition hover:border-emerald-500/60 hover:text-emerald-700 dark:border-white/15 dark:text-slate-200 dark:hover:text-white"
              >
                <Share2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{isTe ? "WhatsApp షేర్" : "Share on WhatsApp"}</span>
              </a>
            </div>
          </div>

          {/* Col 2: Portal Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#121a2e] dark:text-white">
              {isTe ? "పోర్టల్ విభాగాలు" : "Explore Portal"}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-semibold">
              <li>
                <Link href="/" className="text-[#434f68] transition hover:text-[#0070f2] dark:text-[#b2bdd2] dark:hover:text-[#4da6ff]">
                  {isTe ? "ఏపీ లైవ్ ఫలితాలు" : "Andhra Pradesh Live"}
                </Link>
              </li>
              <li>
                <Link href="/telangana" className="text-[#434f68] transition hover:text-[#0070f2] dark:text-[#b2bdd2] dark:hover:text-[#4da6ff]">
                  {isTe ? "తెలంగాణ ఫలితాలు (33 జిల్లాలు)" : "Telangana Results (33 Districts)"}
                </Link>
              </li>
              <li>
                <Link href="/districts" className="text-[#434f68] transition hover:text-[#0070f2] dark:text-[#b2bdd2] dark:hover:text-[#4da6ff]">
                  {isTe ? "ఏపీ 26 జిల్లాల డైరెక్టరీ" : "AP 26 Districts Directory"}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openAI()}
                  className="inline-flex items-center gap-1 font-bold text-[#6b3ff0] transition hover:text-[#5D36FF] dark:text-[#b48cff]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isTe ? "తీర్పు AI విశ్లేషణ" : "Ask Verdict AI"}</span>
                </button>
              </li>
              <li>
                <Link href="/about" className="text-[#434f68] transition hover:text-[#0070f2] dark:text-[#b2bdd2] dark:hover:text-[#4da6ff]">
                  {isTe ? "మా గురించి · మూలాలు & లైసెన్సులు" : "About · Sources & Licences"}
                </Link>
              </li>
              <li>
                <Link href="/support" className="font-bold text-emerald-700 transition hover:text-emerald-600 dark:text-emerald-400">
                  {isTe ? "మద్దతు · UPI QR" : "Support · UPI QR"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Quick AP & Telangana Districts (balanced both states) */}
          <div className="lg:col-span-3">
            <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#121a2e] dark:text-white">
              <MapPin className="h-3.5 w-3.5 text-[#0070f2] dark:text-[#4da6ff]" />
              <span>{isTe ? "ఏపీ & తెలంగాణ ప్రధాన జిల్లాలు" : "AP & Telangana Key Hubs"}</span>
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs font-semibold">
              <div>
                <div className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                  {isTe ? "ఆంధ్రప్రదేశ్" : "Andhra Pradesh"}
                </div>
                <ul className="space-y-1.5">
                  {FEATURED_AP_DISTRICTS.map((d) => (
                    <li key={d.slug}>
                      <Link
                        href={`/districts/${d.slug}`}
                        className="text-[#434f68] transition hover:text-[#0070f2] dark:text-[#b2bdd2] dark:hover:text-[#4da6ff]"
                      >
                        {isTe ? d.te : d.en}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
                  {isTe ? "తెలంగాణ" : "Telangana"}
                </div>
                <ul className="space-y-1.5">
                  {FEATURED_TG_HUBS.map((d) => (
                    <li key={d.query}>
                      <Link
                        href="/telangana#tg-districts"
                        className="text-[#434f68] transition hover:text-[#0070f2] dark:text-[#b2bdd2] dark:hover:text-[#4da6ff]"
                      >
                        {isTe ? d.te : d.en}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Col 4: Official Verification & Connect */}
          <div className="lg:col-span-3">
            <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#121a2e] dark:text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{isTe ? "అధికారిక వెరిఫికేషన్" : "Official Verification"}</span>
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-semibold">
              {OFFICIAL_LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#434f68] transition hover:text-[#0070f2] dark:text-[#b2bdd2] dark:hover:text-white"
                  >
                    <span>{isTe ? l.te : l.en}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-5 rounded-xl border border-[#14213a]/10 bg-surface/90 p-3 shadow-xs dark:border-white/10">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6b7489] dark:text-[#7f8ba3]">
                {isTe ? "కనెక్ట్ & ఎడిటోరియల్" : "Connect & Editorial"}
              </div>
              <div className="mt-2 flex flex-col gap-1.5 text-xs">
                <a
                  href="https://x.com/rangasayz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-[#0070f2] hover:underline dark:text-[#4da6ff]"
                >
                  <AtSign className="h-3.5 w-3.5" />
                  <span>@rangasayz on X</span>
                </a>
                <span className="text-[11px] text-[#434f68] dark:text-[#b2bdd2]">
                  Co-authored by <strong className="text-[#121a2e] dark:text-white">Sravanthi Reddy Kancharla</strong> and{" "}
                  <a
                    href="https://x.com/VManju06484910"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#0070f2] hover:underline dark:text-[#4da6ff]"
                  >
                    @VManju06484910
                  </a>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Civic Integrity Disclaimer & Copyright */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-2.5 text-[11px] leading-relaxed text-[#434f68] dark:text-[#7f8ba3] lg:max-w-3xl">
            <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#0070f2] dark:text-[#4da6ff]" />
            <p>
              {isTe
                ? "నిష్పక్షపాత ప్రకటన: ManaElectionResults.com ఏ రాజకీయ పార్టీతో లేదా రాష్ట్ర ఎన్నికల సంఘంతో అనుబంధం కలిగి లేదు. పంచాయతీ ఎన్నికలు పార్టీ గుర్తులు లేకుండా జరుగుతాయి; మీడియా నివేదికల లెక్కలు అనధికారికం — రిటర్నింగ్ అధికారి / APSEC / TSEC / ECI ప్రకటనే తుది."
                : "Civic Disclaimer: ManaElectionResults.com is an independent public-interest portal with no affiliation to any political party or election authority. Gram Panchayat polls are non-party symbol elections; media-reported counts are unofficial and the Returning Officer / APSEC / TSEC / ECI declaration is final."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3 text-[11px] font-semibold text-[#434f68] dark:text-[#b2bdd2]">
            {siteVisits !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-surface px-3 py-1 text-[11px] font-bold text-[#121a2e] shadow-xs dark:text-white">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="font-mono-num font-black">{formatNumber(siteVisits)}</span>
                <span className="font-semibold text-[#6b7489] dark:text-[#9aa6be]">
                  site visits · సందర్శనలు
                </span>
              </span>
            )}
            <Link href="/privacy" className="hover:text-[#0070f2] dark:hover:text-[#4da6ff]">
              {isTe ? "గోప్యతా విధానం" : "Privacy"}
            </Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-[#0070f2] dark:hover:text-[#4da6ff]">
              {isTe ? "నిబంధనలు" : "Terms"}
            </Link>
            <span>·</span>
            <span className="text-[#6b7489] dark:text-[#7f8ba3]">© 2026 ManaElectionResults.com · మన ఎన్నికల ఫలితాలు</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
