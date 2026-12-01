import { NextRequest, NextResponse } from "next/server";

/**
 * The Counting Room (/admin) is private: the browser asks for a password before the page loads.
 * Username: anything (e.g. "admin"). Password: ADMIN_PIN.
 * Every write API still checks the PIN on its own as well, so this is a second layer, not the only one.
 */
export const config = { matcher: ["/admin", "/admin/:path*"] };

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/** Constant-time comparison of two equal-length digests. */
function same(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

const challenge = (msg: string) =>
  new NextResponse(msg, {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="TeluguElectionResults Counting Room", charset="UTF-8"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });

export async function middleware(req: NextRequest) {
  const pin = process.env.ADMIN_PIN?.trim();
  const isDev = process.env.NODE_ENV === "development";

  if (!pin || pin.length < 16) {
    if (isDev) return NextResponse.next();
    return new NextResponse("Counting Room is locked until ADMIN_PIN (16+ characters) is configured.", {
      status: 503,
      headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
    });
  }

  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Basic ")) return challenge("Authentication required.");
  let password = "";
  try {
    const decoded = atob(header.slice(6));
    password = decoded.slice(decoded.indexOf(":") + 1);
  } catch {
    return challenge("Authentication required.");
  }
  if (!same(await sha256(password), await sha256(pin))) return challenge("Wrong password.");

  const res = NextResponse.next();
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}
