import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy · గోప్యతా విధానం",
  description: "How TeluguElectionResults.com handles visitor privacy, cookies, analytics, and future advertising disclosures.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-wider text-[#0070f2] dark:text-[#4da6ff]">
        Legal · గోప్యతా విధానం
      </span>
      <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
        Privacy Policy
      </h1>
      <p className="mt-2 text-xs font-semibold text-slate-500">Last updated: December 1, 2026</p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">1. Information We Collect</h2>
          <p className="mt-1.5">
            TeluguElectionResults.com (ప్రజాతీర్పు) is a free, open public election results portal for Andhra Pradesh and Telangana. You do not need to create an account
            or provide your name, phone number, or email address to browse election results.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Local Preferences:</strong> Your chosen language (తెలుగు / English) and theme (Light / Dark) are
              stored locally in your browser&apos;s <code>localStorage</code> and never sold or shared.
            </li>
            <li>
              <strong>Search &amp; Verdict AI Queries:</strong> Questions sent to Verdict AI are processed to return
              election facts and are rate-limited by IP address solely to prevent abuse. Please do not enter personal or
              sensitive information into the chat box.
            </li>
            <li>
              <strong>Server Logs:</strong> Standard hosting infrastructure logs (such as request timestamps and status
              codes) may be retained briefly for uptime monitoring and DDoS protection.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">2. Cookies &amp; Advertising</h2>
          <p className="mt-1.5">
            To keep TeluguElectionResults.com free for everyone, we may display non-political commercial advertisements or sponsorships
            via third-party ad networks (such as Google AdSense) in the future.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              Third-party vendors, including Google, may use cookies to serve ads based on a visitor&apos;s prior visits
              to this or other websites.
            </li>
            <li>
              You may opt out of personalized advertising at any time by visiting{" "}
              <a
                href="https://www.google.com/settings/ads"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-700 underline dark:text-amber-400"
              >
                Google Ads Settings
              </a>{" "}
              or{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-700 underline dark:text-amber-400"
              >
                aboutads.info
              </a>
              .
            </li>
            <li>
              TeluguElectionResults.com does not accept paid political party or candidate advertisements.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">3. Voluntary Reader Support (UPI)</h2>
          <p className="mt-1.5">
            If you choose to support the portal via UPI on our <Link href="/support" className="font-semibold text-[#0070f2] underline dark:text-[#4da6ff]">/support</Link> page,
            the transaction takes place entirely inside your UPI app (PhonePe, Google Pay, Paytm, BHIM, or bank app).
            TeluguElectionResults.com never collects or stores your bank or card details.
          </p>
        </section>

        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">4. External Links</h2>
          <p className="mt-1.5">
            We link to official election authorities (such as <code>sec.ap.gov.in</code>, <code>tsec.gov.in</code>, and <code>results.eci.gov.in</code>)
            and news sources for verification. We are not responsible for the privacy practices of external sites.
          </p>
        </section>

        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">5. Contact</h2>
          <p className="mt-1.5">
            For privacy questions or correction requests, reach us via{" "}
            <a
              href="https://x.com/rangasayz"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0070f2] underline dark:text-[#4da6ff]"
            >
              @rangasayz on X
            </a>{" "}
            or see our <Link href="/about" className="font-semibold text-[#0070f2] underline dark:text-[#4da6ff]">About</Link> page.
          </p>
        </section>
      </div>

      <div className="mt-10 flex gap-3">
        <Link href="/" className="rounded-xl bg-[#0070f2] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0058c4]">
          ← Back to results
        </Link>
        <Link href="/terms" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200">
          Terms of Use →
        </Link>
      </div>
    </div>
  );
}
