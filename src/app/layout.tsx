import type { Metadata } from "next";
import Script from "next/script";
import { Anek_Telugu, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { PortalProvider } from "@/components/PortalProvider";
import { SupportBanner } from "@/components/SupportBanner";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { VerdictAIDrawer } from "@/components/VerdictAIChat";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import { SITE_URL } from "@/lib/site";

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

const siteUrl = SITE_URL;
const adsenseClient = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim();
const hasAdsense = /^ca-pub-\d{10,20}$/.test(adsenseClient);

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ManaElectionResults.com – AP & Telangana Election Results | మన ఎన్నికల ఫలితాలు",
    template: "%s | ManaElectionResults.com",
  },
  description:
    "Independent Andhra Pradesh & Telangana election results portal — Panchayat to Parliament. Instant AP village Sarpanch (13,208 GPs), Municipal, ZPTC/MPTC, AP Assembly (175), Telangana Assembly (119) & Lok Sabha (42) results with AI analysis.",
  keywords: [
    "Telugu election results",
    "ManaElectionResults",
    "Mana Election Results",
    "మన ఎన్నికల ఫలితాలు",
    "AP election results",
    "Telangana election results",
    "AP panchayat results 2026",
    "AP sarpanch election results",
    "Telangana assembly results",
    "తెలుగు ఎన్నికల ఫలితాలు",
    "ఏపీ ఎన్నికల ఫలితాలు",
    "తెలంగాణ ఎన్నికల ఫలితాలు",
    "ప్రజల తీర్పు, ప్రజల కోసం.",
  ],
  openGraph: {
    type: "website",
    siteName: "ManaElectionResults · మన ఎన్నికల ఫలితాలు",
    title: "ManaElectionResults – మన ఎన్నికల ఫలితాలు | ప్రజల తీర్పు, ప్రజల కోసం.",
    description:
      "Search AP & Telangana villages, mandals, and constituencies in seconds. Live counting, margins, historical swings & Verdict AI.",
    images: [{ url: "/api/og", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ManaElectionResults – మన ఎన్నికల ఫలితాలు | ప్రజల తీర్పు, ప్రజల కోసం.",
    description: "Panchayat to Parliament — instant AP & Telangana election results.",
    images: ["/api/og"],
  },
  ...(hasAdsense ? { other: { "google-adsense-account": adsenseClient } } : {}),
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
      <body className="min-h-screen overflow-x-hidden pb-20 md:pb-0">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "ManaElectionResults.com · మన ఎన్నికల ఫలితాలు",
              alternateName: ["మన ఎన్నికల ఫలితాలు", "Mana Election Results"],
              url: siteUrl,
              inLanguage: ["te", "en"],
              description:
                "Independent Andhra Pradesh & Telangana election results portal covering Gram Panchayat Sarpanch, Municipal, GHMC, MPTC/ZPTC, Assembly and Lok Sabha results.",
            }),
          }}
        />
        {hasAdsense && (
          <Script
            id="adsense-init"
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient}`}
            crossOrigin="anonymous"
          />
        )}
        <PortalProvider>
          <AnalyticsTracker />
          <SupportBanner />
          <Navbar />
          <main>{children}</main>
          <SiteFooter />
          <VerdictAIDrawer />
        </PortalProvider>
      </body>
    </html>
  );
}
