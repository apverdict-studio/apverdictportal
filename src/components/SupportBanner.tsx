"use client";

import { useEffect, useState } from "react";
import { Heart, Copy, Check } from "lucide-react";
import { usePortal } from "@/components/PortalProvider";

/**
 * Reader-support strip. Configure in Vercel → Environment Variables (both optional):
 *   NEXT_PUBLIC_UPI_ID        e.g. apverdict@okhdfcbank   → UPI (PhonePe / Google Pay / Paytm / BHIM), no fees
 *   NEXT_PUBLIC_UPI_NAME      payee name shown in the UPI app, e.g. "APVerdict"
 *   NEXT_PUBLIC_SUPPORT_URL   https payment page, e.g. a Razorpay Payment Page (https://rzp.io/l/…)
 * If neither is set the strip is hidden — it never links to a page that does not exist.
 */
const UPI_ID = (process.env.NEXT_PUBLIC_UPI_ID ?? "").trim();
const UPI_NAME = (process.env.NEXT_PUBLIC_UPI_NAME ?? "APVerdict").trim();
const SUPPORT_URL = (process.env.NEXT_PUBLIC_SUPPORT_URL ?? "").trim();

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
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "";
    }
  })();
  if (/razorpay\.(com|me)$|rzp\.io$/i.test(host)) return "Razorpay";
  if (/paypal\.(com|me)$/i.test(host)) return "PayPal";
  if (/instamojo\.com$/i.test(host)) return "Instamojo";
  return "";
}

export function SupportBanner() {
  const { lang } = usePortal();
  const isTe = lang === "te";
  const [isMobile, setIsMobile] = useState(false);
  const [showUpi, setShowUpi] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIsMobile(/Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
  }, []);

  if (!validUpi && !validUrl) return null;

  const upiLink = `upi://pay?${new URLSearchParams({ pa: UPI_ID, pn: UPI_NAME, cu: "INR", tn: "Support APVerdict" })}`;
  const provider = validUrl ? providerLabel(SUPPORT_URL) : "";
  const btn =
    "inline-flex items-center gap-1.5 rounded-full bg-[#F5C400] px-3.5 py-1 text-xs font-black text-slate-950 shadow-[0_2px_0_#b89b00] transition hover:-translate-y-0.5";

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
    <div className="bg-[#0d1321] px-3 py-2 text-center text-slate-200">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-xs sm:text-sm">
        <span className="font-semibold">
          <strong className="font-extrabold text-white">{isTe ? "అందరికీ ఉచితం · స్వతంత్ర పోర్టల్" : "Free & Independent"}</strong>
          <span className="hidden text-slate-300 sm:inline">
            {" · "}
            {isTe ? "మీ సహకారంతో నడుస్తుంది (రాజకీయ విరాళం కాదు)" : "Runs on reader support (not a political donation)"}
          </span>
        </span>

        {validUpi &&
          (isMobile ? (
            <a href={upiLink} className={btn}>
              <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
              <span>{isTe ? "UPI ద్వారా మద్దతు" : "Support via UPI"}</span>
            </a>
          ) : (
            <span className="relative">
              <button type="button" onClick={() => setShowUpi((v) => !v)} className={btn} aria-expanded={showUpi}>
                <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
                <span>{isTe ? "UPI ద్వారా మద్దతు" : "Support via UPI"}</span>
              </button>
              {showUpi && (
                <span className="absolute left-1/2 top-full z-50 mt-2 w-72 -translate-x-1/2 rounded-xl border border-slate-700 bg-slate-900 p-3 text-left text-xs text-slate-200 shadow-xl">
                  <span className="block font-bold text-white">
                    {isTe
                      ? "PhonePe / Google Pay / Paytm / BHIM లో ఈ UPI IDకి పంపండి:"
                      : "Pay this UPI ID from PhonePe, Google Pay, Paytm or BHIM:"}
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-slate-800 px-2.5 py-1.5 font-mono">
                    <span className="truncate">{UPI_ID}</span>
                    <button type="button" onClick={copyUpi} className="shrink-0 text-amber-400" aria-label="Copy UPI ID">
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </span>
                  <span className="mt-1.5 block text-[11px] text-slate-400">
                    {isTe ? "పేరు" : "Name"}: {UPI_NAME}
                  </span>
                </span>
              )}
            </span>
          ))}

        {validUrl && (
          <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" className={validUpi ? "font-bold text-amber-300 underline" : btn}>
            {!validUpi && <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />}
            <span>
              {validUpi
                ? isTe
                  ? `కార్డ్ / నెట్ బ్యాంకింగ్${provider ? ` (${provider})` : ""}`
                  : `Card / Net banking${provider ? ` (${provider})` : ""}`
                : isTe
                  ? `మద్దతు ఇవ్వండి${provider ? ` · ${provider}` : ""}`
                  : `Support APVerdict${provider ? ` · ${provider}` : ""}`}
            </span>
          </a>
        )}
      </div>
    </div>
  );
}
