import type { MetadataRoute } from "next";

/**
 * Normal search engines may index the public results pages. AI training / answer crawlers may not:
 * they are listed by their published user-agent names. (robots.txt is honoured by reputable crawlers;
 * it is a request, not an enforcement mechanism.)
 */
const AI_CRAWLERS = [
  "GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-Web", "Claude-SearchBot", "Claude-User", "anthropic-ai",
  "CCBot", "Google-Extended", "GoogleOther", "PerplexityBot", "Perplexity-User", "Bytespider", "Amazonbot",
  "Applebot-Extended", "meta-externalagent", "FacebookBot", "cohere-ai", "cohere-training-data-crawler", "Diffbot",
  "YouBot", "AI2Bot", "Ai2Bot-Dolma", "omgili", "Timpibot", "ImagesiftBot", "DuckAssistBot", "MistralAI-User",
];

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://apverdictportal.vercel.app").replace(/\/$/, "");
  return {
    rules: [
      { userAgent: AI_CRAWLERS, disallow: "/" },
      { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
