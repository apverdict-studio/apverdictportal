"use client";

import type { PartyCode } from "@/types/election";

interface Props {
  party: PartyCode;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  xs: "h-3.5 w-5",
  sm: "h-4 w-6",
  md: "h-5 w-8",
  lg: "h-7 w-11",
  xl: "h-10 w-16",
};

/**
 * Party flags. Real flag images from Wikimedia Commons (see /about for licences) for TDP, JSP, BJP, INC and
 * CPI(M). YSRCP uses a clean geometric SVG of its blue-white-green tricolor flag (so it never duplicates
 * the ceiling-fan election symbol next to it). Independents / others keep a neutral drawn marker.
 */
const FLAG_IMAGES: Partial<Record<PartyCode, { src: string; alt: string; contain?: boolean }>> = {
  TDP: { src: "/parties/tdp-flag.png", alt: "Telugu Desam Party flag", contain: true },
  YSRCP: { src: "/parties/ysrcp-flag.png", alt: "YSR Congress Party flag" },
  JSP: { src: "/parties/jsp-flag.png", alt: "Janasena Party flag" },
  BJP: { src: "/parties/bjp-flag.png", alt: "Bharatiya Janata Party flag" },
  INC: { src: "/parties/inc-flag.png", alt: "Indian National Congress flag" },
  BRS: { src: "/parties/brs-flag.png", alt: "Bharat Rashtra Samithi flag" },
  CPI: { src: "/parties/cpi-flag.png", alt: "Communist Party of India flag" },
  CPM: { src: "/parties/cpm-flag.png", alt: "CPI(M) flag" },
};

export function PartyFlag({ party, size = "sm", className = "" }: Props) {
  const cls = `inline-block shrink-0 rounded-[3px] ring-1 ring-black/15 dark:ring-white/20 ${SIZE_MAP[size]} ${className}`;

  const img = FLAG_IMAGES[party];
  if (img) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={img.src}
        alt={img.alt}
        title={img.alt}
        loading="lazy"
        decoding="async"
        className={`${cls} ${img.contain ? "bg-white object-contain p-[1px]" : "object-cover"}`}
      />
    );
  }

  switch (party) {
    case "TDP":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="TDP Flag" role="img">
          <rect width="36" height="24" fill="#F5C400" />
          {/* Stylized Cycle emblem */}
          <circle cx="11.5" cy="15.5" r="4" fill="none" stroke="#111827" strokeWidth="1.7" />
          <circle cx="24.5" cy="15.5" r="4" fill="none" stroke="#111827" strokeWidth="1.7" />
          <path
            d="M11.5 15.5 L17 9.5 L22.5 9.5 L24.5 15.5 M17 9.5 L19 15.5 L11.5 15.5 M21.5 7.5 L24 7.5 M15.5 8 L18.5 8"
            fill="none"
            stroke="#111827"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "YSRCP":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="YSRCP Flag" role="img">
          {/* Authentic YSRCP Blue - White - Green horizontal tricolor */}
          <rect width="36" height="8" y="0" fill="#0052A5" />
          <rect width="36" height="8" y="8" fill="#FFFFFF" />
          <rect width="36" height="8" y="16" fill="#0F7B3A" />
          {/* Crisp centered Ceiling Fan emblem */}
          <rect x="17.1" y="3.2" width="1.8" height="7.2" rx="0.8" fill="#FFFFFF" stroke="#003B7A" strokeWidth="0.45" />
          <path
            d="M18 11.4 L6.8 8.3 L6.2 10.3 L16.9 12.6 Z"
            fill="#0F172A"
          />
          <path
            d="M18 11.4 L29.2 8.3 L29.8 10.3 L19.1 12.6 Z"
            fill="#0F172A"
          />
          <path
            d="M17.3 12.4 L14.4 17.8 L16.4 18.6 L18.8 12.9 Z"
            fill="#0F172A"
          />
          <circle cx="18" cy="11.8" r="2.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
        </svg>
      );

    case "JSP":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="Jana Sena Flag" role="img">
          <rect width="36" height="24" fill="#D91E2A" />
          {/* Iconic white 6-pointed star */}
          <polygon
            points="18,4.2 20.1,9.3 25.5,9.3 21.2,12.5 22.8,17.8 18,14.6 13.2,17.8 14.8,12.5 10.5,9.3 15.9,9.3"
            fill="#FFFFFF"
          />
          <circle cx="18" cy="11.8" r="2.1" fill="#D91E2A" />
        </svg>
      );

    case "BJP":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="BJP Flag" role="img">
          <rect width="36" height="24" fill="#FF6B00" />
          <rect width="10" height="24" x="0" fill="#15803D" />
          {/* Stylized white lotus petals */}
          <path
            d="M23 6.5 C24.8 9.5 24.8 13.2 23 15.8 C21.2 13.2 21.2 9.5 23 6.5 Z"
            fill="#FFFFFF"
          />
          <path
            d="M23 15.5 C20 14.8 18 12.4 18.2 9.4 C20.4 10.6 22 12.6 23 15.5 Z"
            fill="#FFFFFF"
            opacity="0.92"
          />
          <path
            d="M23 15.5 C26 14.8 28 12.4 27.8 9.4 C25.6 10.6 24 12.6 23 15.5 Z"
            fill="#FFFFFF"
            opacity="0.92"
          />
          <rect x="18.5" y="16.4" width="9" height="1.5" rx="0.7" fill="#FFFFFF" />
        </svg>
      );

    case "INC":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="Congress Flag" role="img">
          <rect width="36" height="8" y="0" fill="#FF9933" />
          <rect width="36" height="8" y="8" fill="#FFFFFF" />
          <rect width="36" height="8" y="16" fill="#138808" />
          <circle cx="18" cy="12" r="2.6" fill="none" stroke="#0284C7" strokeWidth="1.4" />
        </svg>
      );

    case "CPM":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="CPM Flag" role="img">
          <rect width="36" height="24" fill="#991B1B" />
          <polygon
            points="18,6 19.6,10.5 24.3,10.5 20.5,13.2 22,17.8 18,15 14,17.8 15.5,13.2 11.7,10.5 16.4,10.5"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "BRS":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="BRS Flag" role="img">
          <rect width="36" height="24" fill="#E91E63" />
          {/* Clean white car silhouette emblem */}
          <path
            d="M8.5 14.5 L11 10.2 L22.5 10.2 L26.5 13.2 L28.5 14.5 L28.5 16.5 L7.5 16.5 L7.5 14.5 Z"
            fill="#FFFFFF"
          />
          <circle cx="12.5" cy="17" r="2.2" fill="#880E4F" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="24" cy="17" r="2.2" fill="#880E4F" stroke="#FFFFFF" strokeWidth="1" />
        </svg>
      );

    case "AIMIM":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="AIMIM Flag" role="img">
          <rect width="36" height="24" fill="#006A4E" />
          {/* Clean white kite emblem */}
          <polygon points="18,4.5 25,11.5 18,18.5 11,11.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <line x1="18" y1="4.5" x2="18" y2="18.5" stroke="#FFFFFF" strokeWidth="1.2" />
          <line x1="11" y1="11.5" x2="25" y2="11.5" stroke="#FFFFFF" strokeWidth="1.2" />
          <path d="M18 18.5 L16 21 L20 21 Z" fill="#FFFFFF" />
        </svg>
      );

    case "CPI":
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="CPI Flag" role="img">
          <rect width="36" height="24" fill="#DC2626" />
          <circle cx="18" cy="12" r="5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M15 15 L21 9" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case "IND":
    default:
      return (
        <svg viewBox="0 0 36 24" className={cls} aria-label="Others & Independent Candidates" role="img">
          <rect width="36" height="24" fill="#1E293B" />
          {/* Clean civic ballot box & ballot paper emblem */}
          <rect x="8.5" y="11" width="19" height="9.5" rx="1.5" fill="none" stroke="#F8FAFC" strokeWidth="1.7" />
          <line x1="12.5" y1="11" x2="23.5" y2="11" stroke="#1E293B" strokeWidth="2.2" />
          <rect x="13.5" y="4.2" width="9" height="7.6" rx="1" fill="#F8FAFC" />
          <path
            d="M15.8 8 L17.4 9.5 L20.4 6.4"
            fill="none"
            stroke="#1E293B"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
