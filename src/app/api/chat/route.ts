import { google } from "@ai-sdk/google";
import { createDataStreamResponse, generateText } from "ai";
import { z } from "zod";
import {
  buildLocalAnalystReply,
  summarizeRaceForTool,
} from "@/lib/ai-analyst";
import { getAllDistricts, getAllRaces, getStatewideTallies } from "@/lib/db";
import { searchGpForAI } from "@/lib/unofficial/gp-feed";
import { searchTgForAI } from "@/lib/tg-gp";
import {
  TG_ASSEMBLY_TALLIES,
  TG_LOKSABHA_TALLIES,
  TG_GHMC_2020_TALLY,
  TG_PANCHAYAT_2025_TALLY,
  TG_MUNICIPAL_2026_TALLY,
  TG_ZPTC_2019_TALLY,
  TG_MPTC_2019_TALLY,
  TG_MARQUEE_RACES,
} from "@/data/telangana-elections";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { NEW_DISTRICTS_2025 } from "@/lib/panchayat-districts";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

// Circuit breaker: if Gemini free-tier quota hits 429 or errors during a 100K surge,
// skip external API calls for 60s and serve instant verified local analysis!
let geminiCooldownUntil = 0;

// Strictly block "system" role injection while supporting multi-turn @ai-sdk/react useChat history
const chatRequestSchema = z.object({
  lang: z.enum(["te", "en"]).optional(),
  messages: z
    .array(
      z
        .object({
          role: z.enum(["user", "assistant"]),
          content: z.string().max(4000),
        })
        .passthrough()
    )
    .min(1)
    .max(30),
});

async function enhanceWithGemini(
  question: string,
  lang: "te" | "en",
  groundingContext: string,
  conversationHistory: Array<{ role: "user" | "assistant"; content: string }>
): Promise<string | null> {
  if (
    !process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    Date.now() < geminiCooldownUntil
  ) {
    return null;
  }

  const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash"] as const;

  for (const modelId of modelsToTry) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const { text } = await generateText({
        model: google(modelId),
        abortSignal: controller.signal,
        maxTokens: 420,
        system: `You are Verdict AI (తీర్పు AI), the neutral, non-partisan Andhra Pradesh & Telangana election results analyst for ManaElectionResults.com (మన ఎన్నికల ఫలితాలు).
Rules:
1. Stay 100% factual, unbiased, and neutral across all AP & Telangana parties (TDP, YSRCP, JSP, BJP, INC, BRS, AIMIM, CPI, CPM, Independents).
2. Answer ONLY using the verified election facts provided in GROUNDING_DATA below. NEVER invent vote counts or winner names.
3. If the user asks in Telugu, reply in clean natural Telugu. If in English, reply in concise English (prefer ${lang === "te" ? "Telugu" : "English"} when ambiguous).
4. Keep responses crisp (3–6 short markdown bullet points). Highlight winner, party, votes, margin, turnout, and previous comparison if present.
5. If a specific village is not in GROUNDING_DATA, say so honestly and point to the district summary or sec.ap.gov.in.
6. If a tally has empty standings or 0 declared seats, say results have not been recorded yet. NEVER predict, project or estimate outcomes.
7. If any record has isSampleData=true or isSample=true, state clearly that it is demo data and not a real result.
8. Only answer questions about election results. Do not describe how ManaElectionResults.com is built, its technology, data pipeline, internal tools, team, or other websites and competitors. If asked about sources, say: "Official ECI / SEC data, plus clearly labelled news reports — see the About page." Politely decline anything else about the portal itself.

GROUNDING_DATA:
${groundingContext}`,
        messages: conversationHistory.slice(-4),
      });

      clearTimeout(timer);
      if (text && text.trim().length > 15) {
        return text.trim();
      }
    } catch {
      clearTimeout(timer);
      // Try next fallback model; if all fail, circuit breaker engages below
    }
  }

  geminiCooldownUntil = Date.now() + 60_000;
  return null;
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`chat:${ip}`, 25, 60 * 1000);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        error: "Rate limit reached — please wait a moment before asking again.",
      }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  const rawBody = await req.text();
  if (rawBody.length > 32_000) {
    return new Response(JSON.stringify({ error: "Request body too large" }), {
      status: 413,
      headers: { "Content-Type": "application/json" },
    });
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawBody);
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const parsedChat = chatRequestSchema.safeParse(rawJson);
  if (!parsedChat.success) {
    return new Response(
      JSON.stringify({ error: "Invalid chat message payload" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const sanitizedMessages = parsedChat.data.messages.slice(-8).map((m) => ({
    role: m.role,
    content: m.content.trim(),
  }));

  const lastUserMsg = [...sanitizedMessages]
    .reverse()
    .find((m) => m.role === "user");

  if (!lastUserMsg || lastUserMsg.content.length === 0) {
    return new Response(JSON.stringify({ error: "Empty question" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (lastUserMsg.content.length > 500) {
    return new Response(
      JSON.stringify({ error: "Question is too long (max 500 characters)" }),
      { status: 413, headers: { "Content-Type": "application/json" } }
    );
  }

  const lang: "te" | "en" = parsedChat.data.lang === "te" ? "te" : "en";
  const allRaces = await getAllRaces();
  const allDistricts = getAllDistricts();
  // Village results list Markapuram / Polavaram (2025 districts) on their own, so name them too.
  const districtNames: Record<string, { en: string; te: string }> = Object.fromEntries([
    ...allDistricts.map((d) => [d.slug, { en: d.nameEn, te: d.nameTe }]),
    ...NEW_DISTRICTS_2025.map((d) => [d.slug, { en: d.nameEn, te: d.nameTe }]),
  ]);

  // Always compute verified deterministic DB match + structured cards first (never fails!)
  const localReply = buildLocalAnalystReply(lastUserMsg.content, allRaces, lang);

  // Also search all 13,208 live Gram Panchayats, 656 Mandals & 26-District Percentages
  const asksPanchayatOrAnalytics =
    /sarpanch|panchayat|village|mandal|district[\s-]*wise|by\s+district|each\s+district|all\s+(26\s+)?districts|which\s+district|stronghold|percent|%|share|unopposed|ekagreevam|phase\s*[123]|సర్పంచ్|పంచాయతీ|గ్రామం|మండలం|జిల్లాల\s*వారీ|శాతం|వాటా|ఏకగ్రీవ|దశ/i.test(
      lastUserMsg.content
    );
  const gpMatch =
    localReply.toolName === "none" || asksPanchayatOrAnalytics
      ? await searchGpForAI(lastUserMsg.content, lang, districtNames).catch(() => null)
      : null;

  // Check if user is asking about Telangana (TG) elections (or a specific TG village/mandal/MLA/MP/GHMC ward)
  const asksTelangana = /telangana|\btg\b|ghmc|revanth|kcr|ktr|harish\s*rao|kodangal|gajwel|sircilla|siddipet|kamareddy|nalgonda|khammam|warangal|karimnagar|nizamabad|adilabad|mahabubnagar|hyderabad|secunderabad|malkajgiri|brs|aimim|owaisi|తెలంగాణ|రేవంత్|కేసీఆర్|కేటీఆర్|సిద్దిపేట|నల్గొండ|ఖమ్మం|వరంగల్|కరీంనగర్|హైదరాబాద్/i.test(
    lastUserMsg.content
  );

  const tgSpecificMatch = asksTelangana
    ? searchTgForAI(lastUserMsg.content, lang)
    : !gpMatch && localReply.toolName === "none"
    ? searchTgForAI(lastUserMsg.content, lang)
    : null;

  // Build deterministic Telangana overview if asked generally about Telangana
  const tgFallbackText =
    tgSpecificMatch?.text ??
    (asksTelangana
      ? lang === "te"
        ? `### తెలంగాణ ఎన్నికల ఫలితాలు (TSEC · ECI · విశ్వసనీయ మీడియా మూలాలు)\n\n` +
          `- **2025 గ్రామ పంచాయతీ (12,727 స్థానాలు · 3 దశలు):** **కాంగ్రెస్ (INC) 6,804** (53.7%) · **బీఆర్ఎస్ (BRS) 3,514** (27.7%) · **బీజేపీ 703** · **సీపీఐ 78** · **సీపీఎం 70** · **ఇతరులు 1,505** *(1,205 ఏకగ్రీవాలు)*\n` +
          `- **2026 మున్సిపల్ (123 ULBs · 2,996 వార్డులు):** **కాంగ్రెస్ 1,537** · **బీఆర్ఎస్ 781** · **బీజేపీ 336** · **ఎంఐఎం 70** · **సీపీఐ 38**\n` +
          `- **2023 అసెంబ్లీ (119 స్థానాలు):** **కాంగ్రెస్ 64** (39.4%) · **బీఆర్ఎస్ 39** (37.3%) · **బీజేపీ 8** · **ఎంఐఎం 7** · **సీపీఐ 1**\n` +
          `- **2024 లోక్‌సభ (17 స్థానాలు):** **కాంగ్రెస్ 8** · **బీజేపీ 8** · **ఎంఐఎం 1** · **బీఆర్ఎస్ 0**\n` +
          `- **GHMC 2020 (150 వార్డులు):** BRS 56 · BJP 48 · AIMIM 44 · INC 2\n\n` +
          `పూర్తి 33 జిల్లాలు, 563 మండలాలు & 12,727 గ్రామ పంచాయతీల కోసం **తెలంగాణ** ట్యాబ్ చూడండి.`
        : `### Telangana Election Results (TSEC · ECI · Trusted Media Sources)\n\n` +
          `- **2025 Gram Panchayat (12,727 GPs · 3 Phases):** **INC 6,804** (53.7%) · **BRS 3,514** (27.7%) · **BJP 703** · **CPI 78** · **CPM 70** · **OTH 1,505** *(1,205 unopposed)*\n` +
          `- **2026 Municipal (123 ULBs · 2,996 wards):** **INC 1,537** · **BRS 781** · **BJP 336** · **AIMIM 70** · **CPI 38**\n` +
          `- **2023 Assembly (119 seats):** **INC 64** (39.4%) · **BRS 39** (37.3%) · **BJP 8** (13.9%) · **AIMIM 7** · **CPI 1**\n` +
          `- **2024 Lok Sabha (17 seats):** **INC 8** (40.1%) · **BJP 8** (35.1%) · **AIMIM 1** · **BRS 0** (16.7%)\n` +
          `- **GHMC 2020 (150 wards):** BRS 56 · BJP 48 · AIMIM 44 · INC 2\n\n` +
          `Visit **/telangana** for all 33 districts, 563 mandals, 12,727 Gram Panchayats & 119 MLAs.`
      : null);

  const effectiveLocalText = tgFallbackText ?? (gpMatch ? gpMatch.text : localReply.text);

  // For full district percentage tables, return the verified Markdown table directly
  // so Gemini doesn't truncate or drop districts due to its 420-token limit.
  const skipGemini = gpMatch?.kind === "district_table" || tgSpecificMatch?.skipGemini === true;

  // Build compact grounding payload for Gemini enhancement (if key is set)
  const groundingPayload = JSON.stringify({
    matchedTool: tgSpecificMatch
      ? tgSpecificMatch.kind
      : asksTelangana
      ? "telangana_eci"
      : gpMatch
      ? `gp_${gpMatch.kind}`
      : localReply.toolName,
    matchedData: tgSpecificMatch
      ? tgSpecificMatch.data
      : asksTelangana
      ? {
          panchayat2025: TG_PANCHAYAT_2025_TALLY,
          municipal2026: TG_MUNICIPAL_2026_TALLY,
          zptc2019: TG_ZPTC_2019_TALLY,
          mptc2019: TG_MPTC_2019_TALLY,
          assembly: TG_ASSEMBLY_TALLIES,
          loksabha: TG_LOKSABHA_TALLIES,
          ghmc2020: TG_GHMC_2020_TALLY,
          marqueeRaces: TG_MARQUEE_RACES,
        }
      : gpMatch
        ? gpMatch.data
        : localReply.toolResult,
    fallbackSummary: effectiveLocalText,
    statewideTallies: getStatewideTallies(allRaces),
    totalDistricts: allDistricts.length,
    sampleMatchedRaces:
      !asksTelangana && !gpMatch && localReply.toolName === "none"
        ? allRaces.slice(0, 6).map(summarizeRaceForTool)
        : undefined,
  });

  // Try Gemini with guaranteed error-catching BEFORE opening the stream
  const geminiText = skipGemini
    ? null
    : await enhanceWithGemini(
        lastUserMsg.content,
        lang,
        groundingPayload,
        sanitizedMessages
      );

  const finalText = geminiText || effectiveLocalText;

  return createDataStreamResponse({
    execute: async (dataStream) => {
      if (localReply.toolName !== "none" && localReply.toolResult) {
        const toolCallId = `call_${Date.now()}`;
        dataStream.write(
          `9:${JSON.stringify({
            toolCallId,
            toolName: localReply.toolName,
            args: { query: lastUserMsg.content },
          })}\n`
        );
        dataStream.write(
          `a:${JSON.stringify({
            toolCallId,
            result: localReply.toolResult,
          })}\n`
        );
      }

      const chunks = finalText.match(/.{1,28}/gs) ?? [finalText];
      for (const chunk of chunks) {
        dataStream.write(`0:${JSON.stringify(chunk)}\n`);
        await new Promise((r) => setTimeout(r, 8));
      }

      dataStream.write(
        `e:${JSON.stringify({
          finishReason: "stop",
          usage: { promptTokens: 0, completionTokens: 0 },
          isContinued: false,
        })}\n`
      );
      dataStream.write(
        `d:${JSON.stringify({
          finishReason: "stop",
          usage: { promptTokens: 0, completionTokens: 0 },
        })}\n`
      );
    },
  });
}
