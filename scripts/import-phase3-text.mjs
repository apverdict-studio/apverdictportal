/**
 * Reusable Phase 3 Sarpanch importer:
 * Reads a pasted Telugu results text file (or transcript) and updates
 * src/data/panchayat-2026.reported.ts with the statewide Phase 3 party totals, if the paste has them.
 * Village rows are parsed and counted only (no village feed is connected to map them to mandals).
 *
 * Usage:
 *   node scripts/import-phase3-text.mjs path/to/paste.txt
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const REPORTED_FILE = path.join(ROOT, "src", "data", "panchayat-2026.reported.ts");

const DIST_MAP = {
  "శ్రీకాకుళం": "srikakulam", "పార్వతీపురం మన్యం": "parvathipuram-manyam", "విజయనగరం": "vizianagaram",
  "విశాఖపట్నం": "visakhapatnam", "అనకాపల్లి": "anakapalli", "అల్లూరి సీతారామరాజు": "alluri-sitharama-raju",
  "పోలవరం": "alluri-sitharama-raju", "కాకినాడ": "kakinada", "డా. బి.ఆర్. అంబేద్కర్ కోనసీమ": "konaseema",
  "కోనసీమ": "konaseema", "తూర్పు గోదావరి": "east-godavari", "పశ్చిమ గోదావరి": "west-godavari",
  "ఏలూరు": "eluru", "కృష్ణా": "krishna", "ఎన్‌.టి.ఆర్‌": "ntr", "ఎన్.టి.ఆర్": "ntr", "ఎన్టీఆర్": "ntr",
  "గుంటూరు": "guntur", "పల్నాడు": "palnadu", "బాపట్ల": "bapatla", "ప్రకాశం": "prakasam",
  "మార్కాపురం": "prakasam", "శ్రీ పొట్టి శ్రీరాములు నెల్లూరు": "nellore", "నెల్లూరు": "nellore",
  "కర్నూలు": "kurnool", "నంద్యాల": "nandyal", "అనంతపురం": "ananthapuramu", "అనంతపురము": "ananthapuramu",
  "శ్రీ సత్య సాయి": "sri-sathya-sai", "శ్రీ సత్యసాయి": "sri-sathya-sai", "వై.ఎస్.ఆర్.కడప": "ysr-kadapa",
  "వైఎస్ఆర్ కడప": "ysr-kadapa", "కడప": "ysr-kadapa", "అన్నమయ్య": "annamayya", "తిరుపతి": "tirupati",
  "చిత్తూరు": "chittoor",
};

function mapParty(line) {
  const s = line.trim();
  if (/రెబల్|REBEL/i.test(s)) return "OTH";
  if (/టీడీపీ|TDP/i.test(s)) return "TDP";
  if (/వైసీపీ|వైఎస్ఆర్సీపీ|YSRCP/i.test(s)) return "YSRCP";
  if (/జనసేన|JSP/i.test(s)) return "JSP";
  if (/బీజేపీ|BJP/i.test(s)) return "BJP";
  if (/కాంగ్రెస్|INC/i.test(s)) return "INC";
  if (/సీపీఎం|CPM/i.test(s)) return "CPM";
  return "OTH";
}

function parseText(txt) {
  const entries = [];
  const blocks = txt.split(/\n?షేర్ కార్డ్\s*/);
  for (const raw of blocks) {
    const ls = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    // Format B: గెలుపు (either own line or suffixed like "టీడీపీ మద్దతుదారుగెలుపు")
    const wIdx = ls.findIndex((l) => l === "గెలుపు" || l.endsWith("గెలుపు"));
    if (wIdx >= 0) {
      const partyLine = ls[wIdx] === "గెలుపు" ? (ls[wIdx - 1] || "") : ls[wIdx].replace(/గెలుపు$/, "");
      const villageTe = ls[wIdx + 1] || "";
      const distLine = ls[wIdx + 2] || "";
      const mandalLine = ls[wIdx + 3] || "";
      const winnerTe = ls[wIdx + 4] || "";
      if (distLine.includes("జిల్లా")) {
        const districtSlug = DIST_MAP[distLine.replace(/\s*జిల్లా\s*$/, "").trim()];
        if (districtSlug && villageTe && winnerTe) {
          entries.push({
            districtSlug,
            mandalTe: mandalLine.replace(/^మండలం:\s*/, "").trim(),
            villageTe,
            party: mapParty(partyLine),
            winnerTe,
          });
        }
      }
      continue;
    }
    // Format A: ఏకగ్రీవం
    const idxU = raw.lastIndexOf("ఏకగ్రీవం");
    if (idxU !== -1 && raw.includes("ఏకగ్రీవ సర్పంచ్")) {
      const sub = raw.slice(idxU).split("\n").map((l) => l.trim()).filter(Boolean);
      if (sub.length >= 6 && sub[0] === "ఏకగ్రీవం") {
        const districtSlug = DIST_MAP[sub[3].replace(/\s*జిల్లా\s*$/, "").trim()];
        const wi = sub.indexOf("ఏకగ్రీవ సర్పంచ్");
        if (districtSlug && wi >= 0 && sub[wi + 1]) {
          entries.push({
            districtSlug,
            mandalTe: sub[4].replace(/^మండలం:\s*/, "").trim(),
            villageTe: sub[1],
            party: mapParty(sub[2]),
            winnerTe: sub[wi + 1],
          });
        }
      }
    }
  }

  // Extract statewide Phase 3 header counts if present
  const num = (re) => {
    const m = txt.match(re);
    return m ? parseInt(m[1].replace(/,/g, ""), 10) : null;
  };
  const tdp = num(/టీడీపీ\s*\n\s*మద్దతుదారులు\s*\n\s*([\d,]+)/);
  const jsp = num(/జనసేన\s*\n\s*మద్దతుదారులు\s*\n\s*([\d,]+)/);
  const bjp = num(/బీజేపీ\s*\n\s*మద్దతుదారులు\s*\n\s*([\d,]+)/);
  const ysrcp = num(/వైసీపీ\s*\n\s*మద్దతుదారులు\s*\n\s*([\d,]+)/);
  const oth = num(/ఇతరులు\s*\n\s*స్వతంత్ర అభ్యర్థులు\s*\n\s*([\d,]+)/);

  const statewide =
    tdp !== null && jsp !== null && bjp !== null && ysrcp !== null && oth !== null
      ? { TDP: tdp, YSRCP: ysrcp, BJP: bjp, JSP: jsp, OTH: oth, counted: tdp + jsp + bjp + ysrcp + oth }
      : null;

  return { entries, statewide };
}

const inputPath = process.argv[2];
if (!inputPath) {
  console.error("Usage: node scripts/import-phase3-text.mjs <path-to-text-file>");
  process.exit(1);
}

const txt = fs.readFileSync(inputPath, "utf8");
const { entries, statewide } = parseText(txt);

// Village-level matching used apelectionresults.com/live/gp.json to find each village's mandal; that feed was
// dropped (no coverage), so village entries are parsed and counted but NOT written to panchayat-phase3-patch.ts.

// Update statewide Phase 3 tally in panchayat-2026.reported.ts if parsed & higher
let updatedStatewide = false;
if (statewide && statewide.counted > 0) {
  const repSrc = fs.readFileSync(REPORTED_FILE, "utf8");
  const nowIst = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
  const updated = repSrc.replace(
    /counted:\s*[\d_]+,\s*\n\s*\/\/[^\n]*\n\s*won:\s*\{[^}]+\},\s*\n\s*asOf:\s*"[^"]+",/,
    `counted: ${statewide.counted.toLocaleString("en-US").replace(/,/g, "_")},\n    // NDA ${statewide.TDP + statewide.BJP + statewide.JSP} = TDP ${statewide.TDP} + BJP ${statewide.BJP} + JSP ${statewide.JSP}; YSRCP ${statewide.YSRCP}; Others/Ind ${statewide.OTH} (Total ${statewide.counted} / 4,244 as of 2 Dec 2026 ${nowIst} IST)\n    won: { TDP: ${statewide.TDP}, YSRCP: ${statewide.YSRCP}, BJP: ${statewide.BJP}, JSP: ${statewide.JSP}, OTH: ${statewide.OTH} },\n    asOf: "2026-12-02 ${nowIst} IST",`
  );
  if (updated !== repSrc) {
    fs.writeFileSync(REPORTED_FILE, updated, "utf8");
    updatedStatewide = true;
  }
}

console.log(
  JSON.stringify(
    {
      parsedVillages: entries.length,
      villagesWritten: 0,
      statewideParsed: statewide,
      updatedStatewide,
    },
    null,
    2
  )
);
