import { google } from "@ai-sdk/google";
import { createDataStreamResponse, streamText, tool } from "ai";
import { z } from "zod";
import {
  buildLocalAnalystReply,
  summarizeRaceForTool,
} from "@/lib/ai-analyst";
import { getAllRaces, getStatewideTallies } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

// Circuit breaker: if Gemini free-tier quota hits 429 during a 100K surge,
// bypass external API for 60s and serve instant zero-cost local streaming!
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

  const hasGeminiKey = Boolean(
    process.env.GOOGLE_GENERATIVE_AI_API_KEY &&
      process.env.GOOGLE_GENERATIVE_AI_API_KEY.trim().length > 0 &&
      Date.now() > geminiCooldownUntil
  );

  // 1. Real Gemini Streaming via Vercel AI SDK when API key is configured & healthy
  if (hasGeminiKey) {
    try {
      const result = streamText({
        model: google("gemini-2.5-flash"),
        system: `You are Verdict AI (తీర్పు AI), the neutral, non-partisan Andhra Pradesh election data analyst for APVerdict.com (ప్రజాతీర్పు).
- Always stay 100% factual, unbiased, and neutral across all parties (TDP, YSRCP, JSP, BJP, INC, Independents).
- Respond in ${lang === "te" ? "Telugu (with clean numbers and crisp markdown bullets)" : "English (include Telugu place names where helpful)"} unless the user writes in the other language, in which case match the user's language.
- ALWAYS call the provided tools to fetch exact numbers before answering — never fabricate vote counts.
- If a specific village is not in the database, say so honestly and suggest searching by district or checking sec.ap.gov.in.`,
        messages: sanitizedMessages,
        maxSteps: 3,
        tools: {
          searchElectionResults: tool({
            description:
              "Search Andhra Pradesh villages, gram panchayats, municipal mayors, ZPTC/MPTC, Assembly, and Lok Sabha election results by name, district, candidate, or party.",
            parameters: z.object({
              query: z
                .string()
                .describe("Village, constituency, district, or candidate name"),
              type: z
                .enum([
                  "panchayat",
                  "municipal",
                  "mptc_zptc",
                  "assembly",
                  "loksabha",
                ])
                .optional(),
            }),
            execute: async ({ query, type }) => {
              const found = await getAllRaces({ query, type });
              return {
                races: found.slice(0, 4).map(summarizeRaceForTool),
              };
            },
          }),
          getStatewideSummary: tool({
            description:
              "Get statewide party-wise seat tally, vote share, and turnout for AP Panchayat, Municipal, MPTC/ZPTC, Assembly (175), or Lok Sabha (25).",
            parameters: z.object({
              type: z.enum([
                "panchayat",
                "municipal",
                "mptc_zptc",
                "assembly",
                "loksabha",
              ]),
            }),
            execute: async ({ type }) => {
              const tallies = getStatewideTallies();
              return { tally: tallies[type] };
            },
          }),
        },
        onError: () => {
          geminiCooldownUntil = Date.now() + 60_000;
        },
      });

      return result.toDataStreamResponse();
    } catch {
      geminiCooldownUntil = Date.now() + 60_000;
    }
  }

  // 2. Zero-Key High-Accuracy Local Streaming Engine using Vercel AI SDK protocol
  const reply = buildLocalAnalystReply(lastUserMsg.content, allRaces, lang);

  return createDataStreamResponse({
    execute: async (dataStream) => {
      if (reply.toolName !== "none" && reply.toolResult) {
        const toolCallId = `call_${Date.now()}`;
        dataStream.write(
          `9:${JSON.stringify({
            toolCallId,
            toolName: reply.toolName,
            args: { query: lastUserMsg.content },
          })}\n`
        );
        dataStream.write(
          `a:${JSON.stringify({
            toolCallId,
            result: reply.toolResult,
          })}\n`
        );
      }

      const chunks = reply.text.match(/.{1,24}/gs) ?? [reply.text];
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
