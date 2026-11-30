"use client";

import { Heart } from "lucide-react";
import { usePortal } from "@/components/PortalProvider";

const SUPPORT_URL =
  process.env.NEXT_PUBLIC_SUPPORT_URL?.trim() ||
  "https://buymeacoffee.com/apverdict";

export function SupportBanner() {
  const { lang } = usePortal();
  const isTe = lang === "te";

  return (
    <div className="bg-[#0d1321] px-3 py-2 text-center text-slate-200">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-xs sm:text-sm">
        <span className="font-semibold">
          <strong className="font-extrabold text-white">
            {isTe ? "అందరికీ ఉచితం · స్వతంత్ర పోర్టల్" : "Free & Independent"}
          </strong>
          <span className="hidden text-slate-300 sm:inline">
            {" · "}
            {isTe
              ? "మీ సహకారంతో నడుస్తుంది"
              : "Powered by reader support"}
          </span>
        </span>
        <a
          href={SUPPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FFDD00] px-3.5 py-1 text-xs font-black text-slate-950 shadow-[0_2px_0_#b89b00] transition hover:-translate-y-0.5 hover:bg-[#ffe433]"
        >
          <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
          <span>{isTe ? "మద్దతు ఇవ్వండి" : "Support APVerdict"}</span>
        </a>
      </div>
    </div>
  );
}
