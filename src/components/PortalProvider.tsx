"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { Language } from "@/types/election";

interface PortalContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  aiOpen: boolean;
  aiSeedPrompt: string | null;
  openAI: (prompt?: string) => void;
  closeAI: () => void;
  clearAISeed: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("te");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [aiOpen, setAiOpen] = useState(false);
  const [aiSeedPrompt, setAiSeedPrompt] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("apverdict_lang");
      if (savedLang === "en" || savedLang === "te") {
        setLangState(savedLang);
        document.documentElement.lang = savedLang;
      }
      // ?theme=dark|light in the URL (for sharing / previews) wins over the saved preference, without saving it.
      const urlTheme = new URLSearchParams(window.location.search).get("theme");
      const savedTheme = urlTheme === "dark" || urlTheme === "light" ? urlTheme : localStorage.getItem("apverdict_theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem("apverdict_lang", next);
    } catch {
      // Ignore
    }
  };

  const toggleLang = () => setLang(lang === "te" ? "en" : "te");

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("apverdict_theme", next);
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const openAI = (prompt?: string) => {
    if (prompt) setAiSeedPrompt(prompt);
    setAiOpen(true);
  };

  const closeAI = () => setAiOpen(false);
  const clearAISeed = () => setAiSeedPrompt(null);

  return (
    <PortalContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        theme,
        toggleTheme,
        aiOpen,
        aiSeedPrompt,
        openAI,
        closeAI,
        clearAISeed,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error("usePortal must be used within PortalProvider");
  }
  return ctx;
}
