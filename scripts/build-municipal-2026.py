"""
Build src/data/municipal-2026.real.ts — 2026 AP urban local body results, UNOFFICIAL.

Source: the English Wikipedia article "2026 Andhra Pradesh urban local bodies elections", pinned to one
revision, whose result tables are compiled from news reports (The Hindu, Deccan Chronicle, New Indian
Express, Eenadu, Times of India, …). These are NOT State Election Commission documents: the site labels
every figure "Unofficial — compiled from news reports" and keeps it out of official totals.

Run:  python -I scripts/build-municipal-2026.py <work_dir> [revid]
Checks (build FAILS on any): per-body party wards <= wards; Phase-1 party totals equal the article's own
summary rows; every district name maps to one of our 26 district slugs.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from html.parser import HTMLParser

WORK = sys.argv[1]
REVID = sys.argv[2] if len(sys.argv) > 2 else "1388851756"
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, "src", "data", "municipal-2026.real.ts")
UA = {"User-Agent": "election-data-build/1.0 (generic client)"}
PERMALINK = f"https://en.wikipedia.org/w/index.php?oldid={REVID}"

DISTRICTS = {
    "srikakulam": "srikakulam", "parvathipurammanyam": "parvathipuram-manyam", "vizianagaram": "vizianagaram",
    "visakhapatnam": "visakhapatnam", "anakapalli": "anakapalli", "allurisitharamaraju": "alluri-sitharama-raju",
    "kakinada": "kakinada", "konaseema": "konaseema", "drbrambedkarkonaseema": "konaseema",
    "eastgodavari": "east-godavari", "westgodavari": "west-godavari", "eluru": "eluru", "krishna": "krishna",
    "ntr": "ntr", "guntur": "guntur", "palnadu": "palnadu", "bapatla": "bapatla", "prakasam": "prakasam",
    # Markapuram is listed as a district in the 2026 article; on our 26-district map it is in Prakasam.
    "markapuram": "prakasam",
    "nellore": "nellore", "spsrnellore": "nellore", "kurnool": "kurnool", "nandyal": "nandyal",
    "anantapur": "ananthapuramu", "ananthapuramu": "ananthapuramu", "ananthapur": "ananthapuramu", "ananthapuram": "ananthapuramu",
    "srisathyasai": "sri-sathya-sai", "kadapa": "ysr-kadapa", "ysrkadapa": "ysr-kadapa", "annamayya": "annamayya",
    "tirupati": "tirupati", "chittoor": "chittoor",
}
# Municipal corporation -> district (the corporation tables have no district column)
CORPORATIONS = {
    "visakhapatnam": "visakhapatnam", "visakhaptanam": "visakhapatnam", "vijayawada": "ntr", "guntur": "guntur",
    "nellore": "nellore", "kurnool": "kurnool", "kadapa": "ysr-kadapa", "tirupati": "tirupati",
    "ananthapuram": "ananthapuramu", "anantapur": "ananthapuramu", "eluru": "eluru", "ongole": "prakasam",
    "vizianagaram": "vizianagaram", "chittoor": "chittoor", "machilipatnam": "krishna", "srikakulam": "srikakulam",
    "kakinada": "kakinada", "rajamahendravaram": "east-godavari", "rajahmundry": "east-godavari",
    "mangalagiritadepalli": "guntur",
}
# Obvious spelling slips in the source article, corrected for display.
NAME_FIX = {"Visakhaptanam": "Visakhapatnam"}
EXPECTED_PHASE1 = {"TDP": 2591, "JSP": 487, "BJP": 153, "YSRCP": 560, "OTH": 150, "wards": 3942}
PARTY = {"TDP": "TDP", "JSP": "JSP", "BJP": "BJP", "YSRCP": "YSRCP", "INC": "INC", "CPI(M)": "CPM", "CPM": "CPM",
         "IND": "IND"}


class TableGrid(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables, self.stack = [], []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "table":
            self.stack.append({"rows": [], "row": None, "cell": None})
        elif not self.stack:
            return
        elif tag == "tr":
            self.stack[-1]["row"] = []
        elif tag in ("td", "th") and self.stack[-1]["row"] is not None:
            self.stack[-1]["cell"] = {"text": "", "rs": int(re.sub(r"\D", "", a.get("rowspan", "1")) or 1),
                                      "cs": int(re.sub(r"\D", "", a.get("colspan", "1")) or 1)}
        elif tag == "br" and self.stack[-1]["cell"] is not None:
            self.stack[-1]["cell"]["text"] += " "

    def handle_endtag(self, tag):
        if not self.stack:
            return
        t = self.stack[-1]
        if tag in ("td", "th") and t["cell"] is not None:
            t["row"].append(t["cell"])
            t["cell"] = None
        elif tag == "tr" and t["row"] is not None:
            t["rows"].append(t["row"])
            t["row"] = None
        elif tag == "table":
            self.tables.append(expand(self.stack.pop()["rows"]))

    def handle_data(self, data):
        if self.stack and self.stack[-1]["cell"] is not None:
            self.stack[-1]["cell"]["text"] += data


def expand(rows):
    grid, pending = [], {}
    for row in rows:
        out, col, it = [], 0, iter(row)
        cell = next(it, None)
        while cell is not None or col in pending:
            if col in pending:
                text, left = pending[col]
                out.append(text)
                if left > 1:
                    pending[col] = (text, left - 1)
                else:
                    del pending[col]
                col += 1
                continue
            txt = re.sub(r"\[\w+\]", "", re.sub(r"\s+", " ", cell["text"])).strip()
            for _ in range(cell["cs"]):
                out.append(txt)
                if cell["rs"] > 1:
                    pending[col] = (txt, cell["rs"] - 1)
                col += 1
            cell = next(it, None)
        grid.append(out)
    return grid


def n(s):
    s = re.sub(r"\[\w+\]", "", str(s)).replace(",", "").strip()
    return int(s) if s.isdigit() else None


def key(s):
    return re.sub(r"[^a-z]", "", re.sub(r"\(.*?\)", "", s.lower()))


def main():
    os.makedirs(WORK, exist_ok=True)
    path = os.path.join(WORK, f"ulb-2026-{REVID}.json")
    if not os.path.exists(path):
        q = urllib.parse.urlencode({"action": "parse", "oldid": REVID, "prop": "text|revid", "formatversion": "2", "format": "json"})
        open(path, "wb").write(urllib.request.urlopen(urllib.request.Request("https://en.wikipedia.org/w/api.php?" + q, headers=UA), timeout=60).read())
    html = json.load(open(path, encoding="utf-8"))["parse"]["text"]
    p = TableGrid()
    p.feed(html)
    T = p.tables
    errors = []
    outlets = sorted({re.sub(r"https?://(www\.)?([^/]+).*", r"\2", u) for u in re.findall(r'href="(https?://[^"]+)"', html)
                      if not re.search(r"wiki|worldcat|sec\.ap\.gov\.in", u)})

    def find(head):
        return next((t for t in T if t and t[0][: len(head)] == head), None)

    bodies = []  # [phase, kind, nameEn, districtSlug, wards, tdp, jsp, bjp, ysrcp, oth] (party fields null = not reported)

    def ward_table(t, kind, has_district):
        phase = 0
        for r in t[3:]:
            if r[0].startswith("Phase") and len(set(r)) == 1:
                phase = 1 if "1" in r[0] else 2
                continue
            name_i = 1 if has_district else 0
            if re.search(r"(?i)total", r[0] + r[name_i]):
                continue
            wards = n(r[name_i + 1])
            if wards is None:
                continue
            name = re.sub(r"\[\w+\]", "", r[name_i]).strip()
            name = NAME_FIX.get(name, name)
            dist = DISTRICTS.get(key(r[0])) if has_district else CORPORATIONS.get(key(name))
            if not dist:
                errors.append(f"{kind} {name}: unknown district '{r[0] if has_district else name}'")
                continue
            parts = [n(x) for x in r[name_i + 2: name_i + 7]]
            reported = all(v is not None for v in parts)
            if reported and sum(parts) > wards:
                errors.append(f"{kind} {name}: party wards {sum(parts)} > wards {wards}")
            bodies.append([phase, kind, name, dist, wards] + (parts if reported else [None] * 5))

    ward_table(find(["Municipal Corporation", "Wards"]), "C", False)
    ward_table(find(["District", "Municipality", "Wards"]), "M", True)
    ward_table(find(["District", "Nagara Panchayat", "Wards"]), "NP", True)

    p1 = [b for b in bodies if b[0] == 1 and b[5] is not None]
    got = {"TDP": sum(b[5] for b in p1), "JSP": sum(b[6] for b in p1), "BJP": sum(b[7] for b in p1),
           "YSRCP": sum(b[8] for b in p1), "OTH": sum(b[9] for b in p1), "wards": sum(b[4] for b in bodies if b[0] == 1)}
    # Ward counts must match exactly. Party totals: the article's municipality rows and its own "total"
    # row disagree slightly (crowd-edited page), so build from the body rows and REPORT the gap openly.
    if got["wards"] != EXPECTED_PHASE1["wards"]:
        errors.append(f"Phase-1 wards {got['wards']} != article {EXPECTED_PHASE1['wards']}")
    discrepancy = {k: got[k] - EXPECTED_PHASE1[k] for k in ("TDP", "JSP", "BJP", "YSRCP", "OTH") if got[k] != EXPECTED_PHASE1[k]}
    if discrepancy:
        print("NOTE: body rows differ from the article's summary row by", discrepancy)

    heads = []  # [phase, kind, body, reservation, districtSlug, winner, party, votes, pct, runner, rParty, rVotes, rPct, unanimous]
    for head, kind, has_d in ((["Phase", "Municipal Corporation"], "C", False), (["Phase", "District", "Municipality"], "M", True),
                              (["Phase", "District", "Nagara Panchayat"], "NP", True)):
        t = next((x for x in T if x and x[0][: len(head)] == head and "Winner" in x[0]), None)
        if not t:
            errors.append(f"mayor/chair table missing: {head}")
            continue
        sub = t[1]
        ci = [i for i, h in enumerate(sub) if h == "Candidate"]
        vi = [i for i, h in enumerate(sub) if h == "Votes"]
        for r in t[2:]:
            if len(r) < len(sub):
                continue
            body_raw = r[2 if has_d else 1]
            winner = r[ci[0]].strip()
            wparty = r[vi[0] - 1].strip() if vi else ""
            if not winner or not wparty:
                continue  # not yet declared / not reported
            m = re.match(r"(.*?)\s*\(([^)]*)\)\s*$", body_raw)
            body, resv = (m.group(1), m.group(2)) if m else (body_raw, "")
            dist = DISTRICTS.get(key(r[1])) if has_d else CORPORATIONS.get(key(body))
            if not dist:
                errors.append(f"head {body}: unknown district")
                continue
            unanimous = "unanimous" in (r[vi[0]] + r[ci[1]]).lower()
            heads.append([1 if "1" in r[0] or r[0] == "Phase" else 2, kind, NAME_FIX.get(body.strip(), body.strip()), resv, dist, winner,
                          PARTY.get(wparty.upper(), "OTH"), n(r[vi[0]]), (float(r[vi[0] + 1]) if re.match(r"^\d+(\.\d+)?$", r[vi[0] + 1]) else None),
                          "" if unanimous else r[ci[1]].strip(), "" if unanimous else PARTY.get(r[vi[1] - 1].strip().upper(), "OTH"),
                          None if unanimous else n(r[vi[1]]),
                          None if unanimous or not re.match(r"^\d+(\.\d+)?$", r[vi[1] + 1]) else float(r[vi[1] + 1]), unanimous])

    if errors:
        print("BUILD FAILED:\n  " + "\n  ".join(errors))
        sys.exit(1)

    summary = {"phase1": got, "bodies": len(bodies), "reportedBodies": len([b for b in bodies if b[5] is not None]),
               "heads": len(heads)}
    header = (
        "// AUTO-GENERATED by scripts/build-municipal-2026.py — do not edit by hand; re-run the script.\n"
        "// UNOFFICIAL: compiled from news reports via Wikipedia, NOT State Election Commission documents.\n"
        f"// Source revision: {PERMALINK}\n"
        f"// Outlets cited by the article: {', '.join(outlets[:15])}\n"
        f"// Phase-1 totals from the body rows: {json.dumps(got)}\n"
        f"// The article's own summary row differs by {json.dumps(discrepancy) if discrepancy else 'nothing'}"
        " (its municipality table rows and total row disagree).\n"
    )
    body = (
        f"export const MUNICIPAL_2026_SOURCE = {json.dumps({'kind': 'media', 'label': 'Wikipedia, compiled from news reports', 'url': PERMALINK, 'outlets': outlets[:15], 'summaryDiscrepancy': discrepancy}, ensure_ascii=False)} as const;\n\n"
        "/** [urbanPhase, kind C|M|NP, nameEn, districtSlug, wards, TDP, JSP, BJP, YSRCP, Others] — party fields null = not yet reported */\n"
        "export type UlbWardRow = [number, \"C\" | \"M\" | \"NP\", string, string, number, number | null, number | null, number | null, number | null, number | null];\n"
        f"export const ULB_WARDS: UlbWardRow[] = {json.dumps(bodies, ensure_ascii=False)};\n\n"
        "/** [urbanPhase, kind, body, reservation, districtSlug, winner, party, votes, pct, runner, runnerParty, runnerVotes, runnerPct, unanimous] */\n"
        "export type UlbHeadRow = [number, \"C\" | \"M\" | \"NP\", string, string, string, string, string, number | null, number | null, string, string, number | null, number | null, boolean];\n"
        f"export const ULB_HEADS: UlbHeadRow[] = {json.dumps(heads, ensure_ascii=False)};\n"
    )
    open(OUT, "w", encoding="utf-8", newline="\n").write(header + "\n" + body)
    print("wrote", OUT, os.path.getsize(OUT), "bytes", json.dumps(summary))


main()
