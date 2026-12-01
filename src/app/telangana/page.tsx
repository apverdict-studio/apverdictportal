import type { Metadata } from "next";
import { TelanganaHub } from "@/components/TelanganaHub";
import { getTgGhmcWards, getTgGpSummaryBundle } from "@/lib/tg-gp";

export const metadata: Metadata = {
  title: "Telangana Election Results · తెలంగాణ ఎన్నికల ఫలితాలు",
  description:
    "Complete Telangana election results — 12,727 Gram Panchayats (2025), 563 Mandals, Municipal 2026 (2,996 wards), 150 GHMC Wards, 119 Assembly seats, 17 Lok Sabha seats, and Verdict AI.",
};

export default function TelanganaPage() {
  const gpBundle = getTgGpSummaryBundle();
  const ghmcWards = getTgGhmcWards();

  return <TelanganaHub gpBundle={gpBundle} ghmcWards={ghmcWards} />;
}
