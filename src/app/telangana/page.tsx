import type { Metadata } from "next";
import Link from "next/link";
import { TelanganaHub } from "@/components/TelanganaHub";

export const metadata: Metadata = {
  title: "Telangana Election Results · తెలంగాణ ఎన్నికల ఫలితాలు",
  description:
    "Telangana election results — Gram Panchayat 2025 (12,728 GPs), Municipal 2026 (2,996 wards), ZPTC/MPTC, GHMC (150 wards), Assembly (119 seats), Lok Sabha (17 seats), and all 33 Telangana districts.",
};

export default function TelanganaPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0064d9] dark:text-[#4da6ff]">
            Telangana · తెలంగాణ రాష్ట్రం (33 Districts · 12,728 GPs · 123 ULBs · 119 MLAs · 17 MPs)
          </span>
          <h1 className="mt-1 text-3xl font-black tracking-tight text-[#121a2e] dark:text-white">
            Telangana Election Results · <span className="font-telugu">తెలంగాణ ఎన్నికల ఫలితాలు</span>
          </h1>
        </div>
        <Link
          href="/"
          className="rounded-xl border border-[#14213a]/15 bg-white px-4 py-2 text-xs font-extrabold text-[#121a2e] shadow-xs transition hover:border-[#0070f2] hover:text-[#0070f2] dark:border-white/15 dark:bg-[#0f203d] dark:text-white"
        >
          ← Switch to Andhra Pradesh (AP Live)
        </Link>
      </div>

      <TelanganaHub />
    </div>
  );
}
