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

export const MIN_ADMIN_PIN_LENGTH = 16;

export function verifyAdminPin(provided: string): {
  ok: boolean;
  status: number;
  error?: string;
} {
  const configured = process.env.ADMIN_PIN?.trim();
  const isLocalDev = process.env.NODE_ENV === "development";

  // A short PIN is brute-forceable: the rate limiter is per serverless instance,
  // so it cannot stop a distributed guesser. Require a long passphrase outside local dev.
  if (!isLocalDev && (!configured || configured.length < MIN_ADMIN_PIN_LENGTH)) {
    return {
      ok: false,
      status: 503,
      error: `Admin writes disabled until ADMIN_PIN is set to at least ${MIN_ADMIN_PIN_LENGTH} characters.`,
    };
  }

  const expected = configured || "2026";
  // Hash both sides so the comparison is constant-time and does not leak the PIN length.
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: "Invalid Counting Room PIN" };
  }

  return { ok: true, status: 200 };
}
