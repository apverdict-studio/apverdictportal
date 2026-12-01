"use client";

import { useEffect, useRef, useState } from "react";
import { X, Download, Share2, Check, Copy } from "lucide-react";
import { ELECTION_TYPE_LABELS, formatNumber, PARTIES } from "@/lib/parties";
import type { ElectionRace } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";

interface Props {
  race: ElectionRace;
  onClose: () => void;
}

export function ShareCardModal({ race, onClose }: Props) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

  const sorted = [...race.candidates].sort((a, b) => b.votes - a.votes);
  const leader = sorted[0];
  const runnerUp = sorted[1];
  const margin = leader && runnerUp ? leader.votes - runnerUp.votes : leader?.votes ?? 0;
  const leaderParty = leader ? PARTIES[leader.party] : PARTIES.OTH;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/result/${race.slug}`
      : `https://teluguelectionresults.com/result/${race.slug}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Background dark gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#070b14");
    bg.addColorStop(0.55, "#0f172a");
    bg.addColorStop(1, "#1e293b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle accent glow top-right
    const glow = ctx.createRadialGradient(W - 140, 140, 20, W - 140, 140, 420);
    glow.addColorStop(0, "rgba(245, 158, 11, 0.24)");
    glow.addColorStop(1, "rgba(245, 158, 11, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Header badge
    ctx.fillStyle = "#0070f2";
    ctx.beginPath();
    ctx.roundRect(64, 60, 74, 74, 18);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px system-ui, sans-serif";
    ctx.fillText("TE", 78, 109);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 34px system-ui, sans-serif";
    ctx.fillText("TeluguElectionResults.com", 156, 98);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillText("ప్రజాతీర్పు · AP & Telangana Election Portal", 156, 130);

    // Category pill
    const typeText = `${ELECTION_TYPE_LABELS[race.type].en.toUpperCase()} · ${race.year}`;
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.beginPath();
    ctx.roundRect(64, 178, 420, 44, 22);
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.fillText(typeText, 86, 207);

    // Race title
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 54px system-ui, sans-serif";
    ctx.fillText(isTe ? race.titleTe : race.titleEn, 64, 294, W - 128);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 26px system-ui, sans-serif";
    ctx.fillText(isTe ? race.subtitleTe : race.subtitleEn, 64, 340, W - 128);

    // Winner box
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.strokeStyle = leaderParty.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(64, 386, W - 128, 224, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = leaderParty.color;
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillText(
      `${race.status === "declared" ? "DECLARED WINNER" : "LEADING"} · ${leaderParty.shortEn}`,
      100,
      436
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px system-ui, sans-serif";
    ctx.fillText(
      (isTe ? leader?.nameTe : leader?.nameEn) ?? "—",
      100,
      498,
      W - 220
    );

    ctx.fillStyle = "#34d399";
    ctx.font = "900 40px ui-monospace, monospace";
    ctx.fillText(`+${formatNumber(margin)} MARGIN`, 100, 566);

    // Candidate vote bars
    let y = 668;
    sorted.slice(0, 3).forEach((cand) => {
      const p = PARTIES[cand.party];
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "700 25px system-ui, sans-serif";
      ctx.fillText(
        `${isTe ? cand.nameTe : cand.nameEn} (${p.shortEn})`,
        64,
        y,
        580
      );

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 24px ui-monospace, monospace";
      const rightText = `${formatNumber(cand.votes)} (${cand.voteShare}%)`;
      const tw = ctx.measureText(rightText).width;
      ctx.fillText(rightText, W - 64 - tw, y);

      // Bar track
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.beginPath();
      ctx.roundRect(64, y + 16, W - 128, 18, 9);
      ctx.fill();

      // Bar fill
      const fillW = Math.max(24, ((W - 128) * Math.min(cand.voteShare, 100)) / 100);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.roundRect(64, y + 16, fillW, 18, 9);
      ctx.fill();

      y += 88;
    });

    // Footer bar
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 964);
    ctx.lineTo(W - 64, 964);
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText(
      [race.turnout > 0 ? `Turnout: ${race.turnout}%` : "", race.votesPolled > 0 ? `Votes Polled: ${formatNumber(race.votesPolled)}` : ""].filter(Boolean).join("  ·  ") || "Official ECI result",
      64,
      1018
    );

    ctx.fillStyle = "#4da6ff";
    ctx.font = "800 22px system-ui, sans-serif";
    const wm = "TeluguElectionResults.com";
    ctx.fillText(wm, W - 64 - ctx.measureText(wm).width, 1018);

    if (race.isSampleData) {
      // Unmissable diagonal watermark so a demo card can never pass as a real result.
      ctx.save();
      ctx.translate(W / 2, 540);
      ctx.rotate(-Math.PI / 6);
      ctx.fillStyle = "rgba(225, 29, 72, 0.82)";
      ctx.font = "900 96px system-ui, sans-serif";
      const t = "SAMPLE · NOT REAL";
      ctx.fillText(t, -ctx.measureText(t).width / 2, 32);
      ctx.restore();
    }
  }, [race, isTe, leader, leaderParty, margin, sorted]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `teluguelectionresults-${race.slug}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleWhatsApp = () => {
    const headline = isTe
      ? `🗳️ ${race.titleTe} ఫలితం (${race.year}): ${leader?.nameTe} (${PARTIES[leader?.party ?? "OTH"].shortTe}) +${formatNumber(margin)} ఓట్ల మెజారిటీ! పూర్తి వివరాలు TeluguElectionResults.com లో చూడండి:`
      : `🗳️ ${race.titleEn} (${race.year}): ${leader?.nameEn} (${leaderParty.shortEn}) by +${formatNumber(margin)} votes! Full details on TeluguElectionResults.com:`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${headline} ${shareUrl}`)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0e1525]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {isTe ? "WhatsApp & Instagram రిజల్ట్ కార్డ్" : "Shareable Result Card"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isTe ? "1080×1080 HD చిత్రం డౌన్‌లోడ్ చేయండి" : "1080×1080 HD PNG ready for WhatsApp & Reels"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="bg-slate-100 p-4 dark:bg-slate-950/60">
          <canvas
            ref={canvasRef}
            className="mx-auto aspect-square w-full max-w-[360px] rounded-xl shadow-lg"
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5 p-4">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
          >
            <Download className="h-4 w-4" />
            <span>{isTe ? "డౌన్‌లోడ్" : "Save PNG"}</span>
          </button>
          <button
            type="button"
            onClick={handleWhatsApp}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500"
          >
            <Share2 className="h-4 w-4" />
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? (isTe ? "కాపీ అయింది" : "Copied") : isTe ? "లింక్" : "Copy Link"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
