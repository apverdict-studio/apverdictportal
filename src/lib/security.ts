import crypto from "crypto";
import { z } from "zod";

const DANGEROUS_HTML_RE = /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta|img)\b|javascript:|on\w+\s*=/i;

export function safeText(minLen: number, maxLen: number) {
  return z
    .string()
    .trim()
    .min(minLen)
    .max(maxLen)
    .refine((val) => !DANGEROUS_HTML_RE.test(val), {
      message: "Disallowed HTML or script content detected",
    });
}

export function verifySameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) {
    // Non-browser curl / server-to-server calls have no Origin header
    return true;
  }

  const host = req.headers.get("host");
  if (!host) return false;

  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host === host) return true;

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (siteUrl) {
      const allowedHost = new URL(siteUrl).host;
      if (
        parsedOrigin.host === allowedHost ||
        parsedOrigin.host === `www.${allowedHost}`
      ) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export function verifyAdminPin(provided: string): {
  ok: boolean;
  status: number;
  error?: string;
} {
  const configured = process.env.ADMIN_PIN?.trim();
  const isProd = Boolean(process.env.VERCEL);

  if (isProd && (!configured || configured.length < 4)) {
    return {
      ok: false,
      status: 503,
      error: "Admin writes disabled until a secure ADMIN_PIN is configured.",
    };
  }

  const expected = configured || "2026";
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: "Invalid Counting Room PIN" };
  }

  return { ok: true, status: 200 };
}
