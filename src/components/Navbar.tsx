"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { normalizePath } from "@/lib/normalize-path";
import {
  Sparkles,
  Heart,
  MapPin,
  Home,
  Sun,
  Moon,
  Languages,
} from "lucide-react";
import { usePortal } from "@/components/PortalProvider";

export function Navbar() {
  const pathname = normalizePath(usePathname());
  const { lang, toggleLang, theme, toggleTheme, openAI } = usePortal();
  const isTe = lang === "te";

  const navItems = [
    { href: "/", labelEn: "AP Live", labelTe: "ఏపీ లైవ్", icon: Home },
    { href: "/telangana", labelEn: "Telangana", labelTe: "తెలంగాణ", icon: MapPin },
    // Verdict AI is opened from the single "Ask Verdict AI" button (works on every page).
    { href: "/support", labelEn: "Support", labelTe: "మద్దతు", icon: Heart },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line/80 bg-page/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand Logo */}
          <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0070f2] via-[#5b5ef2] to-[#9b3fe0] text-white shadow-sm shadow-[#0070f2]/30 ring-1 ring-white/20 transition-transform group-hover:scale-105">
              <span className="text-sm font-black tracking-tight">ME</span>
              <span className="live-dot absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-[#071226]" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1">
                <span className="truncate text-sm font-extrabold tracking-tight text-[#121a2e] dark:text-white sm:text-base">
                  ManaElectionResults
                </span>
                <span className="hidden rounded-full bg-[#0070f2]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0064d9] dark:bg-[#4da6ff]/15 dark:text-[#4da6ff] sm:inline-block">
                  .com
                </span>
              </div>
              <div className="truncate font-telugu text-[10px] font-semibold text-ink-muted sm:text-[11px]">
                మన ఎన్నికల ఫలితాలు · ప్రజల తీర్పు, ప్రజల కోసం.
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const isSupport = item.href === "/support";
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isSupport
                      ? active
                        ? "bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400/50"
                        : "border border-emerald-500/50 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                      : active
                      ? "bg-accent text-accent-fg shadow-sm shadow-accent/25"
                      : "text-[#434f68] hover:bg-surface-strong hover:text-[#121a2e] dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isSupport ? (active ? "fill-white text-white" : "fill-emerald-600 text-emerald-600 dark:fill-emerald-400 dark:text-emerald-400") : ""}`} />
                  <span>{isTe ? item.labelTe : item.labelEn}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => openAI()}
              className="hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-[#5D36FF] via-[#7858FF] to-[#A100C2] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-md shadow-[#5D36FF]/30 ring-1 ring-[#7858FF]/50 transition hover:-translate-y-0.5 hover:brightness-110 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-white" />
              <span>{isTe ? "AI విశ్లేషణ" : "Ask Verdict AI"}</span>
            </button>

            {/* 1-Tap Bilingual Toggle */}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-surface-muted px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:border-slate-300 hover:bg-surface-strong dark:text-slate-100"
              aria-label="Toggle Telugu and English"
            >
              <Languages className="h-3.5 w-3.5 text-[#0070f2] dark:text-[#4da6ff]" />
              <span>{isTe ? "EN" : "తెలుగు"}</span>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface-muted text-slate-700 transition hover:bg-surface-strong dark:text-slate-200"
              aria-label="Toggle dark mode"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (4 thumb-friendly >=44px targets + iOS safe-area padding) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-line/90 bg-surface/95 px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-lg md:hidden"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const isSupport = item.href === "/support";
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-semibold ${
                isSupport
                  ? active
                    ? "bg-emerald-600 text-white"
                    : "text-emerald-600 dark:text-emerald-400"
                  : active
                  ? "text-accent-text"
                  : "text-ink-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{isTe ? item.labelTe : item.labelEn}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => openAI()}
          className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-extrabold text-[#5D36FF] dark:text-[#b48cff]"
          aria-label={isTe ? "తీర్పు AI తెరవండి" : "Open Verdict AI"}
        >
          <Sparkles className="h-4 w-4" />
          <span>{isTe ? "తీర్పు AI" : "Verdict AI"}</span>
        </button>
      </nav>
    </>
  );
}
