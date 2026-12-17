#!/usr/bin/env python3
"""Verify or regenerate German catalog overlays from the local CC PDFs (PyMuPDF 2.2).

Run python scripts/extract-de-items.py --cache ../srd-cache [--write].
Each reviewed map entry is [display name, page:first-last, ...]. Pages are
one-based, lines zero-based and inclusive in PDF order, ignoring blank lines.
Some variants share a rule (e.g. instruments); never merge by translated name.
"""

import argparse
import hashlib
import json
import re
import unicodedata
from pathlib import Path

import pymupdf

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "src/data"
GERMAN = DATA / "officialSrd/de"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_lines(page):
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            spans = line["spans"]
            raw = "".join(span["text"] for span in spans)
            text = " ".join(unicodedata.normalize("NFC", raw).split())
            if text:
                first = spans[0]
                yield (text.replace("ﬀ", "ff").replace("\u200b", ""),
                       *first["origin"], first["size"])


def join(lines):
    out = ""
    for i, (text, x, y, size) in enumerate(lines):
        if not i:
            out = text
            continue
        _, px, py, previous_size = lines[i - 1]
        # Keep table rows, paragraph indents, bullet lists and the line break
        # separating an item's italic classification from the rules.
        sep = " "
        if (text.startswith("•") or (size < 11 and 14 < y - py < 24)
                or (size < 9.9 and (previous_size >= 9.9 or x < px - 8))
                or (size >= 9.9 and previous_size < 9.9)
                or (x - px > 5 and out.endswith((".", "!", "?", ":")))):
            sep = "\n"
        if out.endswith(("\xad", "\u2011")):
            out, sep = out[:-1], ""
        elif re.search(r"\w-$", out) and not re.match(r"(und|oder|statt)\b", text):
            sep = ""
            if text[0].islower():
                out = out[:-1]
        out += sep + text
    return out.replace("\xad", "")


def extract(cache, edition, source):
    year = edition[-4:]
    mapping = read(HERE / f"de-items-{year}.json")
    items = read(DATA / f"items/srd-{edition}.json")["items"]
    if len(mapping) != len(items) or set(mapping) != {item["id"] for item in items}:
        raise ValueError(f"{edition}: catalog IDs changed")
    path = cache / source["version"] / Path(source["pdf"]).name
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != source["pdfSha256"]:
        raise ValueError(f"{edition}: unreviewed German PDF")
    output, pages = {}, {}
    with pymupdf.open(stream=data, filetype="pdf") as pdf:
        for item in items:
            key = item["id"]
            name, *ranges = mapping[key]
            groups = [[]]
            for part in ranges:
                page, start, end = map(int, re.split("[:-]", part))
                if page not in pages:
                    pages[page] = list(read_lines(pdf[page - 1]))
                if not 2 <= start <= end < len(pages[page]):
                    raise ValueError(f"{edition}: invalid range {key} {part}")
                # A nonconsecutive range appends a separate table or footnote.
                # In 5.2.1 the crab apparatus controls precede its description.
                if groups[-1] and page != previous_page + 1:
                    groups.append([])
                groups[-1].extend(pages[page][start:end + 1])
                previous_page = page
            description = "\n".join(join(group) for group in groups)
            if item["category"] == "magic":
                if not description.startswith(name):
                    raise ValueError(f"{edition}: unexpected heading for {key}: {description[:80]}")
                description = description[len(name):].lstrip()
            else:
                description = description.removeprefix(name + ": ")
            if not description or re.search(r"Systemreferenzdokument|Wiederverkauf|\ufffd", description):
                raise ValueError(f"{edition}: invalid text for {key}")
            output[key] = dict(name=name, description=description, page=int(ranges[0].split(":")[0]))
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    for edition, source in read(GERMAN / "sources.json").items():
        items = extract(args.cache, edition, source)
        path = GERMAN / f"items-{edition}.json"
        text = json.dumps(items, indent=2, ensure_ascii=False) + "\n"
        if args.write:
            path.write_bytes(text.encode("utf-8"))
        elif not path.exists() or path.read_text(encoding="utf-8") != text:
            raise SystemExit(f"German item output drift: {path.name}")
        print(f"{edition}: {len(items)} German items")


if __name__ == "__main__":
    main()
