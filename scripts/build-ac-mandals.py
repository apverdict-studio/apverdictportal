"""
Build src/data/ac-mandals.data.ts — which mandals (and towns) make up each of the 175 AP Assembly
constituencies, from each constituency's Wikipedia article ("Mandals" section, per the 2008 delimitation).

Run:  python -I scripts/build-ac-mandals.py <work_dir>
Checks: every AC resolved; mandal names are matched to the 659 rural mandals in rural-2026.snapshot.ts
(the keys we have 2026 ZPTC/MPTC results for); the match rate and every unmatched name are printed.
Mandals that are split between two ACs ("part") are listed under both.
"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

WORK = sys.argv[1]
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, "src", "data", "ac-mandals.data.ts")
UA = {"User-Agent": "election-data-build/1.0 (generic client)"}
API = "https://en.wikipedia.org/w/api.php?"


def api(params):
    q = urllib.parse.urlencode({**params, "format": "json", "formatversion": "2", "redirects": "1"})
    last = None
    for attempt in range(5):
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(API + q, headers=UA), timeout=60).read())
        except Exception as e:  # rate limit / transient
            last = e
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"Wikipedia API failed: {params} ({last})")


def cached(name, params):
    path = os.path.join(WORK, name)
    if os.path.exists(path):
        return json.load(open(path, encoding="utf-8"))
    d = api(params)
    json.dump(d, open(path, "w", encoding="utf-8"))
    time.sleep(1.0)  # be polite
    return d


def norm(s):
    s = s.lower()
    s = re.sub(r"\(.*?\)", "", s)
    s = re.sub(r",.*$", "", s)  # "Parawada, Anakapalle dist" -> "Parawada"
    s = re.sub(r"\b(mandal|part|rural|urban|dist|district|except.*)\b", "", s)
    return re.sub(r"[^a-z]", "", s)


def phonetic(n):
    """Collapse common Telugu-transliteration variants: e/a/i endings, doubled letters, th/t, w/v, oo/u."""
    n = n.replace("th", "t").replace("w", "v").replace("oo", "u").replace("ee", "i").replace("aa", "a")
    n = re.sub(r"(.)+", r"", n)
    return re.sub(r"[aeiu]$", "", n)


# Known spelling variants between Wikipedia and the results feed (both directions are normalised).
ALIASES = {
    "ichchapuram": "ichapuram", "bheemunipatnam": "bheemunipatnam", "bhimunipatnam": "bheemunipatnam",
    "visakhapatnamrural": "visakhapatnam", "tadepalli": "tadepalle", "kanchikacherla": "kanchikacherla",
    "vijayawadarural": "vijayawada", "nellorerural": "nellore", "chandragiri": "chandragiri",
    # Abbreviations / older spellings on Wikipedia -> results-feed spelling (normalised)
    "gsigadam": "ganguvarisigadam", "gummalaxmipuram": "gummalakshmipuram", "islandpolavaram": "ipolavaram",
    "velerupadu": "velairpad", "edlapudu": "edlapadu", "siddavatam": "sidhout",
    "veerapunayunipalle": "veerapanayanipalle", "jbungalow": "jupadubungalow", "dhone": "dhonealiasdronachalam",
    "peapally": "peapully", "maddikera": "maddikeraeast", "pedakadubur": "peddakadabur",
    "bksamudram": "bukkarayasamudram", "kundrupi": "kundurpi", "vkota": "venkatagirikota",
    "rajahmundry": "rajamahendravaram", "railwaykoduru": "kodur", "ckpalli": "chennekothapalle",
    "odcheruvu": "obuladevarecheruvu", "korsipadu": "korisapadu",
    "bheemili": "bheemunipatnam", "palakollu": "palacole", "ojili": "ozili",
}


def main():
    os.makedirs(WORK, exist_ok=True)
    # 1. AC number -> article title, from the 2024 results table links
    page = cached("ae2024.json", {"action": "parse", "page": "2024 Andhra Pradesh Legislative Assembly election", "prop": "text"})
    html = page["parse"]["text"]
    i = html.find('id="Results_by_constituency"')
    seg = html[i:]
    titles = {}
    for m in re.finditer(r"<tr[^>]*>(.*?)</tr>", seg, re.S):
        row = m.group(1)
        cells = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.S)
        for ci, c in enumerate(cells):
            txt = re.sub(r"<[^>]+>", "", c).strip()
            if txt.isdigit() and ci + 1 < len(cells):
                link = re.search(r'href="/wiki/([^"#]+)"', cells[ci + 1])
                if link and 1 <= int(txt) <= 175 and int(txt) not in titles:
                    titles[int(txt)] = urllib.parse.unquote(link.group(1)).replace("_", " ")
                break
    missing = [n for n in range(1, 176) if n not in titles]
    if missing:
        print("No article link for ACs:", missing)

    # 2. Results-feed mandal keys (district/mandal) to match against
    snap = open(os.path.join(REPO, "src", "data", "rural-2026.snapshot.ts"), encoding="utf-8").read()
    feed_keys = list(json.loads(snap[snap.index("{"): snap.rindex("}") + 1])["mandals"].keys())
    import difflib
    by_norm, by_phon = {}, {}
    for k in feed_keys:
        n = norm(k.split("/")[1].replace("-", " "))
        n = ALIASES.get(n, n)
        by_norm.setdefault(n, []).append(k)
        by_phon.setdefault(phonetic(n), []).append(k)

    def match(name):
        n = ALIASES.get(norm(name), norm(name))
        if len(n) < 3:
            return None
        if n in by_norm:
            return by_norm[n]
        p = phonetic(n)
        if p in by_phon:
            return by_phon[p]
        # last resort: very close spelling (e.g. "Kalyandurg" ~ "Kalyanadurg"); 0.88 keeps false matches out
        best = difflib.get_close_matches(p, list(by_phon), n=1, cutoff=0.88)
        return by_phon[best[0]] if best else None

    # 3. Each AC article's "Mandals" section
    result, unmatched, matched_keys = {}, [], set()
    for no in range(1, 176):
        title = titles.get(no)
        if not title:
            continue
        try:
            d = cached(f"ac-{no}.json", {"action": "parse", "page": title, "prop": "text"})
        except RuntimeError as e:
            print("  SKIPPED", no, e)
            continue
        h = d.get("parse", {}).get("text", "")
        j = h.find('id="Mandals"')
        if j < 0:
            mm = re.search(r'id="[^"]*(Mandal|Extent|Composition)[^"]*"', h)
            j = mm.start() if mm else -1
        names, towns = [], []
        if j >= 0:
            nxt = re.search(r'<div class="mw-heading mw-heading2"', h[j + 50:])
            sec = h[j: j + 50 + nxt.start()] if nxt else h[j: j + 8000]
            cells = re.findall(r"<(?:td|li)[^>]*>(.*?)</(?:td|li)>", sec, re.S)
            for c in cells:
                t = re.sub(r"\[\d+\]", "", re.sub(r"<[^>]+>", "", c)).strip()
                t = re.sub(r"\s+", " ", t)
                if not t or t.isdigit() or len(t) > 60:
                    continue
                if re.search(r"(?i)municipal|corporation|nagar|town|city", t):
                    towns.append(t)
                else:
                    names.append(t)
        keys = []
        for nm in names:
            n = norm(nm)
            hit = match(nm)
            if hit:
                keys.extend(hit)
                matched_keys.update(hit)
            elif n:
                unmatched.append(f"AC#{no} {title}: '{nm}'")
        result[no] = {"title": title, "mandals": sorted(set(keys)), "names": names, "towns": towns}

    with_mandals = sum(1 for v in result.values() if v["mandals"])
    print(f"ACs resolved: {len(result)}/175 | ACs with matched mandals: {with_mandals} | "
          f"feed mandals covered: {len(matched_keys)}/{len(feed_keys)} | unmatched names: {len(unmatched)}")
    for u in unmatched[:40]:
        print("  unmatched", u)
    uncovered = sorted(set(feed_keys) - matched_keys)
    print("feed mandals not in any AC:", len(uncovered), uncovered[:30])

    compact = {no: [v["title"], v["mandals"], v["towns"]] for no, v in sorted(result.items())}
    header = (
        "// AUTO-GENERATED by scripts/build-ac-mandals.py — do not edit by hand; re-run the script.\n"
        "// Source: each Assembly constituency's English Wikipedia article (\"Mandals\" section, 2008 delimitation). CC BY-SA 4.0.\n"
        f"// Coverage: {with_mandals}/175 ACs with matched mandals; {len(matched_keys)}/{len(feed_keys)} results-feed mandals placed.\n"
    )
    body = (
        "/** acNo -> [wikipedia title, results-feed mandal keys \"district/mandal\", towns / municipalities] */\n"
        f"export const AC_MANDALS: Record<number, [string, string[], string[]]> = {json.dumps(compact, ensure_ascii=False)};\n"
    )
    open(OUT, "w", encoding="utf-8", newline="\n").write(header + "\n" + body)
    print("wrote", OUT, os.path.getsize(OUT), "bytes")


main()
