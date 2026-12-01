/**
 * Server-side Telangana 2025 Gram Panchayat (12,727 GPs · 563 Mandals · 31 Rural Districts)
 * & GHMC 2020 (150 Wards) indexer + Verdict AI grounding helper.
 *
 * Data attribution:
 *  - TSEC official Sarpanch & GHMC ward results + Eenadu party-backed tallies
 *  - Compiled under MIT License by in-rolls/local_elections_telangana (Gaurav Sood, 2026)
 */
import rawGp from "@/data/tg-gp-2025.json";
import rawGhmc from "@/data/tg-ghmc-2020.json";
import { TG_DISTRICTS } from "@/data/telangana-elections";
import { TG_ASSEMBLY_119, TG_LOKSABHA_17 } from "@/data/tg-constituencies";
import type { PartyCode } from "@/types/election";

export interface TgGpRow {
  districtSlug: string;
  mandalEn: string;
  mandalTe: string;
  villageEn: string;
  villageTe: string;
  winnerEn: string;
  winnerTe: string;
  party: PartyCode | null;
  phase: 1 | 2 | 3;
  unopposed: boolean;
  reserved: string;
  votes: number;
}

export interface TgGhmcWard {
  no: number;
  name: string;
  winner: string;
  party: PartyCode;
  votes: number;
  res: string;
}

export interface TgGpTallyBucket {
  total: number;
  declared: number;
  unopposed: number;
  byParty: Partial<Record<PartyCode, number>>;
}

export interface TgGpTreeMandal {
  en: string;
  te: string;
  total: number;
  declared: number;
  unopposed: number;
  phases: Array<1 | 2 | 3>;
}

export interface TgGpTreeDistrict {
  slug: string;
  nameEn: string;
  nameTe: string;
  total: number;
  declared: number;
  unopposed: number;
  byParty: Partial<Record<PartyCode, number>>;
  mandals: TgGpTreeMandal[];
}

export interface TgGpSummaryBundle {
  totalGps: number;
  declaredGps: number;
  unopposedGps: number;
  byPhase: Record<0 | 1 | 2 | 3, TgGpTallyBucket>;
  byDistrict: Record<string, Record<0 | 1 | 2 | 3, TgGpTallyBucket>>;
  tree: TgGpTreeDistrict[];
}

interface RawPack {
  d: string[];
  p: string[];
  m: Array<[number, string, string]>;
  r: Array<[number, string, string, string, string, number, number, number, string, number]>;
}

const pack = rawGp as unknown as RawPack;
const ghmcWards = rawGhmc as unknown as TgGhmcWard[];

let cachedRows: TgGpRow[] | null = null;
let cachedBundle: TgGpSummaryBundle | null = null;

function emptyBucket(): TgGpTallyBucket {
  return { total: 0, declared: 0, unopposed: 0, byParty: {} };
}

function addToBucket(b: TgGpTallyBucket, party: PartyCode | null, unopposed: boolean) {
  b.total += 1;
  if (party) {
    b.declared += 1;
    b.byParty[party] = (b.byParty[party] ?? 0) + 1;
  }
  if (unopposed) b.unopposed += 1;
}

export function getTgGhmcWards(): TgGhmcWard[] {
  return ghmcWards;
}

export function getAllTgGpRows(): TgGpRow[] {
  if (cachedRows) return cachedRows;
  const rows: TgGpRow[] = new Array(pack.r.length);
  for (let i = 0; i < pack.r.length; i++) {
    const [mIdx, vEn, vTe, wEn, wTe, pIdx, ph, unop, res, votes] = pack.r[i];
    const [dIdx, mEn, mTe] = pack.m[mIdx];
    const rawP = pack.p[pIdx] || "";
    const party = (rawP ? rawP : null) as PartyCode | null;
    rows[i] = {
      districtSlug: pack.d[dIdx],
      mandalEn: mEn,
      mandalTe: mTe,
      villageEn: vEn,
      villageTe: vTe,
      winnerEn: wEn,
      winnerTe: wTe,
      party,
      phase: (ph === 2 ? 2 : ph === 3 ? 3 : 1) as 1 | 2 | 3,
      unopposed: unop === 1,
      reserved: res || "",
      votes: votes || 0,
    };
  }
  cachedRows = rows;
  return rows;
}

export function getTgGpSummaryBundle(): TgGpSummaryBundle {
  if (cachedBundle) return cachedBundle;
  const rows = getAllTgGpRows();
  const distMeta = new Map(TG_DISTRICTS.map((d) => [d.slug, d]));

  const byPhase: Record<0 | 1 | 2 | 3, TgGpTallyBucket> = {
    0: emptyBucket(),
    1: emptyBucket(),
    2: emptyBucket(),
    3: emptyBucket(),
  };
  const byDistrict: Record<string, Record<0 | 1 | 2 | 3, TgGpTallyBucket>> = {};
  const mandalMap = new Map<
    string,
    {
      districtSlug: string;
      en: string;
      te: string;
      total: number;
      declared: number;
      unopposed: number;
      phases: Set<1 | 2 | 3>;
    }
  >();

  for (const r of rows) {
    addToBucket(byPhase[0], r.party, r.unopposed);
    addToBucket(byPhase[r.phase], r.party, r.unopposed);

    if (!byDistrict[r.districtSlug]) {
      byDistrict[r.districtSlug] = {
        0: emptyBucket(),
        1: emptyBucket(),
        2: emptyBucket(),
        3: emptyBucket(),
      };
    }
    addToBucket(byDistrict[r.districtSlug][0], r.party, r.unopposed);
    addToBucket(byDistrict[r.districtSlug][r.phase], r.party, r.unopposed);

    const mk = `${r.districtSlug}|||${r.mandalEn}`;
    let m = mandalMap.get(mk);
    if (!m) {
      m = {
        districtSlug: r.districtSlug,
        en: r.mandalEn,
        te: r.mandalTe,
        total: 0,
        declared: 0,
        unopposed: 0,
        phases: new Set(),
      };
      mandalMap.set(mk, m);
    }
    m.total += 1;
    if (r.party) m.declared += 1;
    if (r.unopposed) m.unopposed += 1;
    m.phases.add(r.phase);
  }

  const mandalsByDist = new Map<string, TgGpTreeMandal[]>();
  for (const m of mandalMap.values()) {
    const arr = mandalsByDist.get(m.districtSlug) ?? [];
    arr.push({
      en: m.en,
      te: m.te,
      total: m.total,
      declared: m.declared,
      unopposed: m.unopposed,
      phases: [...m.phases].sort() as Array<1 | 2 | 3>,
    });
    mandalsByDist.set(m.districtSlug, arr);
  }

  const tree: TgGpTreeDistrict[] = Object.keys(byDistrict)
    .map((slug) => {
      const meta = distMeta.get(slug);
      const bucket = byDistrict[slug][0];
      const mandals = (mandalsByDist.get(slug) ?? []).sort((a, b) => a.en.localeCompare(b.en));
      return {
        slug,
        nameEn: meta?.nameEn ?? slug,
        nameTe: meta?.nameTe ?? slug,
        total: bucket.total,
        declared: bucket.declared,
        unopposed: bucket.unopposed,
        byParty: bucket.byParty,
        mandals,
      };
    })
    .sort((a, b) => a.nameEn.localeCompare(b.nameEn));

  cachedBundle = {
    totalGps: byPhase[0].total,
    declaredGps: byPhase[0].declared,
    unopposedGps: byPhase[0].unopposed,
    byPhase,
    byDistrict,
    tree,
  };
  return cachedBundle;
}

export function getTgMandalTallies(
  districtSlug: string,
  phase: 0 | 1 | 2 | 3 = 0
): Record<string, TgGpTallyBucket> {
  const rows = getAllTgGpRows();
  const out: Record<string, TgGpTallyBucket> = {};
  for (const r of rows) {
    if (r.districtSlug !== districtSlug) continue;
    if (phase !== 0 && r.phase !== phase) continue;
    let b = out[r.mandalEn];
    if (!b) {
      b = emptyBucket();
      out[r.mandalEn] = b;
    }
    addToBucket(b, r.party, r.unopposed);
  }
  return out;
}

export function queryTgGpRows(opts: {
  phase?: 0 | 1 | 2 | 3;
  district?: string;
  mandal?: string;
  q?: string;
  party?: string;
  unopposedOnly?: boolean;
  limit?: number;
}): TgGpRow[] {
  const rows = getAllTgGpRows();
  const phase = opts.phase ?? 0;
  const dist = (opts.district ?? "").trim().toLowerCase();
  const mandal = (opts.mandal ?? "").trim().toLowerCase();
  const q = (opts.q ?? "").trim().toLowerCase();
  const party = (opts.party ?? "").trim().toUpperCase();
  const limit = Math.min(opts.limit ?? 200, 500);

  const scored: Array<{ row: TgGpRow; score: number }> = [];
  for (const r of rows) {
    if (phase !== 0 && r.phase !== phase) continue;
    if (dist && dist !== "all" && r.districtSlug !== dist) continue;
    if (mandal && mandal !== "all" && r.mandalEn.toLowerCase() !== mandal && r.mandalTe.toLowerCase() !== mandal) continue;
    if (party && party !== "ALL" && r.party !== party) continue;
    if (opts.unopposedOnly && !r.unopposed) continue;

    if (q) {
      const vEn = r.villageEn.toLowerCase();
      const vTe = r.villageTe.toLowerCase();
      const mEn = r.mandalEn.toLowerCase();
      const mTe = r.mandalTe.toLowerCase();
      const wEn = r.winnerEn.toLowerCase();
      const wTe = r.winnerTe.toLowerCase();
      let s = 0;
      if (vEn === q || vTe === q) s = 100;
      else if (vEn.startsWith(q) || vTe.startsWith(q)) s = 75;
      else if (mEn === q || mTe === q) s = 60;
      else if (vEn.includes(q) || vTe.includes(q)) s = 45;
      else if (mEn.includes(q) || mTe.includes(q)) s = 30;
      else if (wEn.includes(q) || wTe.includes(q)) s = 20;
      else continue;
      scored.push({ row: r, score: s });
    } else {
      scored.push({ row: r, score: 1 });
      if (scored.length >= limit) break;
    }
  }

  if (q) {
    scored.sort((a, b) => b.score - a.score || a.row.villageEn.localeCompare(b.row.villageEn));
  }
  return scored.slice(0, limit).map((x) => x.row);
}

/**
 * Grounded Verdict AI lookup across ALL Telangana data:
 *  - 31-district GP percentage table
 *  - Single TG district breakdown (Assembly + 2025 Gram Panchayats)
 *  - All 119 TG Assembly Constituencies (2023 ECI)
 *  - All 17 TG Lok Sabha Constituencies (2024 ECI)
 *  - All 150 GHMC Wards (2020 TSEC)
 *  - All 563 TG Mandals & 12,727 Gram Panchayats (Dec 2025)
 */
export function searchTgForAI(
  question: string,
  lang: "te" | "en"
): { kind: string; text: string; data: unknown; skipGemini?: boolean } | null {
  const q = question.trim();
  const qLower = q.toLowerCase();
  const bundle = getTgGpSummaryBundle();

  // 1. District-wise Telangana Panchayat percentage table
  const asksDistTable =
    /telangana|\btg\b|తెలంగాణ/i.test(q) &&
    /district[\s-]*wise|by\s+district|each\s+district|all\s+(31|33)?\s*districts|percent|%|share|జిల్లాల\s*వారీ|శాతం/i.test(q);
  if (asksDistTable) {
    const header =
      lang === "te"
        ? `### తెలంగాణ 31 గ్రామీణ జిల్లాల పంచాయతీ 2025 ఫలితాలు (%)\n\n| జిల్లా | ప్రకటించినవి | INC | BRS | BJP | ఇతరులు |\n|---|---:|---:|---:|---:|---:|`
        : `### Telangana 31 Rural Districts — 2025 Gram Panchayat Results (%)\n\n| District | Declared | INC | BRS | BJP | Others |\n|---|---:|---:|---:|---:|---:|`;
    const lines = bundle.tree.map((d) => {
      const dec = Math.max(d.declared, 1);
      const inc = d.byParty.INC ?? 0;
      const brs = d.byParty.BRS ?? 0;
      const bjp = d.byParty.BJP ?? 0;
      const oth = Math.max(0, d.declared - inc - brs - bjp);
      const pct = (n: number) => `${((n / dec) * 100).toFixed(1)}%`;
      return `| ${lang === "te" ? d.nameTe : d.nameEn} | ${d.declared} | ${inc} (${pct(inc)}) | ${brs} (${pct(brs)}) | ${bjp} (${pct(bjp)}) | ${oth} |`;
    });
    return {
      kind: "tg_district_table",
      skipGemini: true,
      text: `${header}\n${lines.join("\n")}\n\n*Source: TSEC & Eenadu 2025 party-backed Gram Panchayat tallies (12,674 declared across 31 rural districts).*`,
      data: { total: bundle.totalGps, declared: bundle.declaredGps },
    };
  }

  // 2. Specific TG Lok Sabha constituency match (17 MPs)
  if (/lok\s*sabha|\bmp\b|parliament|లోక్‌సభ|ఎంపీ/i.test(q)) {
    const lsHit = TG_LOKSABHA_17.find(
      (s) => qLower.includes(s.nameEn.toLowerCase()) || q.includes(s.nameTe)
    );
    if (lsHit) {
      const text =
        lang === "te"
          ? `### ${lsHit.nameTe} లోక్‌సభ (2024 ECI)\n- **విజేత:** **${lsHit.winnerEn}** (${lsHit.party})\n- **మెజారిటీ:** +${lsHit.margin.toLocaleString("en-IN")} ఓట్లు`
          : `### ${lsHit.nameEn} Lok Sabha (2024 Certified ECI)\n- **Winner:** **${lsHit.winnerEn}** (${lsHit.party})\n- **Margin:** +${lsHit.margin.toLocaleString("en-IN")} votes`;
      return { kind: "tg_ls_seat", text, data: lsHit };
    }
  }

  // 3. Specific GHMC Ward match (150 wards)
  if (/ghmc|ward|corporator|వార్డు/i.test(q)) {
    const wardHit = ghmcWards.find(
      (w) =>
        (w.name.length >= 4 && qLower.includes(w.name.toLowerCase())) ||
        new RegExp(`\\bward\\s*(no\\.?|#)?\\s*${w.no}\\b`, "i").test(q)
    );
    if (wardHit) {
      const text =
        lang === "te"
          ? `### GHMC వార్డు #${wardHit.no} — ${wardHit.name} (2020 TSEC)\n- **విజేత:** **${wardHit.winner}** (${wardHit.party})\n- **ఓట్లు:** ${wardHit.votes.toLocaleString("en-IN")} · రిజర్వేషన్: ${wardHit.res || "UR"}`
          : `### GHMC Ward #${wardHit.no} — ${wardHit.name} (2020 Certified TSEC)\n- **Winner:** **${wardHit.winner}** (${wardHit.party})\n- **Votes:** ${wardHit.votes.toLocaleString("en-IN")} · Category: ${wardHit.res || "UR"}`;
      return { kind: "tg_ghmc_ward", text, data: wardHit };
    }
  }

  // 4. Specific TG Assembly constituency match (119 MLAs)
  const acHit = TG_ASSEMBLY_119.find(
    (s) =>
      (s.nameEn.length >= 4 && qLower.includes(s.nameEn.toLowerCase())) ||
      (s.nameTe.length >= 2 && q.includes(s.nameTe))
  );
  if (acHit && !/panchayat|sarpanch|village|mandal|సర్పంచ్|పంచాయతీ|మండలం/i.test(q)) {
    const dist = TG_DISTRICTS.find((d) => d.slug === acHit.districtSlug);
    const text =
      lang === "te"
        ? `### ${acHit.nameTe} అసెంబ్లీ (2023 ECI · #${acHit.acNo})\n- **జిల్లా:** ${dist?.nameTe ?? acHit.districtSlug}\n- **ఎమ్మెల్యే విజేత:** **${acHit.winnerEn}** (${acHit.party})${acHit.reserved ? ` · ${acHit.reserved}` : ""}`
        : `### ${acHit.nameEn} Assembly Constituency (2023 Certified ECI · AC #${acHit.acNo})\n- **District:** ${dist?.nameEn ?? acHit.districtSlug}\n- **MLA Winner:** **${acHit.winnerEn}** (${acHit.party})${acHit.reserved ? ` · ${acHit.reserved}` : ""}`;
    return { kind: "tg_assembly_seat", text, data: acHit };
  }

  // 5. Specific TG District breakdown (33 districts)
  const distHit = TG_DISTRICTS.find(
    (d) =>
      qLower.includes(d.nameEn.toLowerCase()) ||
      q.includes(d.nameTe)
  );
  if (distHit && (/district|panchayat|sarpanch|assembly|mla|telangana|జిల్లా|పంచాయతీ|సర్పంచ్|అసెంబ్లీ/i.test(q))) {
    const dGp = bundle.byDistrict[distHit.slug]?.[0];
    const dAcs = TG_ASSEMBLY_119.filter((a) => a.districtSlug === distHit.slug);
    const acSummary = dAcs.map((a) => `${a.nameEn}: ${a.winnerEn} (${a.party})`).join(" · ");
    const gpLine = dGp
      ? lang === "te"
        ? `- **2025 పంచాయతీలు (${dGp.declared}/${dGp.total} · ఏకగ్రీవాలు ${dGp.unopposed}):** INC ${dGp.byParty.INC ?? 0} · BRS ${dGp.byParty.BRS ?? 0} · BJP ${dGp.byParty.BJP ?? 0} · ఇతరులు ${(dGp.byParty.OTH ?? 0) + (dGp.byParty.CPI ?? 0) + (dGp.byParty.CPM ?? 0)}`
        : `- **2025 Gram Panchayats (${dGp.declared}/${dGp.total} · Unopposed ${dGp.unopposed}):** INC ${dGp.byParty.INC ?? 0} · BRS ${dGp.byParty.BRS ?? 0} · BJP ${dGp.byParty.BJP ?? 0} · OTH ${(dGp.byParty.OTH ?? 0) + (dGp.byParty.CPI ?? 0) + (dGp.byParty.CPM ?? 0)}`
      : "";
    const text =
      lang === "te"
        ? `### ${distHit.nameTe} జిల్లా (తెలంగాణ)\n${gpLine}\n- **2023 అసెంబ్లీ స్థానాలు (${dAcs.length}):** ${acSummary}`
        : `### ${distHit.nameEn} District (Telangana)\n${gpLine}\n- **2023 Assembly Seats (${dAcs.length}):** ${acSummary}`;
    return { kind: "tg_district", text, data: { district: distHit, gp: dGp, seats: dAcs } };
  }

  // 6. TG Mandal or Village Sarpanch lookup (only if question mentions TG or sarpanch/mandal/village)
  const cleaned = q
    .replace(/telangana|tg|sarpanch|panchayat|mandal|village|results?|who won|winner|2025|తెలంగాణ|సర్పంచ్|పంచాయతీ|మండలం|గ్రామం|ఫలితాలు/gi, "")
    .replace(/[?!.,]/g, "")
    .trim();
  if (cleaned.length >= 3) {
    const hits = queryTgGpRows({ q: cleaned, limit: 8 });
    if (hits.length > 0) {
      const exactMandal = hits.every(
        (h) =>
          h.mandalEn.toLowerCase() === cleaned.toLowerCase() ||
          h.mandalTe.toLowerCase() === cleaned.toLowerCase()
      );
      if (exactMandal) {
        const allInMandal = queryTgGpRows({
          district: hits[0].districtSlug,
          mandal: hits[0].mandalEn,
          limit: 200,
        });
        const counts: Record<string, number> = {};
        for (const r of allInMandal) {
          if (r.party) counts[r.party] = (counts[r.party] ?? 0) + 1;
        }
        const tallyStr = Object.entries(counts)
          .sort((a, b) => b[1] - a[1])
          .map(([p, n]) => `**${p} ${n}**`)
          .join(" · ");
        const sample = allInMandal
          .slice(0, 5)
          .map((r) => `- ${lang === "te" ? r.villageTe : r.villageEn}: **${lang === "te" ? r.winnerTe : r.winnerEn}** (${r.party ?? "—"})`)
          .join("\n");
        const text =
          lang === "te"
            ? `### ${hits[0].mandalTe} మండలం (తెలంగాణ 2025 సర్పంచ్)\n- మొత్తం పంచాయతీలు: **${allInMandal.length}** | ${tallyStr}\n${sample}`
            : `### ${hits[0].mandalEn} Mandal (Telangana 2025 Sarpanch)\n- Total GPs: **${allInMandal.length}** | ${tallyStr}\n${sample}`;
        return { kind: "tg_mandal", text, data: { mandal: hits[0].mandalEn, total: allInMandal.length, counts } };
      }

      const top = hits[0];
      const text =
        lang === "te"
          ? `### ${top.villageTe} గ్రామ పంచాయతీ (తెలంగాణ 2025)\n- **మండలం:** ${top.mandalTe} (${top.mandalEn})\n- **విజేత:** **${top.winnerTe || top.winnerEn}** (${top.party ?? "—"})\n- **దశ:** Phase ${top.phase}${top.unopposed ? " · ఏకగ్రీవం" : ""}${top.reserved ? ` · ${top.reserved}` : ""}`
          : `### ${top.villageEn} Gram Panchayat (Telangana 2025)\n- **Mandal:** ${top.mandalEn} (${top.mandalTe})\n- **Sarpanch Winner:** **${top.winnerEn || top.winnerTe}** (${top.party ?? "—"})\n- **Phase:** Phase ${top.phase}${top.unopposed ? " · Unopposed" : ""}${top.reserved ? ` · ${top.reserved}` : ""}`;
      return { kind: "tg_village", text, data: top };
    }
  }

  return null;
}
