"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { normalizePath } from "@/lib/normalize-path";

function sendMetric(kind: "view" | "click", key: string) {
  try {
    const payload = JSON.stringify({ kind, key });
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/analytics", blob);
    } else {
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Never affect user interaction
  }
}

export function AnalyticsTracker() {
  const pathname = normalizePath(usePathname());
  const lastTrackedPath = useRef<string>("");

  // Track page views on route change (skips /admin)
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;
    sendMetric("view", pathname);
  }, [pathname]);

  // Passive click tracker for key portal actions (WhatsApp shares, drill-downs, AI, Support)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const link = target.closest("a");
      if (link) {
        const href = link.getAttribute("href") || "";
        if (href.includes("wa.me")) {
          sendMetric("click", "whatsapp_share");
        } else if (href.startsWith("/municipal/")) {
          sendMetric("click", "open_municipal_page");
        } else if (href.startsWith("/districts/")) {
          sendMetric("click", "open_district_page");
        } else if (href.startsWith("/mandal/")) {
          sendMetric("click", "open_mandal_page");
        } else if (href.startsWith("/result/")) {
          sendMetric("click", "open_result_page");
        } else if (href === "/telangana") {
          sendMetric("click", "switch_telangana");
        } else if (href === "/support") {
          sendMetric("click", "open_support");
        } else if (href === "/ai") {
          sendMetric("click", "open_ai_page");
        }
        return;
      }
      const btn = target.closest("button");
      if (btn) {
        const text = (btn.textContent || "").toLowerCase();
        if (text.includes("verdict ai") || text.includes("తీర్పు ai") || text.includes("ai చాట్")) {
          sendMetric("click", "open_verdict_ai");
        } else if (text.includes("whatsapp") || text.includes("వాట్సాప్")) {
          sendMetric("click", "whatsapp_card");
        }
      }
    };
    document.addEventListener("click", onClick, { passive: true });
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
