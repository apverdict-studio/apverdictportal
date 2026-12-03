import { unstable_cache } from "next/cache";

export interface LiveWebUpdate {
  id: string;
  title: string;
  source: string;
  link: string;
  publishedAt: string;
  lang: "te" | "en";
}

const RSS_FEEDS: Array<{ url: string; lang: "te" | "en" }> = [
  {
    url: "https://news.google.com/rss/search?q=Andhra+Pradesh+Panchayat+Election+Results+2026+OR+AP+Sarpanch+Results&hl=en-IN&gl=IN&ceid=IN:en",
    lang: "en",
  },
  {
    url: "https://news.google.com/rss/search?q=%E0%B0%86%E0%B0%82%E0%B0%A7%E0%B1%8D%E0%B0%B0%E0%B0%AA%E0%B1%8D%E0%B0%B0%E0%B0%A6%E0%B1%87%E0%B0%B6%E0%B1%8D+%E0%B0%AA%E0%B0%82%E0%B0%9A%E0%B0%BE%E0%B0%AF%E0%B0%A4%E0%B1%80+%E0%B0%8E%E0%B0%A8%E0%B1%8D%E0%B0%A8%E0%B0%BF%E0%B0%95%E0%B0%B2+%E0%B0%AB%E0%B0%B2%E0%B0%BF%E0%B0%A4%E0%B0%BE%E0%B0%B2%E0%B1%81&hl=te&gl=IN&ceid=IN:te",
    lang: "te",
  },
];

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function parseRssItems(xml: string, lang: "te" | "en"): LiveWebUpdate[] {
  const items: LiveWebUpdate[] = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];

  for (let i = 0; i < Math.min(itemMatches.length, 8); i++) {
    const block = itemMatches[i];
    const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    const linkRaw = block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] ?? "";
    const pubDateRaw = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? "";
    const sourceRaw = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] ?? "";

    const fullTitle = decodeXmlEntities(titleRaw);
    const link = decodeXmlEntities(linkRaw);
    if (!fullTitle || !link.startsWith("https://")) continue;

    // Google News titles often end with " - Source Name"
    let source = decodeXmlEntities(sourceRaw);
    let cleanTitle = fullTitle;
    if (!source && fullTitle.includes(" - ")) {
      const idx = fullTitle.lastIndexOf(" - ");
      source = fullTitle.slice(idx + 3).trim();
      cleanTitle = fullTitle.slice(0, idx).trim();
    } else if (source && fullTitle.endsWith(` - ${source}`)) {
      cleanTitle = fullTitle.slice(0, -(source.length + 3)).trim();
    }

    const parsedDate = pubDateRaw ? new Date(pubDateRaw) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    items.push({
      id: `${lang}-${i}-${Buffer.from(cleanTitle.slice(0, 24)).toString("base64url")}`,
      title: cleanTitle.slice(0, 180),
      source: (source || "AP Election Desk").slice(0, 60),
      link,
      publishedAt,
      lang,
    });
  }

  return items;
}

async function fetchLiveWebUpdatesUncached(): Promise<LiveWebUpdate[]> {
  const settled = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(feed.url, {
          signal: controller.signal,
          headers: {
            "User-Agent": "ManaElectionResultsBot/1.0 (+https://manaelectionresults.com)",
            Accept: "application/rss+xml, application/xml, text/xml",
          },
          next: { revalidate: 18000 }, // 5 h
        });
        if (!res.ok) return [];
        const xml = await res.text();
        return parseRssItems(xml, feed.lang);
      } finally {
        clearTimeout(timeout);
      }
    })
  );

  const combined: LiveWebUpdate[] = [];
  for (const r of settled) {
    if (r.status === "fulfilled") combined.push(...r.value);
  }

  // Sort newest first
  combined.sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return combined.slice(0, 12);
}

// Cached for 15 minutes across all visitors (news headlines don't need faster refresh, and each
// refresh is a Vercel Runtime Cache write). Zero per-visitor external latency or rate-limit risk.
export const getLiveWebUpdates = unstable_cache(
  fetchLiveWebUpdatesUncached,
  ["apverdict-live-web-updates-v1"],
  {
    revalidate: 18000, // 5 h: elections are over
    tags: ["live-web-updates"],
  }
);
