import {
  getDistrictsWithResults,
  getRaceMargin,
  getStatewideTallies,
} from "@/lib/db";
import { ELECTION_TYPE_LABELS, formatNumber, PARTIES } from "@/lib/parties";
import type {
  DistrictInfo,
  ElectionRace,
  ElectionType,
  PartyCode,
} from "@/types/election";

const TELUGU_REGEX = /[\u0C00-\u0C7F]/;

const ALIAS_MAP: Record<string, string> = {
  vizag: "visakhapatnam",
  వైజాగ్: "విశాఖపట్నం",
  విశాఖ: "విశాఖపట్నం",
  bezawada: "vijayawada",
  బెజవాడ: "విజయవాడ",
  bza: "vijayawada",
  cbn: "chandrababu",
  babu: "chandrababu",
  pk: "pawan kalyan",
  ysj: "jagan",
  balayya: "balakrishna",
  బాలయ్య: "బాలకృష్ణ",
  anantapur: "ananthapuramu",
  kadapa: "ysr-kadapa",
  rajahmundry: "east-godavari",
  రాజమండ్రి: "తూర్పు గోదావరి",
  kutami: "nda",
  కూటమి: "nda",
};

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "that",
  "this",
  "what",
  "who",
  "won",
  "win",
  "wins",
  "winner",
  "winning",
  "lead",
  "leading",
  "result",
  "results",
  "show",
  "tell",
  "give",
  "find",
  "check",
  "about",
  "how",
  "many",
  "did",
  "does",
  "are",
  "was",
  "were",
  "have",
  "has",
  "get",
  "can",
  "you",
  "please",
  "me",
  "my",
  "our",
  "in",
  "of",
  "on",
  "at",
  "to",
  "by",
  "is",
  "ap",
  "andhra",
  "pradesh",
  "election",
  "elections",
  "poll",
  "polls",
  "vote",
  "votes",
  "seat",
  "seats",
  "vs",
  "compare",
  "comparison",
  "swing",
  "margin",
  "margins",
  "analysis",
  "analyze",
  "explain",
  "detail",
  "details",
  "summary",
  "summarize",
  "live",
  "latest",
  "update",
  "updates",
  "village",
  "gram",
  "panchayat",
  "panchayats",
  "sarpanch",
  "municipal",
  "municipality",
  "corporation",
  "mayor",
  "ward",
  "mandal",
  "district",
  "assembly",
  "mla",
  "loksabha",
  "lok",
  "sabha",
  "parliament",
  "mp",
  "zptc",
  "mptc",
  "party",
  "tally",
  "overall",
  "statewide",
  "total",
  "biggest",
  "highest",
  "largest",
  "closest",
  "narrow",
  "narrowest",
  "tight",
  "tightest",
  "smallest",
  "top",
  "2019",
  "2021",
  "2024",
  "2026",
  // Telugu stopwords
  "ఫలితం",
  "ఫలితాలు",
  "చూపించు",
  "చెప్పు",
  "చెప్పండి",
  "ఎవరు",
  "గెలిచారు",
  "విజేత",
  "ఎన్నికలు",
  "ఎన్నికల",
  "ఎన్ని",
  "మొత్తం",
  "సీట్లు",
  "స్థానాలు",
  "పోలిక",
  "విశ్లేషణ",
  "వివరాలు",
  "గ్రామం",
  "గ్రామ",
  "పంచాయతీ",
  "సర్పంచ్",
  "మండలం",
  "జిల్లా",
  "అసెంబ్లీ",
  "లోక్",
  "సభ",
  "మేయర్",
  "మున్సిపల్",
  "రాష్ట్రంలో",
  "మరియు",
  "గత",
  "ఓట్లు",
  "మెజారిటీ",
  "మెజారిటీలు",
  "అత్యధిక",
  "అతి",
  "స్వల్ప",
  "ఉత్కంఠ",
  "గురించి",
]);

function stripTeluguSuffix(word: string): string {
  if (!TELUGU_REGEX.test(word) || word.length <= 3) return word;
  const suffixes = ["లోని", "లో", "కు", "కి", "ను", "ని", "తో", "పై", "యొక్క"];
  for (const s of suffixes) {
    if (word.endsWith(s) && word.length - s.length >= 2) {
      return word.slice(0, -s.length);
    }
  }
  return word;
}

function normalizeQuery(raw: string): string {
  let q = raw.toLowerCase().trim();
  for (const [alias, canonical] of Object.entries(ALIAS_MAP)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = TELUGU_REGEX.test(alias)
      ? new RegExp(escaped, "g")
      : new RegExp(`\\b${escaped}\\b`, "gi");
    q = q.replace(re, canonical);
  }
  return q;
}

function detectElectionType(q: string): ElectionType | null {
  if (/\b(lok\s*sabha|loksabha|parliament|mp|mps)\b/i.test(q) || q.includes("లోక్") || q.includes("పార్లమెంట్") || q.includes("ఎంపీ")) {
    return "loksabha";
  }
  if (/\b(mayor|municipal|corporation|gvmc|vmc|gmc|ulb)\b/i.test(q) || q.includes("మేయర్") || q.includes("మున్సిపల్") || q.includes("జీవీఎంసీ")) {
    return "municipal";
  }
  if (/\b(zptc|mptc|parishad)\b/i.test(q) || q.includes("జెడ్పీటీసీ") || q.includes("ఎంపీటీసీ")) {
    return "mptc_zptc";
  }
  if (/\b(sarpanch|panchayat|panchayats|village|gp)\b/i.test(q) || q.includes("సర్పంచ్") || q.includes("పంచాయతీ") || q.includes("గ్రామ")) {
    return "panchayat";
  }
  if (/\b(assembly|mla|mlas)\b/i.test(q) || q.includes("అసెంబ్లీ") || q.includes("ఎమ్మెల్యే")) {
    return "assembly";
  }
  return null;
}

function detectPartyMention(q: string): PartyCode | null {
  if (/\b(tdp|telugu desam)\b/i.test(q) || q.includes("టీడీపీ")) return "TDP";
  if (/\b(ysrcp|ysr|ycp)\b/i.test(q) || q.includes("వైఎస్ఆర్")) return "YSRCP";
  if (/\b(jsp|janasena|jana sena)\b/i.test(q) || q.includes("జనసేన")) return "JSP";
  if (/\b(bjp)\b/i.test(q) || q.includes("బీజేపీ")) return "BJP";
  if (/\b(inc|congress)\b/i.test(q) || q.includes("కాంగ్రెస్")) return "INC";
  if (/\b(ind|independent)\b/i.test(q) || q.includes("స్వతంత్ర")) return "IND";
  return null;
}

export function summarizeRaceForTool(race: ElectionRace) {
  const { leader, runnerUp, margin } = getRaceMargin(race);
  return {
    slug: race.slug,
    type: race.type,
    year: race.year,
    titleEn: race.titleEn,
    titleTe: race.titleTe,
    subtitleEn: race.subtitleEn,
    subtitleTe: race.subtitleTe,
    districtEn: race.districtEn,
    districtTe: race.districtTe,
    status: race.status,
    turnout: race.turnout,
    votesPolled: race.votesPolled,
    totalVoters: race.totalVoters,
    margin,
    leader: leader
      ? {
          nameEn: leader.nameEn,
          nameTe: leader.nameTe,
          party: leader.party,
          votes: leader.votes,
          voteShare: leader.voteShare,
        }
      : null,
    runnerUp: runnerUp
      ? {
          nameEn: runnerUp.nameEn,
          nameTe: runnerUp.nameTe,
          party: runnerUp.party,
          votes: runnerUp.votes,
          voteShare: runnerUp.voteShare,
        }
      : null,
    previous: race.previous ?? null,
    candidates: race.candidates.slice(0, 3),
  };
}

function matchDistrict(q: string, districts: DistrictInfo[]): DistrictInfo | null {
  // Check longer/exact names first so "East Godavari" beats partial matches
  const sorted = [...districts].sort((a, b) => b.nameEn.length - a.nameEn.length);
  for (const d of sorted) {
    const en = d.nameEn.toLowerCase();
    const te = d.nameTe;
    const hq = d.hqEn.toLowerCase();
    if (
      q.includes(en) ||
      q.includes(d.slug) ||
      q.includes(te) ||
      (hq.length >= 4 && q.includes(hq))
    ) {
      return d;
    }
  }
  return null;
}

function detectYearMention(q: string): number | null {
  const m = q.match(/\b(2014|2019|2021|2024|2026)\b/);
  return m ? parseInt(m[1], 10) : null;
}

function scoreRaces(
  races: ElectionRace[],
  placeTokens: string[],
  requestedType: ElectionType | null,
  requestedParty: PartyCode | null,
  requestedYear: number | null
): ElectionRace[] {
  if (placeTokens.length === 0) return [];

  const scored = races
    .map((race) => {
      const titleFields = [
        race.titleEn,
        race.titleTe,
        race.villageEn,
        race.villageTe,
        race.mandalEn,
        race.mandalTe,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const candidateFields = race.candidates
        .flatMap((c) => [c.nameEn, c.nameTe])
        .join(" ")
        .toLowerCase();

      const districtFields = `${race.districtEn} ${race.districtTe} ${race.districtSlug}`.toLowerCase();

      let score = 0;
      let strongHit = false;

      for (const tok of placeTokens) {
        // Exact word or Telugu stem match on title/village/mandal (highest weight)
        if (titleFields.includes(tok)) {
          score += 10;
          strongHit = true;
        } else if (candidateFields.includes(tok)) {
          score += 8;
          strongHit = true;
        } else if (districtFields.includes(tok)) {
          score += 4;
          strongHit = true;
        }
      }

      if (!strongHit) return { race, score: 0 };

      if (requestedYear && race.year === requestedYear) {
        score += 15;
      }
      if (requestedType && race.type === requestedType) {
        score += 6;
      }
      if (requestedParty) {
        const leader = [...race.candidates].sort((a, b) => b.votes - a.votes)[0];
        if (leader?.party === requestedParty) score += 2;
      }

      return { race, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.race.year - a.race.year);

  return scored.slice(0, 4).map((x) => x.race);
}

export function buildLocalAnalystReply(
  rawQuery: string,
  races: ElectionRace[],
  lang: "te" | "en"
) {
  const isTe = lang === "te" || TELUGU_REGEX.test(rawQuery);
  const q = normalizeQuery(rawQuery);
  const tallies = getStatewideTallies(races);
  const districts = getDistrictsWithResults(races);

  // Greeting / help intent
  if (/^(hi|hello|hey|namaste|నమస్తే|హాయ్|హలో|help)\b/i.test(q)) {
    return {
      text: isTe
        ? `నమస్తే! నేను **తీర్పు AI** — ఆంధ్రప్రదేశ్ ఎన్నికల ఫలితాల విశ్లేషకుడిని.\n\nమీరు ఇలా అడగవచ్చు:\n- *"పిఠాపురం 2024 ఫలితం"*\n- *"గుంటూరు జిల్లా పంచాయతీ ఫలితాలు"*\n- *"మంగళగిరి 2024 vs 2019 పోలిక"*\n- *"కుప్పం 2019 vs 2024"*\n- *"2024 అసెంబ్లీ మొత్తం సీట్లు"*`
        : `Hello! I'm **Verdict AI**, your independent Andhra Pradesh election analyst.\n\nTry asking:\n- *"Pithapuram 2024 result"*\n- *"Guntur district panchayat results"*\n- *"Mangalagiri 2024 vs 2019 swing"*\n- *"Kuppam 2019 vs 2024"*\n- *"AP Assembly 2024 party tally"*`,
      toolName: "none" as const,
      toolResult: null,
    };
  }

  const requestedType = detectElectionType(q);
  const requestedParty = detectPartyMention(q);

  const wantsMarginSuperlative =
    /\b(highest|biggest|largest|top|closest|narrow|narrowest|tight|tightest)\b/i.test(q) ||
    q.includes("అత్యధిక") ||
    q.includes("అతి స్వల్ప") ||
    q.includes("ఉత్కంఠ");

  const wantsStatewideTally =
    /\b(tally|overall|statewide|total|how many|standings|summary|nda)\b/i.test(q) ||
    q.includes("మొత్తం") ||
    q.includes("ఎన్ని సీట్లు") ||
    q.includes("ఎన్ని పంచాయతీ") ||
    q.includes("పార్టీల వారీ");

  // Tokenize meaningful place / candidate words only (preserve Unicode combining marks \p{M} for Telugu!)
  const rawTokens = q
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .map((t) => stripTeluguSuffix(t))
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));

  // Remove party tokens from place tokens so "TDP" doesn't match every TDP candidate
  const placeTokens = rawTokens.filter(
    (t) => !["tdp", "ysrcp", "ysr", "ycp", "jsp", "bjp", "inc", "ind", "nda", "టీడీపీ", "వైఎస్ఆర్సీపీ", "జనసేన", "బీజేపీ", "కాంగ్రెస్", "స్వతంత్ర"].includes(t)
  );

  const matchedDistrict = matchDistrict(q, districts);

  // 1. Margin superlative ("Biggest & closest margins in AP" or per election type)
  if (wantsMarginSuperlative && placeTokens.length === 0) {
    const pool = requestedType
      ? races.filter((r) => r.type === requestedType)
      : races;
    const contested = pool.filter((r) => r.status !== "unopposed" && r.candidates.length >= 2);
    const activePool = contested.length >= 2 ? contested : pool;

    const biggest = [...activePool].sort(
      (a, b) => getRaceMargin(b).margin - getRaceMargin(a).margin
    )[0];
    const closest = [...activePool].sort(
      (a, b) => getRaceMargin(a).margin - getRaceMargin(b).margin
    )[0];

    const pair = [biggest, closest].filter(Boolean);
    const bigInfo = getRaceMargin(biggest);
    const closeInfo = getRaceMargin(closest);

    const text = isTe
      ? `**అత్యధిక & అతి స్వల్ప మెజారిటీలు:**\n\n- **అత్యధిక మెజారిటీ:** **${biggest.titleTe}** (${biggest.year}) — **${bigInfo.leader?.nameTe}** (${PARTIES[bigInfo.leader?.party ?? "OTH"].shortTe}) **+${formatNumber(bigInfo.margin)}** ఓట్ల భారీ ఆధిక్యం.\n- **అతి ఉత్కంఠ పోరు:** **${closest.titleTe}** (${closest.year}) — **${closeInfo.leader?.nameTe}** కేవలం **+${formatNumber(closeInfo.margin)}** ఓట్ల తేడాతో ముందంజ/విజయం.\n\nకింది కార్డులపై క్లిక్ చేసి పూర్తి వివరాలు చూడండి.`
      : `**Biggest & Closest Margins on ManaElectionResults:**\n\n- **Biggest Margin:** **${biggest.titleEn}** (${biggest.year}) — **${bigInfo.leader?.nameEn}** (${bigInfo.leader?.party}) by **+${formatNumber(bigInfo.margin)}** votes.\n- **Tightest Contest:** **${closest.titleEn}** (${closest.year}) — **${closeInfo.leader?.nameEn}** (${closeInfo.leader?.party}) separated by just **+${formatNumber(closeInfo.margin)}** votes.\n\nTap any card below for full breakdowns and shareable WhatsApp cards.`;

    return {
      text,
      toolName: "searchElectionResults" as const,
      toolResult: { races: pair.map(summarizeRaceForTool) },
    };
  }

  // 2. District-level overview when the user explicitly asks about a district (e.g. "Guntur district panchayat results")
  const mentionsDistrictWord =
    /\bdistrict\b/i.test(q) || q.includes("జిల్లా") || placeTokens.every((t) =>
      matchedDistrict
        ? matchedDistrict.nameEn.toLowerCase().includes(t) ||
          matchedDistrict.nameTe.includes(t) ||
          matchedDistrict.slug.includes(t)
        : false
    );

  if (matchedDistrict && mentionsDistrictWord && (!requestedType || requestedType === "panchayat" || wantsStatewideTally)) {
    const distRaces = races
      .filter(
        (r) =>
          r.districtSlug === matchedDistrict.slug &&
          (!requestedType || r.type === requestedType)
      )
      .slice(0, 4);

    const pt =
      matchedDistrict.panchayat2026 && matchedDistrict.panchayat2026.declared > 0
        ? matchedDistrict.panchayat2026
        : undefined;
    const panchayatLineEn = pt
      ? `\n- **Panchayat 2026 Standings (${pt.declared}/${pt.total} declared):** TDP **${pt.TDP}** · YSRCP **${pt.YSRCP}** · JSP **${pt.JSP}** · BJP **${pt.BJP}** · IND **${pt.IND}**`
      : "";
    const panchayatLineTe = pt
      ? `\n- **పంచాయతీ 2026 (${pt.declared}/${pt.total} వెల్లడి):** టీడీపీ **${pt.TDP}** · వైఎస్ఆర్సీపీ **${pt.YSRCP}** · జనసేన **${pt.JSP}** · బీజేపీ **${pt.BJP}** · స్వతంత్ర **${pt.IND}**`
      : "";

    const text = isTe
      ? `**${matchedDistrict.nameTe} జిల్లా (${matchedDistrict.regionTe}) ఫలితాలు:**\n\n- **మండలాలు:** ${matchedDistrict.mandals} · **పంచాయతీలు:** ${matchedDistrict.panchayats} · **అసెంబ్లీ స్థానాలు:** ${matchedDistrict.assemblySeats}${panchayatLineTe}\n\nఈ జిల్లాలో అందుబాటులో ఉన్న గ్రామ/స్థానాల ఫలితాలను కింద చూడండి.`
      : `**${matchedDistrict.nameEn} District (${matchedDistrict.regionEn}) Results:**\n\n- **Mandals:** ${matchedDistrict.mandals} · **Gram Panchayats:** ${matchedDistrict.panchayats} · **Assembly Seats:** ${matchedDistrict.assemblySeats}${panchayatLineEn}\n\nExplore individual village and constituency scorecards from ${matchedDistrict.nameEn} below.`;

    return {
      text,
      toolName: "searchElectionResults" as const,
      toolResult: { races: distRaces.map(summarizeRaceForTool) },
    };
  }

  // 3. Specific Village / Constituency / Candidate Match (weighted, year-aware, high accuracy!)
  const requestedYear = detectYearMention(rawQuery);
  const matchedRaces = scoreRaces(races, placeTokens, requestedType, requestedParty, requestedYear);
  if (matchedRaces.length > 0) {
    const top = matchedRaces[0];
    const { leader, runnerUp, margin } = getRaceMargin(top);
    const party = leader ? PARTIES[leader.party] : null;
    const turnoutPartTe = top.turnout > 0 ? ` · **పోలింగ్:** ${top.turnout}%` : "";
    const turnoutPartEn = top.turnout > 0 ? ` · **Turnout:** ${top.turnout}%` : "";
    const prevLineEn = top.previous
      ? `\n- **Previous Election (${top.previous.year}):** ${top.previous.winnerNameEn} (${top.previous.party}) won by +${formatNumber(top.previous.margin)} votes${top.previous.turnout > 0 ? ` (${top.previous.turnout}% turnout)` : ""}.`
      : "";
    const prevLineTe = top.previous
      ? `\n- **గత ఎన్నిక (${top.previous.year}):** ${top.previous.winnerNameTe} (${PARTIES[top.previous.party].shortTe}) +${formatNumber(top.previous.margin)} మెజారిటీ${top.previous.turnout > 0 ? ` (${top.previous.turnout}% పోలింగ్)` : ""}.`
      : "";

    const text = isTe
      ? `**${top.titleTe}** (${top.subtitleTe}):\n\n- **విజేత / ఆధిక్యం:** **${leader?.nameTe}** (${party?.shortTe}) — **${formatNumber(leader?.votes ?? 0)}** ఓట్లు (${leader?.voteShare}%)\n- **సమీప ప్రత్యర్థి:** ${runnerUp?.nameTe ?? "—"} — ${formatNumber(runnerUp?.votes ?? 0)} ఓట్లు\n- **మెజారిటీ:** **+${formatNumber(margin)} ఓట్లు**${turnoutPartTe}${prevLineTe}`
      : `**${top.titleEn}** (${top.subtitleEn}):\n\n- **Winner / Leader:** **${leader?.nameEn}** (${party?.shortEn}) — **${formatNumber(leader?.votes ?? 0)}** votes (${leader?.voteShare}%)\n- **Runner-up:** ${runnerUp?.nameEn ?? "—"} — ${formatNumber(runnerUp?.votes ?? 0)} votes\n- **Margin:** **+${formatNumber(margin)} votes**${turnoutPartEn}${prevLineEn}`;

    return {
      text,
      toolName: "searchElectionResults" as const,
      toolResult: { races: matchedRaces.map(summarizeRaceForTool) },
    };
  }

  // 4. Statewide Tally / Election-Type Summary (when no unknown place name was asked)
  if (placeTokens.length === 0 && (requestedType || wantsStatewideTally || requestedParty)) {
    const targetType: ElectionType =
      requestedType ?? (q.includes("2026") ? "panchayat" : "assembly");
    const tally = tallies[targetType];
    const typeLabel = ELECTION_TYPE_LABELS[targetType];

    // If user asked for a specific election type without tally words (e.g. "AP MP results 2024"), show summary + top races
    const lines = tally.standings
      .map((s) => {
        const p = PARTIES[s.party];
        const total = s.won + s.leading;
        const highlight = requestedParty === s.party ? " ⭐" : "";
        return isTe
          ? `- **${p.shortTe}:** ${formatNumber(total)} (${s.voteShare}% ఓట్లు)${highlight}`
          : `- **${p.shortEn} (${p.nameEn}):** ${formatNumber(total)} (${s.voteShare}% vote share)${highlight}`;
      })
      .join("\n");

    const noData = tally.standings.length === 0;
    const turnoutTe = tally.turnoutPct > 0 ? `\n\nమొత్తం పోలింగ్ శాతం: **${tally.turnoutPct}%**.` : "";
    const turnoutEn = tally.turnoutPct > 0 ? `\n\nStatewide turnout: **${tally.turnoutPct}%**.` : "";
    const text = noData
      ? isTe
        ? `**${tally.titleTe}** (${typeLabel.te})\n\nఈ ఎన్నికకు అధికారికంగా ప్రకటించిన ఫలితాలు ఇంకా ManaElectionResultsలో నమోదు కాలేదు. నేను అంచనాలు లేదా ఊహించిన సంఖ్యలు చెప్పను — తాజా సమాచారం కోసం **sec.ap.gov.in** చూడండి.`
        : `**${tally.titleEn}**\n\nNo officially declared results for this election have been recorded on ManaElectionResults yet. I won't guess or estimate numbers — please check **sec.ap.gov.in** for the latest.`
      : isTe
        ? `**${tally.titleTe}** (${typeLabel.te})\n${tally.subtitleTe}\n\n${lines}${turnoutTe}`
        : `**${tally.titleEn}**\n${tally.subtitleEn}\n\n${lines}${turnoutEn}`;

    return {
      text,
      toolName: "getStatewideSummary" as const,
      toolResult: { tally },
    };
  }

  // 5. Honest, helpful Not-Found response (NEVER dump unrelated Assembly data for an unknown village!)
  const askedTerm = placeTokens.join(" ") || rawQuery.trim();
  const sampleSuggestions = isTe
    ? `ప్రస్తుతం **"${askedTerm}"** కోసం ప్రత్యేక గ్రామ/స్థాన ఫలితం ఇంకా డేటాలో నమోదు కాలేదు.\n\nమీరు వీటిని ప్రయత్నించవచ్చు:\n- మీ **జిల్లా పేరు** (ఉదా: *"గుంటూరు జిల్లా పంచాయతీ"*, *"నెల్లూరు జిల్లా"*, *"తిరుపతి జిల్లా"*) అడగండి — రాష్ట్రంలోని **అన్ని 26 జిల్లాల** వివరాలు అందుబాటులో ఉన్నాయి.\n- లేదా అధికారిక **sec.ap.gov.in** పోర్టల్‌లో తనిఖీ చేయండి.`
    : `I don't have an individual scorecard listed yet for **"${askedTerm}"**.\n\nHere's what you can try:\n- Ask by **district name** (e.g., *"Guntur district panchayat"*, *"Nellore district"*, *"Tirupati district"*) — all **26 AP districts** are covered.\n- Try a nearby major panchayat/constituency (e.g., *"Mangalagiri"*, *"Pithapuram"*, *"Kuppam"*, *"Hindupur"*), or check the official **sec.ap.gov.in** portal.`;

  return {
    text: sampleSuggestions,
    toolName: "none" as const,
    toolResult: null,
  };
}
