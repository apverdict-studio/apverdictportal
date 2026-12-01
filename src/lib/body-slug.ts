/** URL slugs for urban local body pages (/municipal/[slug]). Tiny on purpose: safe for client bundles. */
export function slugifyName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Andhra Pradesh body — same as the per-body summary slug, e.g. "guntur-c-2026". */
export function apBodySlug(kind: "C" | "M" | "NP", name: string): string {
  return `${slugifyName(name)}-${kind.toLowerCase()}-2026`;
}

/** Telangana body, e.g. "tg-karimnagar-c-2026" (prefixed so names shared with AP never collide). */
export function tgBodySlug(kind: "C" | "M", name: string): string {
  return `tg-${slugifyName(name)}-${kind.toLowerCase()}-2026`;
}
