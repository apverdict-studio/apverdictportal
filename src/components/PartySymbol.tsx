import type { PartyCode } from "@/types/election";

/**
 * Official ECI election symbols (what voters see on the ballot / EVM), from Wikimedia Commons —
 * licences listed on /about. Not shown for sarpanch polls, which are held without party symbols.
 */
const SYMBOLS: Partial<Record<PartyCode, { src: string; en: string; te: string }>> = {
  TDP: { src: "/parties/tdp-symbol.png", en: "Bicycle", te: "సైకిల్" },
  YSRCP: { src: "/parties/ysrcp-symbol.png", en: "Ceiling fan", te: "ఫ్యాన్" },
  JSP: { src: "/parties/jsp-symbol.png", en: "Glass tumbler", te: "గాజు గ్లాసు" },
  BJP: { src: "/parties/bjp-symbol.png", en: "Lotus", te: "కమలం" },
  INC: { src: "/parties/inc-symbol.png", en: "Hand", te: "హస్తం" },
  BRS: { src: "/parties/brs-symbol.png", en: "Car", te: "కారు" },
  CPI: { src: "/parties/cpi-symbol.png", en: "Ears of corn and sickle", te: "కంకి కొడవలి" },
  CPM: { src: "/parties/cpm-symbol.png", en: "Hammer, sickle & star", te: "సుత్తి కొడవలి నక్షత్రం" },
};

const SIZES = { xs: "h-4 w-4", sm: "h-5 w-5", md: "h-7 w-7", lg: "h-10 w-10" } as const;

export function partySymbolName(party: PartyCode, te = false): string | null {
  const s = SYMBOLS[party];
  return s ? (te ? s.te : s.en) : null;
}

export function PartySymbol({ party, size = "sm", className = "" }: { party: PartyCode; size?: keyof typeof SIZES; className?: string }) {
  const s = SYMBOLS[party];
  if (!s) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={s.src}
      alt={`${s.en} — election symbol`}
      title={`Election symbol: ${s.en}`}
      loading="lazy"
      decoding="async"
      className={`inline-block shrink-0 rounded bg-white object-contain p-0.5 ring-1 ring-black/10 ${SIZES[size]} ${className}`}
    />
  );
}
