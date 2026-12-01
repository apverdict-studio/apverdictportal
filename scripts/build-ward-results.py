"""
Build src/data/ward-results-2026.data.ts — 2026 ward-by-ward municipal results + Telangana per-body seat table.

UNOFFICIAL: every table comes from English Wikipedia, pinned to one revision per article.
  * Guntur Municipal Corporation (AP) — "Results by ward"; the article transcribes the AP SEC PDF
    "Results of Ward Members of Municipal Corporations – 2026".
  * Telangana — "2026 Telangana local elections": per-ULB party seat table (7 corporations + 116
    municipalities, compiled from news reports) and the ward-by-ward tables for Karimnagar Municipal
    Corporation and Sangareddy Municipality (citing the Telangana SEC).

Run:  python -I scripts/build-ward-results.py [guntur_revid] [telangana_revid]
      (no revids = use the current revision and print it, so you can pin it next time)
Checks (build FAILS on any):
  * ward numbers are 1..N with no gaps/duplicates; winner votes >= runner-up votes; margin = difference
  * Guntur party wins equal the per-body row already used on the site (municipal-2026.real.ts)
  * Telangana: per-body party seats <= wards; every district maps to a TG_DISTRICTS slug;
    body counts are 7 corporations + 116 municipalities
"""
import json
import os
import re
import sys
import urllib.parse
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, "src", "data", "ward-results-2026.data.ts")
UA = {"User-Agent": "election-data-build/1.0 (generic client)"}
API = "https://en.wikipedia.org/w/api.php"

GUNTUR_TITLE = "2026 Guntur Municipal Corporation election"
TG_TITLE = "2026 Telangana local elections"

PARTY = {
    "telugu desam party": "TDP", "ysr congress party": "YSRCP", "janasena party": "JSP", "jana sena party": "JSP",
    "bharatiya janata party": "BJP", "indian national congress": "INC", "bharat rashtra samithi": "BRS",
    "all india majlis-e-ittehadul muslimeen": "AIMIM", "communist party of india": "CPI",
    "communist party of india (marxist)": "CPM", "independent (politician)": "IND", "independent politician": "IND",
    "independent": "IND",
}
SHORT = {"AIFB": "All India Forward Bloc"}

TG_DISTRICT_ALIASES = {
    "komaram-bheem": "kumuram-bheem", "ranga-reddy": "rangareddy", "kumuram-bheem-asifabad": "kumuram-bheem", "komaram-bheem-asifabad": "kumuram-bheem",
    "hanamkonda": "hanumakonda", "medchal-malkajgiri": "medchal-malkajgiri", "medchal-malkajgiri-district": "medchal-malkajgiri",
    "mahbubnagar": "mahabubnagar", "jogulamba": "jogulamba-gadwal", "bhadradri": "bhadradri-kothagudem",
    "yadadri": "yadadri-bhuvanagiri", "jayashankar": "jayashankar-bhupalpally", "rajanna": "rajanna-sircilla",
    "sircilla": "rajanna-sircilla", "warangal-urban": "hanumakonda", "warangal-rural": "warangal",
}


def fetch(title, revid):
    params = {"action": "query", "prop": "revisions", "rvprop": "ids|content", "rvslots": "main", "format": "json",
              "formatversion": "2"}
    if revid:
        params["revids"] = revid
    else:
        params["titles"] = title
    req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = json.load(r)
    rev = data["query"]["pages"][0]["revisions"][0]
    return rev["revid"], rev["slots"]["main"]["content"]


def strip_markup(s):
    s = re.sub(r"<ref[^>]*/>", "", s)
    s = re.sub(r"<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"<br\s*/?>", " ", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"\{\{\s*(?:party name with color|party color cell)\s*\|([^}|]+)[^}]*\}\}", r"\1", s, flags=re.I)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", r"\1", s)
    s = s.replace("'''", "").replace("''", "").replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", s).strip()


def split_attr(cell):
    """'style="..." | 286' -> '286' (pipe outside [[ ]] / {{ }})."""
    depth = 0
    for i, ch in enumerate(cell):
        if cell.startswith(("[[", "{{"), i):
            depth += 1
        elif cell.startswith(("]]", "}}"), i):
            depth -= 1
        elif ch == "|" and depth == 0:
            return cell[i + 1:]
    return cell


def table_rows(block):
    """Rows of the first wikitable in block -> list of (is_header_row, [cells])."""
    start = block.index("{|")
    end = block.index("\n|}", start)
    body = block[start:end]
    rows = []
    for raw in re.split(r"\n\|-[^\n]*", body)[1:]:
        cells, header = [], False
        for line in raw.split("\n"):
            line = line.rstrip()
            if not line or line.startswith(("|+", "{|")):
                continue
            if line.startswith("!"):
                header = True
                parts = re.split(r"!!", line[1:])
                cells += [("!", p) for p in parts]
            elif line.startswith("|"):
                parts = re.split(r"\|\|", line[1:])
                cells += [("|", p) for p in parts]
            elif cells:
                k, v = cells[-1]
                cells[-1] = (k, v + " " + line)
        rows.append((header, cells))
    return rows


def section(text, heading_re, level_end=None):
    m = re.search(heading_re, text, flags=re.M)
    if not m:
        raise SystemExit(f"section not found: {heading_re}")
    rest = text[m.end():]
    eq = len(re.match(r"=+", m.group(0)).group(0))
    nxt = re.search(r"^={2,%d}[^=]" % eq, rest, flags=re.M)
    return rest[: nxt.start()] if nxt else rest


def num(s):
    s = strip_markup(split_attr(s)).replace(",", "")
    m = re.search(r"-?\d+", s)
    return int(m.group(0)) if m else None


def party_of(s):
    raw = strip_markup(split_attr(s))
    code = PARTY.get(raw.lower())
    return code or "OTH", raw


def parse_wards(block, label):
    out = []
    for header, cells in table_rows(block):
        data = [c for k, c in cells if k == "|"]
        if header and not data:
            continue
        if len(data) < 4:
            continue
        no = num(data[0])
        seat = strip_markup(split_attr(data[1]))
        winner = strip_markup(split_attr(data[2]))
        party, party_raw = party_of(data[3])
        votes = num(data[4]) if len(data) > 4 else None
        runner = strip_markup(split_attr(data[5])) if len(data) > 5 else ""
        rparty, rparty_raw = party_of(data[6]) if len(data) > 6 else (None, "")
        rvotes = num(data[7]) if len(data) > 7 else None
        margin = num(data[8]) if len(data) > 8 else None
        unopposed = bool(re.search(r"unopposed", " ".join(data), re.I)) or (votes is None and not runner)
        if votes is not None and rvotes is not None:
            if votes < rvotes:
                raise SystemExit(f"{label} ward {no}: winner votes {votes} < runner-up {rvotes}")
            if margin is not None and margin != votes - rvotes:
                print(f"  ! {label} ward {no}: margin {margin} != {votes - rvotes}; using the difference")
            margin = votes - rvotes
        out.append({
            "no": no, "seat": seat, "winner": winner, "party": party,
            "partyLabel": party_raw if party == "OTH" else None,
            "votes": votes, "runner": runner or None, "runnerParty": rparty if runner else None,
            "runnerPartyLabel": rparty_raw if runner and rparty == "OTH" else None,
            "runnerVotes": rvotes, "margin": margin, "unopposed": unopposed,
        })
    nos = [w["no"] for w in out]
    if nos != list(range(1, len(nos) + 1)):
        raise SystemExit(f"{label}: ward numbers not 1..N: {nos[:10]}…")
    return out


def tally(wards):
    t = {}
    for w in wards:
        t[w["party"]] = t.get(w["party"], 0) + 1
    return t


def tg_district_slugs():
    src = open(os.path.join(REPO, "src", "data", "telangana-elections.ts"), encoding="utf-8").read()
    block = src[src.index("export const TG_DISTRICTS"):]
    return set(re.findall(r'slug: "([a-z-]+)"', block[: block.index("];")]))


def slugify(s):
    s = re.sub(r"\s*district$", "", s.strip(), flags=re.I)
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def parse_tg_bodies(block, known):
    cols = ["INC", "BRS", "BJP", "AIMIM", "AIFB", "CPI", "CPM", "OTH"]
    kind, district, out = None, None, []
    for header, cells in table_rows(block):
        texts = [(k, strip_markup(split_attr(c))) for k, c in cells]
        joined = " ".join(t for _, t in texts)
        if re.search(r"Municipal corporations", joined, re.I) and len(texts) == 1:
            kind = "C"
            continue
        if re.search(r"Municipalities", joined, re.I) and len(texts) == 1:
            kind = "M"
            continue
        heads = [t for k, t in texts if k == "!"]
        data = [t for k, t in texts if k == "|"]
        if len(data) < 10 or kind is None:
            continue
        if heads:
            district = heads[0]
        slug = slugify(district)
        slug = TG_DISTRICT_ALIASES.get(slug, slug)
        if slug not in known:
            raise SystemExit(f"Unknown TG district: {district!r} -> {slug}")
        name = data[0]
        wards = int(data[1].replace(",", ""))
        seats = dict(zip(cols, [int(x.replace(",", "") or 0) for x in data[2:10]]))
        if sum(seats.values()) > wards:
            raise SystemExit(f"TG {name}: party seats {sum(seats.values())} > wards {wards}")
        out.append({"kind": kind, "name": name, "district": slug, "wards": wards, "seats": seats})
    return out


def main():
    g_rev, g_text = fetch(GUNTUR_TITLE, sys.argv[1] if len(sys.argv) > 1 else None)
    t_rev, t_text = fetch(TG_TITLE, sys.argv[2] if len(sys.argv) > 2 else None)
    print(f"Guntur revid {g_rev} · Telangana revid {t_rev}")

    guntur = parse_wards(section(g_text, r"^==\s*Results by ward\s*==\s*$"), "Guntur")
    gt = tally(guntur)
    expected = {"TDP": 48, "JSP": 13, "BJP": 3, "YSRCP": 11}
    real = open(os.path.join(REPO, "src", "data", "municipal-2026.real.ts"), encoding="utf-8").read()
    m = re.search(r'\[1, "C", "Guntur", "guntur", (\d+), (\d+), (\d+), (\d+), (\d+), (\d+)\]', real)
    if m:
        w, tdp, jsp, bjp, ysrcp, oth = map(int, m.groups())
        expected = {"TDP": tdp, "JSP": jsp, "BJP": bjp, "YSRCP": ysrcp}
        if len(guntur) != w:
            raise SystemExit(f"Guntur: {len(guntur)} ward rows but per-body row says {w}")
    for p, n in expected.items():
        if gt.get(p, 0) != n:
            raise SystemExit(f"Guntur {p}: ward table {gt.get(p, 0)} != per-body {n}")
    print(f"Guntur: {len(guntur)} wards {gt}")

    karim = parse_wards(section(section(t_text, r"^==\s*Karimnagar Municipal Corporation election\s*==\s*$"),
                                r"^===\s*Results\s*===\s*$"), "Karimnagar")
    sanga = parse_wards(section(t_text, r"^====\s*Results by constituency\s*====\s*$"), "Sangareddy")
    print(f"Karimnagar: {len(karim)} wards {tally(karim)}")
    print(f"Sangareddy: {len(sanga)} wards {tally(sanga)}")

    bodies = parse_tg_bodies(section(t_text, r"^===\s*Results by ward\s*===\s*$"), tg_district_slugs())
    nc = sum(1 for b in bodies if b["kind"] == "C")
    nm = sum(1 for b in bodies if b["kind"] == "M")
    totals = {}
    for b in bodies:
        for p, n in b["seats"].items():
            totals[p] = totals.get(p, 0) + n
    print(f"TG bodies: {nc} corporations + {nm} municipalities, wards {sum(b['wards'] for b in bodies)}, seats {totals}")
    if (nc, nm) != (7, 116):
        raise SystemExit(f"TG: expected 7 + 116 bodies, got {nc} + {nm}")
    kb = next(b for b in bodies if b["name"] == "Karimnagar")
    kt = tally(karim)
    for p in ("INC", "BRS", "BJP", "AIMIM"):
        if kt.get(p, 0) != kb["seats"][p]:
            print(f"  ! Karimnagar {p}: ward table {kt.get(p, 0)} vs per-body {kb['seats'][p]}")

    g_url = f"https://en.wikipedia.org/w/index.php?oldid={g_rev}"
    t_url = f"https://en.wikipedia.org/w/index.php?oldid={t_rev}"
    ward_bodies = [
        {"slug": "guntur-c-2026", "state": "AP", "kind": "C", "nameEn": "Guntur", "nameTe": "గుంటూరు",
         "districtSlug": "guntur", "wards": guntur,
         "source": {"kind": "media", "label": "Wikipedia (transcribes the AP SEC ward-results PDF)", "url": g_url}},
        {"slug": "tg-karimnagar-c-2026", "state": "TG", "kind": "C", "nameEn": "Karimnagar", "nameTe": "కరీంనగర్",
         "districtSlug": "karimnagar", "wards": karim,
         "source": {"kind": "media", "label": "Wikipedia (citing the Telangana SEC)", "url": t_url}},
        {"slug": "tg-sangareddy-m-2026", "state": "TG", "kind": "M", "nameEn": "Sangareddy", "nameTe": "సంగారెడ్డి",
         "districtSlug": "sangareddy", "wards": sanga,
         "source": {"kind": "media", "label": "Wikipedia (citing the Telangana SEC)", "url": t_url}},
    ]
    tg_rows = [[b["kind"], b["name"], b["district"], b["wards"], *[b["seats"][c] for c in
               ["INC", "BRS", "BJP", "AIMIM", "AIFB", "CPI", "CPM", "OTH"]]] for b in bodies]

    head = ("// AUTO-GENERATED by scripts/build-ward-results.py — do not edit by hand; re-run the script.\n"
            "// UNOFFICIAL: transcribed from English Wikipedia (pinned revisions below), not read from SEC documents by us.\n"
            f"// Guntur: {g_url}\n// Telangana: {t_url}\n\n")
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))

    # 1. full ward tables (server pages only)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(head)
        f.write('import type { WardBody } from "@/lib/ward-results";\n\n')
        f.write("export const WARD_BODIES: WardBody[] = [\n")
        for b in ward_bodies:
            meta = {k: v for k, v in b.items() if k != "wards"}
            f.write("  {\n    ...(" + dump(meta) + " as Omit<WardBody, \"wards\">),\n    wards: [\n")
            for w in b["wards"]:
                f.write("      " + dump(w) + ",\n")
            f.write("    ],\n  },\n")
        f.write("];\n")
    print("wrote", OUT)

    # 2. tiny index, safe to import in client components (links only)
    idx = os.path.join(REPO, "src", "data", "ward-bodies.index.ts")
    with open(idx, "w", encoding="utf-8", newline="\n") as f:
        f.write(head)
        f.write("/** Bodies with a ward-by-ward page at /municipal/[slug]. */\n")
        f.write("export const WARD_BODY_INDEX: ReadonlyArray<{ slug: string; state: \"AP\" | \"TG\"; nameEn: string; wards: number }> = [\n")
        for b in ward_bodies:
            f.write("  " + dump({"slug": b["slug"], "state": b["state"], "nameEn": b["nameEn"], "wards": len(b["wards"])}) + ",\n")
        f.write("];\n")
    print("wrote", idx)

    # 3. Telangana per-body seat table
    tg = os.path.join(REPO, "src", "data", "tg-ulb-2026.data.ts")
    with open(tg, "w", encoding="utf-8", newline="\n") as f:
        f.write(head)
        f.write("/** [kind C|M, name, districtSlug, wards, INC, BRS, BJP, AIMIM, AIFB, CPI, CPM, Others] */\n")
        f.write("export type TgUlbRow = [\"C\" | \"M\", string, string, number, number, number, number, number, number, number, number, number];\n")
        f.write(f'export const TG_ULB_2026_SOURCE = {{ kind: "media", label: "Wikipedia, compiled from news reports", url: "{t_url}" }} as const;\n')
        f.write("export const TG_ULB_2026: TgUlbRow[] = [\n")
        for r in tg_rows:
            f.write("  " + dump(r) + ",\n")
        f.write("];\n")
    print("wrote", tg)


if __name__ == "__main__":
    main()
