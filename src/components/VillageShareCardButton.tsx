"use client";

import { useState } from "react";
import { Check, Download } from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode } from "@/types/election";

interface Props {
  stateLabelEn: string;
  stateLabelTe: string;
  year: number;
  phase: 1 | 2 | 3;
  villageEn: string;
  villageTe: string;
  mandalLabel: string;
  districtLabel: string;
  winnerName: string;
  party: PartyCode | null;
  unopposed?: boolean;
  margin?: number;
  votes?: number;
  reserved?: string;
  isTe: boolean;
}

/**
 * 1-tap client-side 1080×1080 WhatsApp Status PNG Card generator for AP & TG Sarpanch villages.
 * Zero server cost, zero external dependencies.
 */
export function VillageShareCardButton({
  stateLabelEn,
  stateLabelTe,
  year,
  phase,
  villageEn,
  villageTe,
  mandalLabel,
  districtLabel,
  winnerName,
  party,
  unopposed,
  margin,
  votes,
  reserved,
  isTe,
}: Props) {
  const [done, setDone] = useState(false);

  const handleDownload = () => {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pInfo = party ? PARTIES[party] : PARTIES.OTH;

    // Deep SAP Sapphire gradient canvas
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#071226");
    bg.addColorStop(0.55, "#0e1d38");
    bg.addColorStop(1, "#162b52");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Top party accent ribbon
    ctx.fillStyle = pInfo.color;
    ctx.fillRect(0, 0, W, 16);

    // Subtle radial brand glow
    const glow = ctx.createRadialGradient(W - 140, 180, 20, W - 140, 180, 420);
    glow.addColorStop(0, "rgba(0, 112, 242, 0.22)");
    glow.addColorStop(1, "rgba(0, 112, 242, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Brand Header
    ctx.fillStyle = "#0070f2";
    ctx.beginPath();
    ctx.roundRect(64, 66, 76, 76, 18);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px system-ui, sans-serif";
    ctx.fillText("ME", 80, 116);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 34px system-ui, sans-serif";
    ctx.fillText("ManaElectionResults.com", 160, 104);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillText(
      isTe ? `మన ఎన్నికల ఫలితాలు · ${stateLabelTe} సర్పంచ్ ఫలితాలు ${year}` : `మన ఎన్నికల ఫలితాలు · ${stateLabelEn} Sarpanch ${year}`,
      160,
      138
    );

    // Phase + Status badge pill
    const badgeText = isTe
      ? `దశ ${phase} · గ్రామ పంచాయతీ ${year}${unopposed ? " · ఏకగ్రీవం" : ""}`
      : `PHASE ${phase} · GRAM PANCHAYAT ${year}${unopposed ? " · UNOPPOSED" : ""}`;
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.beginPath();
    ctx.roundRect(64, 196, 620, 48, 24);
    ctx.fill();
    ctx.fillStyle = "#4da6ff";
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillText(badgeText, 88, 228);

    // Village Name (Primary + Secondary)
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 62px system-ui, sans-serif";
    ctx.fillText(isTe ? villageTe || villageEn : villageEn || villageTe, 64, 332, W - 128);

    if (villageEn && villageTe && villageEn !== villageTe) {
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "700 32px system-ui, sans-serif";
      ctx.fillText(isTe ? villageEn : villageTe, 64, 382, W - 128);
    }

    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 26px system-ui, sans-serif";
    ctx.fillText(`${mandalLabel} · ${districtLabel}`, 64, 434, W - 128);

    // Winner Highlight Card
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.strokeStyle = pInfo.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(64, 484, W - 128, 300, 32);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pInfo.color;
    ctx.font = "900 24px system-ui, sans-serif";
    ctx.fillText(
      isTe
        ? `సర్పంచ్ విజేత · ${party ? pInfo.nameTe : "ఫలితం వెల్లడి"}`
        : `SARPANCH WINNER · ${party ? pInfo.nameEn.toUpperCase() : "DECLARED"}`,
      104,
      542,
      W - 208
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 50px system-ui, sans-serif";
    ctx.fillText(winnerName || (isTe ? "ఫలితం వేచి ఉంది" : "Result awaited"), 104, 626, W - 208);

    // Metrics line (Margin / Votes / Unopposed / Category)
    const metaBits: string[] = [];
    if (unopposed) metaBits.push(isTe ? "ఏకగ్రీవ విజయం" : "Unopposed Winner");
    if (margin && margin > 0) metaBits.push(`${isTe ? "మెజారిటీ" : "Margin"}: +${formatNumber(margin)}`);
    if (votes && votes > 0) metaBits.push(`${isTe ? "చెల్లుబాటు ఓట్లు" : "Valid Votes"}: ${formatNumber(votes)}`);
    if (reserved) metaBits.push(reserved);

    ctx.fillStyle = "#34d399";
    ctx.font = "800 28px system-ui, sans-serif";
    ctx.fillText(
      metaBits.join("   ·   ") || (isTe ? "విశ్వసనీయ మీడియా & SEC సమాచారం" : "Trusted Media & SEC Record"),
      104,
      714,
      W - 208
    );

    // Disclaimer + Footer
    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 20px system-ui, sans-serif";
    ctx.fillText(
      isTe
        ? "పంచాయతీ ఎన్నికలు పార్టీ గుర్తుల్లేకుండా జరుగుతాయి · SEC ప్రకటనే తుది."
        : "Gram Panchayat polls are non-party symbol elections · SEC declaration is final.",
      64,
      892,
      W - 128
    );

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 932);
    ctx.lineTo(W - 64, 932);
    ctx.stroke();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 24px system-ui, sans-serif";
    ctx.fillText(
      isTe ? "మీ ఊరి ఫలితం చూడండి:" : "Check your village result at:",
      64,
      996
    );
    ctx.fillStyle = "#4da6ff";
    ctx.font = "900 28px system-ui, sans-serif";
    const wm = "ManaElectionResults.com";
    ctx.fillText(wm, W - 64 - ctx.measureText(wm).width, 996);

    const safeSlug = (villageEn || villageTe || "village")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const a = document.createElement("a");
    a.download = `manaelectionresults-${safeSlug}-sarpanch-${year}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-extrabold text-accent-fg shadow-xs transition hover:brightness-110"
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
      <span>
        {done
          ? isTe
            ? "కార్డ్ సేవ్ అయింది!"
            : "Card Saved!"
          : isTe
          ? "WhatsApp కార్డ్ (PNG)"
          : "Download Card (PNG)"}
      </span>
    </button>
  );
}
