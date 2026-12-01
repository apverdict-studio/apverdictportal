/**
 * Server-side validation for results written through the Counting Room, the CSV bulk upload
 * and the Google Sheet sync. One schema, so the three entry paths cannot drift apart.
 */
import { z } from "zod";
import { safeText } from "@/lib/security";

export const RESULT_STATUSES = [
  "declared",
  "leading",
  "counting",
  "unopposed",
  "upcoming",
  "deferred",
] as const;

export const candidateSchema = z.object({
  id: z.string().min(1).max(64),
  nameEn: safeText(1, 120),
  nameTe: safeText(1, 120),
  party: z.enum(["TDP", "YSRCP", "JSP", "BJP", "INC", "CPM", "IND", "OTH"]),
  votes: z.number().int().min(0).max(50_000_000),
  voteShare: z.number().min(0).max(100),
  isWinner: z.boolean().optional(),
  isLeading: z.boolean().optional(),
  noteEn: safeText(1, 200).optional(),
  noteTe: safeText(1, 200).optional(),
});

export const sourceSchema = z.object({
  kind: z.enum(["official", "media"]),
  label: safeText(2, 120),
  url: z
    .string()
    .trim()
    .max(500)
    .url()
    .refine((u) => u.startsWith("https://"), { message: "Source link must start with https://" })
    .optional(),
});

export const raceSchema = z
  .object({
    id: z.string().min(1).max(100),
    slug: z.string().min(2).max(96).regex(/^[a-z0-9-]+$/),
    type: z.enum(["panchayat", "municipal", "mptc_zptc", "assembly", "loksabha"]),
    subType: z.enum(["mayor", "corporator", "ward", "zptc", "mptc"]).optional(),
    year: z.number().int().min(2009).max(2035),
    phase: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    titleEn: safeText(2, 140),
    titleTe: safeText(2, 140),
    subtitleEn: safeText(2, 180),
    subtitleTe: safeText(2, 180),
    districtSlug: z.string().min(1).max(60).regex(/^[a-z0-9-]+$/),
    districtEn: safeText(1, 80),
    districtTe: safeText(1, 80),
    mandalEn: safeText(1, 80).optional(),
    mandalTe: safeText(1, 80).optional(),
    villageEn: safeText(1, 120).optional(),
    villageTe: safeText(1, 120).optional(),
    // 0 = not known. Never estimate an electorate.
    totalVoters: z.number().int().min(0).max(50_000_000),
    votesPolled: z.number().int().min(0).max(50_000_000),
    turnout: z.number().min(0).max(100),
    status: z.enum(RESULT_STATUSES),
    roundsCounted: z.number().int().min(0).max(200).optional(),
    totalRounds: z.number().int().min(1).max(200).optional(),
    isSampleData: z.literal(false).optional(),
    source: sourceSchema,
    candidates: z.array(candidateSchema).max(25),
    highlightsEn: z.array(safeText(1, 240)).max(6).optional(),
    highlightsTe: z.array(safeText(1, 240)).max(6).optional(),
  })
  .superRefine((r, ctx) => {
    if (r.status !== "deferred" && r.status !== "upcoming" && r.candidates.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "At least one candidate is required.", path: ["candidates"] });
    }
    if (r.type === "panchayat" && r.year === 2026 && !r.phase) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "2026 Panchayat results need a phase (1, 2 or 3).", path: ["phase"] });
    }
    if (r.type === "municipal" && r.year === 2026 && !["mayor", "corporator", "ward"].includes(r.subType ?? "")) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "2026 Municipal results need a post: mayor, corporator or ward.", path: ["subType"] });
    }
    if (r.type === "mptc_zptc" && r.year === 2026 && !["zptc", "mptc"].includes(r.subType ?? "")) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "2026 Parishad results need a post: zptc or mptc.", path: ["subType"] });
    }
    if (r.totalVoters > 0 && r.votesPolled > r.totalVoters) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Votes polled cannot exceed total voters.", path: ["votesPolled"] });
    }
  });

export function describeZodError(err: z.ZodError, prefix = ""): string {
  return err.issues
    .slice(0, 5)
    .map((i) => `${prefix}${i.path.join(".") || "race"}: ${i.message}`)
    .join(" · ");
}
