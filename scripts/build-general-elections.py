"""
Build src/data/general-elections.data.ts — certified AP Assembly (175) & Lok Sabha (25) results
for 2014, 2019 and 2024, from Wikipedia (which reproduces ECI Form-21/statistical-report figures).

Re-run:
    python -I scripts/build-general-elections.py <work_dir>

<work_dir> is any scratch folder; the script downloads the Wikipedia pages into it (stdlib only).
Every party total is checked against the ECI-declared totals and the build FAILS on any mismatch.
Known typos in Wikipedia's summary tables are corrected from the individual constituency pages
(see CORRECTIONS) — each correction is documented in the generated file.
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from html.parser import HTMLParser

WORK = sys.argv[1]
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, "src", "data", "general-elections.data.ts")
UA = {"User-Agent": "election-data-build/1.0 (generic client)"}

EN_PAGES = {
    ("assembly", 2024): ("2024_Andhra_Pradesh_Legislative_Assembly_election", "Results_by_constituency"),
    ("assembly", 2019): ("2019_Andhra_Pradesh_Legislative_Assembly_election", "Results_by_constituency"),
    ("assembly", 2014): ("2014_Andhra_Pradesh_Legislative_Assembly_election", "Results_by_constituency"),
    ("loksabha", 2024): ("2024_Indian_general_election_in_Andhra_Pradesh", "Results_by_constituency"),
    ("loksabha", 2019): ("2019_Indian_general_election_in_Andhra_Pradesh", "Detailed_results"),
    ("loksabha", 2014): ("2014_Indian_general_election_in_Andhra_Pradesh", "Detailed_results"),
}
TE_AC_PAGE = "ఆంధ్రప్రదేశ్ శాసనసభ నియోజకవర్గాల జాబితా"

# ECI-declared seat totals. The build fails if parsed winners don't match exactly.
EXPECTED = {
    "assembly:2014": {"TDP": 102, "YSRCP": 67, "BJP": 4, "IND": 2},
    "assembly:2019": {"YSRCP": 151, "TDP": 23, "JSP": 1},
    "assembly:2024": {"TDP": 135, "JSP": 21, "YSRCP": 11, "BJP": 8},
    "loksabha:2014": {"TDP": 15, "YSRCP": 8, "BJP": 2},
    "loksabha:2019": {"YSRCP": 22, "TDP": 3},
    "loksabha:2024": {"TDP": 16, "YSRCP": 4, "BJP": 3, "JSP": 2},
}

# Typos in Wikipedia's summary tables, corrected from each constituency's own page (ECI figures).
CORRECTIONS = {
    ("loksabha:2014", 1): {"rVotes": 321793, "rPct": 35.38,
                           "note": "Araku 2014: summary table repeated Adilabad's runner-up figures; constituency page gives Gummadi Sandhya Rani (TDP) 321,793 (35.38%), majority 91,398."},
    ("loksabha:2014", 23): {"rVotes": 542951,
                            "note": "Tirupati 2014: runner-up 542,951 per constituency page (summary table: 542,915); majority 37,425."},
    ("assembly:2019", 2): {"rVotes": 60356,
                           "note": "Palasa 2019: runner-up 60,356 per constituency page (summary table: 60,351); majority 16,247."},
}

PARTY_MAP = {"TDP": "TDP", "YSRCP": "YSRCP", "YCP": "YSRCP", "JSP": "JSP", "JNP": "JSP", "BJP": "BJP", "INC": "INC",
             "CPI(M)": "CPM", "CPM": "CPM", "IND": "IND", "INDEPENDENT": "IND"}

AP_PCS = [  # current numbering 1..25: (en, te, district slug the seat is shown under)
    ("Araku", "అరకు", "alluri-sitharama-raju"), ("Srikakulam", "శ్రీకాకుళం", "srikakulam"),
    ("Vizianagaram", "విజయనగరం", "vizianagaram"), ("Visakhapatnam", "విశాఖపట్నం", "visakhapatnam"),
    ("Anakapalli", "అనకాపల్లి", "anakapalli"), ("Kakinada", "కాకినాడ", "kakinada"),
    ("Amalapuram", "అమలాపురం", "konaseema"), ("Rajahmundry", "రాజమండ్రి", "east-godavari"),
    ("Narasapuram", "నరసాపురం", "west-godavari"), ("Eluru", "ఏలూరు", "eluru"),
    ("Machilipatnam", "మచిలీపట్నం", "krishna"), ("Vijayawada", "విజయవాడ", "ntr"),
    ("Guntur", "గుంటూరు", "guntur"), ("Narasaraopet", "నరసరావుపేట", "palnadu"), ("Bapatla", "బాపట్ల", "bapatla"),
    ("Ongole", "ఒంగోలు", "prakasam"), ("Nandyal", "నంద్యాల", "nandyal"), ("Kurnool", "కర్నూలు", "kurnool"),
    ("Anantapur", "అనంతపురం", "ananthapuramu"), ("Hindupur", "హిందూపురం", "sri-sathya-sai"),
    ("Kadapa", "కడప", "ysr-kadapa"), ("Nellore", "నెల్లూరు", "nellore"), ("Tirupati", "తిరుపతి", "tirupati"),
    ("Rajampet", "రాజంపేట", "annamayya"), ("Chittoor", "చిత్తూరు", "chittoor"),
]
PC_ALIASES = {"rajamahendravaram": "rajahmundry", "narsapuram": "narasapuram", "narsaraopet": "narasaraopet",
              "anantapuram": "anantapur", "ananthapur": "anantapur", "rajampeta": "rajampet",
              "anakapalle": "anakapalli", "anakapally": "anakapalli"}

# District names as written on the 2024 Wikipedia page -> our slugs.
DISTRICT_SLUGS = {
    "srikakulam": "srikakulam", "parvathipurammanyam": "parvathipuram-manyam", "vizianagaram": "vizianagaram",
    "visakhapatnam": "visakhapatnam", "anakapalli": "anakapalli", "allurisitharamaraju": "alluri-sitharama-raju",
    "kakinada": "kakinada", "konaseema": "konaseema", "drbrambedkarkonaseema": "konaseema",
    "eastgodavari": "east-godavari", "westgodavari": "west-godavari", "eluru": "eluru", "krishna": "krishna",
    "ntr": "ntr", "guntur": "guntur", "palnadu": "palnadu", "bapatla": "bapatla", "prakasam": "prakasam",
    "nellore": "nellore", "spsrnellore": "nellore", "kurnool": "kurnool", "nandyal": "nandyal",
    "anantapur": "ananthapuramu", "ananthapuramu": "ananthapuramu", "srisathyasai": "sri-sathya-sai",
    "kadapa": "ysr-kadapa", "ysrkadapa": "ysr-kadapa", "annamayya": "annamayya", "tirupati": "tirupati",
    "chittoor": "chittoor",
}
# The 2024 page's district grouping misplaces two seats; the ECI/district table places them here.
DISTRICT_OVERRIDES = {31: "anakapalli", 138: "nandyal"}  # Pendurthi, Panyam
EXPECTED_SEATS_PER_DISTRICT = {
    "srikakulam": 8, "parvathipuram-manyam": 4, "vizianagaram": 7, "visakhapatnam": 6, "anakapalli": 7,
    "alluri-sitharama-raju": 3, "kakinada": 7, "konaseema": 7, "east-godavari": 7, "west-godavari": 7, "eluru": 7,
    "krishna": 7, "ntr": 7, "guntur": 7, "palnadu": 7, "bapatla": 6, "prakasam": 8, "nellore": 8, "kurnool": 7,
    "nandyal": 7, "ananthapuramu": 8, "sri-sathya-sai": 6, "ysr-kadapa": 7, "annamayya": 6, "tirupati": 7,
    "chittoor": 7,
}


def fetch(lang, title, path):
    if os.path.exists(path):
        return json.load(open(path, encoding="utf-8"))
    q = urllib.parse.urlencode({"action": "parse", "page": title, "prop": "text", "formatversion": "2",
                                "format": "json", "redirects": "1"})
    data = urllib.request.urlopen(urllib.request.Request(f"https://{lang}.wikipedia.org/w/api.php?{q}", headers=UA),
                                  timeout=60).read()
    open(path, "wb").write(data)
    return json.loads(data)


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


def num(s):
    s = s.replace(",", "").strip()
    try:
        return float(s) if "." in s else int(s)
    except ValueError:
        return None


def tables_in_section(html, anchor):
    i = html.find(f'id="{anchor}"')
    if i < 0:
        return []
    nxt = re.search(r'<div class="mw-heading mw-heading2"|<h2[ >]', html[i + 50:])
    p = TableGrid()
    p.feed(html[i: i + 50 + nxt.start()] if nxt else html[i:])
    return p.tables


def parse_rows(grid):
    hdr = next((r for r in grid if "Candidate" in r and "Name" in r), None)
    if not hdr:
        return []
    col = lambda *names: next((i for i, h in enumerate(hdr) if h in names), None)
    c_no, c_name, c_poll = col("No.", "#", "No"), col("Name"), col("Poll %", "Poll%")
    c_dist = 0 if hdr[0] == "District" else None
    cand = [i for i, h in enumerate(hdr) if h == "Candidate"][:2]
    votes = [i for i, h in enumerate(hdr) if h == "Votes"][:2]
    out = []
    for cells in grid:
        if cells is hdr or len(cells) < len(hdr):
            continue
        n = num(cells[c_no])
        wv, rv = num(cells[votes[0]]), num(cells[votes[1]])
        if not isinstance(n, int) or not isinstance(wv, int) or not isinstance(rv, int):
            continue
        party = lambda raw: PARTY_MAP.get(re.sub(r"\s+", " ", raw.strip().upper()), "OTH")
        out.append({
            "no": n, "name": cells[c_name], "district": cells[c_dist] if c_dist is not None else "",
            "winner": cells[cand[0]], "wParty": party(cells[votes[0] - 1]), "wVotes": wv, "wPct": num(cells[votes[0] + 1]),
            "runner": cells[cand[1]], "rParty": party(cells[votes[1] - 1]), "rVotes": rv, "rPct": num(cells[votes[1] + 1]),
            "poll": num(cells[c_poll]) if c_poll is not None else None,
        })
    return out


def pc_key(name):
    k = re.sub(r"[(].*?[)]", "", name).strip().lower().replace(" ", "")
    return PC_ALIASES.get(k, k)


def main():
    os.makedirs(WORK, exist_ok=True)
    results, errors, notes = {}, [], []
    for (kind, year), (page, anchor) in EN_PAGES.items():
        html = fetch("en", page, os.path.join(WORK, page + ".json"))["parse"]["text"]
        rows = [r for g in tables_in_section(html, anchor) for r in parse_rows(g)]
        if kind == "loksabha":
            order = {pc_key(n): i + 1 for i, (n, _, _) in enumerate(AP_PCS)}
            rows = [r for r in rows if pc_key(r["name"]) in order]
            for r in rows:
                r["no"] = order[pc_key(r["name"])]
        elif year == 2014:  # pre-bifurcation numbering 120..294 -> 1..175
            rows = [r for r in rows if 120 <= r["no"] <= 294]
            for r in rows:
                r["no"] -= 119
        uniq = {}
        for r in rows:
            uniq.setdefault(r["no"], r)
        key = f"{kind}:{year}"
        for (ck, cno), fix in CORRECTIONS.items():
            if ck == key and cno in uniq:
                uniq[cno].update({k: v for k, v in fix.items() if k != "note"})
                notes.append(fix["note"])
        results[key] = [uniq[n] for n in sorted(uniq)]
        expected_n = 175 if kind == "assembly" else 25
        if sorted(uniq) != list(range(1, expected_n + 1)):
            errors.append(f"{key}: expected seats 1..{expected_n}, got {len(uniq)}")
        tally = {}
        for r in results[key]:
            tally[r["wParty"]] = tally.get(r["wParty"], 0) + 1
            if r["wVotes"] <= r["rVotes"]:
                errors.append(f"{key} #{r['no']}: winner votes not above runner-up")
        if tally != EXPECTED[key]:
            errors.append(f"{key}: party totals {tally} != ECI {EXPECTED[key]}")

    # Constituency metadata from the 2024 assembly page + Telugu names from te.wikipedia
    te_html = fetch("te", TE_AC_PAGE, os.path.join(WORK, "te_ac_list.json"))["parse"]["text"]
    p = TableGrid()
    p.feed(te_html)
    te_rows = [r for r in max(p.tables, key=len) if r and r[0].isdigit()]
    te_name = {int(r[0]): r[2] for r in te_rows}
    ac_meta = []
    seats = {}
    for r in results["assembly:2024"]:
        n = r["no"]
        slug = DISTRICT_OVERRIDES.get(n) or DISTRICT_SLUGS.get(re.sub(r"[^a-z]", "", r["district"].lower()))
        if not slug:
            errors.append(f"AC #{n}: unknown district '{r['district']}'")
            continue
        if n not in te_name:
            errors.append(f"AC #{n}: no Telugu name")
        seats[slug] = seats.get(slug, 0) + 1
        ac_meta.append([n, r["name"], te_name.get(n, r["name"]), slug])
    if seats != EXPECTED_SEATS_PER_DISTRICT:
        errors.append(f"district seat counts differ: { {k: (seats.get(k), v) for k, v in EXPECTED_SEATS_PER_DISTRICT.items() if seats.get(k) != v} }")
    pc_meta = [[i + 1, en, te, d] for i, (en, te, d) in enumerate(AP_PCS)]

    if errors:
        print("BUILD FAILED:\n  " + "\n  ".join(errors))
        sys.exit(1)

    compact = {k: [[r["no"], r["winner"], r["wParty"], r["wVotes"], r["wPct"], r["runner"], r["rParty"], r["rVotes"],
                    r["rPct"], r["poll"]] for r in v] for k, v in results.items()}
    header = (
        "// AUTO-GENERATED by scripts/build-general-elections.py — do not edit by hand; re-run the script.\n"
        "// Source: Wikipedia constituency-wise result tables (ECI figures) for the 2014/2019/2024 AP Assembly\n"
        "// and Lok Sabha elections; Telugu constituency names from te.wikipedia.org. Licensed CC BY-SA 4.0.\n"
        "// Every party total is verified against the ECI-declared totals at build time.\n"
        "// Corrections applied from individual constituency pages:\n"
        + "".join(f"//   - {n}\n" for n in notes)
    )
    body = (
        "export type GeRow = [no: number, winner: string, winnerParty: string, winnerVotes: number, winnerPct: number | null,\n"
        "  runner: string, runnerParty: string, runnerVotes: number, runnerPct: number | null, pollPct: number | null];\n\n"
        f"export const GE_SOURCE_NOTE = {json.dumps('ECI results via Wikipedia (CC BY-SA 4.0); verified against ECI party totals.')};\n\n"
        "/** [no, nameEn, nameTe, districtSlug] */\n"
        f"export const AC_META: Array<[number, string, string, string]> = {json.dumps(ac_meta, ensure_ascii=False)};\n\n"
        "/** [no, nameEn, nameTe, districtSlug] — district a Lok Sabha seat is listed under */\n"
        f"export const PC_META: Array<[number, string, string, string]> = {json.dumps(pc_meta, ensure_ascii=False)};\n\n"
        f"export const GE_RESULTS: Record<string, GeRow[]> = {json.dumps(compact, ensure_ascii=False)};\n"
    )
    open(OUT, "w", encoding="utf-8", newline="\n").write(header + "\n" + body)
    print("wrote", OUT, os.path.getsize(OUT), "bytes;", {k: len(v) for k, v in compact.items()})
    for n in notes:
        print("  correction:", n)


main()
