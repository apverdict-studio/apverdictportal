import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Use · వినియోగ నిబంధనలు",
  description: "Terms of use, civic neutrality pledge, and election data disclaimers for TeluguElectionResults.com.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-wider text-[#0070f2] dark:text-[#4da6ff]">
        Legal · వినియోగ నిబంధనలు
      </span>
      <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
        Terms of Use &amp; Civic Disclaimer
      </h1>
      <p className="mt-2 text-xs font-semibold text-slate-500">Last updated: December 1, 2026</p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">1. Independent Public Information Portal</h2>
          <p className="mt-1.5">
            TeluguElectionResults.com (ప్రజాతీర్పు) is an independent, non-partisan civic election data portal for Andhra Pradesh and Telangana. It is not affiliated
            with, endorsed by, or funded by any political party, candidate, or government authority including the
            Andhra Pradesh State Election Commission (APSEC), Telangana State Election Commission (TSEC), or the Election Commission of India (ECI).
          </p>
        </section>

        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">2. Official vs. Media-Reported Figures</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>AP &amp; Telangana Assembly &amp; Lok Sabha (2014–2024):</strong> Compiled from certified Election Commission
              of India (ECI) results.
            </li>
            <li>
              <strong>2026 Local Bodies (Panchayat, Municipal, ZPTC/MPTC):</strong> Live counting-day figures compiled
              from news reports are clearly labelled as media tallies. Gram Panchayat (Sarpanch) elections in Andhra
              Pradesh are conducted without official party symbols; party labels shown indicate media-reported backing.
            </li>
            <li>
              <strong>Finality:</strong> The official certificate issued by the Returning Officer and official bulletins
              published by APSEC (<code>sec.ap.gov.in</code>), TSEC (<code>tsec.gov.in</code>), or ECI (<code>results.eci.gov.in</code>) are always final
              and authoritative.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">3. No Warranty &amp; Corrections</h2>
          <p className="mt-1.5">
            While we take care to verify every figure and update corrections promptly, all information is provided
            &ldquo;as is&rdquo; for public informational purposes without warranty of any kind. If you spot a discrepancy
            against an official Returning Officer sheet, please report it via{" "}
            <a
              href="https://x.com/rangasayz"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0070f2] underline dark:text-[#4da6ff]"
            >
              @rangasayz on X
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">4. Acceptable Use</h2>
          <p className="mt-1.5">
            You are welcome to share links, village results, and downloaded map/WhatsApp cards with attribution to
            TeluguElectionResults.com. Automated bulk scraping of our API endpoints or attempts to disrupt service availability are
            prohibited.
          </p>
        </section>
      </div>

      <div className="mt-10 flex gap-3">
        <Link href="/" className="rounded-xl bg-[#0070f2] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0058c4]">
          ← Back to results
        </Link>
        <Link href="/privacy" className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200">
          Privacy Policy →
        </Link>
      </div>
    </div>
  );
}
