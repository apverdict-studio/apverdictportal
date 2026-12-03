"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Share2 } from "lucide-react";

interface SocialShareButtonsProps {
  /** Share message WITHOUT the URL (URL is appended where appropriate). */
  text: string;
  /** Canonical page URL to share. */
  url: string;
  /** Telugu mode flag. */
  isTe?: boolean;
  /** Optional callback to generate/download a PNG card (used by Instagram/mobile share). */
  onSaveCard?: () => Promise<Blob | null> | void;
  /** Filename when sharing a PNG file via Web Share API (e.g. Instagram Stories on mobile). */
  cardFileName?: string;
  /** Compact sizing for tight card footers. */
  compact?: boolean;
  /** "menu" (default) renders a clean Support-Us-style Share dropdown; "inline" shows flat buttons. */
  variant?: "menu" | "inline";
  /** Popover direction for "menu" variant ("up" works best at the bottom of modals). */
  menuPlacement?: "up" | "down";
  /** Optional full-width trigger button (for 3-column modal action bars). */
  fullWidth?: boolean;
}

export function SocialShareButtons({
  text,
  url,
  isTe = false,
  onSaveCard,
  cardFileName = "manaelectionresults-card.png",
  compact = false,
  variant = "menu",
  menuPlacement = "down",
  fullWidth = false,
}: SocialShareButtonsProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [instaHint, setInstaHint] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const fullText = text.includes(url) ? text : `${text}\n${url}`;
  const pad = compact ? "px-3 py-2 text-xs" : "px-3.5 py-2 text-xs";

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1200);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleInstagram = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        if (onSaveCard) {
          const maybeBlob = await onSaveCard();
          if (maybeBlob instanceof Blob) {
            const file = new File([maybeBlob], cardFileName, { type: "image/png" });
            if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file], title: "ManaElectionResults.com", text: fullText });
              setOpen(false);
              return;
            }
          }
        }
        await navigator.share({ title: "ManaElectionResults.com", text, url });
        setOpen(false);
        return;
      } catch {
        // User cancelled or unsupported — fall through to copy + save PNG
      }
    }

    try {
      await navigator.clipboard.writeText(fullText);
    } catch {
      // ignore
    }
    if (onSaveCard) {
      await onSaveCard();
    }
    setInstaHint(true);
    setTimeout(() => {
      setInstaHint(false);
      setOpen(false);
    }, 2000);
  };

  if (variant === "menu") {
    const itemCls =
      "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-ink transition hover:bg-surface-muted";
    return (
      <div ref={wrapRef} className={`relative ${fullWidth ? "w-full" : "inline-block"}`}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="menu"
          className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 font-extrabold text-white shadow-xs transition hover:bg-emerald-500 ${pad} ${
            fullWidth ? "w-full" : ""
          }`}
        >
          <Share2 className="h-3.5 w-3.5 shrink-0" />
          <span>{isTe ? "షేర్ చేయండి" : "Share"}</span>
          <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {open && (
          <div
            role="menu"
            className={`absolute left-0 z-50 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-xl ring-1 ring-black/5 dark:ring-white/10 ${
              menuPlacement === "up" ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            <a
              role="menuitem"
              href={`https://wa.me/?text=${encodeURIComponent(fullText)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemCls}
            >
              <Share2 className="h-4 w-4 shrink-0 text-[#16a34a]" />
              <span>{isTe ? "WhatsApp లో షేర్" : "Share on WhatsApp"}</span>
            </a>

            <button
              type="button"
              role="menuitem"
              onClick={handleInstagram}
              className={itemCls}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-none stroke-[#dd2a7b]" strokeWidth="2.2" aria-hidden="true">
                <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                <circle cx="12" cy="12" r="4.2" />
                <circle cx="17.5" cy="6.5" r="1" fill="#dd2a7b" stroke="none" />
              </svg>
              <span>
                {instaHint
                  ? isTe
                    ? "Instagram కోసం కాపీ అయింది!"
                    : "Ready for Instagram!"
                  : isTe
                  ? "Instagram లో షేర్"
                  : "Share on Instagram"}
              </span>
            </button>

            <a
              role="menuitem"
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemCls}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current text-slate-900 dark:text-white" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              <span>{isTe ? "X (Twitter) లో పోస్ట్" : "Share on X"}</span>
            </a>

            <a
              role="menuitem"
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemCls}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-[#1877F2]" aria-hidden="true">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
              </svg>
              <span>{isTe ? "Facebook లో షేర్" : "Share on Facebook"}</span>
            </a>

            <a
              role="menuitem"
              href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemCls}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-[#0088cc]" aria-hidden="true">
                <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
              </svg>
              <span>{isTe ? "Telegram లో షేర్" : "Share on Telegram"}</span>
            </a>

            <div className="my-1 border-t border-line" />

            <button
              type="button"
              role="menuitem"
              onClick={handleCopy}
              className={itemCls}
            >
              {copied ? <Check className="h-4 w-4 shrink-0 text-emerald-600" /> : <Copy className="h-4 w-4 shrink-0 text-ink-muted" />}
              <span>{copied ? (isTe ? "లింక్ కాపీ అయింది!" : "Link Copied!") : isTe ? "లింక్ కాపీ చేయండి" : "Copy Link"}</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(fullText)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#16a34a] font-extrabold text-white shadow-xs transition hover:bg-[#15803d] ${pad}`}
      >
        <Share2 className="h-3.5 w-3.5 shrink-0" />
        <span>WhatsApp</span>
      </a>
      <button
        type="button"
        onClick={handleInstagram}
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] font-extrabold text-white shadow-xs transition hover:brightness-110 ${pad}`}
      >
        <span>{instaHint ? (isTe ? "కాపీ అయింది!" : "Ready!") : "Instagram"}</span>
      </button>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-slate-900 font-extrabold text-white shadow-xs transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 ${pad}`}
      >
        <span>X</span>
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#1877F2] font-extrabold text-white shadow-xs transition hover:bg-[#1565c0] ${pad}`}
      >
        <span>Facebook</span>
      </a>
      <a
        href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#0088cc] font-extrabold text-white shadow-xs transition hover:bg-[#0077b3] ${pad}`}
      >
        <span>Telegram</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-line bg-surface-muted font-bold text-ink transition hover:bg-surface-strong ${pad}`}
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? (isTe ? "కాపీ అయింది" : "Copied") : isTe ? "లింక్ కాపీ" : "Copy Link"}</span>
      </button>
    </div>
  );
}
