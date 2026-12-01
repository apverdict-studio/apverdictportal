import type { Metadata } from "next";
import { Anek_Telugu, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { PortalProvider } from "@/components/PortalProvider";
import { SupportBanner } from "@/components/SupportBanner";
import { Navbar } from "@/components/Navbar";
import { VerdictAIDrawer } from "@/components/VerdictAIChat";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const anekTelugu = Anek_Telugu({
  subsets: ["telugu", "latin"],
  variable: "--font-telugu",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["500", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://apverdict.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "APVerdict – AP Election Results | ప్రజాతీర్పు · మీ ఊరి ఫలితం",
    template: "%s | APVerdict – ప్రజాతీర్పు",
  },
  description:
    "Independent Andhra Pradesh election results portal — Panchayat to Parliament. Instant village Sarpanch, Municipal Mayor, ZPTC/MPTC, Assembly (175) & Lok Sabha (25) results with AI analysis and shareable WhatsApp cards.",
  keywords: [
    "AP election results",
    "APVerdict",
    "AP panchayat results",
    "AP sarpanch election results",
    "Andhra Pradesh assembly results 2024",
    "ఏపీ ఎన్నికల ఫలితాలు",
    "ప్రజాతీర్పు",
    "సర్పంచ్ ఫలితాలు",
  ],
  openGraph: {
    type: "website",
    siteName: "APVerdict · ప్రజాతీర్పు",
    title: "APVerdict – Independent AP Election Results Portal",
    description:
      "Search your village, ward, mandal, or constituency in seconds. Live counting, margins, historical swings & AI analyst.",
    images: [{ url: "/api/og", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "APVerdict – AP Election Results | ప్రజాతీర్పు",
    description: "Panchayat to Parliament — instant village-level AP election results.",
    images: ["/api/og"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="te"
      suppressHydrationWarning
      className={`${jakarta.variable} ${anekTelugu.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen pb-16 md:pb-0">
        <PortalProvider>
          <SupportBanner />
          <Navbar />
          <main>{children}</main>
          <footer className="mt-16 border-t border-slate-200/80 bg-white/60 py-8 dark:border-slate-800/80 dark:bg-[#070b14]">
            <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
              <div>
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  APVerdict.com · <span className="font-telugu">ప్రజాతీర్పు</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  100% Independent &amp; Non-Partisan Andhra Pradesh Election Data Portal · Panchayat to Parliament
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>26 Districts</span>
                <span>·</span>
                <span>13,167 Panchayats</span>
                <span>·</span>
                <span>175 Assembly</span>
                <span>·</span>
                <span>25 Lok Sabha</span>
                <span>·</span>
                <a href="/about" className="text-slate-500 underline-offset-2 hover:text-amber-600 hover:underline dark:text-slate-400">
                  About · మా గురించి
                </a>
                <span>·</span>
                <a href="/support" className="text-slate-500 underline-offset-2 hover:text-amber-600 hover:underline dark:text-slate-400">
                  Support · మద్దతు
                </a>
                <span>·</span>
                <a
                  href="https://x.com/rangasayz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-500 underline-offset-2 hover:text-amber-600 hover:underline dark:text-slate-400"
                >
                  @rangasayz
                </a>
                <span>·</span>
                <span>Co-authored by Sravanth Reddy Kancharla</span>
              </div>
            </div>
          </footer>
          <VerdictAIDrawer />
        </PortalProvider>
      </body>
    </html>
  );
}
