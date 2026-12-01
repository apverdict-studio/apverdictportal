"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import {
  Sparkles,
  Send,
  X,
  ArrowUpRight,
  Bot,
  User,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { formatNumber, PARTIES } from "@/lib/parties";
import type { PartyCode, StatewideTally } from "@/types/election";
import { usePortal } from "@/components/PortalProvider";

interface ToolRaceItem {
  slug: string;
  year: number;
  titleEn: string;
  titleTe: string;
  subtitleEn: string;
  subtitleTe: string;
  turnout: number;
  margin: number;
  status: string;
  leader: {
    nameEn: string;
    nameTe: string;
    party: PartyCode;
    votes: number;
    voteShare: number;
  } | null;
}

const STARTER_PROMPTS = {
  te: [
    "జిల్లాల వారీగా పార్టీల శాతం (2026 పంచాయతీ)",
    "గాలివీడు సర్పంచ్ ఎవరు గెలిచారు?",
    "అనంతపురం జిల్లా పంచాయతీ ఫలితాలు",
    "మంగళగిరి 2024 vs 2019 పోలిక",
    "పిఠాపురం 2024 ఫలితం చూపించు",
  ],
  en: [
    "District-wise party percentages (2026 Panchayat)",
    "Galiveedu sarpanch results",
    "Which district has highest TDP & YSRCP %?",
    "Who won Mangalagiri 2024?",
    "AP Panchayat 2026 statewide summary",
  ],
};

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, j) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={j} className="font-bold text-slate-900 dark:text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={j}>{part}</span>
    )
  );
}

function renderMarkdownLite(text: string) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      blocks.push(<div key={`sp-${i}`} className="h-1.5" />);
      i++;
      continue;
    }

    // Markdown table block (| col | col |)
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|") && lines[i].trim().endsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseRow = (l: string) =>
        l
          .slice(1, -1)
          .split("|")
          .map((c) => c.trim());
      const rows = tableLines
        .filter((l) => !/^\|[\s:-]+(\|[\s:-]+)*\|$/.test(l))
        .map(parseRow);
      if (rows.length > 0) {
        const [header, ...body] = rows;
        blocks.push(
          <div
            key={`tbl-${i}`}
            className="my-2 overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-950/60"
          >
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-50 font-extrabold text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <tr>
                  {header.map((h, ci) => (
                    <th key={ci} className="whitespace-nowrap px-2 py-1.5">
                      {renderInlineBold(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {body.map((r, ri) => (
                  <tr key={ri} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                    {r.map((cell, ci) => (
                      <td
                        key={ci}
                        className={`whitespace-nowrap px-2 py-1 ${ci === 0 ? "font-bold text-slate-900 dark:text-white" : "font-mono-num text-slate-700 dark:text-slate-300"}`}
                      >
                        {renderInlineBold(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }

    if (trimmed.startsWith("### ")) {
      blocks.push(
        <h3 key={`h-${i}`} className="mt-1 text-sm font-black text-slate-950 dark:text-white">
          {renderInlineBold(trimmed.slice(4))}
        </h3>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith("- ")) {
      blocks.push(
        <div key={`b-${i}`} className="flex items-start gap-2 pl-1">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7B2FF7]" />
          <span>{renderInlineBold(trimmed.slice(2))}</span>
        </div>
      );
      i++;
      continue;
    }

    blocks.push(<p key={`p-${i}`}>{renderInlineBold(trimmed)}</p>);
    i++;
  }

  return blocks;
}

function GenerativeElectionCards({
  toolName,
  result,
  isTe,
  onNavigate,
}: {
  toolName: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  result: any;
  isTe: boolean;
  onNavigate?: () => void;
}) {
  if (toolName === "searchElectionResults" && Array.isArray(result?.races)) {
    const races = result.races as ToolRaceItem[];
    if (races.length === 0) return null;
    return (
      <div className="mt-2.5 grid gap-2">
        {races.map((r) => {
          const party = r.leader ? PARTIES[r.leader.party] : PARTIES.OTH;
          return (
            <Link
              key={r.slug}
              href={`/result/${r.slug}`}
              onClick={onNavigate}
              className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-amber-400 hover:shadow-sm dark:border-slate-700/80 dark:bg-slate-900/90"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: party.color }}
                  />
                  <span className="truncate text-xs font-extrabold text-slate-900 group-hover:text-amber-600 dark:text-white dark:group-hover:text-amber-400">
                    {isTe ? r.titleTe : r.titleEn} ({r.year})
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {r.leader
                    ? `${isTe ? r.leader.nameTe : r.leader.nameEn} · ${isTe ? party.shortTe : party.shortEn} · ${formatNumber(r.leader.votes)} (${r.leader.voteShare}%)`
                    : isTe
                      ? r.subtitleTe
                      : r.subtitleEn}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-right">
                <div>
                  <div className="font-mono-num text-xs font-black text-emerald-600 dark:text-emerald-400">
                    +{formatNumber(r.margin)}
                  </div>
                  <div className="text-[10px] text-slate-400">{r.turnout}%</div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-amber-500" />
              </div>
            </Link>
          );
        })}
      </div>
    );
  }

  if (toolName === "getStatewideSummary" && result?.tally) {
    const tally = result.tally as StatewideTally;
    return (
      <div className="mt-2.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700/80 dark:bg-slate-900/90">
        <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-slate-900 dark:text-white">
          <span>{isTe ? tally.titleTe : tally.titleEn}</span>
          <span className="font-mono-num text-amber-600 dark:text-amber-400">
            {tally.declaredSeats}/{tally.totalSeats}
          </span>
        </div>
        <div className="space-y-2">
          {tally.standings.map((s) => {
            const p = PARTIES[s.party];
            const total = s.won + s.leading;
            const pct = Math.min(100, (total / Math.max(tally.totalSeats, 1)) * 100);
            return (
              <div key={s.party}>
                <div className="mb-0.5 flex justify-between text-[11px] font-semibold">
                  <span className="text-slate-700 dark:text-slate-200">
                    {isTe ? p.shortTe : p.shortEn}
                  </span>
                  <span className="font-mono-num text-slate-900 dark:text-white">
                    {formatNumber(total)} ({s.voteShare}%)
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(4, pct)}%`, backgroundColor: p.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}

export function VerdictAIChat({
  mode = "drawer",
  onClose,
}: {
  mode?: "drawer" | "page";
  onClose?: () => void;
}) {
  const { lang, aiSeedPrompt, clearAISeed } = usePortal();
  const isTe = lang === "te";
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    append,
    setMessages,
    status,
    error,
  } = useChat({
    api: "/api/chat",
    body: { lang },
  });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (aiSeedPrompt) {
      const prompt = aiSeedPrompt;
      clearAISeed();
      append({ role: "user", content: prompt });
    }
  }, [aiSeedPrompt, clearAISeed, append]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const prompts = isTe ? STARTER_PROMPTS.te : STARTER_PROMPTS.en;

  return (
    <div
      className={`flex flex-col bg-white dark:bg-[#0b1120] ${
        mode === "page"
          ? "h-[calc(100vh-8.5rem)] rounded-2xl border border-slate-200 shadow-sm dark:border-slate-800"
          : "h-full"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#5D36FF] via-[#8A2BE2] to-[#C837AB] text-white shadow-md shadow-purple-500/30">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {isTe ? "తీర్పు AI విశ్లేషకుడు" : "Verdict AI Analyst"}
              </h2>
              <span className="rounded-full bg-purple-500/15 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                {isTe ? "లైవ్ AI" : "Live AI"}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isTe
                ? "మీ గ్రామం, మెజారిటీ & 2019–2024 పోలికలు అడగండి"
                : "Ask village results, margins, or 2019 vs 2024 swings in Telugu or English"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              title="Reset chat"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          {mode === "drawer" && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close AI drawer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      {/* Message Stream */}
      <div
        ref={scrollRef}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              {isTe
                ? "ఏపీ ఎన్నికల డేటాను AI తో అడగండి"
                : "Instant AP Election Intelligence"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {isTe
                ? "గ్రామ పంచాయతీ నుండి పార్లమెంట్ వరకు — ఏ ఊరి ఫలితమైనా తెలుగు లేదా ఇంగ్లీషులో అడగండి."
                : "Ask about any AP village Sarpanch, Municipal Mayor, ZPTC, MLA, or MP result in Telugu or English."}
            </p>
            <div className="mt-5 flex max-w-md flex-wrap justify-center gap-2">
              {prompts.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => append({ role: "user", content: p })}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-amber-500/60"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.role !== "user" && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-amber-400 dark:bg-amber-500/20">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "bg-slate-900 font-semibold text-white dark:bg-amber-500 dark:text-slate-950"
                    : "border border-slate-200/80 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200"
                }`}
              >
                <div className="space-y-1">{renderMarkdownLite(m.content)}</div>

                {/* Generative UI Tool Invocations */}
                {m.toolInvocations?.map((inv) => {
                  if (inv.state !== "result") {
                    return (
                      <div
                        key={inv.toolCallId}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300"
                      >
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>
                          {isTe ? "ఫలితాలు పరిశీలిస్తోంది..." : "Fetching election results..."}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <GenerativeElectionCards
                      key={inv.toolCallId}
                      toolName={inv.toolName}
                      result={inv.result}
                      isTe={isTe}
                      onNavigate={mode === "drawer" ? onClose : undefined}
                    />
                  );
                })}
              </div>
              {m.role === "user" && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
            <span>{isTe ? "విశ్లేషిస్తోంది..." : "Streaming verdict..."}</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {isTe
              ? "తాత్కాలిక లోపం వచ్చింది — దయచేసి మళ్ళీ ప్రయత్నించండి."
              : `Unable to fetch response (${error.message || "please try again"}).`}
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-200 p-3 dark:border-slate-800"
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-900">
          <input
            value={input}
            onChange={handleInputChange}
            placeholder={
              isTe
                ? "మీ ఊరు, మండలం లేదా నియోజకవర్గం అడగండి..."
                : "Ask about a village, Sarpanch, Mayor, or MLA seat..."
            }
            className="flex-1 bg-transparent py-1.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white transition hover:bg-slate-800 disabled:opacity-40 dark:bg-amber-500 dark:text-slate-950"
            aria-label="Send prompt"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}

export function VerdictAIDrawer() {
  const { aiOpen, closeAI } = usePortal();
  if (!aiOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
      <div className="flex-1" onClick={closeAI} />
      <aside className="h-full w-full max-w-md border-l border-slate-200 shadow-2xl dark:border-slate-800">
        <VerdictAIChat mode="drawer" onClose={closeAI} />
      </aside>
    </div>
  );
}
