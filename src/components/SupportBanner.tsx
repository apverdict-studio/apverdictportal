"use client";

import { useEffect, useState } from "react";
import { Heart, Copy, Check, Share2, AtSign } from "lucide-react";
import { usePortal } from "@/components/PortalProvider";

/**
 * Reader-support strip — always visible. "Support APVerdict" opens a small panel with:
 *   - UPI (PhonePe / Google Pay / Paytm / BHIM)  when NEXT_PUBLIC_UPI_ID is set   (no fees)
 *   - Card / net banking page                    when NEXT_PUBLIC_SUPPORT_URL is set (e.g. Razorpay Payment Page)
 *   - Share on WhatsApp and Follow on X           always
 * Nothing ever links to a payment page that does not exist.
 */
const UPI_ID = (process.env.NEXT_PUBLIC_UPI_ID ?? "").trim();
const UPI_NAME = (process.env.NEXT_PUBLIC_UPI_NAME ?? "APVerdict").trim();
const SUPPORT_URL = (process.env.NEXT_PUBLIC_SUPPORT_URL ?? "").trim();
const X_URL = "https://x.com/rangasayz";

const validUpi = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(UPI_ID);
const validUrl = (() => {
  try {
    const u = new URL(SUPPORT_URL);
    return u.protocol === "https:" && !/buymeacoffee\.com$/i.test(u.hostname);
  } catch {
    return false;
  }
})();

function providerLabel(url: string): string {
  try {
    const host = new URL(url).hostname;
    if (/razorpay\.(com|me)$|rzp\.io$/i.test(host)) return "Razorpay";
    if (/paypal\.(com|me)$/i.test(host)) return "PayPal";
    if (/instamojo\.com$/i.test(host)) return "Instamojo";
  } catch {
    /* ignore */
  }
  return "";
}

export function SupportBanner() {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [siteUrl, setSiteUrl] = useState("");

  useEffect(() => {
    setIsMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
    setSiteUrl(window.location.origin);
  }, []);

  const upiLink = `upi://pay?${new URLSearchParams({ pa: UPI_ID, pn: UPI_NAME, cu: "INR", tn: "Support APVerdict" })}`;
  const provider = validUrl ? providerLabel(SUPPORT_URL) : "";
  const shareText = isTe
    ? `ఆంధ్రప్రదేశ్ ఎన్నికల ఫలితాలు — ఒకే చోట, తెలుగులో: ${siteUrl}`
    : `Andhra Pradesh election results — all in one place: ${siteUrl}`;
  const item =
    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-100 transition hover:bg-slate-800";

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the ID is visible to copy by hand */
    }
  };

  return (
    <div className="border-b border-[#14213a]/10 bg-[#e9eef7] px-3 py-2 text-center text-[#121a2e] dark:border-white/10 dark:bg-[#0b1a33] dark:text-slate-200">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-xs sm:text-sm">
        <span className="font-semibold">
          <strong className="font-extrabold text-[#121a2e] dark:text-white">{isTe ? "అందరికీ ఉచితం · స్వతంత్ర పోర్టల్" : "Free & Independent"}</strong>
          <span className="hidden text-[#434f68] dark:text-slate-300 sm:inline">
            {" · "}
            {isTe ? "మీ సహకారంతో నడుస్తుంది — మీరు మద్దతు ఇవ్వాలనుకుంటున్నారా?" : "Runs on reader support — would you like to support?"}
          </span>
        </span>

        <span className="relative">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1 text-xs font-black text-white shadow-[0_2px_0_#047857] transition hover:-translate-y-0.5 hover:bg-emerald-400"
          >
            <Heart className="h-3.5 w-3.5 fill-white text-white" />
            <span>{isTe ? "మద్దతు ఇవ్వండి" : "Support APVerdict"}</span>
          </button>

          {open && (
            <span className="absolute left-1/2 top-full z-50 mt-2 block w-72 -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-900 p-2 text-left shadow-xl">
              {validUpi &&
                (isMobile ? (
                  <a href={upiLink} className={item}>
                    <Heart className="h-4 w-4 text-rose-400" />
                    {isTe ? "UPI ద్వారా పంపండి (PhonePe / GPay / Paytm)" : "Send via UPI (PhonePe / GPay / Paytm)"}
                  </a>
                ) : (
                  <span className="block px-3 py-2 text-xs text-slate-200">
                    <span className="font-bold text-white">{isTe ? "UPI ID కి పంపండి:" : "Pay this UPI ID:"}</span>
                    <span className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-slate-800 px-2.5 py-1.5 font-mono">
                      <span className="truncate">{UPI_ID}</span>
                      <button type="button" onClick={copyUpi} className="shrink-0 text-amber-400" aria-label="Copy UPI ID">
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </span>
                    <span className="mt-1 block text-[11px] text-slate-400">
                      {isTe ? "పేరు" : "Name"}: {UPI_NAME}
                    </span>
                  </span>
                ))}
              {validUrl && (
                <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className={item}>
                  <Heart className="h-4 w-4 text-rose-400" />
                  {isTe ? "కార్డ్ / నెట్ బ్యాంకింగ్" : "Card / net banking"}
                  {provider ? ` (${provider})` : ""}
                </a>
              )}
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={item}
              >
                <Share2 className="h-4 w-4 text-emerald-400" />
                {isTe ? "WhatsApp లో షేర్ చేయండి" : "Share on WhatsApp"}
              </a>
              <a href="/support" className={item}>
                <Heart className="h-4 w-4 text-amber-400" />
                {isTe ? "అన్ని మద్దతు మార్గాలు (UPI QR) →" : "All ways to support (UPI QR) →"}
              </a>
              <a href={X_URL} target="_blank" rel="noopener noreferrer" className={item}>
                <AtSign className="h-4 w-4 text-sky-400" />
                {isTe ? "X లో @rangasayz ని ఫాలో అవ్వండి" : "Follow @rangasayz on X"}
              </a>
            </span>
          )}
        </span>
      </div>
    </div>
  );
}
