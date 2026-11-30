import { google } from "@ai-sdk/google";
import { createDataStreamResponse, streamText, tool } from "ai";
import { z } from "zod";
import {
  getAllDistricts,
  getAllRaces,
  getRaceMargin,
  getStatewideTallies,
} from "@/lib/db";
import { formatNumber, PARTIES } from "@/lib/parties";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { ElectionRace, ElectionType } from "@/types/election";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

// Circuit breaker: if Gemini free-tier quota hits 429 during a 100K surge,
// bypass external API for 60s and serve instant zero-cost local streaming!
let geminiCooldownUntil = 0;

const TELUGU_REGEX = /[\u0C00-\u0C7F]/;

function summarizeRaceForTool(race: ElectionRace) {
  const { leader, runnerUp, margin } = getRaceMargin(race);
  return {
    slug: race.slug,
    type: race.type,
    year: race.year,
    titleEn: race.titleEn,
    titleTe: race.titleTe,
    subtitleEn: race.subtitleEn,
    subtitleTe: race.subtitleTe,
    districtEn: race.districtEn,
    districtTe: race.districtTe,
    status: race.status,
    turnout: race.turnout,
    votesPolled: race.votesPolled,
    totalVoters: race.totalVoters,
    isSampleData: Boolean(race.isSampleData),
    margin,
    leader: leader
      ? {
          nameEn: leader.nameEn,
          nameTe: leader.nameTe,
          party: leader.party,
          votes: leader.votes,
          voteShare: leader.voteShare,
        }
      : null,
    runnerUp: runnerUp
      ? {
          nameEn: runnerUp.nameEn,
          nameTe: runnerUp.nameTe,
          party: runnerUp.party,
          votes: runnerUp.votes,
          voteShare: runnerUp.voteShare,
        }
      : null,
    previous: race.previous ?? null,
    candidates: race.candidates.slice(0, 3),
  };
}

function buildLocalAnalystReply(
  query: string,
  races: ElectionRace[],
  lang: "te" | "en"
) {
  const q = query.toLowerCase();
  const isTe = lang === "te" || TELUGU_REGEX.test(query);
  const tallies = getStatewideTallies();
  const districts = getAllDistricts();

  // Check if user asks for statewide standings / 2024 / panchayat / municipal / lok sabha
  const wantsTally =
    q.includes("tally") ||
    q.includes("overall") ||
    q.includes("statewide") ||
    q.includes("total seats") ||
    q.includes("party tally") ||
    q.includes("మొత్తం") ||
    q.includes("సీట్లు") ||
    q.includes("కూటమి") ||
    q.includes("nda");

  const wantsMargin =
    q.includes("margin") ||
    q.includes("highest") ||
    q.includes("closest") ||
    q.includes("narrow") ||
    q.includes("మెజారిటీ") ||
    q.includes("ఉత్కంఠ");

  // Search matching races by tokens (exclude generic years/words so specific place names win cleanly)
  const tokens = q
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(
      (t) =>
        t.length >= 2 &&
        ![
          "the",
          "and",
          "for",
          "result",
          "results",
          "show",
          "me",
          "what",
          "who",
          "won",
          "in",
          "of",
          "ap",
          "election",
          "elections",
          "tell",
          "give",
          "about",
          "vs",
          "compare",
          "comparison",
          "swing",
          "2019",
          "2024",
          "2026",
        ].includes(t)
    );

  let matchedRaces: ElectionRace[] = [];
  if (tokens.length > 0) {
    matchedRaces = races
      .map((race) => {
        const hay = [
          race.titleEn,
          race.titleTe,
          race.districtEn,
          race.districtTe,
          race.mandalEn,
          race.mandalTe,
          race.villageEn,
          race.villageTe,
          race.type,
          String(race.year),
          ...race.candidates.flatMap((c) => [c.nameEn, c.nameTe, c.party]),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const score = tokens.reduce(
          (acc, tok) => acc + (hay.includes(tok) ? 1 : 0),
          0
        );
        return { race, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((x) => x.race);
  }

  // Filter by explicit election type keyword if no specific place matched
  if (matchedRaces.length === 0) {
    if (q.includes("sarpanch") || q.includes("panchayat") || q.includes("village") || q.includes("సర్పంచ్") || q.includes("పంచాయతీ")) {
      matchedRaces = races.filter((r) => r.type === "panchayat").slice(0, 4);
    } else if (q.includes("mayor") || q.includes("municipal") || q.includes("gvmc") || q.includes("vmc") || q.includes("మేయర్")) {
      matchedRaces = races.filter((r) => r.type === "municipal").slice(0, 3);
    } else if (q.includes("zptc") || q.includes("mptc") || q.includes("జెడ్పీటీసీ")) {
      matchedRaces = races.filter((r) => r.type === "mptc_zptc").slice(0, 3);
    } else if (q.includes("lok sabha") || q.includes("loksabha") || q.includes("mp") || q.includes("లోక్")) {
      matchedRaces = races.filter((r) => r.type === "loksabha").slice(0, 3);
    } else if (q.includes("assembly") || q.includes("mla") || q.includes("అసెంబ్లీ")) {
      matchedRaces = races.filter((r) => r.type === "assembly").slice(0, 4);
    }
  }

  if (wantsMargin && matchedRaces.length === 0) {
    const sortedByMargin = [...races].sort(
      (a, b) => getRaceMargin(b).margin - getRaceMargin(a).margin
    );
    const closest = [...races].sort(
      (a, b) => getRaceMargin(a).margin - getRaceMargin(b).margin
    )[0];
    const biggest = sortedByMargin[0];
    matchedRaces = [biggest, closest].filter(Boolean);
    const text = isTe
      ? `**అత్యధిక & అతి స్వల్ప మెజారిటీలు (APVerdict విశ్లేషణ):**\n\n- **అత్యధిక మెజారిటీ:** ${biggest.titleTe} — **${getRaceMargin(biggest).leader?.nameTe}** (${PARTIES[getRaceMargin(biggest).leader?.party || "OTH"].shortTe}) **${formatNumber(getRaceMargin(biggest).margin)}** ఓట్ల భారీ ఆధిక్యం.\n- **అతి ఉత్కంఠ పోరు:** ${closest.titleTe} — ప్రస్తుతం కేవలం **${formatNumber(getRaceMargin(closest).margin)}** ఓట్ల తేడాతో పోరు కొనసాగుతోంది.\n\nకింది ఇంటరాక్టివ్ కార్డులపై క్లిక్ చేసి పూర్తి వివరాలు & WhatsApp కార్డ్ చూడండి.`
      : `**Biggest & Closest Margins on APVerdict:**\n\n- **Biggest Margin:** **${biggest.titleEn}** — **${getRaceMargin(biggest).leader?.nameEn}** (${getRaceMargin(biggest).leader?.party}) won by **${formatNumber(getRaceMargin(biggest).margin)}** votes.\n- **Tightest Contest:** **${closest.titleEn}** — separated by just **${formatNumber(getRaceMargin(closest).margin)}** votes.\n\nTap any live card below for full ward/round breakdowns and downloadable WhatsApp cards.`;
    return {
      text,
      toolName: "searchElectionResults" as const,
      toolResult: { races: matchedRaces.map(summarizeRaceForTool) },
    };
  }

  if (matchedRaces.length > 0 && !wantsTally) {
    const top = matchedRaces[0];
    const { leader, runnerUp, margin } = getRaceMargin(top);
    const party = leader ? PARTIES[leader.party] : null;
    const prevLineEn = top.previous
      ? ` In ${top.previous.year}, ${top.previous.winnerNameEn} (${top.previous.party}) won by ${formatNumber(top.previous.margin)} votes.`
      : "";
    const prevLineTe = top.previous
      ? ` ${top.previous.year}లో ${top.previous.winnerNameTe} (${PARTIES[top.previous.party].shortTe}) ${formatNumber(top.previous.margin)} ఓట్ల మెజారిటీతో గెలిచారు.`
      : "";

    const text = isTe
      ? `**${top.titleTe}** (${top.subtitleTe}) ఫలితం:\n\n- **ముందంజ / విజేత:** **${leader?.nameTe}** (${party?.shortTe}) — **${formatNumber(leader?.votes ?? 0)}** ఓట్లు (${leader?.voteShare}%)\n- **సమీప ప్రత్యర్థి:** ${runnerUp?.nameTe ?? "—"} — ${formatNumber(runnerUp?.votes ?? 0)} ఓట్లు\n- **మెజారిటీ:** **${formatNumber(margin)} ఓట్లు** · **పోలింగ్:** ${top.turnout}%${prevLineTe}`
      : `**${top.titleEn}** (${top.subtitleEn}):\n\n- **Winner / Leader:** **${leader?.nameEn}** (${party?.shortEn}) with **${formatNumber(leader?.votes ?? 0)}** votes (${leader?.voteShare}%)\n- **Runner-up:** ${runnerUp?.nameEn ?? "—"} with ${formatNumber(runnerUp?.votes ?? 0)} votes\n- **Margin:** **${formatNumber(margin)} votes** · **Turnout:** ${top.turnout}%${prevLineEn}`;

    return {
      text,
      toolName: "searchElectionResults" as const,
      toolResult: { races: matchedRaces.map(summarizeRaceForTool) },
    };
  }

  // Statewide summary fallback
  const targetType: ElectionType = q.includes("lok")
    ? "loksabha"
    : q.includes("panchayat") || q.includes("sarpanch") || q.includes("పంచాయతీ")
      ? "panchayat"
      : q.includes("municipal") || q.includes("mayor") || q.includes("మున్సిపల్")
        ? "municipal"
        : q.includes("zptc") || q.includes("mptc")
          ? "mptc_zptc"
          : "assembly";

  const tally = tallies[targetType];
  const matchedDistrict = districts.find(
    (d) =>
      q.includes(d.nameEn.toLowerCase()) ||
      q.includes(d.nameTe) ||
      q.includes(d.slug)
  );

  if (matchedDistrict) {
    const distRaces = races
      .filter((r) => r.districtSlug === matchedDistrict.slug)
      .slice(0, 4);
    const text = isTe
      ? `**${matchedDistrict.nameTe} జిల్లా (${matchedDistrict.regionTe}) ప్రొఫైల్:**\n\n- **అసెంబ్లీ స్థానాలు:** ${matchedDistrict.assemblySeats} · **మండలాలు:** ${matchedDistrict.mandals} · **పంచాయతీలు:** ${matchedDistrict.panchayats}\n- **మొత్తం ఓటర్లు:** ~${matchedDistrict.votersLakhs} లక్షలు\n\nఈ జిల్లాలో అందుబాటులో ఉన్న తాజా ఫలితాలను కింద చూడండి.`
      : `**${matchedDistrict.nameEn} District (${matchedDistrict.regionEn}) Overview:**\n\n- **Assembly Seats:** ${matchedDistrict.assemblySeats} · **Mandals:** ${matchedDistrict.mandals} · **Gram Panchayats:** ${matchedDistrict.panchayats}\n- **Electorate:** ~${matchedDistrict.votersLakhs}L voters\n\nExplore live and historical races from ${matchedDistrict.nameEn} below.`;
    return {
      text,
      toolName: "searchElectionResults" as const,
      toolResult: { races: distRaces.map(summarizeRaceForTool) },
    };
  }

  const lines = tally.standings
    .map((s) => {
      const p = PARTIES[s.party];
      return isTe
        ? `- **${p.shortTe}:** ${formatNumber(s.won + s.leading)} (${s.voteShare}% ఓటు శాతం)`
        : `- **${p.shortEn} (${p.nameEn}):** ${formatNumber(s.won + s.leading)} seats (${s.voteShare}% vote share)`;
    })
    .join("\n");

  const text = isTe
    ? `**${tally.titleTe}**\n${tally.subtitleTe}\n\n${lines}\n\nమీ గ్రామం, మున్సిపాలిటీ లేదా నియోజకవర్గం పేరు (ఉదా: *"ఉండవల్లి"*, *"మంగళగిరి"*, *"పిఠాపురం"*, *"విశాఖ మేయర్"*) అడగండి!`
    : `**${tally.titleEn}**\n${tally.subtitleEn}\n\n${lines}\n\nTry asking about a specific village, mayor race, or constituency — e.g., *"Undavalli Sarpanch"*, *"Mangalagiri 2024 vs 2019"*, *"Visakhapatnam GVMC Mayor"*, or *"closest margin"*.`;

  return {
    text,
    toolName: "getStatewideSummary" as const,
    toolResult: { tally },
  };
}

const chatRequestSchema = z.object({
  lang: z.enum(["te", "en"]).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(500),
      })
    )
    .min(1)
    .max(20),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`chat:${ip}`, 18, 60 * 1000);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        error: "Rate limit reached — please wait a moment before asking again.",
      }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  const rawBody = await req.text();
  if (rawBody.length > 12_000) {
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

  const messages = parsedChat.data.messages.slice(-8);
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
- Clearly distinguish between certified 2024 ECI Assembly/Lok Sabha results and 2026 local-body live preview data.`,
        messages,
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
      // Activate 60s circuit breaker and seamlessly fall through to zero-cost local engine
      geminiCooldownUntil = Date.now() + 60_000;
    }
  }

  // 2. Zero-Key Local Streaming Engine using official Vercel AI SDK data stream protocol!
  const lastUserMsg =
    [...messages].reverse().find((m: { role: string }) => m.role === "user")
      ?.content ?? "";

  const reply = buildLocalAnalystReply(String(lastUserMsg), allRaces, lang);

  return createDataStreamResponse({
    execute: async (dataStream) => {
      const toolCallId = `call_${Date.now()}`;

      // Emit a real Vercel AI SDK tool call + result so the frontend renders Generative UI cards!
      dataStream.write(
        `9:${JSON.stringify({
          toolCallId,
          toolName: reply.toolName,
          args: { query: String(lastUserMsg) },
        })}\n`
      );
      dataStream.write(
        `a:${JSON.stringify({
          toolCallId,
          result: reply.toolResult,
        })}\n`
      );

      // Stream text smoothly in small chunks for a crisp real-time feel
      const chunks = reply.text.match(/.{1,18}/gs) ?? [reply.text];
      for (const chunk of chunks) {
        dataStream.write(`0:${JSON.stringify(chunk)}\n`);
        await new Promise((r) => setTimeout(r, 12));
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
