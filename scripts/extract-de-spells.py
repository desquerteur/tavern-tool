"""Generate German SRD spell overlays from the two pinned CC PDFs, offline.

Run with Python 3.10+ and PyMuPDF:
    python scripts/extract-de-spells.py --cache ../srd-cache [--write]

The names manifest maps exact, edition-specific English keys to printed German
headings, not to gameplay IDs. No canonical spells are excluded. Differences
from canonical metadata are recorded in de-spells-notes.json. Keep PDF wording
(including Light / Leicht) and normalize only line wrapping and section layout.
"""

import argparse
import hashlib
import json
import re
from dataclasses import dataclass
from pathlib import Path

import pymupdf

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "src/data"
SOURCES = {
    "5e-2014": (
        "5.1/SRD_CC_v5.1_DE.pdf",
        "36d877d00554f9bbb90289b50db6da89498e812606a9a1bda4769f45d1df1b3a",
        range(123, 214), "Calibri", "srd51/spells.json",
    ),
    "5e-2024": (
        "5.2.1/DE_SRD_CC_v5.2.1.pdf",
        "f06989dcdf98c8e93b52ba5ea9db52d5e1b054d6d87a148ff295138bafe8a65b",
        range(122, 203), "GillSans-SemiBold", "spells.json",
    ),
}
LABELS = ("Zeitaufwand:", "Reichweite:", "Komponenten:", "Wirkungsdauer:")
UPCAST = re.compile(
    r"^(?:Auf höheren Graden|Verwenden von Zauberplätzen höheren Grades|Zaubertrick-Aufwertung):"
)


@dataclass
class Line:
    page: int
    font: str
    size: float
    x: float
    raw: str

    @property
    def text(self):
        return " ".join(self.raw.split())


def read_pages(pdf, pages):
    for number in pages:
        lines = []
        for block in pdf[number - 1].get_text("dict")["blocks"]:
            for line in block.get("lines", []):
                first = line["spans"][0]
                x, baseline = first["origin"]
                raw = "".join(span["text"] for span in line["spans"])
                if baseline < 743 and raw.strip():  # Exclude running footers.
                    lines.append(Line(number, first["font"], round(first["size"], 1), x, raw))
        # Page 145 of 5.2.1 emits the right column first. Keep native order
        # within columns: sorting each line by y would scramble table cells.
        yield from sorted(lines, key=lambda line: line.x > 300)


def paragraphs(lines):
    text = ""
    hanging = False
    for index, line in enumerate(lines):
        value = line.text
        previous = lines[index - 1]
        # 5.2.1 uses hanging indents for named alternatives (e.g. Command).
        # In ordinary prose an 8 pt indent means a new paragraph instead.
        indented = abs(line.x - 71) < 0.2 or abs(line.x - 321.5) < 0.2
        option = line.font == "Cambria-Bold" and not indented and ":" in value
        if not indented or line.font != "Cambria":
            hanging = option
        # A new table row starts when the reading position jumps left.
        table_row = line.font.startswith(("GillSans", "Calibri")) and (
            (previous.size == 9.2 and previous.font == "GillSans-SemiBold" and
             line.font == "GillSans" and line.size == 9.5) or
            previous.x - line.x > 12 or previous.font.startswith(("Cambria", "Optima"))
            or line.size >= 10.5 or previous.size >= 10.5
        )
        if not text:
            separator = ""
        elif text.endswith(("-", "\u00ad", "‑")) and not re.match(r"(und|oder)\b", value):
            if value[0].islower():
                text = text[:-1]
            separator = ""
        elif (option or value.startswith("•") or line.size >= 14 or
              (line.font.startswith("Cambria") and
               (line.raw.startswith(" ") or (indented and not hanging))) or
              table_row or previous.size >= 14 or
              line.font.startswith("Optima-Bold") and value[0].isupper()):
            separator = "\n"
        else:
            separator = " "
        text += separator + value
    return text.replace("\u00ad", "").replace("‑", "-")


def parse_spell(lines, printed_level):
    title = lines[0]
    indices = [next(j for j, line in enumerate(lines) if line.text.startswith(label))
               for label in LABELS]
    if indices != sorted(indices) or indices[0] < 2:
        raise ValueError(f"Bad metadata: {title}")
    # Only Glyph of Warding and Symbol wrap the duration in these editions.
    start = indices[-1] + 1
    if title.text in {"Glyphe des Schutzes", "Symbol"}:
        start += 1
    header = paragraphs(lines[1:indices[0]]).replace("\n", " ")
    if not (header.startswith("Zaubertrick") if printed_level == 0
            else f"{printed_level}. Grades" in header):
        raise ValueError(f"Unexpected printed level: {title} ({header})")
    # Read the school stem, not the German linking -s in e.g. Illusionszauber.
    school = re.match(
        r"(?:Zaubertrick de[rs] )?"
        r"(Bann|Beschwörung|Erkenntnis|Hervorrufung|Illusion|Nekromantie|Verwandlung|Verzauberung)",
        header,
    )[1]
    fields = [
        paragraphs(lines[j:k]).replace("\n", " ").removeprefix(label).strip()
        for label, j, k in zip(LABELS, indices, indices[1:] + [start])
    ]
    body = lines[start:]
    # Extract just the upgrade paragraph. In 5.1 Glyph of Warding still
    # has two modes after it, and four 5.2.1 spells have stat blocks there.
    split = next((j for j, line in enumerate(body) if UPCAST.match(line.text)), len(body))
    end = next((j for j in range(split + 1, len(body))
                if body[j].size >= 14 or body[j].text.startswith("Explosive Runen:")), len(body))
    # Legacy cantrip upgrades have no label but always list these levels.
    if printed_level == 0 and split == len(body):
        last = next((j for j in reversed(range(len(body))) if body[j].raw.startswith(" ")), None)
        upgrade = paragraphs(body[last:]) if last else ""
        if all(f"{n}. Stufe" in upgrade for n in (5, 11, 17)):
            split = last
    result = {
        "name": title.text,
        "page": title.page,
        "school": school,
        **dict(zip(("castingTime", "range", "components", "duration"), fields)),
        "description": paragraphs(body[:split] + body[end:]),
    }
    if split < len(body):
        result["higherLevels"] = paragraphs(body[split:end])
    if not all(result.values()):
        raise ValueError(f"Empty field: {title}")
    return result


def generate(cache, edition, mapping):
    filename, digest, pages, font, english = SOURCES[edition]
    path = cache / filename
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected PDF: {path}; review layout and name alignment")
    canonical = json.loads((DATA / english).read_text(encoding="utf-8"))
    names = mapping["shared"] | mapping[edition]
    if (set(names) != {spell["name"] for spell in canonical} or
            len(set(names.values())) != len(canonical)):
        raise ValueError(f"Canonical spell list changed: {edition}")
    with pymupdf.open(path) as pdf:
        lines = list(read_pages(pdf, pages))
    starts = [j for j, line in enumerate(lines) if line.font == font and line.size == 12]
    if len(starts) != len(names) or {lines[j].text for j in starts} != set(names.values()):
        raise ValueError(f"Unmatched or duplicate spell heading: {edition}")
    levels = {names[entry["name"]]: entry["level"] for entry in canonical}
    if edition == "5e-2014":  # Printed discrepancy, not a change to the canonical level.
        levels[names["Tiny Hut"]] = 2
    spells = {}
    for j, k in zip(starts, starts[1:] + [len(lines)]):
        spell = parse_spell(lines[j:k], levels[lines[j].text])
        spells[spell["name"]] = spell
    return {entry["name"]: spells[names[entry["name"]]] for entry in canonical}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    mapping = json.loads((HERE / "de-spells-names.json").read_text(encoding="utf-8"))
    for edition in SOURCES:
        result = generate(args.cache, edition, mapping)
        target = DATA / "officialSrd/de" / f"spells-{edition}.json"
        data = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
        if args.write:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(data, encoding="utf-8", newline="\n")
        elif not target.exists() or data != target.read_text(encoding="utf-8"):
            raise SystemExit(f"Out of date: {target}; review and rerun with --write")
        print(f"{edition}: {len(result)} German spells")


if __name__ == "__main__":
    main()
