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
      <strong key={j} className="font-bold text-ink">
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
            className="my-2 max-w-full overflow-x-auto rounded-xl border border-line bg-surface"
          >
            <table className="w-full text-left text-[11px]">
              <thead className="bg-surface-muted font-extrabold text-slate-700 dark:text-slate-200">
                <tr>
                  {header.map((h, ci) => (
                    <th key={ci} className="whitespace-nowrap px-2 py-1.5">
                      {renderInlineBold(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {body.map((r, ri) => (
                  <tr key={ri} className="hover:bg-surface-muted/70">
                    {r.map((cell, ci) => (
                      <td
                        key={ci}
                        className={`whitespace-nowrap px-2 py-1 ${ci === 0 ? "font-bold text-ink" : "font-mono-num text-slate-700 dark:text-slate-300"}`}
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
        <h3 key={`h-${i}`} className="mt-1 text-sm font-black text-ink">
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
      <div className="mt-2.5 grid min-w-0 w-full gap-2">
        {races.map((r) => {
          const party = r.leader ? PARTIES[r.leader.party] : PARTIES.OTH;
          const rawTitle = isTe ? r.titleTe : r.titleEn;
          const titleWithYear =
            r.year && !rawTitle.includes(String(r.year))
              ? `${rawTitle} (${r.year})`
              : rawTitle;
          return (
            <Link
              key={r.slug}
              href={`/result/${r.slug}`}
              onClick={onNavigate}
              className="group flex min-w-0 w-full items-center justify-between gap-2.5 overflow-hidden rounded-xl border border-line bg-surface p-2.5 transition hover:border-[#0070f2]/50 hover:shadow-sm sm:p-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: party.color }}
                  />
                  <span className="truncate text-xs font-extrabold text-ink group-hover:text-accent-text">
                    {titleWithYear}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 break-words text-[11px] leading-snug text-ink-muted">
                  {r.leader
                    ? `${isTe ? r.leader.nameTe : r.leader.nameEn} · ${isTe ? party.shortTe : party.shortEn} · ${formatNumber(r.leader.votes)} (${r.leader.voteShare}%)`
                    : isTe
                      ? r.subtitleTe
                      : r.subtitleEn}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 text-right">
                <div>
                  <div className="font-mono-num whitespace-nowrap text-xs font-black text-emerald-600 dark:text-emerald-400">
                    +{formatNumber(r.margin)}
                  </div>
                  {r.turnout > 0 && <div className="text-[10px] text-slate-400">{r.turnout}%</div>}
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-[#0070f2] dark:text-[#4da6ff]" />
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
      <div className="mt-2.5 rounded-xl border border-line bg-surface p-3">
        <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-ink">
          <span>{isTe ? tally.titleTe : tally.titleEn}</span>
          <span className="font-mono-num text-accent-text">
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
                  <span className="font-mono-num text-ink">
                    {formatNumber(total)} ({s.voteShare}%)
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-strong">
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
      className={`flex flex-col bg-surface ${
        mode === "page"
          ? "h-[calc(100vh-8.5rem)] rounded-2xl border border-line shadow-sm"
          : "h-full"
      }`}
    >
      {/* SAP Joule-inspired Gradient Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-[#5D36FF] via-[#7858FF] to-[#A100C2] px-4 pb-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] text-white shadow-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/30 backdrop-blur-xs">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-sm font-extrabold text-white">
                {isTe ? "తీర్పు AI విశ్లేషకుడు" : "Verdict AI Analyst"}
              </h2>
              <span className="shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white">
                {isTe ? "లైవ్ AI" : "Live AI"}
              </span>
            </div>
            <p className="truncate text-[11px] text-purple-100/90">
              {isTe
                ? "మీ గ్రామం, జిల్లాల శాతం & 2019–2024 పోలికలు అడగండి"
                : "Ask village results, district %, or 2019 vs 2024 swings"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-purple-100 hover:bg-white/15 hover:text-white"
              title="Reset chat"
              aria-label="Reset chat"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          {mode === "drawer" && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"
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
        className="flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-3 py-4 sm:px-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-accent-text">
              <Sparkles className="h-6 w-6" />
            </div>
            <h3 className="text-base font-extrabold text-ink">
              {isTe
                ? "ఏపీ ఎన్నికల డేటాను AI తో అడగండి"
                : "Instant AP Election Intelligence"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-ink-muted">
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
                  className="rounded-full border border-line bg-surface-muted px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#0070f2]/50 hover:bg-amber-50 dark:text-slate-200 dark:hover:border-[#0070f2]/60/60"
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
              className={`flex min-w-0 w-full gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.role !== "user" && (
                <div className="mt-0.5 hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-amber-400 sm:flex dark:bg-amber-500/20">
                  <Bot className="h-4 w-4" />
                </div>
              )}
              <div
                className={`min-w-0 overflow-hidden rounded-2xl px-3 py-2.5 text-xs leading-relaxed sm:px-3.5 ${
                  m.role === "user"
                    ? "max-w-[85%] bg-accent font-semibold text-accent-fg"
                    : "flex-1 border border-line/80 bg-surface-muted text-slate-700 dark:text-slate-200 sm:max-w-[88%]"
                }`}
              >
                <div className="space-y-1 break-words">{renderMarkdownLite(m.content)}</div>

                {/* Generative UI Tool Invocations */}
                {m.toolInvocations?.map((inv) => {
                  if (inv.state !== "result") {
                    return (
                      <div
                        key={inv.toolCallId}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-accent-text"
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
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-strong text-slate-700 dark:text-slate-200">
                  <User className="h-4 w-4" />
                </div>
              )}
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0070f2] dark:text-[#4da6ff]" />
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

      {/* Input Form (16px font prevents iOS auto-zoom; shrink-0 keeps Send button inside viewport) */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-line px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex w-full items-center gap-2 rounded-xl border border-line bg-surface-muted px-3 py-1.5 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20">
          <input
            value={input}
            onChange={handleInputChange}
            placeholder={
              isTe
                ? "మీ ఊరు, మండలం లేదా నియోజకవర్గం అడగండి..."
                : "Ask about a village, Sarpanch, Mayor, or MLA seat..."
            }
            className="min-w-0 flex-1 bg-transparent py-1.5 text-base text-ink outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-fg transition hover:bg-accent-hover disabled:opacity-40"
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
    <div className="fixed inset-0 z-50 flex h-[100dvh] w-full justify-end overflow-hidden bg-slate-950/60 backdrop-blur-xs">
      <div className="hidden flex-1 sm:block" onClick={closeAI} />
      <aside className="h-[100dvh] w-full max-w-full border-l border-line shadow-2xl sm:max-w-md">
        <VerdictAIChat mode="drawer" onClose={closeAI} />
      </aside>
    </div>
  );
}
