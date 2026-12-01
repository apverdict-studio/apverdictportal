"use client";

import { BadgeCheck, ExternalLink, Newspaper, HelpCircle } from "lucide-react";
import type { ElectionRace } from "@/types/election";

/**
 * Shows where a result came from. Official = SEC / Returning Officer / ECI (counted in tallies);
 * Media = newspaper / TV report (shown, not counted); none = no source recorded (not counted).
 */
export function SourceBadge({
  race,
  isTe,
  size = "sm",
}: {
  race: ElectionRace;
  isTe: boolean;
  size?: "sm" | "md";
}) {
  if (race.isSampleData) return null;
  const src = race.source;
  const text = size === "md" ? "text-xs" : "text-[10px]";
  const icon = size === "md" ? "h-3.5 w-3.5" : "h-3 w-3";

  if (!src) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-dashed border-slate-300 px-1.5 py-0.5 font-bold text-slate-500 dark:border-slate-600 dark:text-slate-400 ${text}`}
        title={isTe ? "ఈ ఫలితానికి మూలం నమోదు కాలేదు — మొత్తాలలో లెక్కించబడదు" : "No source recorded — not counted in totals"}
      >
        <HelpCircle className={icon} />
        {isTe ? "మూలం నమోదు కాలేదు" : "Source not recorded"}
      </span>
    );
  }

  const official = src.kind === "official";
  const cls = official
    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
    : "border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-300";
  const Icon = official ? BadgeCheck : Newspaper;
  const prefix = official ? (isTe ? "అధికారిక" : "Official") : isTe ? "అనధికారికం" : "Unofficial";
  const content = (
    <>
      <Icon className={`${icon} shrink-0`} />
      <span className="truncate">
        {prefix} · {src.label}
      </span>
      {src.url && <ExternalLink className={`${icon} shrink-0 opacity-70`} />}
    </>
  );
  const base = `inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 font-bold ${text} ${cls}`;
  const title = official
    ? isTe
      ? "అధికారికంగా ప్రకటించిన ఫలితం — మొత్తాలలో లెక్కించబడుతుంది"
      : "Officially declared — counted in totals"
    : isTe
      ? "అనధికారికం (వార్తా నివేదికలు) — SEC ధృవీకరించలేదు; అధికారిక మొత్తాలలో కలపబడదు"
      : "Unofficial (news reports) — not SEC-certified; never mixed into official totals";

  return src.url ? (
    <a href={src.url} target="_blank" rel="noopener noreferrer nofollow" className={`${base} hover:underline`} title={title}>
      {content}
    </a>
  ) : (
    <span className={base} title={title}>
      {content}
    </span>
  );
}
