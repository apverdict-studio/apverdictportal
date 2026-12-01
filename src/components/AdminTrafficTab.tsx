"use client";

import { useEffect, useState } from "react";
import { BarChart3, Eye, MousePointerClick, RefreshCw, Database } from "lucide-react";
import { formatNumber } from "@/lib/parties";
import { usePortal } from "@/components/PortalProvider";

interface AnalyticsPayload {
  storage: "supabase" | "memory";
  setupHint: string | null;
  today: string;
  totalViews: number;
  todayViews: number;
  totalClicks: number;
  todayClicks: number;
  daily: Array<{ day: string; views: number; clicks: number }>;
  topPages: Array<{ key: string; hits: number }>;
  topClicks: Array<{ key: string; hits: number }>;
}

const CLICK_LABELS: Record<string, { en: string; te: string }> = {
  whatsapp_share: { en: "WhatsApp Share Link", te: "WhatsApp షేర్ లింక్" },
  whatsapp_card: { en: "WhatsApp Card Button", te: "WhatsApp కార్డ్ బటన్" },
  open_municipal_page: { en: "Municipal / Ward Page", te: "మున్సిపల్ / వార్డు పేజీ" },
  open_district_page: { en: "District Page", te: "జిల్లా పేజీ" },
  open_mandal_page: { en: "Mandal Page", te: "మండలం పేజీ" },
  open_result_page: { en: "Race / Mayor Detail", te: "ఫలితాల వివరాలు" },
  switch_telangana: { en: "Switch to Telangana", te: "తెలంగాణ విభాగం" },
  open_verdict_ai: { en: "Open Verdict AI", te: "తీర్పు AI చాట్" },
  open_ai_page: { en: "Full AI Page", te: "AI పూర్తి పేజీ" },
  open_support: { en: "Support (UPI) Page", te: "మద్దతు (UPI) పేజీ" },
};

export function AdminTrafficTab() {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/analytics", { cache: "no-store" });
      if (res.ok) setData((await res.json()) as AnalyticsPayload);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const maxDaily = Math.max(1, ...(data?.daily.map((d) => d.views) ?? [1]));

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-text">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>{isTe ? "లైవ్ పోర్టల్ ట్రాఫిక్ & క్లిక్స్" : "Live Portal Traffic & Clicks"}</span>
          </div>
          <h2 className="mt-0.5 text-lg font-black text-ink">
            {isTe ? "సందర్శకులు, పేజీ వీక్షణలు & క్లిక్ వివరాలు" : "Site Visits, Top Pages & User Clicks"}
          </h2>
          {data && (
            <p className="mt-0.5 text-xs text-ink-muted">
              <Database className="mr-1 inline h-3.5 w-3.5" />
              {data.storage === "supabase"
                ? isTe
                  ? "Supabase లో శాశ్వతంగా సేవ్ అవుతోంది (జీరో వ్యక్తిగత డేటా)"
                  : "Persisted in Supabase PostgreSQL (cookieless, zero PII)"
                : isTe
                  ? "తాత్కాలిక మెమరీ మోడ్ — శాశ్వత నిల్వ కోసం supabase/add-site-analytics.sql రన్ చేయండి"
                  : "Temporary memory mode — run supabase/add-site-analytics.sql in Supabase SQL Editor for permanent counts"}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-extrabold text-accent-fg hover:bg-accent-hover disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{isTe ? "రిఫ్రెష్" : "Refresh"}</span>
        </button>
      </div>

      {data?.setupHint && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-50 p-4 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          ⚠️ {data.setupHint}
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            icon: Eye,
            labelEn: "Total Site Visits",
            labelTe: "మొత్తం సందర్శనలు",
            value: data?.totalViews ?? 0,
            accent: "text-emerald-600 dark:text-emerald-400",
          },
          {
            icon: Eye,
            labelEn: `Today (${data?.today ?? "IST"})`,
            labelTe: `ఈరోజు (${data?.today ?? "IST"})`,
            value: data?.todayViews ?? 0,
            accent: "text-[#0070f2] dark:text-[#4da6ff]",
          },
          {
            icon: MousePointerClick,
            labelEn: "Total Clicks",
            labelTe: "మొత్తం క్లిక్స్",
            value: data?.totalClicks ?? 0,
            accent: "text-violet-600 dark:text-violet-400",
          },
          {
            icon: MousePointerClick,
            labelEn: "Today's Clicks",
            labelTe: "ఈరోజు క్లిక్స్",
            value: data?.todayClicks ?? 0,
            accent: "text-amber-600 dark:text-amber-400",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.labelEn} className="rounded-2xl border border-line bg-surface p-4 shadow-xs">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                <Icon className="h-3.5 w-3.5" />
                <span>{isTe ? kpi.labelTe : kpi.labelEn}</span>
              </div>
              <div className={`font-mono-num mt-2 text-2xl font-black ${kpi.accent}`}>
                {formatNumber(kpi.value)}
              </div>
            </div>
          );
        })}
      </div>

      {/* 14-Day Trend */}
      {data && data.daily.length > 0 && (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <h3 className="text-sm font-black text-ink">
            {isTe ? "రోజువారీ సందర్శనలు (గత 14 రోజులు)" : "Daily Visits Trend (Last 14 Days)"}
          </h3>
          <div className="mt-4 space-y-2">
            {data.daily.map((d) => (
              <div key={d.day} className="flex items-center gap-3 text-xs">
                <span className="font-mono-num w-24 shrink-0 font-bold text-ink-muted">{d.day}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-strong">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${Math.max(2, (d.views / maxDaily) * 100)}%` }}
                  />
                </div>
                <span className="font-mono-num w-28 shrink-0 text-right font-bold text-ink">
                  {formatNumber(d.views)} {isTe ? "వీక్షణలు" : "views"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Pages + Top Clicks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <h3 className="text-sm font-black text-ink">
            {isTe ? "అత్యధికంగా చూసిన పేజీలు" : "Top Visited Pages"}
          </h3>
          <div className="mt-3 divide-y divide-line text-xs">
            {(data?.topPages ?? []).length > 0 ? (
              data!.topPages.map((p) => (
                <div key={p.key} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate font-mono font-semibold text-ink">{p.key}</span>
                  <span className="font-mono-num shrink-0 font-black text-ink">{formatNumber(p.hits)}</span>
                </div>
              ))
            ) : (
              <p className="py-4 text-ink-muted">{isTe ? "ఇంకా డేటా నమోదు కాలేదు." : "No page views recorded yet."}</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <h3 className="text-sm font-black text-ink">
            {isTe ? "అత్యధిక క్లిక్స్ (బటన్లు & లింక్స్)" : "Top User Clicks"}
          </h3>
          <div className="mt-3 divide-y divide-line text-xs">
            {(data?.topClicks ?? []).length > 0 ? (
              data!.topClicks.map((c) => {
                const lbl = CLICK_LABELS[c.key];
                return (
                  <div key={c.key} className="flex items-center justify-between gap-2 py-2">
                    <span className="truncate font-semibold text-ink">
                      {lbl ? (isTe ? lbl.te : lbl.en) : c.key}
                    </span>
                    <span className="font-mono-num shrink-0 font-black text-ink">{formatNumber(c.hits)}</span>
                  </div>
                );
              })
            ) : (
              <p className="py-4 text-ink-muted">{isTe ? "ఇంకా క్లిక్స్ నమోదు కాలేదు." : "No clicks recorded yet."}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
