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
    <div className="overflow-hidden border-b border-[#14213a]/10 bg-white/95 text-[#121a2e] dark:border-white/10 dark:bg-[#0b1a33] dark:text-slate-100">
      <div className="mx-auto flex max-w-7xl items-center">
        <div className="z-10 flex shrink-0 items-center gap-1.5 bg-gradient-to-r from-[#0070f2] to-[#6b3ff0] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
          <Radio className="h-3.5 w-3.5 animate-pulse" />
          <span>{isTe ? "లైవ్ అప్‌డేట్స్" : "LIVE FEED"}</span>
        </div>
        <div className="relative flex-1 overflow-hidden py-1.5">
          <div className="animate-ticker flex items-center gap-8 text-xs font-semibold">
            {doubled.map((b, idx) => (
              <Link
                key={`${b.id}-${idx}`}
                href={b.raceSlug ? `/result/${b.raceSlug}` : "/"}
                className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[#434f68] transition hover:text-[#0070f2] dark:text-slate-200 dark:hover:text-[#4da6ff]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#0070f2] dark:bg-[#4da6ff]" />
                <span>{isTe ? b.textTe : b.textEn}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
