"use client";

/**
 * Future-proof, zero-overhead ad & sponsor slot.
 * Renders NOTHING (0px, 0 scripts) unless you enable either:
 *   1. Google AdSense: NEXT_PUBLIC_ADSENSE_CLIENT (e.g. "ca-pub-xxxxxxxxxxxxxxxx")
 *      + slot id via NEXT_PUBLIC_ADSENSE_SLOT_MID / NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM
 *   2. Direct local brand sponsor banner:
 *      NEXT_PUBLIC_SPONSOR_IMG (https image URL) + NEXT_PUBLIC_SPONSOR_URL (https click URL)
 *      + optional NEXT_PUBLIC_SPONSOR_ALT
 */
import { useEffect, useRef } from "react";

const ADSENSE_CLIENT = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim();
const SLOT_MAP: Record<"mid" | "bottom", string> = {
  mid: (process.env.NEXT_PUBLIC_ADSENSE_SLOT_MID ?? "").trim(),
  bottom: (process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM ?? "").trim(),
};
const SPONSOR_IMG = (process.env.NEXT_PUBLIC_SPONSOR_IMG ?? "").trim();
const SPONSOR_URL = (process.env.NEXT_PUBLIC_SPONSOR_URL ?? "").trim();
const SPONSOR_ALT = (process.env.NEXT_PUBLIC_SPONSOR_ALT ?? "Sponsored Partner").trim();

const validClient = /^ca-pub-\d{10,20}$/.test(ADSENSE_CLIENT);
const validSponsor = /^https:\/\//i.test(SPONSOR_IMG) && /^https:\/\//i.test(SPONSOR_URL);

export function AdSlot({ position = "mid" }: { position?: "mid" | "bottom" }) {
  const pushed = useRef(false);
  const slotId = SLOT_MAP[position];
  const useAdsense = validClient && /^\d{6,20}$/.test(slotId);

  useEffect(() => {
    if (!useAdsense || pushed.current) return;
    pushed.current = true;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle || []).push({});
    } catch {
      /* ignore ad-blocker errors */
    }
  }, [useAdsense]);

  if (useAdsense) {
    return (
      <div className="my-6 flex min-h-[100px] flex-col items-center justify-center rounded-2xl border border-slate-200/70 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-900/40">
        <span className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          Advertisement
        </span>
        <ins
          className="adsbygoogle block w-full"
          style={{ display: "block" }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  if (validSponsor && position === "mid") {
    return (
      <div className="my-6 flex flex-col items-center">
        <span className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          Sponsored
        </span>
        <a
          href={SPONSOR_URL}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="block w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md dark:border-slate-800"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SPONSOR_IMG}
            alt={SPONSOR_ALT}
            loading="lazy"
            className="h-auto max-h-28 w-full object-contain"
          />
        </a>
      </div>
    );
  }

  return null;
}
