"use client";

import Link from "next/link";
import { Radio } from "lucide-react";
import { usePortal } from "@/components/PortalProvider";

interface Bulletin {
  id: string;
  textEn: string;
  textTe: string;
  raceSlug?: string;
}

export function BreakingTicker({ bulletins }: { bulletins: Bulletin[] }) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const doubled = [...bulletins, ...bulletins];

  return (
    <div className="overflow-hidden border-b border-slate-200/80 bg-[#0b1a33] text-slate-100 dark:border-white/10">
      <div className="mx-auto flex max-w-7xl items-center">
        <div className="z-10 flex shrink-0 items-center gap-1.5 bg-gradient-to-r from-[#0070f2] to-[#6b3ff0] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
          <Radio className="h-3.5 w-3.5 animate-pulse" />
          <span>{isTe ? "లైవ్ అప్‌డేట్స్" : "LIVE FEED"}</span>
        </div>
        <div className="relative flex-1 overflow-hidden py-1.5">
          <div className="animate-ticker flex items-center gap-8 text-xs font-medium">
            {doubled.map((b, idx) => (
              <Link
                key={`${b.id}-${idx}`}
                href={b.raceSlug ? `/result/${b.raceSlug}` : "/"}
                className="flex shrink-0 items-center gap-2 whitespace-nowrap text-slate-200 transition hover:text-[#4da6ff]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#4da6ff]" />
                <span>{isTe ? b.textTe : b.textEn}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
