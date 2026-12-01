import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { Heart, ShieldCheck, Smartphone, CreditCard, Share2, AtSign } from "lucide-react";
import { CopyUpiButton } from "@/components/CopyUpiButton";

export const metadata: Metadata = {
  title: "Support TeluguElectionResults.com · మద్దతు ఇవ్వండి",
  description: "Help keep TeluguElectionResults.com free, fast and independent for AP & Telangana — pay by UPI (PhonePe, Google Pay, Paytm, BHIM) or card.",
};

/**
 * Configure in Vercel → Environment Variables (then redeploy):
 *   NEXT_PUBLIC_UPI_ID       your UPI ID, e.g. yourname@okhdfcbank   (required for UPI + QR)
 *   NEXT_PUBLIC_UPI_NAME     payee name shown in UPI apps (default "TeluguElectionResults")
 *   NEXT_PUBLIC_SUPPORT_URL  optional https payment page for cards / net banking (e.g. Razorpay Payment Page)
 */
const UPI_ID = (process.env.NEXT_PUBLIC_UPI_ID ?? "").trim();
const UPI_NAME = (process.env.NEXT_PUBLIC_UPI_NAME ?? "TeluguElectionResults").trim();
const SUPPORT_URL = (process.env.NEXT_PUBLIC_SUPPORT_URL ?? "").trim();
const X_URL = "https://x.com/rangasayz";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://apverdictportal.vercel.app";

const validUpi = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(UPI_ID);
const validUrl = (() => {
  try {
    const u = new URL(SUPPORT_URL);
    return u.protocol === "https:" && !/buymeacoffee\.com$/i.test(u.hostname);
  } catch {
    return false;
  }
})();

export default async function SupportPage() {
  const upiLink = `upi://pay?${new URLSearchParams({ pa: UPI_ID, pn: UPI_NAME, cu: "INR", tn: "Support TeluguElectionResults" })}`;
  const qrSvg = validUpi
    ? await QRCode.toString(upiLink, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0f172a", light: "#ffffff" } })
    : null;
  const shareText = `ఆంధ్రప్రదేశ్ & తెలంగాణ ఎన్నికల ఫలితాలు — ఒకే చోట, తెలుగులో · Telugu Election Results: ${SITE}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Support · మద్దతు</span>
      <h1 className="mt-1 flex items-center gap-2 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
        <Heart className="h-7 w-7 fill-rose-500 text-rose-500" /> Keep TeluguElectionResults.com free &amp; independent
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
        TeluguElectionResults.com is free for everyone across Andhra Pradesh &amp; Telangana and carries no party advertising. Hosting, data checks and counting-day live
        updates cost money every month — if the site is useful to you, a small contribution helps keep it running.
      </p>
      <p lang="te" className="mt-2 rounded-xl bg-slate-50 px-4 py-3 text-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
        TeluguElectionResults.com అందరికీ ఉచితం. సర్వర్లు, సమాచార తనిఖీ, లెక్కింపు రోజు లైవ్ అప్‌డేట్స్‌కు ప్రతి నెలా ఖర్చవుతుంది. ఈ వెబ్‌సైట్
        మీకు ఉపయోగపడితే, చిన్న సహకారం అందించి దీన్ని కొనసాగించడంలో సహాయపడండి.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {/* UPI */}
        <section className="rounded-3xl border-2 border-emerald-500/60 bg-white p-6 shadow-sm dark:border-emerald-500/40 dark:bg-[#0f203d]">
          <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
            <Smartphone className="h-5 w-5 text-emerald-600 dark:text-emerald-400" /> UPI · యూపీఐ
          </h2>
          <p className="mt-1 text-xs text-slate-500">PhonePe · Google Pay · Paytm · BHIM · any bank app — no fees</p>
          {validUpi && qrSvg ? (
            <>
              <div
                className="mx-auto mt-4 w-48 rounded-2xl bg-white p-2 ring-1 ring-slate-200"
                aria-label={`UPI QR code for ${UPI_ID}`}
                role="img"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
              <p className="mt-2 text-center text-xs font-semibold text-slate-500">Scan with any UPI app · ఏ UPI యాప్‌తోనైనా స్కాన్ చేయండి</p>
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2 font-mono text-sm dark:bg-slate-800">
                <span className="truncate">{UPI_ID}</span>
                <CopyUpiButton value={UPI_ID} />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">Name: {UPI_NAME}</p>
              <a
                href={upiLink}
                className="mt-4 block rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-extrabold text-white hover:bg-emerald-700 md:hidden"
              >
                Open UPI app · UPI యాప్ తెరవండి
              </a>
            </>
          ) : (
            <>
              <div className="mx-auto mt-4 max-w-[260px] overflow-hidden rounded-2xl bg-white p-2 shadow-sm ring-1 ring-emerald-200 dark:ring-emerald-900/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/support-upi-qr.jpg"
                  alt="UPI QR code to support APVerdict (PhonePe, Google Pay, Paytm, BHIM)"
                  className="h-auto w-full rounded-xl object-contain"
                />
              </div>
              <p className="mt-3 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                Scan with PhonePe, Google Pay, Paytm or BHIM · ఏ UPI యాప్‌తోనైనా స్కాన్ చేయండి
              </p>
              <a
                href="/support-upi-qr.jpg"
                download="APVerdict-UPI-QR.jpg"
                className="mt-4 block rounded-xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-extrabold text-white transition hover:bg-emerald-700"
              >
                Save QR to scan in UPI app · QR సేవ్ చేయండి
              </a>
            </>
          )}
        </section>

        <div className="space-y-5">
          {validUrl && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0f203d]">
              <h2 className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-white">
                <CreditCard className="h-5 w-5 text-[#0070f2] dark:text-[#4da6ff]" /> Card · Net banking
              </h2>
              <p className="mt-1 text-xs text-slate-500">Debit / credit card, net banking and wallets via a secure payment page.</p>
              <a
                href={SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-extrabold text-white dark:bg-[#F5C400] dark:text-slate-950"
              >
                Pay securely →
              </a>
            </section>
          )}

          <section className="rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0f203d]">
            <h2 className="text-lg font-black text-slate-900 dark:text-white">Other ways to help · ఇతర మార్గాలు</h2>
            <div className="mt-3 flex flex-col gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Share2 className="h-4 w-4 text-emerald-500" /> Share on WhatsApp · WhatsApp లో షేర్ చేయండి
              </a>
              <a
                href={X_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <AtSign className="h-4 w-4 text-sky-500" /> Follow @rangasayz on X
              </a>
            </div>
          </section>

          <section className="rounded-3xl border border-emerald-500/30 bg-emerald-50/60 p-5 text-sm text-slate-700 dark:bg-emerald-950/20 dark:text-slate-300">
            <h2 className="flex items-center gap-2 font-black text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="h-5 w-5" /> Our promise · మా హామీ
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              <li>This is reader support for running the website — <strong>not a donation to any party or candidate</strong>.</li>
              <li>Results are never changed or favoured because of who supports the site.</li>
              <li>Contributions are voluntary and are not tax-deductible.</li>
            </ul>
          </section>
        </div>
      </div>

      <div className="mt-10">
        <Link href="/" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white dark:bg-amber-500 dark:text-slate-950">
          ← Back to results · ఫలితాలకు తిరిగి
        </Link>
      </div>
    </div>
  );
}
