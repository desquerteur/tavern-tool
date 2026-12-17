#!/usr/bin/env python3
"""Verify German SRD page indexes against pinned local PDFs. Use --write to regenerate."""

import argparse
import hashlib
import json
import re
import unicodedata
from pathlib import Path

import pymupdf


OUTPUT = Path(__file__).resolve().parents[1] / "src/data/officialSrd/de"
PDF_ROOT = "https://media.dndbeyond.com/compendium-images/srd/"
PDFS = {
    "5e-2014": ("5.1", "5.1/SRD_CC_v5.1_DE.pdf", 450,
                "36d877d00554f9bbb90289b50db6da89498e812606a9a1bda4769f45d1df1b3a"),
    "5e-2024": ("5.2.1", "5.2/DE_SRD_CC_v5.2.1.pdf", 412,
                "f06989dcdf98c8e93b52ba5ea9db52d5e1b054d6d87a148ff295138bafe8a65b"),
}

# The 5.1 bookmarks mix individual classes, subsections and monsters, and omit
# the appendices. Use the printed headings, grouping classes from Barbar onward.
LEGACY = {
    2: "Völker", 8: "Klassen", 58: "Nach der 1. Stufe", 62: "Hintergründe",
    65: "Ausrüstung", 80: "Talente", 81: "Attributswerte verwenden",
    90: "Zeit, Bewegung und Rasten", 97: "Der Kampfablauf", 109: "Zauberwirken", 114: "Zauberlisten",
    123: "Beschreibungen der Zauber", 214: "Fallen", 219: "Krankheiten",
    221: "Wahnsinn", 223: "Gegenstände", 224: "Gifte", 226: "Magische Gegenstände",
    228: "Das A bis Z magischer Gegenstände", 284: "Monster", 292: "Monster von A–Z",
    402: "Zustände", 404: "Pantheons in Geschichte und Fantasy-Welten",
    407: "Die Ebenen der Existenz", 410: "Sonstige Kreaturen", 441: "Nicht-Spieler-Charaktere",
}
GROUP_ANCHORS = {8: "Barbar Klassenmerkmale", 90: "Zeit In Situationen", 292: "Monster (A)"}


def attribution(page):
    # Keep the original German punctuation (including 5.1's closing quote).
    text = " ".join(page.get_text().split()).replace("creativecommons.org/ licenses", "creativecommons.org/licenses")
    match = re.search(r"Dieses Werk enthält Material .*?legalcode\.de(?: verfügbar ist|\))\.", text)
    if not match:
        raise ValueError("Missing German attribution on page 1")
    return match.group()


def page_text(page, version):
    number = page.number + 1
    raw = unicodedata.normalize("NFC", page.get_text()).replace("ﬀ", "ff").replace("\u200b", "")
    raw = re.sub(r"\xad(?:[ \t]*\n[ \t]*)?", "", raw)
    # Restore split words, not coordinated compounds ("Stärke- und ...").
    # Compound names followed by capitals retain their connecting hyphen.
    raw = re.sub(r"(?<=\w)(?<!Fantastisch)(?<!Flamme)-[ \t]*\n[ \t]*(?!(?:und|oder)\b)(?=[a-zäöüß])", "", raw)
    raw = re.sub(r"(?<!Übungs)-[ \t]*\n[ \t]*(?=[A-ZÄÖÜ])", "-", raw)
    text = " ".join(raw.split())
    header = f"Systemreferenzdokument {version}"
    if version == "5.1":
        text = text.removeprefix("Nicht für den Wiederverkauf bestimmt. Dieses Dokument darf nur "
                                 "für den Privatgebrauch kopiert werden. ")
    for footer in (f"{header} {number}", f"{number} {header}"):
        if text == footer or text.startswith(footer + " "):
            text = text[len(footer):].strip()
            break
    else:
        raise ValueError(f"Unexpected footer: {version} page {number}")
    if version == "5.1" and number == 2:
        text = text.removeprefix(header + " ")
    if version == "5.1":
        # Multi-row spellcaster table headings are stored row-first, leaving
        # "Übungs-" and "bonus" many words apart. Read these cells by column.
        text = re.sub(r"Übungs- (?:(Zauberei)- )?(Bekannte )?(Bekannte )?(Zauberplätze pro Zaubergrad) "
                      r"Stufe bonus (punkte )?Merkmale (Zaubertricks )?((?:Bekannte )?Zauber )?",
                      r"Stufe Übungsbonus \1\5Merkmale \2\6\3\7\4 ", text)
    # 5.1 page 29 has only a footer. Keep its slot so subsequent PDF links work.
    if (not text) != (version == "5.1" and number == 29) or "\ufffd" in text or header in text:
        raise ValueError(f"Check extraction: {version} page {number}")
    return text


def extract(cache, edition):
    version, remote, count, digest = PDFS[edition]
    data = (cache / version / Path(remote).name).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"Unreviewed German PDF: {version}")
    with pymupdf.open(stream=data, filetype="pdf") as doc:
        if len(doc) != count:
            raise ValueError(f"Unexpected German page count: {version}")
        chapters = LEGACY
        if version == "5.2.1":
            # First is legal information. After Tiere the PDF repeats monster
            # names alphabetically at the same bookmark depth as the chapters.
            bookmarks = [row for row in doc.get_toc() if row[0] == 1][1:14]
            chapters = {page: name.replace("\xad", "") for _, name, page in bookmarks}
            if len(chapters) != 13 or chapters.get(5) != "Die Spielregeln" or chapters.get(392) != "Tiere":
                raise ValueError("Unexpected German 5.2.1 bookmarks")
        first = min(chapters)
        pages = [page_text(doc[n - 1], version) for n in range(first, count + 1)]
        for n, title in chapters.items():
            anchor = GROUP_ANCHORS.get(n, title) if version == "5.1" else title
            if anchor not in pages[n - first]:
                raise ValueError(f"Check heading: {version} page {n}: {title}")
        source = dict(version=version, publisher="Wizards of the Coast LLC",
                      source="https://www.dndbeyond.com/srd", pdf=PDF_ROOT + remote,
                      pdfSha256=digest, pageCount=count, firstPage=first, lastPage=count,
                      license="CC-BY-4.0", licenseUrl="https://creativecommons.org/licenses/by/4.0/legalcode.de",
                      attribution=attribution(doc[0]),
                      searchScope=f"German PDF rules pages {first}–{count}; normalized text for search, no art or layout.")
        return source, dict(version=version, sha256=digest, chapters=chapters, pages=pages)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    sources, chapters, outputs = {}, {}, {}
    for edition in PDFS:
        sources[edition], index = extract(args.cache, edition)
        chapters[edition] = index["chapters"]
        outputs[f"pages-{edition}.json"] = index
        print(f"{edition}: {sum(map(bool, index['pages']))} searchable pages, {len(chapters[edition])} chapters")
    outputs.update({"sources.json": sources, "chapters.json": chapters})
    if args.write:
        OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, value in outputs.items():
        path = OUTPUT / name
        text = json.dumps(value, ensure_ascii=False, indent=2) + "\n"
        if args.write:
            path.write_bytes(text.encode("utf-8"))
        elif not path.is_file() or path.read_text(encoding="utf-8") != text:
            raise SystemExit(f"German SRD output drift: {path}")


if __name__ == "__main__":
    main()
