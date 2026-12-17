#!/usr/bin/env python3
"""Check or regenerate German monster references from the two official SRD PDFs."""
import argparse
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re

import pymupdf

DATA = Path(__file__).resolve().parents[1] / "src/data/officialSrd"
# The 5.1 appendices on conditions, pantheons and planes are not stat blocks.
SOURCES = {
    "5e-2014": ("5.1", "SRD_CC_v5.1_DE.pdf", 317, [range(292, 402), range(410, 451)],
                "36d877d00554f9bbb90289b50db6da89498e812606a9a1bda4769f45d1df1b3a"),
    "5e-2024": ("5.2.1", "DE_SRD_CC_v5.2.1.pdf", 330, [range(300, 413)],
                "f06989dcdf98c8e93b52ba5ea9db52d5e1b054d6d87a148ff295138bafe8a65b"),
}


@dataclass(frozen=True)
class Line:
    page: int
    font: str
    size: float
    text: str


def lines(doc, ranges):
    for pages in ranges:
        for page in pages:
            rows = []
            for block in doc[page - 1].get_text("dict", flags=pymupdf.TEXTFLAGS_TEXT)["blocks"]:
                for line in block["lines"]:
                    first = line["spans"][0]
                    x = line["bbox"][0]
                    y = first["origin"][1]
                    text = " ".join("".join(s["text"] for s in line["spans"]).split())
                    # The lowest body baseline is at 746.8; footers start at 755.
                    if text and y < 750:
                        row = Line(page, first["font"], round(first["size"], 1), text)
                        rows.append(((x > 300, round(y, 1), x), row))
            for _, row in sorted(rows, key=lambda pair: pair[0]):
                yield row


def blocks(rows, modern):
    title = ("GillSans-SemiBold", 14.8) if modern else ("Calibri-Bold", 12)
    current = []
    for row in rows:
        # Keep only stat-block typography. This excludes group headings, surrounding
        # lore and separate variant sidebars even when they precede the next title.
        inside = row.size < 14 if modern else (
            row.font.startswith("Calibri") and row.size == 10
            or row.font == "Calibri-Bold" and row.size == 11
        )
        if not inside:
            if current:
                yield current
            current = [row] if (row.font, row.size) == title else []
        elif current:
            current.append(row)
    if current:
        yield current


def join(left, right):
    if left.endswith("\u00ad"):
        return left[:-1] + right
    if left.endswith("-") and not right.startswith(("und ", "oder ")):
        # Keep real hyphens in compounds (SG-14-Konstitutionsrettungswurf).
        if right[0].islower() and not left.endswith("Flamme-"):
            return left[:-1] + right
        return left + right
    return left + " " + right


def paragraphs(rows):
    result = []
    for i, row in enumerate(rows):
        heading = row.size in (11, 12) or (i > 0 and rows[i - 1].size in (11, 12))
        new_label = "Bold" in row.font and result and not (
            result[-1].endswith(("-", "\u00ad")) or result[-1].count("(") > result[-1].count(")")
        )
        if not result or heading or new_label:
            result.append(row.text)
        else:
            result[-1] = join(result[-1], row.text)
    return [text.replace("\u00ad", "") for text in result]


def ability_table(rows, modern):
    raw = " ".join(row.text for row in rows)
    # Original save notation includes an unsigned '2' on the young white dragon.
    if modern:
        header = "MOD RW MOD RW MOD RW "
        pattern = r"(Stä|Ges|Kon|Int|Wei|Cha)\s*(\d+)\s*([+−-]\d+)\s*([+−-]?\d+)"
        cells = re.findall(pattern, raw)
        if [c[0] for c in cells] != ["Stä", "Ges", "Kon", "Int", "Wei", "Cha"]:
            raise ValueError(f"Unexpected ability order: {raw}")
        formatted = [f"{label.upper()} {value} ({mod}, RW {save})" for label, value, mod, save in cells]
        scores = tuple(c[1] for c in cells)
    else:
        header = "STR GES KON INT WEI CHA "
        pattern = r"(\d+) \(([+−-]\d+)\)"
        cells = re.findall(pattern, raw)
        formatted = [f"{label} {value} ({mod})" for label, (value, mod) in zip(header.split(), cells)]
        scores = tuple(c[0] for c in cells)
    if len(cells) != 6 or not raw.startswith(header) or re.sub(pattern, "", raw[len(header):]).strip():
        raise ValueError(f"Unexpected ability table: {raw}")
    return " · ".join(formatted), scores


def parse(rows, modern):
    name = rows[0].text
    armor_label, hp_label, cr_label = ("RK", "TP", "HG") if modern else (
        "Rüstungsklasse", "Trefferpunkte", "Herausforderungsgrad"
    )
    start = next(i for i, row in enumerate(rows) if row.text.startswith(armor_label + " "))
    table = next(i for i, row in enumerate(rows) if row.text == ("MOD RW" if modern else "STR"))
    end = next(i for i in range(table + 6, len(rows)) if rows[i].font in ("Optima-Bold", "Calibri-Bold"))
    classification, = paragraphs(rows[1:start])
    abilities, scores = ability_table(rows[table:end], modern)
    parts = paragraphs(rows[start:table]) + [abilities] + paragraphs(rows[end:])

    def field(label):
        value, = [s[len(label) + 1:] for s in parts if s.startswith(label + " ")]
        return value

    monster = dict(name=name, classification=classification, armor=field(armor_label),
                   hp=field(hp_label), speed=field("Bewegungsrate"), cr=field(cr_label).split()[0],
                   initiative=field("Initiative") if modern else None,
                   page=rows[0].page, statBlock="\n".join(parts))
    return monster, scores


def signature(monster, scores):
    if len(scores) != 6:
        raise ValueError(f"Missing ability scores: {monster['name']}")
    return monster["armor"].split()[0], monster["hp"].split()[0], monster["cr"], scores


def generate(cache, edition):
    version, filename, count, ranges, expected = SOURCES[edition]
    pdf = cache / version / filename
    if hashlib.sha256(pdf.read_bytes()).hexdigest() != expected:
        raise ValueError(f"Unreviewed source: {pdf}")
    target = f"monsters-{edition}.json"
    canonical = json.loads((DATA / target).read_text(encoding="utf-8"))
    if canonical["edition"] != edition or canonical["version"] != version or len(canonical["monsters"]) != count:
        raise ValueError(f"Unexpected canonical dataset: {edition}")

    # The nine values together are unique per edition; neither translated names
    # nor alphabetical positions are a reliable key for the two different PDFs.
    ids = {}
    for monster in canonical["monsters"]:
        scores = tuple(re.findall(r"(?:STR|DEX|CON|INT|WIS|CHA) (\d+)", monster["statBlock"]))
        ids[signature(monster, scores)] = monster["id"]
    if len(ids) != count or len(set(ids.values())) != count:
        raise ValueError(f"Ambiguous English identifiers or signatures: {edition}")

    result = []
    with pymupdf.open(pdf) as doc:
        for rows in blocks(lines(doc, ranges), edition == "5e-2024"):
            monster, scores = parse(rows, edition == "5e-2024")
            key = signature(monster, scores)
            if key not in ids:
                raise ValueError(f"Unknown or repeated signature for {monster['name']}: {key}")
            result.append(dict(id=ids.pop(key), **monster))
    if ids:
        raise ValueError(f"Missing German stat blocks: {sorted(ids.values())}")
    result.sort(key=lambda m: m["name"].casefold().translate(str.maketrans("äöü", "aou")))
    return DATA / "de" / target, dict(edition=edition, version=version, monsters=result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", required=True, type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    outputs = [generate(args.cache, edition) for edition in SOURCES]
    for path, dataset in outputs:
        content = json.dumps(dataset, indent=2, ensure_ascii=False) + "\n"
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content.encode("utf-8"))
        elif not path.exists() or path.read_text(encoding="utf-8") != content:
            raise SystemExit(f"German monster dataset drift: {path}")
        print(f"{path.name}: {len(dataset['monsters'])} German stat blocks matched")


if __name__ == "__main__":
    main()
