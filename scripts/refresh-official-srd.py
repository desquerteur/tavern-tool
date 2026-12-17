#!/usr/bin/env python3
"""Check or regenerate edition-isolated monster and page-search JSON; never deploy."""
import argparse
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re
import sys
import subprocess
import tempfile
import unicodedata
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, urlopen

import pymupdf

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src/data/officialSrd"
SOURCES = json.loads((DATA / "sources.json").read_text(encoding="utf-8"))
GERMAN = json.loads((DATA / "de/sources.json").read_text(encoding="utf-8"))
API = "https://api.open5e.com/v2"
STATS = ("STR", "DEX", "CON", "INT", "WIS", "CHA")
CR = r"(?:1/8|1/4|1/2|[0-9]+)(?![/0-9])"
SIZES = r"(?:Tiny|Small|Medium|Large|Huge|Gargantuan) "
AGENT = "TavernTool-SRD-Audit (github.com/desquerteur/tavern-tool)"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode()


def fetch(url, limit):
    with urlopen(Request(url, headers={"User-Agent": AGENT}), timeout=45) as response:
        if response.geturl() != url:
            raise ValueError(f"Unexpected redirect from {url} to {response.geturl()}")
        data = response.read(limit + 1)
    if not data or len(data) > limit:
        raise ValueError(f"Unexpected response size from {url}")
    return data


def clean(text):
    text = text.replace("-\u00ad‐‑", "-").replace("-\u00ad‐", "-").replace("\u00ad", "")
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", text)).strip()


def identity(name):
    return re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", name).casefold())


@dataclass(frozen=True)
class Line:
    page: int
    block: int
    y: float
    font: str
    size: float
    text: str


def pdf_lines(doc, src):
    if len(doc) != src["lastPage"]:
        raise ValueError("Unexpected PDF page count")
    for page_num in range(src["firstPage"], src["lastPage"] + 1):
        for block, item in enumerate(doc[page_num - 1].get_text(
            "dict", flags=pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES
        )["blocks"]):
            for line in item.get("lines", []):
                spans = line["spans"]
                y = line["bbox"][1]
                text = clean("".join(span["text"] for span in spans))
                # Both approved PDFs place their page footer below this boundary.
                if text and y < 742:
                    yield Line(page_num, block, y, spans[0]["font"], spans[0]["size"], text)


def heading(line, old):
    if old:
        return line.font == "Calibri-Bold" and abs(line.size - 12) < 0.1
    return line.font == "GillSans-SemiBold" and abs(line.size - 14.8) < 0.1


def boundary(line, old):
    return heading(line, old) or (
        line.font == "GillSans-SemiBold" and line.size >= (13.8 if old else 17.9)
    )


def starts(lines, old):
    ac_re = r"^Armor Class \d+" if old else r"^AC \d+"
    for i, line in enumerate(lines[:-2]):
        if heading(line, old) and re.match(SIZES, lines[i + 1].text):
            for ac_idx in range(i + 2, min(len(lines), i + 5)):
                if re.match(ac_re, lines[ac_idx].text):
                    yield i, ac_idx
                    break


def core(lines, name, old):
    """Read the printed headers and CR, keeping metadata outside the long-form extract."""
    body = [line.text for line in lines]
    hp_label = "Hit Points" if old else "HP"
    cr_label = "Challenge" if old else "CR"
    hp_idx = next((i for i, t in enumerate(body) if re.match(rf"{hp_label} \d+", t)), None)
    if hp_idx is None:
        raise ValueError(f"{name}: missing HP")
    speed_idx = next((i for i, t in enumerate(body) if t.startswith("Speed ")), None)
    if speed_idx is None:
        raise ValueError(f"{name}: missing speed")
    cr_idx = next((i for i, t in enumerate(body) if re.match(rf"{cr_label} {CR}", t)), None)
    if cr_idx is None or not 0 < hp_idx < speed_idx < cr_idx:
        raise ValueError(f"{name}: missing or misordered core values")
    hp = " ".join(body[hp_idx:speed_idx]).removeprefix(hp_label + " ")
    speed = body[speed_idx].removeprefix("Speed ")
    a = re.match(rf"{cr_label} ({CR})", body[cr_idx])
    armor = " ".join(x for x in body[:hp_idx] if not x.startswith("Initiative ")).removeprefix(
        "Armor Class " if old else "AC "
    )
    initiative = next((t.removeprefix("Initiative ") for t in body[:hp_idx] if t.startswith("Initiative ")), None)
    return armor, hp, speed, a[1], initiative


def detail_text(lines, old):
    """Group print lines into readable paragraphs, reconstructing the score tables."""
    output = []
    i = 0
    while i < len(lines):
        line = lines[i]
        text = line.text
        if old and text == "STR":
            # 5.1 puts the labels on one row and the scores/modifiers immediately after.
            n = i
            while n < len(lines) and lines[n].text in STATS:
                n += 1
            if n - i == 6:
                buffer = []
                while n < len(lines) and re.fullmatch(r"[\d ()+\-−]+", lines[n].text):
                    buffer.append(lines[n].text)
                    n += 1
                values = re.findall(r"\d+ ?\([+\-−]\d+\)", " ".join(buffer))
                if len(values) == 6:
                    output.append(" · ".join(f"{stat} {score}" for stat, score in zip(STATS, values)))
                    i = n
                    continue
        if not old and text == "MOD SAVE":
            n = i
            while n < len(lines) and lines[n].text == "MOD SAVE":
                n += 1
            values = {}
            while n < len(lines):
                m = re.fullmatch(r"(Str|Dex|Con|Int|Wis|Cha) (\d+)(.*)", lines[n].text)
                if not m:
                    break
                stat, score, suffix = m.groups()
                n += 1
                while n < len(lines) and re.fullmatch(r"(?:[+\-−]?\d+ ?)+", lines[n].text):
                    suffix += " " + lines[n].text
                    n += 1
                mods = re.findall(r"[+\-−]?\d+", suffix)
                if len(mods) != 2:
                    break
                values[stat.upper()] = f"{stat.upper()} {score} ({mods[0]}, Save {mods[1]})"
            if set(values) == set(STATS):
                output.append(" · ".join(values[key] for key in STATS))
                i = n
                continue
        if i and output and line.font in {"Calibri", "Calibri-Italic", "Optima-Regular", "Optima-Italic"}:
            last = lines[i - 1]
            if ((line.page, line.block) == (last.page, last.block) and last.font != "GillSans" or
                ((line.page != last.page or line.y < last.y) and not re.search(r"[.!?]$", output[-1]))):
                # The 5.2.1 PDF uses a visible discretionary hyphen for wrapped words.
                if not old and re.search(r"[a-zA-Z]-$", output[-1]) and re.match(r"[a-z]", text):
                    output[-1] = output[-1][:-1] + text
                else:
                    output[-1] += " " + text
                i += 1
                continue
        output.append(text)
        i += 1
    return "\n".join(output)


def extract(pdf, src):
    if digest(pdf) != src["pdfSha256"]:
        raise ValueError(f"Unapproved official PDF digest for {src['version']}; audit publisher revision first")
    old = src["version"] == "5.1"
    with pymupdf.open(stream=pdf, filetype="pdf") as doc:
        lines = list(pdf_lines(doc, src))
    headers = list(starts(lines, old))
    records = {}
    for (i, ac_idx), (next_i, _) in zip(headers, headers[1:] + [(len(lines), None)]):
        name = lines[i].text
        key = identity(name)
        if not key or key in records:
            raise ValueError(f"Repeated or empty stat block name: {name}")
        end = next((j for j in range(ac_idx + 1, next_i) if boundary(lines[j], old)), next_i)
        # Keep until the next section/creature header; introductory headings do not leak.
        body = lines[ac_idx:end]
        armor, hp, speed, cr, initiative = core(body, name, old)
        stats = detail_text(body, old)
        if not re.search(r"\bSTR \d+ \(", stats):
            raise ValueError(f"{name}: could not validate the ability score table")
        records[key] = dict(
            id=key, name=name, classification=" ".join(l.text for l in lines[i + 1:ac_idx]),
            armor=armor, hp=hp, speed=speed, cr=cr, initiative=initiative, page=lines[i].page,
            statBlock=stats,
        )
    if not records:
        raise ValueError("Official PDF did not produce any stat blocks")
    return [records[key] for key in sorted(records)]


def validate_document(d, edition, src):
    if (d["key"], d["name"], d["type"], d["publisher"]["key"], d["publisher"]["name"],
        d["gamesystem"]["key"], d["permalink"]) != (
        src["open5eKey"], src["open5eTitle"], "SOURCE", "wizards-of-the-coast",
        "Wizards of the Coast", edition, "https://dnd.wizards.com/resources/systems-reference-document"
    ):
        raise ValueError("Open5e document identity mismatch")


def compare_api(edition, src, records):
    key = src["open5eKey"]
    # Open5e can serve the browsable HTML page even with an explicit JSON Accept header.
    doc = json.loads(fetch(f"{API}/documents/{key}/?format=json", 64_000))
    validate_document(doc, edition, src)
    if "cc-by-40" not in [license["key"] for license in doc["licenses"]]:
        raise ValueError("Open5e document no longer identifies CC-BY-4.0")
    params = dict(document__key__in=key, format="json", limit="1000", fields="key,name,document,armor_class,hit_points,challenge_rating")
    url = f"{API}/creatures/?{urlencode(params)}"
    seen = set()
    compare = {}
    expected = None
    while url:
        u = urlsplit(url)
        query = parse_qs(u.query)
        if (url in seen or len(seen) >= 20 or f"{u.scheme}://{u.netloc}{u.path}" != f"{API}/creatures/"
            or not params.keys() <= query.keys()
            or any(query[k] != [value] for k, value in params.items())
            or not query.keys() <= (params.keys() | {"page"})):
            raise ValueError(f"Unsafe Open5e pagination link: {url}")
        seen.add(url)
        payload = json.loads(fetch(url, 4_000_000))
        if (type(payload["count"]) is not int or not 0 < payload["count"] <= 1000 or
            not isinstance(payload["results"], list) or not payload["results"] or
            (expected is not None and payload["count"] != expected)):
            raise ValueError("Invalid Open5e pagination metadata")
        expected = payload["count"]
        for row in payload["results"]:
            validate_document(row["document"], edition, src)
            if (not re.fullmatch(re.escape("srd" if edition == "5e-2014" else key) + r"_[a-z0-9_-]+", row["key"]) or
                not isinstance(row["name"], str) or not 0 < len(row["name"]) <= 150):
                raise ValueError("Invalid Open5e row identity")
            audit_key = identity(row["name"])
            if not audit_key or audit_key in compare:
                raise ValueError("Duplicate or empty Open5e monster name")
            for stat in ("armor_class", "hit_points", "challenge_rating"):
                if type(row[stat]) not in (int, float) or not 0 <= row[stat] <= 9999:
                    raise ValueError(f"Invalid Open5e {stat}")
            compare[audit_key] = {k: row[k] for k in ("key", "name", "armor_class", "hit_points", "challenge_rating")}
        url = payload["next"]
        if url is not None and (not isinstance(url, str) or not url):
            raise ValueError("Invalid Open5e continuation")
    if len(compare) != expected:
        raise ValueError("Open5e response count mismatch")

    official = {row["id"]: row for row in records}
    nonmatching = []
    for audit_key in sorted(compare.keys() & official.keys()):
        row, c = official[audit_key], compare[audit_key]
        cr = row["cr"].split("/")
        core_values = (int(re.match(r"\d+", row["armor"])[0]), int(re.match(r"\d+", row["hp"])[0]),
                  int(cr[0]) / (int(cr[1]) if len(cr) == 2 else 1))
        if core_values != (c["armor_class"], c["hit_points"], c["challenge_rating"]):
            nonmatching.append(row["name"])
    return dict(count=expected, normalizedSha256=digest(encode([compare[k] for k in sorted(compare)])),
                apiOnly=sorted(compare[k]["name"] for k in compare.keys() - official.keys()),
                pdfOnly=sorted(official[k]["name"] for k in official.keys() - compare.keys()),
                differentCoreValues=nonmatching)


def verify_publisher_index():
    index = fetch("https://www.dndbeyond.com/srd", 2_000_000).decode("utf-8")
    latest = re.search(r"<title>SRD v(\d+(?:\.\d+)+) - System Reference Document", index)
    if not latest or latest[1] != SOURCES["5e-2024"]["version"]:
        raise ValueError("Current Wizards SRD version could not be verified or changed; review needed")
    if any(src["pdf"] not in index for src in [*SOURCES.values(), *GERMAN.values()]):
        raise ValueError("A reviewed PDF is no longer listed on the official SRD index")


LEGACY = {
    3: "Races", 8: "Classes", 56: "Advancement & Backgrounds", 62: "Equipment",
    75: "Feats", 76: "Using Ability Scores", 84: "Adventuring", 90: "Combat",
    100: "Spellcasting & Spells", 195: "Traps, Diseases & Other Hazards",
    206: "Magic Items", 254: "Monsters", 358: "Conditions", 360: "Pantheons",
    363: "Planes of Existence", 366: "Miscellaneous Creatures", 395: "Nonplayer Characters",
}


def index_pages(data, source):
    if hashlib.sha256(data).hexdigest() != source["pdfSha256"]:
        raise ValueError("Unreviewed source PDF")
    legacy = source["version"] == "5.1"
    with pymupdf.open(stream=data, filetype="pdf") as doc:
        chapters = LEGACY if legacy else {page: name for depth, name, page in doc.get_toc() if depth == 2}
        # Four 5.2.1 PDF bookmarks precede the actual chapter headings by one page.
        if not legacy:
            for page, title in [(82, "Character Origins"), (86, "Feats"), (88, "Equipment"), (103, "Spells")]:
                if chapters.get(page) != title or page + 1 in chapters:
                    raise ValueError("Unexpected 5.2.1 bookmark")
                chapters[page + 1] = chapters.pop(page)
            chapters = dict(sorted(chapters.items()))
        if len(doc) != (403 if legacy else 364) or min(chapters) != (3 if legacy else 5):
            raise ValueError("Check chapter boundaries")
        pages = []
        for n in range(min(chapters), len(doc) + 1):
            raw = unicodedata.normalize("NFKC", doc[n-1].get_text())
            raw = raw.replace("\u00ad‐‐", "-").replace("\u00ad", "")
            if not legacy:
                raw = re.sub(r"(?<=[a-z])-[ \t]*\n(?=[a-z])", "", raw)
            text = " ".join(raw.split())
            text = re.sub(r"-‐+ *", "-", text)
            header = "System Reference Document " + source["version"]
            for prefix in (f"{header} {n} ", f"{n} {header} "):
                if text.startswith(prefix):
                    text = text[len(prefix):]
                    break
            else:
                raise ValueError(f"Unexpected header on {n}: {text[:80]}")
            pages.append(text)
        return dict(version=source["version"], sha256=source["pdfSha256"], chapters=chapters, pages=pages)


def check_german():
    """Never regenerate a German mapping against a silently changed edition."""
    with tempfile.TemporaryDirectory(prefix="tavern-de-") as directory:
        cache = Path(directory)
        for edition, source in GERMAN.items():
            if source["version"] != SOURCES[edition]["version"]:
                raise ValueError(f"{edition}: review the corresponding German edition")
            pdf = fetch(source["pdf"], 20_000_000)
            if digest(pdf) != source["pdfSha256"]:
                raise ValueError(f"{edition}: German PDF changed; review attribution and mappings")
            target = cache / source["version"] / Path(source["pdf"]).name
            target.parent.mkdir(exist_ok=True)
            target.write_bytes(pdf)
        for kind in ("pages", "monsters", "spells", "items"):
            script = ROOT / "scripts" / f"extract-de-{kind}.py"
            subprocess.run([sys.executable, "-X", "utf8", str(script), "--cache", str(cache)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--output", type=Path, help="Stage candidates here instead of checking tracked snapshots")
    actions.add_argument("--apply-reviewed", metavar="AUDIT_SHA256",
                         help="Write tracked snapshots only if they match a previously reviewed audit.json digest")
    args = parser.parse_args()
    verify_publisher_index()
    check_german()
    outputs = {}
    audit = {}
    chapters = {}
    for edition, src in SOURCES.items():
        pdf = fetch(src["pdf"], 20_000_000)
        index = index_pages(pdf, src)
        chapters[edition] = index["chapters"]
        page_file = f"pages-{edition}.json"
        outputs[page_file] = encode(index)
        records = extract(pdf, src)
        filename = f"monsters-{edition}.json"
        outputs[filename] = encode(dict(edition=edition, version=src["version"], monsters=records))
        audit[edition] = dict(pdfCount=len(records), datasetSha256=digest(outputs[filename]),
                              searchSha256=digest(outputs[page_file]),
                              open5e=compare_api(edition, src, records))
        print(f"{edition}: {len(records)} official stat blocks; {audit[edition]['open5e']['count']} API comparison rows")
    outputs["chapters.json"] = encode(chapters)
    outputs["audit.json"] = encode(audit)
    if args.output:
        stage = args.output.resolve()
        if stage == ROOT or stage == DATA or ROOT in stage.parents and not stage.is_relative_to(ROOT / ".scratch"):
            raise ValueError("Candidate staging must be outside the repository or under .scratch")
        stage.mkdir(parents=True, exist_ok=True)
        for name, value in outputs.items():
            (stage / name).write_bytes(value)
    elif args.apply_reviewed:
        if digest(outputs["audit.json"]) != args.apply_reviewed.lower():
            raise ValueError("Candidate differs from the reviewed audit digest; no files were written")
        for name, value in outputs.items():
            (DATA / name).write_bytes(value)
    else:
        changed = [name for name, value in outputs.items() if not (DATA / name).exists() or
                   (DATA / name).read_bytes().replace(b"\r\n", b"\n") != value]
        if changed:
            print("Review required: snapshot drift in " + ", ".join(changed), file=sys.stderr)
            return 1
    if not args.output:
        # Keep the source-backed English display corrections synchronized, without
        # ever mutating the committed overlay during a comparison-only run.
        command = ["node", "--import", "./tests/ts-hooks.mjs", "tests/english-spell-copy.test.ts"]
        subprocess.run(command + (["--write"] if args.apply_reviewed else []), cwd=ROOT, check=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
