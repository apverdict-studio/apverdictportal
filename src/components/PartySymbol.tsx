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
  if (party === "AIMIM") return te ? "గాలిపటం" : "Kite";
  const s = SYMBOLS[party];
  return s ? (te ? s.te : s.en) : null;
}

export function PartySymbol({ party, size = "sm", className = "" }: { party: PartyCode; size?: keyof typeof SIZES; className?: string }) {
  if (party === "AIMIM") {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-label="Kite — election symbol"
        role="img"
        className={`inline-block shrink-0 rounded bg-white p-0.5 ring-1 ring-black/10 ${SIZES[size]} ${className}`}
      >
        <polygon points="12,2.5 20,10.5 12,18.5 4,10.5" fill="none" stroke="#006A4E" strokeWidth="1.9" />
        <line x1="12" y1="2.5" x2="12" y2="18.5" stroke="#006A4E" strokeWidth="1.3" />
        <line x1="4" y1="10.5" x2="20" y2="10.5" stroke="#006A4E" strokeWidth="1.3" />
        <path d="M12 18.5 Q14 20.5 11.5 22" fill="none" stroke="#006A4E" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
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
