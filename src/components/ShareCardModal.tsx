"use client";

import { useEffect, useRef } from "react";
import { X, Download } from "lucide-react";
import { ELECTION_TYPE_LABELS, formatNumber, PARTIES } from "@/lib/parties";
import type { ElectionRace } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";
import { SocialShareButtons } from "@/components/SocialShareButtons";
import { SITE_URL } from "@/lib/site";

interface Props {
  race: ElectionRace;
  onClose: () => void;
}

export function ShareCardModal({ race, onClose }: Props) {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const sorted = [...race.candidates].sort((a, b) => b.votes - a.votes);
  const leader = sorted[0];
  const runnerUp = sorted[1];
  const margin = leader && runnerUp ? leader.votes - runnerUp.votes : leader?.votes ?? 0;
  const leaderParty = leader ? PARTIES[leader.party] : PARTIES.OTH;

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/result/${race.slug}`
      : `${SITE_URL}/result/${race.slug}`;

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
    ctx.fillText("ME", 78, 109);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 34px system-ui, sans-serif";
    ctx.fillText("ManaElectionResults.com", 156, 98);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 22px system-ui, sans-serif";
    ctx.fillText("ప్రజల తీర్పు, ప్రజల కోసం · AP & Telangana", 156, 130);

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
    const wm = "ManaElectionResults.com";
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
    link.download = `manaelectionresults-${race.slug}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const getCardBlob = () =>
    new Promise<Blob | null>((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });

  const shareHeadline = isTe
    ? `🗳️ ${race.titleTe} ఫలితం (${race.year}): ${leader?.nameTe} (${PARTIES[leader?.party ?? "OTH"].shortTe}) +${formatNumber(margin)} ఓట్ల మెజారిటీ! పూర్తి వివరాలు ManaElectionResults.com లో చూడండి:`
    : `🗳️ ${race.titleEn} (${race.year}): ${leader?.nameEn} (${leaderParty.shortEn}) by +${formatNumber(margin)} votes! Full details on ManaElectionResults.com:`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <h3 className="text-sm font-extrabold text-ink">
              {isTe ? "రిజల్ట్ కార్డ్ షేర్ చేయండి" : "Shareable Result Card"}
            </h3>
            <p className="text-xs text-ink-muted">
              {isTe ? "WhatsApp, Instagram, X, Facebook & Telegram కోసం 1080×1080 HD" : "1080×1080 HD PNG ready for WhatsApp, Instagram, X, Facebook & Telegram"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-surface-strong"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="bg-surface-strong p-4">
          <canvas
            ref={canvasRef}
            className="mx-auto aspect-square w-full max-w-[340px] rounded-xl shadow-lg"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 p-4">
          <SocialShareButtons
            text={shareHeadline}
            url={shareUrl}
            isTe={isTe}
            onSaveCard={getCardBlob}
            cardFileName={`manaelectionresults-${race.slug}.png`}
            variant="menu"
            menuPlacement="up"
            fullWidth
          />
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-extrabold text-accent-fg shadow-xs transition hover:bg-accent-hover"
          >
            <Download className="h-4 w-4" />
            <span>{isTe ? "డౌన్‌లోడ్ (PNG)" : "Save PNG"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
