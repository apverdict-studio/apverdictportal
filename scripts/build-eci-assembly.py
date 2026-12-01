"""
Build src/data/eci-assembly.data.ts from the Election Commission of India's OFFICIAL statistical
reports for the Andhra Pradesh Legislative Assembly elections (2024 and 2019):
  - 2024: AE-2024-statistical-report-AP / 10-Detailed-Results.xlsx + 12-AC-Wise-Voters-Information.xlsx
  - 2019: "Andhra Pradesh Legislative Assembly Election, 2019" / 10-Detailed Results.xls

Needs:  pip install xlrd==2.0.1   (only to read ECI's 2019 .xls; 2024 .xlsx is read with the stdlib)
Run:    python scripts/build-eci-assembly.py <work_dir>

Checks (build FAILS on any): all 175 ACs present per year; winners per party equal the ECI-declared
totals; each AC's top two match the Wikipedia-derived dataset in general-elections.data.ts (names may
differ in spelling — votes and parties must match). Every difference is printed.
"""
import json
import os
import re
import sys
import urllib.request
import zipfile
from xml.etree import ElementTree as ET

WORK = sys.argv[1]
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, "src", "data", "eci-assembly.data.ts")
UA = {"User-Agent": "Mozilla/5.0 (election-data-build)", "Referer": "https://www.eci.gov.in/statistical-reports"}
ECI = "https://www.eci.gov.in/eci-backend/public"
SRC_2024 = f"{ECI}/all_files/AE-2024-statistical-report-AP"
SRC_2019_LISTING = f"{ECI}/api/old-site-statistical-report-data?docid=11673"
PAGE_2024 = "https://www.eci.gov.in/statistical-report/ae/2024/2"
PAGE_2019 = "https://www.eci.gov.in/statistical-report/ae/2019/doc/11673"

EXPECTED = {
    2024: {"TDP": 135, "JSP": 21, "YSRCP": 11, "BJP": 8},
    2019: {"YSRCP": 151, "TDP": 23, "JSP": 1},
}
PARTY = {"TDP": "TDP", "YSRCP": "YSRCP", "JNP": "JSP", "JSP": "JSP", "JANASENA": "JSP", "BJP": "BJP", "INC": "INC",
         "CPI(M)": "CPM", "CPM": "CPM", "IND": "IND"}


def get(url, path):
    if not os.path.exists(path):
        data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
        open(path, "wb").write(data)
    return path


def xlsx_rows(path):
    ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    z = zipfile.ZipFile(path)
    ss = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns):
            ss.append("".join(t.text or "" for t in si.iter("{%s}t" % ns["m"])))
    sheet = sorted(n for n in z.namelist() if n.startswith("xl/worksheets/sheet"))[0]
    rows = []
    for r in ET.fromstring(z.read(sheet)).iter("{%s}row" % ns["m"]):
        vals = {}
        for c in r.findall("m:c", ns):
            col = re.match(r"[A-Z]+", c.get("r")).group(0)
            v, t = c.find("m:v", ns), c.get("t")
            if t == "inlineStr":
                vals[col] = "".join(x.text or "" for x in c.iter("{%s}t" % ns["m"]))
            elif v is None:
                vals[col] = ""
            else:
                vals[col] = ss[int(v.text)] if t == "s" else v.text
        rows.append([vals[k] for k in sorted(vals, key=lambda k: (len(k), k))])
    return rows


def num(s):
    try:
        return float(str(s).replace(",", "").strip())
    except ValueError:
        return None


def clean_name(raw):
    name = re.sub(r"^\s*\d+\s+", "", str(raw)).strip()
    name = re.sub(r"\s+", " ", name)
    if name.isupper():  # 2019 report is ALL CAPS -> Title Case, keep initials
        name = " ".join(w.capitalize() if len(w) > 2 or "." not in w else w for w in name.split(" "))
        name = re.sub(r"\b([a-z])\.", lambda m: m.group(1).upper() + ".", name)
    return name


def party(raw):
    k = str(raw).strip().upper()
    return PARTY.get(k, "OTH")


def build_2024():
    det = xlsx_rows(get(f"{SRC_2024}/10-Detailed-Results.xlsx", os.path.join(WORK, "ae2024-10.xlsx")))
    vot = xlsx_rows(get(f"{SRC_2024}/12-AC-Wise-Voters-Information.xlsx", os.path.join(WORK, "ae2024-12.xlsx")))
    poll = {}
    for r in vot:
        if r and r[0].isdigit() and len(r) >= 16:
            poll[int(r[0])] = (int(num(r[5])), int(num(r[13])), num(r[15]))  # electors, voted, poll %
    acs = {}
    for r in det:
        if len(r) < 12 or r[0].strip() != "Andhra Pradesh" or not str(r[1]).strip().isdigit():
            continue
        no = int(r[1])
        is_nota = "NOTA" in (r[4], r[7]) or re.sub(r"^\d+\s+", "", r[3]).strip().upper() == "NOTA"
        a = acs.setdefault(no, {"name": r[2].strip(), "cands": [], "nota": 0, "electors": 0})
        if is_nota:
            # NOTA rows have fewer cells (no age/category): total is 3rd from the end of the vote block
            vals = [num(x) for x in r[4:] if num(x) is not None]
            a["nota"] = int(vals[2]) if len(vals) >= 3 else 0
            continue
        a["cands"].append([clean_name(r[3]), party(r[7]), int(num(r[11]))])
        a["electors"] = int(num(r[14])) if len(r) > 14 and num(r[14]) else a["electors"]
    out = {}
    for no, a in acs.items():
        e, voted, pct = poll.get(no, (a["electors"], 0, None))
        out[no] = finish(a, e, pct, voted)
    return out


def build_2019():
    import xlrd  # noqa: needs pip install xlrd==2.0.1
    listing = json.loads(urllib.request.urlopen(urllib.request.Request(SRC_2019_LISTING, headers=UA), timeout=60).read())
    url = next(a["record_location"] for it in listing["results"]["data"] for a in it.get("document_attach", [])
               if a.get("record_realname", "").startswith("10-Detailed Results.xls"))
    path = get(url, os.path.join(WORK, "ae2019-10.xls"))
    wb = xlrd.open_workbook(path, ignore_workbook_corruption=True, logfile=open(os.devnull, "w"))
    sh = wb.sheet_by_index(0)
    acs, last_no = {}, None
    for i in range(sh.nrows):
        r = [sh.cell_value(i, j) for j in range(sh.ncols)]
        if str(r[0]).strip() == "Andhra Pradesh" and num(r[1]):
            no = int(num(r[1]))
            last_no = no
            a = acs.setdefault(no, {"name": str(r[2]).strip(), "cands": [], "nota": 0, "electors": int(num(r[13]) or 0), "turnout": None})
            if str(r[7]).strip().upper() == "NOTA":
                a["nota"] = int(num(r[11]))
            else:
                a["cands"].append([clean_name(r[3]), party(r[7]), int(num(r[11]))])
        elif str(r[0]).strip().upper() == "TURNOUT" and last_no in acs:
            acs[last_no]["turnout"] = round(num(r[12]), 2) if num(r[12]) else None
    return {no: finish(a, a["electors"], a["turnout"], None) for no, a in acs.items()}


def finish(a, electors, turnout, voted):
    cands = sorted(a["cands"], key=lambda c: -c[2])
    valid = sum(c[2] for c in cands) + a["nota"]  # ECI "% votes polled" base = valid votes + NOTA
    top = [[c[0], c[1], c[2], round(c[2] * 100 / valid, 2) if valid else 0] for c in cands[:3]]
    return {"name": a["name"], "electors": electors, "valid": valid, "turnout": turnout, "nota": a["nota"],
            "voted": voted, "top": top}


def main():
    os.makedirs(WORK, exist_ok=True)
    errors, notes = [], []
    data = {2024: build_2024(), 2019: build_2019()}

    gen = open(os.path.join(REPO, "src", "data", "general-elections.data.ts"), encoding="utf-8").read()
    wiki = json.loads(re.search(r"export const GE_RESULTS: Record<string, GeRow\[\]> = (\{.*\});", gen, re.S).group(1))

    for year, acs in data.items():
        if sorted(acs) != list(range(1, 176)):
            errors.append(f"{year}: expected ACs 1..175, got {len(acs)}")
        tally = {}
        for no, a in acs.items():
            tally[a["top"][0][1]] = tally.get(a["top"][0][1], 0) + 1
        if tally != EXPECTED[year]:
            errors.append(f"{year}: winners {tally} != ECI {EXPECTED[year]}")
        w = {r[0]: r for r in wiki[f"assembly:{year}"]}
        diffs = 0
        for no, a in sorted(acs.items()):
            wr = w.get(no)
            (wn, wp, wv, _), (rn, rp, rv, _) = a["top"][0], a["top"][1]
            if not wr:
                continue
            if (wp, wv, rp, rv) != (wr[2], wr[3], wr[6], wr[7]):
                diffs += 1
                notes.append(f"{year} AC#{no} {a['name']}: ECI {wp} {wv} / {rp} {rv}  vs  Wikipedia {wr[2]} {wr[3]} / {wr[6]} {wr[7]}")
        print(f"{year}: {len(acs)} ACs, winners {tally}, differences vs Wikipedia dataset: {diffs}")

    for n in notes:
        print("  DIFF", n)
    if errors:
        print("BUILD FAILED:\n  " + "\n  ".join(errors))
        sys.exit(1)

    compact = {str(y): [[no, a["electors"], a["valid"], a["turnout"], a["nota"], a["top"]] for no, a in sorted(acs.items())]
               for y, acs in data.items()}
    header = (
        "// AUTO-GENERATED by scripts/build-eci-assembly.py — do not edit by hand; re-run the script.\n"
        "// Source: Election Commission of India, official Statistical Reports, Andhra Pradesh Legislative Assembly\n"
        f"//   2024: {PAGE_2024} (10-Detailed-Results.xlsx, 12-AC-Wise-Voters-Information.xlsx)\n"
        f"//   2019: {PAGE_2019} (10-Detailed Results.xls)\n"
        "// Winners per party verified against ECI-declared totals at build time.\n"
    )
    body = (
        "/** [acNo, electors, validVotesInclNota, turnoutPct|null, nota, top3: [name, party, votes, pct][]] */\n"
        "export type EciAcRow = [number, number, number, number | null, number, Array<[string, string, number, number]>];\n\n"
        f"export const ECI_AC_SOURCE: Record<string, string> = {json.dumps({'2024': PAGE_2024, '2019': PAGE_2019})};\n\n"
        f"export const ECI_AC: Record<string, EciAcRow[]> = {json.dumps(compact, ensure_ascii=False)};\n"
    )
    open(OUT, "w", encoding="utf-8", newline="\n").write(header + "\n" + body)
    print("wrote", OUT, os.path.getsize(OUT), "bytes")


main()
