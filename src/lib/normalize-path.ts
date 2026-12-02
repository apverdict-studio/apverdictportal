/**
 * `usePathname()` can report the home page as "/index" when Vercel serves its cached (ISR) prerender
 * (the page's flight data carries `"c":["","index"]`). Treat that, and an empty path, as "/".
 */
export function normalizePath(pathname: string | null | undefined): string {
  if (!pathname || pathname === "/index") return "/";
  return pathname.endsWith("/index") ? pathname.slice(0, -"/index".length) || "/" : pathname;
}
