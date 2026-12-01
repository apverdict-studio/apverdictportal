import { google } from "@ai-sdk/google";
import { createDataStreamResponse, generateText } from "ai";
import { z } from "zod";
import {
  buildLocalAnalystReply,
  summarizeRaceForTool,
} from "@/lib/ai-analyst";
import { getAllDistricts, getAllRaces, getStatewideTallies } from "@/lib/db";
import { searchGpForAI } from "@/lib/unofficial/gp-feed";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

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
        system: `You are Verdict AI (తీర్పు AI), the neutral, non-partisan Andhra Pradesh election results analyst for APVerdict.com (ప్రజాతీర్పు).
Rules:
1. Stay 100% factual, unbiased, and neutral across all AP parties (TDP, YSRCP, JSP, BJP, INC, Independents).
2. Answer ONLY using the verified election facts provided in GROUNDING_DATA below. NEVER invent vote counts or winner names.
3. If the user asks in Telugu, reply in clean natural Telugu. If in English, reply in concise English (prefer ${lang === "te" ? "Telugu" : "English"} when ambiguous).
4. Keep responses crisp (3–6 short markdown bullet points). Highlight winner, party, votes, margin, turnout, and previous comparison if present.
5. If a specific village is not in GROUNDING_DATA, say so honestly and point to the district summary or sec.ap.gov.in.
6. If a tally has empty standings or 0 declared seats, say results have not been recorded yet. NEVER predict, project or estimate outcomes.
7. If any record has isSampleData=true or isSample=true, state clearly that it is demo data and not a real result.
8. Only answer questions about election results. Do not describe how APVerdict is built, its technology, data pipeline, internal tools, team, or other websites and competitors. If asked about sources, say: "Official ECI / SEC data, plus clearly labelled news reports — see the About page." Politely decline anything else about the portal itself.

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
  const districtNames = Object.fromEntries(
    allDistricts.map((d) => [d.slug, { en: d.nameEn, te: d.nameTe }])
  );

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

  const effectiveLocalText = gpMatch ? gpMatch.text : localReply.text;

  // For full 26-district percentage tables, return the verified Markdown table directly
  // so Gemini doesn't truncate or drop districts due to its 420-token limit.
  const skipGemini = gpMatch?.kind === "district_table";

  // Build compact grounding payload for Gemini enhancement (if key is set)
  const groundingPayload = JSON.stringify({
    matchedTool: gpMatch ? `gp_${gpMatch.kind}` : localReply.toolName,
    matchedData: gpMatch ? gpMatch.data : localReply.toolResult,
    fallbackSummary: effectiveLocalText,
    statewideTallies: getStatewideTallies(allRaces),
    totalDistricts: allDistricts.length,
    sampleMatchedRaces:
      !gpMatch && localReply.toolName === "none"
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
