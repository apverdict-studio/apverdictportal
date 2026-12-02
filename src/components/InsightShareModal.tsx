"use client";

/**
 * 1080×1080 WhatsApp / Instagram PNG cards for the public Sarpanch Insights section.
 * Drawn client-side on a canvas (no server cost). "WhatsApp" shares the image itself where the browser
 * supports file sharing (Android/iOS share sheet), else opens WhatsApp with a text + link.
 */
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode } from "@/types/election";

export type InsightShareSpec =
  | {
      kind: "insight";
      accent: string;
      label: string;
      name: string;
      sub?: string;
      value: string;
      detail: string;
      byParty: Partial<Record<PartyCode, number>>;
      declared: number;
    }
  | {
      kind: "overview";
      title: string;
      byParty: Partial<Record<PartyCode, number>>;
      declared: number;
      total: number;
      unanimous: number;
    };

interface Props {
  spec: InsightShareSpec;
  te: boolean;
  shareText: string;
  fileName: string;
  onClose: () => void;
  /** Header line on the image, e.g. "Sarpanch Insights · Phase 3 · Andhra Pradesh 2026" */
  subtitle: string;
}

const ORDER: PartyCode[] = ["TDP", "JSP", "BJP", "YSRCP", "INC", "CPM", "IND", "OTH"];
const W = 1080;
const H = 1080;
const FONT = "system-ui, 'Noto Sans Telugu', sans-serif";

function partyRows(byParty: Partial<Record<PartyCode, number>>) {
  return ORDER.map((p) => ({ p, n: byParty[p] ?? 0 })).filter((r) => r.n > 0);
}

function drawFrame(ctx: CanvasRenderingContext2D, te: boolean, accent: string, subtitle: string) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#071226");
  bg.addColorStop(0.55, "#0e1d38");
  bg.addColorStop(1, "#162b52");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W - 160, 200, 20, W - 160, 200, 460);
  glow.addColorStop(0, `${accent}40`);
  glow.addColorStop(1, `${accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, 16);

  ctx.fillStyle = "#0070f2";
  ctx.beginPath();
  ctx.roundRect(64, 62, 76, 76, 18);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText("ME", 80, 112);
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText("ManaElectionResults.com", 160, 100);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText(subtitle, 160, 134, W - 224);

  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 20px ${FONT}`;
  ctx.fillText(
    te
      ? "అనధికారిక, మీడియా నివేదికల ఆధారంగా · సర్పంచ్ ఎన్నికలు పార్టీ గుర్తులు లేకుండా · SEC ప్రకటనే తుది"
      : "Unofficial, from media reports · Sarpanch polls have no party symbols · SEC declaration is final",
    64,
    950,
    W - 128
  );
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 974);
  ctx.lineTo(W - 64, 974);
  ctx.stroke();
  ctx.fillStyle = "#cbd5e1";
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(te ? "మీ ఊరి ఫలితం చూడండి:" : "Check your village result at:", 64, 1024);
  ctx.fillStyle = "#4da6ff";
  ctx.font = `900 28px ${FONT}`;
  const wm = "ManaElectionResults.com";
  ctx.fillText(wm, W - 64 - ctx.measureText(wm).width, 1024);
}

/** Party legend rows (swatch + name + count + share), text in white ink, never the party colour. */
function drawLegend(ctx: CanvasRenderingContext2D, rows: Array<{ p: PartyCode; n: number }>, declared: number, x: number, y: number, colW: number, cols: number, te: boolean) {
  rows.forEach((r, i) => {
    const cx = x + (i % cols) * colW;
    const cy = y + Math.floor(i / cols) * 64;
    ctx.fillStyle = PARTIES[r.p].color;
    ctx.beginPath();
    ctx.roundRect(cx, cy - 26, 30, 30, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 30px ${FONT}`;
    const name = te ? PARTIES[r.p].shortTe : PARTIES[r.p].shortEn;
    ctx.fillText(name, cx + 46, cy, colW - 220);
    const val = `${formatNumber(r.n)} · ${((r.n / Math.max(declared, 1)) * 100).toFixed(1)}%`;
    ctx.fillStyle = "#cbd5e1";
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText(val, cx + colW - 40 - ctx.measureText(val).width, cy);
  });
}

function drawInsight(ctx: CanvasRenderingContext2D, s: Extract<InsightShareSpec, { kind: "insight" }>, te: boolean, subtitle: string) {
  drawFrame(ctx, te, s.accent, subtitle);

  ctx.font = `900 24px ${FONT}`;
  const pillW = Math.min(ctx.measureText(s.label.toUpperCase()).width + 56, W - 128);
  ctx.fillStyle = `${s.accent}33`;
  ctx.beginPath();
  ctx.roundRect(64, 190, pillW, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(s.label.toUpperCase(), 92, 225, W - 184);

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 64px ${FONT}`;
  ctx.fillText(s.name, 64, 330, W - 128);
  if (s.sub) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = `600 30px ${FONT}`;
    ctx.fillText(s.sub, 64, 378, W - 128);
  }

  ctx.fillStyle = s.accent;
  ctx.font = `900 170px ${FONT}`;
  ctx.fillText(s.value, 58, 560, W - 128);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(s.detail, 64, 618, W - 128);

  // Stacked party bar with 4px gaps
  const rows = partyRows(s.byParty);
  const barX = 64;
  const barW = W - 128;
  const gap = 4;
  let x = barX;
  const usable = barW - gap * Math.max(rows.length - 1, 0);
  rows.forEach((r) => {
    const w = (r.n / Math.max(s.declared, 1)) * usable;
    ctx.fillStyle = PARTIES[r.p].color;
    ctx.beginPath();
    ctx.roundRect(x, 664, Math.max(w, 2), 40, 8);
    ctx.fill();
    x += w + gap;
  });

  drawLegend(ctx, rows.slice(0, 6), s.declared, 64, 780, (W - 128) / 2, 2, te);
}

function drawOverview(ctx: CanvasRenderingContext2D, s: Extract<InsightShareSpec, { kind: "overview" }>, te: boolean, subtitle: string) {
  drawFrame(ctx, te, "#0070f2", subtitle);
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 54px ${FONT}`;
  ctx.fillText(s.title, 64, 250, W - 128);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 28px ${FONT}`;
  ctx.fillText(
    te
      ? `${formatNumber(s.declared)} / ${formatNumber(s.total)} వెల్లడి · ${formatNumber(s.unanimous)} ఏకగ్రీవం`
      : `${formatNumber(s.declared)} of ${formatNumber(s.total)} declared · ${formatNumber(s.unanimous)} unanimous`,
    64,
    300,
    W - 128
  );

  // Donut with surface-coloured gaps between slices
  const rows = partyRows(s.byParty);
  const cx = 290;
  const cy = 590;
  const r = 180;
  const gapRad = rows.length > 1 ? 0.025 : 0;
  let a = -Math.PI / 2;
  ctx.lineWidth = 96;
  ctx.lineCap = "butt";
  rows.forEach((row) => {
    const sweep = (row.n / Math.max(s.declared, 1)) * Math.PI * 2;
    ctx.strokeStyle = PARTIES[row.p].color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a + gapRad / 2, a + Math.max(sweep - gapRad / 2, gapRad / 2 + 0.001));
    ctx.stroke();
    a += sweep;
  });
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 64px ${FONT}`;
  const c = formatNumber(s.declared);
  ctx.fillText(c, cx - ctx.measureText(c).width / 2, cy + 14);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 24px ${FONT}`;
  const cl = te ? "సర్పంచ్‌లు" : "sarpanches";
  ctx.fillText(cl, cx - ctx.measureText(cl).width / 2, cy + 52);

  drawLegend(ctx, rows.slice(0, 7), s.declared, 560, 450, W - 560 - 64 + 40, 1, te);
}

export function InsightShareModal({ spec, te, shareText, fileName, onClose, subtitle }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/#sarpanch-insights` : "https://manaelectionresults.com/";

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = W;
    canvas.height = H;
    if (spec.kind === "insight") drawInsight(ctx, spec, te, subtitle);
    else drawOverview(ctx, spec, te, subtitle);
  }, [spec, te, subtitle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toBlob = () =>
    new Promise<Blob | null>((resolve) => canvasRef.current?.toBlob((b) => resolve(b), "image/png") ?? resolve(null));

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.download = `${fileName}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  };

  const handleWhatsApp = async () => {
    const text = `${shareText} ${shareUrl}`;
    try {
      const blob = await toBlob();
      if (blob) {
        const file = new File([blob], `${fileName}.png`, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text });
          return;
        }
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return; // user closed the share sheet
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked: ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <h3 className="text-sm font-extrabold text-ink">{te ? "WhatsApp ఇన్‌సైట్ కార్డ్" : "Share this insight"}</h3>
            <p className="text-xs text-ink-muted">{te ? "1080×1080 HD చిత్రం · WhatsApp స్టేటస్‌కు సిద్ధం" : "1080×1080 HD image, ready for WhatsApp Status"}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-surface-strong" aria-label={te ? "మూసివేయి" : "Close"}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="bg-surface-strong p-4">
          <canvas ref={canvasRef} className="mx-auto aspect-square w-full max-w-[360px] rounded-xl shadow-lg" />
        </div>
        <div className="grid grid-cols-3 gap-2.5 p-4">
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
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-3 py-2.5 text-xs font-bold text-accent-fg transition hover:bg-accent-hover"
          >
            <Download className="h-4 w-4" />
            <span>{te ? "డౌన్‌లోడ్" : "Save PNG"}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-xs font-bold text-ink transition hover:bg-surface-strong"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? (te ? "కాపీ అయింది" : "Copied") : te ? "లింక్" : "Copy text"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
