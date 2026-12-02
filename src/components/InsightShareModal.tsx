"use client";

/**
 * WhatsApp / Instagram PNG cards for the public Sarpanch Insights section, drawn client-side on a canvas
 * (no server cost). Square 1080×1080 for single insights and the summary; 1080×1350 (4:5) for the
 * all-district chart. "WhatsApp" shares the image itself where the browser supports file sharing
 * (Android/iOS share sheet), else opens WhatsApp with a text + link.
 */
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode } from "@/types/election";

type ByParty = Partial<Record<PartyCode, number>>;

export interface ShareTile {
  label: string;
  value: string;
  sub: string;
  from: string;
  to: string;
}

export type InsightShareSpec =
  | {
      kind: "insight";
      accent: string;
      label: string;
      name: string;
      sub?: string;
      value: string;
      detail: string;
      byParty: ByParty;
      declared: number;
    }
  | {
      /** Highlights summary: party pie + legend + four KPI tiles */
      kind: "summary";
      title: string;
      line: string;
      byParty: ByParty;
      declared: number;
      tiles: ShareTile[];
    }
  | {
      /** Party share in every district (sorted rows) */
      kind: "districts";
      title: string;
      line: string;
      rows: Array<{ name: string; byParty: ByParty; declared: number }>;
    };

interface Props {
  spec: InsightShareSpec;
  te: boolean;
  shareText: string;
  /** Card-specific link (opens the page on this card with the same phase and tab). */
  shareUrl: string;
  fileName: string;
  onClose: () => void;
  /** Header line on the image, e.g. "Sarpanch Insights · Phase 3 · Andhra Pradesh 2026" */
  subtitle: string;
}

const ORDER: PartyCode[] = ["TDP", "JSP", "BJP", "YSRCP", "INC", "CPM", "IND", "OTH"];
const W = 1080;
const FONT = "system-ui, 'Noto Sans Telugu', sans-serif";
const heightOf = (spec: InsightShareSpec) => (spec.kind === "districts" ? 1350 : 1080);

function partyRows(byParty: ByParty) {
  return ORDER.map((p) => ({ p, n: byParty[p] ?? 0 })).filter((r) => r.n > 0);
}
const pctText = (n: number, d: number) => `${(Math.round((n / Math.max(d, 1)) * 1000) / 10).toString()}%`;
const ndaOf = (b: ByParty) => (b.TDP ?? 0) + (b.JSP ?? 0) + (b.BJP ?? 0);

function drawFrame(ctx: CanvasRenderingContext2D, te: boolean, accent: string, subtitle: string, H: number) {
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
    H - 130,
    W - 128
  );
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, H - 106);
  ctx.lineTo(W - 64, H - 106);
  ctx.stroke();
  ctx.fillStyle = "#cbd5e1";
  ctx.font = `700 24px ${FONT}`;
  ctx.fillText(te ? "మీ ఊరి ఫలితం చూడండి:" : "Check your village result at:", 64, H - 56);
  ctx.fillStyle = "#4da6ff";
  ctx.font = `900 28px ${FONT}`;
  const wm = "ManaElectionResults.com";
  ctx.fillText(wm, W - 64 - ctx.measureText(wm).width, H - 56);
}

/** Party legend rows (swatch + name + count + share); text stays in white/grey ink, never the party colour. */
function drawLegend(
  ctx: CanvasRenderingContext2D,
  rows: Array<{ p: PartyCode; n: number }>,
  declared: number,
  x: number,
  y: number,
  colW: number,
  cols: number,
  rowH: number,
  te: boolean
) {
  rows.forEach((r, i) => {
    const cx = x + (i % cols) * colW;
    const cy = y + Math.floor(i / cols) * rowH;
    ctx.fillStyle = PARTIES[r.p].color;
    ctx.beginPath();
    ctx.roundRect(cx, cy - 26, 30, 30, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(te ? PARTIES[r.p].shortTe : PARTIES[r.p].shortEn, cx + 46, cy, colW - 240);
    const val = `${formatNumber(r.n)} · ${pctText(r.n, declared)}`;
    ctx.fillStyle = "#cbd5e1";
    ctx.font = `700 28px ${FONT}`;
    ctx.fillText(val, cx + colW - 40 - ctx.measureText(val).width, cy);
  });
}

function drawDonut(ctx: CanvasRenderingContext2D, byParty: ByParty, declared: number, cx: number, cy: number, r: number, lw: number, te: boolean) {
  const rows = partyRows(byParty);
  const gapRad = rows.length > 1 ? 0.025 : 0;
  let a = -Math.PI / 2;
  ctx.lineWidth = lw;
  ctx.lineCap = "butt";
  rows.forEach((row) => {
    const sweep = (row.n / Math.max(declared, 1)) * Math.PI * 2;
    ctx.strokeStyle = PARTIES[row.p].color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a + gapRad / 2, a + Math.max(sweep - gapRad / 2, gapRad / 2 + 0.001));
    ctx.stroke();
    a += sweep;
  });
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 54px ${FONT}`;
  const c = formatNumber(declared);
  ctx.fillText(c, cx - ctx.measureText(c).width / 2, cy + 12);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 22px ${FONT}`;
  const cl = te ? "సర్పంచ్‌లు" : "sarpanches";
  ctx.fillText(cl, cx - ctx.measureText(cl).width / 2, cy + 46);
}

function drawInsight(ctx: CanvasRenderingContext2D, s: Extract<InsightShareSpec, { kind: "insight" }>, te: boolean, subtitle: string) {
  drawFrame(ctx, te, s.accent, subtitle, 1080);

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
  const gap = 4;
  let x = 64;
  const usable = W - 128 - gap * Math.max(rows.length - 1, 0);
  rows.forEach((r) => {
    const w = (r.n / Math.max(s.declared, 1)) * usable;
    ctx.fillStyle = PARTIES[r.p].color;
    ctx.beginPath();
    ctx.roundRect(x, 664, Math.max(w, 2), 40, 8);
    ctx.fill();
    x += w + gap;
  });

  drawLegend(ctx, rows.slice(0, 6), s.declared, 64, 780, (W - 128) / 2, 2, 64, te);
}

function drawSummary(ctx: CanvasRenderingContext2D, s: Extract<InsightShareSpec, { kind: "summary" }>, te: boolean, subtitle: string) {
  drawFrame(ctx, te, "#d946ef", subtitle, 1080);
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 48px ${FONT}`;
  ctx.fillText(s.title, 64, 220, W - 128);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 26px ${FONT}`;
  ctx.fillText(s.line, 64, 262, W - 128);

  drawDonut(ctx, s.byParty, s.declared, 230, 470, 140, 72, te);
  drawLegend(ctx, partyRows(s.byParty).slice(0, 6), s.declared, 440, 370, W - 440 - 24, 1, 50, te);

  // Four KPI tiles
  const gap = 16;
  const tw = (W - 128 - gap * 3) / 4;
  s.tiles.slice(0, 4).forEach((t, i) => {
    const x = 64 + i * (tw + gap);
    const y = 690;
    const g = ctx.createLinearGradient(x, y, x + tw, y + 170);
    g.addColorStop(0, t.from);
    g.addColorStop(1, t.to);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(x, y, tw, 170, 22);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = `800 20px ${FONT}`;
    ctx.fillText(t.label.toUpperCase(), x + 20, y + 40, tw - 40);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 48px ${FONT}`;
    ctx.fillText(t.value, x + 20, y + 104, tw - 40);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(t.sub, x + 20, y + 144, tw - 40);
  });
}

function drawDistricts(ctx: CanvasRenderingContext2D, s: Extract<InsightShareSpec, { kind: "districts" }>, te: boolean, subtitle: string) {
  const H = 1350;
  drawFrame(ctx, te, "#f59e0b", subtitle, H);
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 46px ${FONT}`;
  ctx.fillText(s.title, 64, 214, W - 128);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText(s.line, 64, 252, W - 128);

  // Legend: parties present in any row
  const present = ORDER.filter((p) => s.rows.some((r) => (r.byParty[p] ?? 0) > 0));
  let lx = 64;
  ctx.font = `800 22px ${FONT}`;
  present.forEach((p) => {
    ctx.fillStyle = PARTIES[p].color;
    ctx.beginPath();
    ctx.roundRect(lx, 278, 22, 22, 6);
    ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    const name = te ? PARTIES[p].shortTe : PARTIES[p].shortEn;
    ctx.fillText(name, lx + 30, 297);
    lx += 30 + ctx.measureText(name).width + 26;
  });
  ctx.fillStyle = "#94a3b8";
  ctx.font = `700 20px ${FONT}`;
  const hdr = te ? "కూటమి % · వైసీపీ %" : "Kutami % · YSRCP %";
  ctx.fillText(hdr, W - 64 - ctx.measureText(hdr).width, 297);

  const top = 330;
  const bottom = H - 160;
  const rows = s.rows.slice(0, 30);
  const rowH = Math.min(44, (bottom - top) / Math.max(rows.length, 1));
  const font = Math.max(16, Math.min(24, Math.floor(rowH * 0.62)));
  const barX = 300;
  const barW = 540;
  const barH = Math.max(10, Math.floor(rowH * 0.5));
  rows.forEach((r, i) => {
    const yMid = top + i * rowH + rowH / 2;
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${font}px ${FONT}`;
    ctx.fillText(r.name, 64, yMid + font * 0.35, barX - 80);

    const parts = partyRows(r.byParty);
    const gap = 2;
    const usable = barW - gap * Math.max(parts.length - 1, 0);
    let x = barX;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.roundRect(barX, yMid - barH / 2, barW, barH, barH / 2);
    ctx.fill();
    parts.forEach((pp) => {
      const w = (pp.n / Math.max(r.declared, 1)) * usable;
      ctx.fillStyle = PARTIES[pp.p].color;
      ctx.fillRect(x, yMid - barH / 2, Math.max(w, 1), barH);
      x += w + gap;
    });

    const txt = `${pctText(ndaOf(r.byParty), r.declared)} · ${pctText(r.byParty.YSRCP ?? 0, r.declared)}`;
    ctx.fillStyle = "#e2e8f0";
    ctx.font = `700 ${font}px ${FONT}`;
    ctx.fillText(txt, W - 64 - ctx.measureText(txt).width, yMid + font * 0.35);
  });
}

export function InsightShareModal({ spec, te, shareText, shareUrl, fileName, onClose, subtitle }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<File | null>(null);
  const [copied, setCopied] = useState(false);
  // Phones: "Save" opens the share sheet (Save Image → Photos/Gallery) instead of a browser download.
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(window.matchMedia?.("(pointer: coarse)").matches ?? false), []);
  const tall = spec.kind === "districts";

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    canvas.width = W;
    canvas.height = heightOf(spec);
    if (spec.kind === "insight") drawInsight(ctx, spec, te, subtitle);
    else if (spec.kind === "summary") drawSummary(ctx, spec, te, subtitle);
    else drawDistricts(ctx, spec, te, subtitle);
    // Prepare the PNG file now: phones only allow share/download straight from a tap, so the
    // click handlers below must not wait for canvas.toBlob().
    fileRef.current = null;
    canvas.toBlob((b) => {
      if (b) fileRef.current = new File([b], `${fileName}.png`, { type: "image/png" });
    }, "image/png");
  }, [spec, te, subtitle, fileName]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const canShareFile = (file: File | null): file is File => {
    try {
      return Boolean(file && navigator.canShare?.({ files: [file] }));
    } catch {
      return false;
    }
  };

  /** Plain browser download, started synchronously inside the tap. */
  const downloadFile = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const file = fileRef.current;
    const url = file ? URL.createObjectURL(file) : canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.download = `${fileName}.png`;
    a.href = url;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (file) setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  // No await before navigator.share(): it must run in the same tap.
  const handleDownload = () => {
    const file = fileRef.current;
    if (touch && canShareFile(file)) {
      navigator.share({ files: [file] }).catch((err: Error) => {
        if (err?.name !== "AbortError") downloadFile(); // share sheet unavailable: fall back to a download
      });
      return;
    }
    downloadFile();
  };

  const handleWhatsApp = () => {
    const text = `${shareText} ${shareUrl}`;
    const openWa = () => window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    const file = fileRef.current;
    if (canShareFile(file)) {
      navigator.share({ files: [file], text }).catch((err: Error) => {
        if (err?.name !== "AbortError") openWa();
      });
      return;
    }
    openWa();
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
            <p className="text-xs text-ink-muted">
              {tall
                ? te ? "1080×1350 HD చిత్రం · WhatsApp స్టేటస్‌కు సిద్ధం" : "1080×1350 HD image, ready for WhatsApp Status"
                : te ? "1080×1080 HD చిత్రం · WhatsApp స్టేటస్‌కు సిద్ధం" : "1080×1080 HD image, ready for WhatsApp Status"}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-surface-strong" aria-label={te ? "మూసివేయి" : "Close"}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="bg-surface-strong p-4">
          <canvas
            ref={canvasRef}
            className={`mx-auto w-full rounded-xl shadow-lg ${tall ? "aspect-[4/5] max-w-[320px]" : "aspect-square max-w-[360px]"}`}
          />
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
            <span>{touch ? (te ? "ఫోటో సేవ్" : "Save image") : te ? "డౌన్‌లోడ్" : "Save PNG"}</span>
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
