import type { Metadata } from "next";
import Script from "next/script";
import { Anek_Telugu, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { PortalProvider } from "@/components/PortalProvider";
import { SupportBanner } from "@/components/SupportBanner";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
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
const adsenseClient = (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim();
const hasAdsense = /^ca-pub-\d{10,20}$/.test(adsenseClient);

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
