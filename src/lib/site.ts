/**
 * The portal's public address, used in canonical links, the sitemap, robots.txt and share text.
 * Set NEXT_PUBLIC_SITE_URL in Vercel (e.g. https://manaelectionresults.com) once that domain is connected,
 * then redeploy; until then it falls back to the working Vercel address so shared links never break.
 */
export const SITE_BRAND = "ManaElectionResults";
export const SITE_NAME = "ManaElectionResults.com";
export const SITE_NAME_TE = "మన ఎన్నికల ఫలితాలు";
export const SITE_TAGLINE_TE = "ప్రజల తీర్పు, ప్రజల కోసం.";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.manaelectionresults.com").replace(/\/$/, "");
