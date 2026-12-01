/**
 * Shared CSV → results parser, used by the Counting Room bulk upload (browser) and the
 * Google Sheet auto-sync (server). Client-safe: no Node APIs.
 *
 * Columns (header names are case-insensitive; order does not matter):
 *   type, year, district, mandal_en, mandal_te, title_en, title_te, status,
 *   phase            1|2|3 — required for 2026 panchayat rows
 *   sub_type         mayor|corporator|ward (municipal) · zptc|mptc (parishad)
 *   total_voters     leave blank if not known (never estimate)
 *   source_kind      official|media — REQUIRED
 *   source_label     e.g. "SEC AP bulletin 03-11-2026" or "Eenadu" — REQUIRED
 *   source_url       https link to the bulletin / report (recommended)
 *   c1_name_en, c1_name_te, c1_party, c1_votes … up to c5_*
 */
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  MunicipalSubType,
  ParishadSubType,
  PartyCode,
  ResultStatus,
} from "@/types/election";

export const CSV_TEMPLATE_HEADER = [
  "type", "year", "district", "mandal_en", "mandal_te", "title_en", "title_te", "status", "phase", "sub_type",
  "total_voters", "source_kind", "source_label", "source_url",
  "c1_name_en", "c1_name_te", "c1_party", "c1_votes",
  "c2_name_en", "c2_name_te", "c2_party", "c2_votes",
  "c3_name_en", "c3_name_te", "c3_party", "c3_votes",
].join(",");

/** Template rows are clearly marked EXAMPLE and are rejected if uploaded unchanged. */
export const CSV_TEMPLATE = `${CSV_TEMPLATE_HEADER}
panchayat,2026,guntur,Tenali,తెనాలి,EXAMPLE – replace with real GP name,,declared,1,,,official,SEC AP result sheet (date),https://sec.ap.gov.in/,Candidate 1,,TDP,0,Candidate 2,,YSRCP,0,,,,
municipal,2026,ntr,,,EXAMPLE – Vijayawada Ward 12,,declared,,ward,,media,Newspaper name,https://example.com/report,Candidate 1,,TDP,0,Candidate 2,,YSRCP,0,,,,
`;

const VALID_TYPES: ElectionType[] = ["panchayat", "municipal", "mptc_zptc", "assembly", "loksabha"];
const VALID_STATUS: ResultStatus[] = ["declared", "leading", "counting", "unopposed", "upcoming", "deferred"];
const VALID_PARTIES: PartyCode[] = ["TDP", "YSRCP", "JSP", "BJP", "INC", "CPM", "IND", "OTH"];
const MUNICIPAL_SUB: MunicipalSubType[] = ["mayor", "corporator", "ward"];
const PARISHAD_SUB: ParishadSubType[] = ["zptc", "mptc"];

export function slugifyRace(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 96);
}

/** Slug includes the post / type so e.g. "Kurnool" ZPTC and "Kurnool" Mayor never collide. */
export function raceSlug(titleEn: string, type: ElectionType, year: number, subType?: string) {
  return slugifyRace(`${titleEn}-${subType || type}-${year}`);
}

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function parseRaceCsv(
  csvText: string,
  districts: DistrictInfo[],
  opts: { maxRows?: number; now?: string } = {}
): { races: ElectionRace[]; errors: string[] } {
  const lines = csvText
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return { races: [], errors: ["CSV needs a header row and at least one data row."] };

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const errors: string[] = [];
  const races: ElectionRace[] = [];
  const seen = new Set<string>();
  const now = opts.now ?? new Date().toISOString();
  const maxRows = Math.min(lines.length, (opts.maxRows ?? 500) + 1);

  for (let r = 1; r < maxRows; r++) {
    const cols = parseCsvLine(lines[r]);
    const get = (name: string) => {
      const i = headers.indexOf(name);
      return i >= 0 ? (cols[i] ?? "").trim() : "";
    };
    const row = `Row ${r + 1}`;

    const titleEn = get("title_en");
    if (!titleEn) {
      errors.push(`${row}: missing title_en.`);
      continue;
    }
    if (/^example\b/i.test(titleEn)) {
      errors.push(`${row}: template EXAMPLE row — replace it with a real result or delete it.`);
      continue;
    }

    const rawType = get("type").toLowerCase() as ElectionType;
    if (!VALID_TYPES.includes(rawType)) {
      errors.push(`${row} (${titleEn}): type must be one of ${VALID_TYPES.join(", ")}.`);
      continue;
    }
    const type = rawType;
    const year = Number(get("year"));
    if (!Number.isInteger(year) || year < 2009 || year > 2035) {
      errors.push(`${row} (${titleEn}): invalid year "${get("year")}".`);
      continue;
    }

    const rawDist = get("district");
    const dist = districts.find(
      (d) => d.slug === rawDist.toLowerCase() || d.nameEn.toLowerCase() === rawDist.toLowerCase() || d.nameTe === rawDist
    );
    if (!dist) {
      errors.push(`${row} (${titleEn}): unknown district "${rawDist}".`);
      continue;
    }

    const rawStatus = get("status").toLowerCase() as ResultStatus;
    if (!VALID_STATUS.includes(rawStatus)) {
      errors.push(`${row} (${titleEn}): status must be one of ${VALID_STATUS.join(", ")}.`);
      continue;
    }
    const status = rawStatus;

    const phaseNum = Number(get("phase"));
    const phase = phaseNum === 1 || phaseNum === 2 || phaseNum === 3 ? (phaseNum as 1 | 2 | 3) : undefined;
    const rawSub = get("sub_type").toLowerCase();
    const subType =
      type === "municipal" && MUNICIPAL_SUB.includes(rawSub as MunicipalSubType)
        ? (rawSub as MunicipalSubType)
        : type === "mptc_zptc" && PARISHAD_SUB.includes(rawSub as ParishadSubType)
          ? (rawSub as ParishadSubType)
          : undefined;
    if (year === 2026 && type === "panchayat" && !phase) {
      errors.push(`${row} (${titleEn}): 2026 panchayat rows need phase 1, 2 or 3.`);
      continue;
    }
    if (year === 2026 && (type === "municipal" || type === "mptc_zptc") && !subType) {
      errors.push(
        `${row} (${titleEn}): sub_type must be ${type === "municipal" ? "mayor, corporator or ward" : "zptc or mptc"}.`
      );
      continue;
    }

    const sourceKind = get("source_kind").toLowerCase();
    const sourceLabel = get("source_label");
    const sourceUrl = get("source_url");
    if (sourceKind !== "official" && sourceKind !== "media") {
      errors.push(`${row} (${titleEn}): source_kind must be "official" or "media".`);
      continue;
    }
    if (sourceLabel.length < 2) {
      errors.push(`${row} (${titleEn}): source_label is required (e.g. "SEC AP bulletin 03-11-2026" or the newspaper).`);
      continue;
    }
    if (sourceUrl && !/^https:\/\/\S+$/i.test(sourceUrl)) {
      errors.push(`${row} (${titleEn}): source_url must start with https://`);
      continue;
    }

    const candsRaw: Array<{ nameEn: string; nameTe: string; party: PartyCode; votes: number }> = [];
    let badParty = "";
    for (let n = 1; n <= 5; n++) {
      const nameEn = get(`c${n}_name_en`);
      if (!nameEn) continue;
      const pRaw = get(`c${n}_party`).toUpperCase() as PartyCode;
      if (!VALID_PARTIES.includes(pRaw)) badParty = get(`c${n}_party`) || "(blank)";
      candsRaw.push({
        nameEn,
        nameTe: get(`c${n}_name_te`) || nameEn,
        party: VALID_PARTIES.includes(pRaw) ? pRaw : "OTH",
        votes: Math.max(0, Math.round(Number(get(`c${n}_votes`).replace(/,/g, "")) || 0)),
      });
    }
    if (badParty) {
      errors.push(`${row} (${titleEn}): unknown party "${badParty}" — use ${VALID_PARTIES.join(", ")}.`);
      continue;
    }
    if (candsRaw.length === 0 && status !== "deferred" && status !== "upcoming") {
      errors.push(`${row} (${titleEn}): needs at least candidate 1.`);
      continue;
    }

    const votesPolled = candsRaw.reduce((acc, c) => acc + c.votes, 0);
    const totalVoters = Math.max(0, Math.round(Number(get("total_voters").replace(/,/g, "")) || 0));
    if (totalVoters > 0 && votesPolled > totalVoters) {
      errors.push(`${row} (${titleEn}): candidate votes (${votesPolled}) exceed total_voters (${totalVoters}).`);
      continue;
    }
    const turnout = totalVoters > 0 ? Number(((votesPolled / totalVoters) * 100).toFixed(2)) : 0;
    const final = status === "declared" || status === "unopposed";

    const candidates = [...candsRaw]
      .sort((a, b) => b.votes - a.votes)
      .map((c, i) => ({
        id: `cand-${i + 1}`,
        nameEn: c.nameEn,
        nameTe: c.nameTe,
        party: c.party,
        votes: c.votes,
        voteShare: votesPolled > 0 ? Number(((c.votes / votesPolled) * 100).toFixed(2)) : 0,
        isWinner: final && i === 0,
        isLeading: (status === "leading" || status === "counting") && i === 0,
      }));

    const slug = raceSlug(titleEn, type, year, subType);
    if (seen.has(slug)) {
      errors.push(`${row} (${titleEn}): duplicate of an earlier row in this file.`);
      continue;
    }
    seen.add(slug);

    const titleTe = get("title_te") || titleEn;
    const mandalEn = get("mandal_en") || undefined;
    const mandalTe = get("mandal_te") || mandalEn;
    races.push({
      id: `race-${slug}`,
      slug,
      type,
      subType,
      year,
      phase,
      titleEn,
      titleTe,
      subtitleEn: `${mandalEn ? `${mandalEn} Mandal · ` : ""}${dist.nameEn} District`,
      subtitleTe: `${mandalTe ? `${mandalTe} మండలం · ` : ""}${dist.nameTe} జిల్లా`,
      districtSlug: dist.slug,
      districtEn: dist.nameEn,
      districtTe: dist.nameTe,
      mandalEn,
      mandalTe,
      villageEn: type === "panchayat" ? titleEn : undefined,
      villageTe: type === "panchayat" ? titleTe : undefined,
      totalVoters,
      votesPolled,
      turnout,
      status,
      isSampleData: false,
      source: { kind: sourceKind, label: sourceLabel, url: sourceUrl || undefined },
      updatedAt: now,
      candidates,
    });
  }

  if (lines.length - 1 > (opts.maxRows ?? 500)) {
    errors.push(`Only the first ${opts.maxRows ?? 500} rows were read; split larger files.`);
  }
  return { races, errors };
}
