/**
 * Update party-backed Sarpanch totals in src/data/panchayat-2026.reported.ts from a copy of ETV Bharat's
 * live-results page (English view: open the page, Ctrl+A, Ctrl+C, paste into a text file).
 *
 * The page's party cards show two numbers each: the live phase, then the phase named in
 * "AP Gram Panchayat Elections 2026 Results - Phase N". Both are checked against the page's own totals
 * ("Results Declared" and "Election Results Progress") before anything is written.
 *
 * Usage:
 *   node scripts/import-etv-paste.mjs src/test.txt            # dry run: shows what would change
 *   node scripts/import-etv-paste.mjs src/test.txt --apply    # writes the file
 *   add --force to accept a phase whose declared count went DOWN
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const REPORTED_FILE = path.join(ROOT, "src", "data", "panchayat-2026.reported.ts");
const ETV_URL = (phase) => `https://www.etvbharat.com/te/andhra-pradesh/!ap-panchayat-elections-2026-phase-${phase}-results`;

const args = process.argv.slice(2);
const inputPath = args.find((a) => !a.startsWith("--"));
const APPLY = args.includes("--apply");
const FORCE = args.includes("--force");
if (!inputPath) {
  console.error("Usage: node scripts/import-etv-paste.mjs <paste.txt> [--apply] [--force]");
  process.exit(1);
}

const lines = fs.readFileSync(inputPath, "utf8").split(/\r?\n/).map((l) => l.trim());
const isNum = (s) => /^\d{1,3}(,\d{3})*$|^\d+$/.test(s);
const toNum = (s) => parseInt(s.replace(/,/g, ""), 10);
const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exit(1);
};

/** Number on the line after a label such as "Results Declared:" */
function after(label) {
  const i = lines.findIndex((l) => l.toLowerCase() === label.toLowerCase());
  return i >= 0 && isNum(lines[i + 1] ?? "") ? toNum(lines[i + 1]) : null;
}

const livePhase = Number(lines.join("\n").match(/Phase\s+(\d)\s+\(Live\)/i)?.[1] ?? NaN);
const secondPhase = Number(lines.join("\n").match(/Elections 2026 Results\s*-\s*Phase\s+(\d)/i)?.[1] ?? NaN);
if (!livePhase) fail('Could not find "Phase N (Live)" — is this the English ETV Bharat results page?');

const liveDeclared = after("Results Declared:");
const liveTotal = after("Total Seats:");
const unanimous = after("Unanimous:");
const progress = lines.join("\n").match(/Election Results Progress:\s*\n\s*([\d,]+)\s*\/\s*([\d,]+)/i);

// Party cards: "TDP" / "TDP" / "Party Supported" / 974 / 2,945
const CARDS = { TDP: "TDP", JSP: "JSP", BJP: "BJP", YSRCP: "YSRCP", OTHERS: "OTH" };
const live = {};
const second = {};
for (const [label, code] of Object.entries(CARDS)) {
  const i = lines.findIndex(
    (l, idx) => l.toUpperCase() === label && /^(Party Supported|Independents)$/i.test(lines[idx + 2] ?? "")
  );
  if (i < 0) fail(`Party card "${label}" not found`);
  const nums = [];
  for (let j = i + 3; j < lines.length && isNum(lines[j]); j++) nums.push(toNum(lines[j]));
  if (nums.length < 1) fail(`No numbers under party card "${label}"`);
  live[code] = nums[0];
  if (nums.length > 1) second[code] = nums[1];
}

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const updates = [];

if (liveDeclared !== null && sum(live) !== liveDeclared) {
  fail(`Phase ${livePhase}: party numbers add to ${sum(live)} but page says Results Declared ${liveDeclared}`);
}
updates.push({ phase: livePhase, counted: sum(live), notified: liveTotal, won: live, unanimous });

if (Object.keys(second).length === 5 && secondPhase && secondPhase !== livePhase) {
  const declared = progress ? toNum(progress[1]) : null;
  if (declared !== null && sum(second) !== declared) {
    fail(`Phase ${secondPhase}: party numbers add to ${sum(second)} but page progress says ${declared}`);
  }
  updates.push({ phase: secondPhase, counted: sum(second), notified: progress ? toNum(progress[2]) : null, won: second });
}

// ── Apply to panchayat-2026.reported.ts ──
const ist = new Date(Date.now() + 5.5 * 3600_000).toISOString().replace("T", " ").slice(0, 16) + " IST";
const fmt = (n) => n.toLocaleString("en-US");
const lit = (n) => (n >= 1000 ? fmt(n).replace(/,/g, "_") : String(n));
let src = fs.readFileSync(REPORTED_FILE, "utf8");
let changed = false;

for (const u of updates) {
  const start = src.indexOf(`phase: ${u.phase},`);
  if (start < 0) fail(`Phase ${u.phase} block not found in ${REPORTED_FILE}`);
  const nextBlock = src.indexOf("\n  {", start);
  const end = nextBlock >= 0 ? nextBlock : src.indexOf("];", start);
  let block = src.slice(start, end);

  const prevCounted = toNum((block.match(/counted:\s*([\d_]+)/)?.[1] ?? "0").replace(/_/g, ""));
  const prevNotified = toNum((block.match(/notified:\s*([\d_]+)/)?.[1] ?? "0").replace(/_/g, ""));
  const prevWon = block.match(/won:\s*(\{[^}]*\})/)?.[1] ?? "?";
  if (u.notified && u.notified !== prevNotified) {
    console.warn(`! Phase ${u.phase}: page says ${fmt(u.notified)} GPs, file says ${fmt(prevNotified)} (not changed)`);
  }
  if (u.counted === prevCounted) {
    console.log(`= Phase ${u.phase}: unchanged at ${fmt(u.counted)} declared`);
    continue;
  }
  if (u.counted < prevCounted && !FORCE) {
    console.warn(`! Phase ${u.phase}: declared went DOWN ${fmt(prevCounted)} → ${fmt(u.counted)}; skipped (use --force)`);
    continue;
  }

  const w = u.won;
  const nda = w.TDP + w.JSP + w.BJP;
  const total = u.notified ?? prevNotified;
  const newWon = `{ TDP: ${lit(w.TDP)}, JSP: ${lit(w.JSP)}, BJP: ${lit(w.BJP)}, YSRCP: ${lit(w.YSRCP)}, OTH: ${lit(w.OTH)} }`;
  const replacement =
    `counted: ${lit(u.counted)},\n` +
    `    // NDA ${fmt(nda)} = TDP ${fmt(w.TDP)} + JSP ${fmt(w.JSP)} + BJP ${fmt(w.BJP)}; YSRCP ${fmt(w.YSRCP)}; Others/Ind ${fmt(w.OTH)} ` +
    `(${fmt(u.counted)} / ${fmt(total)} declared${u.unanimous ? `; ${fmt(u.unanimous)} unanimous` : ""}).\n` +
    `    // ETV Bharat live-results page, copied text, ${ist}.\n` +
    `    won: ${newWon},\n` +
    `    asOf: "${ist}",`;

  const re = /counted:\s*[\d_]+,\n(?:\s*\/\/[^\n]*\n)*\s*won:\s*\{[^}]*\},\n\s*asOf:\s*"[^"]*",/;
  if (!re.test(block)) fail(`Phase ${u.phase}: counted/won/asOf lines not in the expected layout; edit by hand`);
  block = block.replace(re, replacement);
  if (!block.includes(ETV_URL(u.phase))) {
    block = block.replace(/sources:\s*\[\n/, (m) => `${m}      { label: "ETV Bharat", url: "${ETV_URL(u.phase)}" },\n`);
  }
  src = src.slice(0, start) + block + src.slice(end);
  changed = true;
  console.log(`→ Phase ${u.phase}: ${fmt(prevCounted)} → ${fmt(u.counted)} declared`);
  console.log(`    was ${prevWon}`);
  console.log(`    now ${newWon}`);
}

if (!changed) console.log("Nothing to write.");
else if (APPLY) {
  fs.writeFileSync(REPORTED_FILE, src, "utf8");
  console.log(`✓ Wrote ${path.relative(ROOT, REPORTED_FILE)} (asOf ${ist})`);
} else console.log("Dry run. Re-run with --apply to write.");
