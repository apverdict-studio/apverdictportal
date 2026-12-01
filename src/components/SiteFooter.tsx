"use client";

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

const FEATURED_DISTRICTS: Array<{ slug: string; en: string; te: string }> = [
  { slug: "visakhapatnam", en: "Visakhapatnam", te: "విశాఖపట్నం" },
  { slug: "ntr", en: "NTR (Vijayawada)", te: "ఎన్టీఆర్ (విజయవాడ)" },
  { slug: "guntur", en: "Guntur", te: "గుంటూరు" },
  { slug: "tirupati", en: "Tirupati", te: "తిరుపతి" },
  { slug: "kurnool", en: "Kurnool", te: "కర్నూలు" },
  { slug: "east-godavari", en: "East Godavari", te: "తూర్పు గోదావరి" },
  { slug: "kakinada", en: "Kakinada", te: "కాకినాడ" },
  { slug: "ysr-kadapa", en: "YSR Kadapa", te: "వైఎస్ఆర్ కడప" },
  { slug: "prakasam", en: "Prakasam", te: "ప్రకాశం" },
  { slug: "srikakulam", en: "Srikakulam", te: "శ్రీకాకుళం" },
  { slug: "west-godavari", en: "West Godavari", te: "పశ్చిమ గోదావరి" },
  { slug: "ananthapuramu", en: "Ananthapuramu", te: "అనంతపురం" },
];

const OFFICIAL_LINKS = [
  {
    href: "https://sec.ap.gov.in/",
    en: "AP State Election Commission (APSEC)",
    te: "ఆంధ్రప్రదేశ్ రాష్ట్ర ఎన్నికల సంఘం (APSEC)",
  },
  {
    href: "https://sec-ems.ap.gov.in/",
    en: "APSEC Election Management Portal",
    te: "APSEC ఎలక్షన్ మేనేజ్‌మెంట్ పోర్టల్",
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

  const shareText = isTe
    ? "ఆంధ్రప్రదేశ్ ఎన్నికల ఫలితాలు — పంచాయతీ నుండి పార్లమెంట్ వరకు ఒకే చోట, తెలుగులో: https://apverdictportal.vercel.app"
    : "Andhra Pradesh Election Results — Panchayat to Parliament in one place: https://apverdictportal.vercel.app";

  const stats = [
    { value: "26", en: "Districts", te: "జిల్లాలు" },
    { value: "656", en: "Mandals", te: "మండలాలు" },
    { value: "13,208", en: "Panchayats", te: "పంచాయతీలు" },
    { value: "175", en: "Assembly", te: "అసెంబ్లీ" },
    { value: "25", en: "Lok Sabha", te: "లోక్‌సభ" },
  ];

  return (
    <footer className="mt-20 bg-[#0b1120] text-slate-300">
      {/* Top gradient civic accent bar (100% non-partisan Teal -> Emerald -> SAP Joule Violet) */}
      <div className="h-1 w-full bg-gradient-to-r from-teal-500 via-emerald-500 to-[#5D36FF]" />

      <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6">
        {/* Coverage Metrics Bar */}
        <div className="mb-10 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map((s) => (
            <div
              key={s.en}
              className="rounded-2xl border border-slate-800/90 bg-slate-900/70 px-4 py-3 text-center"
            >
              <div className="font-mono-num text-xl font-black tracking-tight text-white">
                {s.value}
              </div>
              <div className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {isTe ? s.te : s.en}
              </div>
            </div>
          ))}
        </div>

        {/* 4-Column Main Footer Grid */}
        <div className="grid gap-10 border-b border-slate-800/90 pb-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Col 1: Brand & Mission + Support CTA */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 via-teal-800 to-slate-900 text-white shadow-sm ring-1 ring-white/15">
                <span className="text-sm font-black tracking-tight">AP</span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-black tracking-tight text-white">APVerdict</span>
                  <span className="rounded-full bg-teal-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-teal-300">
                    .com
                  </span>
                </div>
                <div className="font-telugu text-xs font-semibold text-slate-400">
                  ప్రజాతీర్పు · {isTe ? "పంచాయతీ నుండి పార్లమెంట్ వరకు" : "Panchayat to Parliament"}
                </div>
              </div>
            </Link>

            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              {isTe
                ? "100% స్వతంత్ర & నిష్పక్షపాత ఆంధ్రప్రదేశ్ ఎన్నికల ఫలితాల పోర్టల్. గ్రామ పంచాయతీ సర్పంచ్, మున్సిపల్, ఎంపీటీసీ/జెడ్పీటీసీ, అసెంబ్లీ & లోక్‌సభ ఫలితాలను తెలుగు మరియు ఇంగ్లీష్‌లో వేగంగా చూడండి."
                : "100% independent, non-partisan Andhra Pradesh election results portal — covering Gram Panchayat Sarpanch, Municipal, MPTC/ZPTC, Assembly (175) and Lok Sabha (25) elections in Telugu and English."}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href="/support"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <Heart className="h-3.5 w-3.5 fill-white text-white" />
                <span>{isTe ? "మద్దతు ఇవ్వండి (UPI)" : "Support APVerdict (UPI)"}</span>
              </Link>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-500/60 hover:text-white"
              >
                <Share2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>{isTe ? "WhatsApp షేర్" : "Share on WhatsApp"}</span>
              </a>
            </div>
          </div>

          {/* Col 2: Portal Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              {isTe ? "పోర్టల్ విభాగాలు" : "Explore Portal"}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-semibold">
              <li>
                <Link href="/" className="text-slate-400 transition hover:text-[#F5C400]">
                  {isTe ? "లైవ్ ఫలితాలు & స్కోర్‌బోర్డ్" : "Live Results & Scoreboard"}
                </Link>
              </li>
              <li>
                <Link href="/districts" className="text-slate-400 transition hover:text-[#F5C400]">
                  {isTe ? "అన్ని 26 జిల్లాల డైరెక్టరీ" : "All 26 Districts Directory"}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openAI()}
                  className="inline-flex items-center gap-1 text-amber-400 transition hover:text-amber-300"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isTe ? "తీర్పు AI విశ్లేషణ" : "Ask Verdict AI"}</span>
                </button>
              </li>
              <li>
                <Link href="/about" className="text-slate-400 transition hover:text-[#F5C400]">
                  {isTe ? "మా గురించి · మూలాలు & లైసెన్సులు" : "About · Sources & Licences"}
                </Link>
              </li>
              <li>
                <Link href="/support" className="text-emerald-400 transition hover:text-emerald-300">
                  {isTe ? "మద్దతు · UPI QR" : "Support · UPI QR"}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Quick District Links (great UX + SEO) */}
          <div className="lg:col-span-3">
            <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white">
              <MapPin className="h-3.5 w-3.5 text-[#F5C400]" />
              <span>{isTe ? "ప్రధాన జిల్లాలు" : "Key AP Districts"}</span>
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs font-semibold">
              {FEATURED_DISTRICTS.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/districts/${d.slug}`}
                    className="text-slate-400 transition hover:text-[#F5C400]"
                  >
                    {isTe ? d.te : d.en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Official Verification & Connect */}
          <div className="lg:col-span-3">
            <h3 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>{isTe ? "అధికారిక వెరిఫికేషన్" : "Official Verification"}</span>
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs font-semibold">
              {OFFICIAL_LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-400 transition hover:text-white"
                  >
                    <span>{isTe ? l.te : l.en}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {isTe ? "కనెక్ట్ & ఎడిటోరియల్" : "Connect & Editorial"}
              </div>
              <div className="mt-2 flex flex-col gap-1.5 text-xs">
                <a
                  href="https://x.com/rangasayz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-sky-400 hover:text-sky-300"
                >
                  <AtSign className="h-3.5 w-3.5" />
                  <span>@rangasayz on X</span>
                </a>
                <span className="text-[11px] text-slate-400">
                  Co-authored by <strong className="text-slate-200">Sravanth Reddy Kancharla</strong>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Civic Integrity Disclaimer & Copyright */}
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-2.5 text-[11px] leading-relaxed text-slate-400 lg:max-w-3xl">
            <Scale className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <p>
              {isTe
                ? "నిష్పక్షపాత ప్రకటన: APVerdict ఏ రాజకీయ పార్టీతో లేదా రాష్ట్ర ఎన్నికల సంఘంతో అనుబంధం కలిగి లేదు. పంచాయతీ ఎన్నికలు పార్టీ గుర్తులు లేకుండా జరుగుతాయి; మీడియా నివేదికల లెక్కలు అనధికారికం — రిటర్నింగ్ అధికారి / APSEC / ECI ప్రకటనే తుది."
                : "Civic Disclaimer: APVerdict is an independent public-interest portal with no affiliation to any political party or election authority. Gram Panchayat polls are non-party symbol elections; media-reported counts are unofficial and the Returning Officer / APSEC / ECI declaration is final."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-400">
            <Link href="/privacy" className="hover:text-[#F5C400]">
              {isTe ? "గోప్యతా విధానం" : "Privacy"}
            </Link>
            <span>·</span>
            <Link href="/terms" className="hover:text-[#F5C400]">
              {isTe ? "నిబంధనలు" : "Terms"}
            </Link>
            <span>·</span>
            <span className="text-slate-500">© 2026 APVerdict · ప్రజాతీర్పు</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
