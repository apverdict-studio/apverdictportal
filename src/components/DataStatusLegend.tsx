"use client";

import { usePortal } from "@/components/PortalProvider";

/**
 * Compact 5-state election data accuracy & transparency strip:
 * clearly distinguishes Live Leads, Declared (Unofficial), Officially Certified (ECI/SEC),
 * Historical Certified, and Unavailable / Not Yet Published tiers.
 */
export function DataStatusLegend({ state = "AP" }: { state?: "AP" | "TG" }) {
  const { lang } = usePortal();
  const isTe = lang === "te";

  const items = [
    {
      dot: "bg-rose-500",
      te: "లైవ్ లెక్కింపు / ఆధిక్యం",
      en: "Live Counting / Leads",
    },
    {
      dot: "bg-amber-500",
      te: "ప్రకటించబడింది (మీడియా · అనధికారికం)",
      en: "Declared (Media · Unofficial)",
    },
    {
      dot: "bg-emerald-500",
      te: "అధికారిక ధృవీకరణ (ECI / SEC)",
      en: "Officially Certified (ECI / SEC)",
    },
    {
      dot: "bg-indigo-500",
      te: "గత ఎన్నికల రికార్డు (2014–2024)",
      en: "Historical Certified (2014–2024)",
    },
    {
      dot: "bg-slate-400",
      te: "ఇంకా విడుదల కాలేదు / అందుబాటులో లేదు",
      en: "Not Yet Published / Awaited",
    },
  ];

  const pendingNote =
    state === "AP"
      ? isTe
        ? "గమనిక: అసెంబ్లీ (175) & లోక్‌సభ (25) ఫలితాలు ECI అధికారిక ధృవీకరణ. 2026 సర్పంచ్ (13,208), మున్సిపల్ (123 సంస్థలు), ZPTC/MPTC & ZP ఛైర్‌పర్సన్ ఫలితాలు విశ్వసనీయ మీడియా నివేదికల ఆధారితం (అనధికారికం). గ్రామ పంచాయతీ వార్డు సభ్యులు, మండల పరిషత్ (MPP) & ఉపఎన్నికల వివరాలు APSEC విడుదల చేసిన వెంటనే జోడించబడతాయి."
        : "Note: Assembly (175) & Lok Sabha (25) results are ECI-certified. 2026 Sarpanch (13,208 GPs), Municipal (123 ULBs), ZPTC/MPTC & ZP Chairpersons are media-compiled (Unofficial). GP Ward Members, Mandal Parishad Presidents (MPP) & By-election records will appear once published by APSEC/ECI."
      : isTe
        ? "గమనిక: తెలంగాణ అసెంబ్లీ (119) & లోక్‌సభ (17) ఫలితాలు ECI అధికారిక ధృవీకరణ. 2025–26 సర్పంచ్ (12,727 GPs), 123 మున్సిపాలిటీలు/కార్పొరేషన్లు & 2020 GHMC (150 వార్డులు) ఫలితాలు విశ్వసనీయ మీడియా & TSEC నివేదికల ఆధారితం. కొత్త MPTC/ZPTC & ఉపఎన్నికలు TSEC/ECI ప్రకటించిన వెంటనే నవీకరించబడతాయి."
        : "Note: Telangana Assembly (119) & Lok Sabha (17) are ECI-certified. 2025–26 Sarpanch (12,727 GPs), 123 ULBs & 2020 GHMC (150 wards) are compiled from trusted media & TSEC records. Upcoming MPTC/ZPTC & by-election results will be added only when officially published.";

  return (
    <section className="mt-8 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-bold text-ink">
        <span className="text-[10px] font-black uppercase tracking-wider text-ink-muted">
          {isTe ? "డేటా స్థితి సూచిక:" : "Data Status Legend:"}
        </span>
        {items.map((item) => (
          <span key={item.en} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${item.dot}`} />
            <span>{isTe ? item.te : item.en}</span>
          </span>
        ))}
      </div>
      <p className="mt-2.5 text-[11px] leading-relaxed text-ink-muted">{pendingNote}</p>
    </section>
  );
}
