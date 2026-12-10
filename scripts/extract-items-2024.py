#!/usr/bin/env python3
"""Extract the SRD 5.2.1 item catalog (weapons, armor, adventuring gear, tools,
magic items A-Z) from the official SRD 5.2.1 PDF into
src/data/items/srd-5e-2024.json.

Source: https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf
License: CC-BY-4.0 (attribution is written into the output file).

Usage (from the tt-items folder):
    python scripts/extract-items-2024.py <path/to/SRD_CC_v5.2.1.pdf>

The script only reads the PDF; it never executes anything from it. It prints a
self-check report at the end and exits non-zero if a hard check fails.
"""
import collections
import hashlib
import json
import os
import re
import sys

import pymupdf

EXPECTED_SHA256 = "8974902d109d6e63672d7c490bde9ccf052410503d9cfa768237154fbc5e3d87"
OUT_PATH = os.path.join("src", "data", "items", "srd-5e-2024.json")
ATTRIBUTION = (
    "This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) "
    "by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 "
    "is licensed under the Creative Commons Attribution 4.0 International License, available "
    "at https://creativecommons.org/licenses/by/4.0/legalcode."
)

PROBLEMS = []  # (item name, note) for anything not parsed cleanly


def problem(name, note):
    PROBLEMS.append((name, note))


# --------------------------------------------------------------------------
# Low-level text model
# --------------------------------------------------------------------------

class Span:
    __slots__ = ("font", "size", "text", "x", "y")

    def __init__(self, font, size, text, x, y):
        self.font, self.size, self.text, self.x, self.y = font, size, text, x, y


class Line:
    __slots__ = ("page", "block", "x", "y", "spans")

    def __init__(self, page, block, x, y, spans):
        self.page, self.block, self.x, self.y, self.spans = page, block, x, y, spans

    @property
    def text(self):
        return "".join(s.text for s in self.spans)

    def first(self):
        """First span carrying visible text."""
        for s in self.spans:
            if s.text.strip():
                return s
        return self.spans[0]

    @property
    def starts_paragraph(self):
        # SRD body paragraphs (after the first) start with a tab-indent span.
        return self.spans[0].text.startswith("\t")


def clean(text):
    text = text.replace("\t", " ").replace("\xad", "").replace(" ", " ")
    return re.sub(r"\s+", " ", text).strip()


def is_footer(span, page_height):
    # Running footer: "System Reference Document 5.2.1" and the page number.
    return span.y > page_height - 45 and round(span.size, 1) == 11.0


def load_lines(doc, first_page, last_page):
    """Lines of pages [first_page, last_page] (1-based) in PDF stream order,
    which is the reading order in this PDF (left column, then right column)."""
    flags = pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_LIGATURES & ~pymupdf.TEXT_PRESERVE_IMAGES
    lines = []
    for pno in range(first_page - 1, last_page):
        page = doc[pno]
        h = page.rect.height
        for bi, bl in enumerate(page.get_text("dict", flags=flags)["blocks"]):
            for ln in bl.get("lines", []):
                spans = [Span(s["font"], round(s["size"], 1), s["text"], s["origin"][0], s["origin"][1])
                         for s in ln["spans"]]
                spans = [s for s in spans if not is_footer(s, h)]
                if not spans or not "".join(s.text for s in spans).strip():
                    # keep pure tab lines only if they carry nothing; drop them
                    continue
                lines.append(Line(pno + 1, (pno + 1, bi), ln["bbox"][0], ln["bbox"][1], spans))
    return lines


# --------------------------------------------------------------------------
# De-hyphenation using a vocabulary built from the whole document
# --------------------------------------------------------------------------

WORD_RE = re.compile(r"[A-Za-z][A-Za-z’'\-]*[A-Za-z]|[A-Za-z]")


def build_vocab(doc):
    vocab = collections.Counter()
    for page in doc:
        for raw in page.get_text("text").splitlines():
            raw = raw.strip()
            words = WORD_RE.findall(raw)
            if raw.endswith("-") and words:
                words = words[:-1]  # line-end fragment is not a real word
            for w in words:
                vocab[w.lower()] += 1
    return vocab


VOCAB = collections.Counter()


def join_text(a, b):
    """Append line text b to running text a, removing line-end hyphenation."""
    if not a:
        return b
    if not b:
        return a
    if a.endswith("-") and len(a) > 1 and a[-2].isalpha() and b[:1].isalpha() and b[:1].islower():
        m1 = re.search(r"([A-Za-z0-9’'\-]+)-$", a)
        m2 = re.match(r"([A-Za-z’']+)", b)
        w1 = m1.group(1) if m1 else ""
        w2 = m2.group(1) if m2 else ""
        joined = (w1 + w2).lower()
        hyph = (w1 + "-" + w2).lower()
        if hyph in VOCAB and joined not in VOCAB:
            return a + b
        if joined in VOCAB:
            return a[:-1] + b
        seg = w1.split("-")[-1]
        if "-" in w1 and (seg + w2).lower() in VOCAB:
            return a[:-1] + b  # break inside a compound: "foul-smell-" + "ing"
        if "-" in w1 and re.fullmatch(r"(ing|ed|er|ers|ly|ness|tion|s)", w2):
            return a[:-1] + b
        if hyph in VOCAB or "-" in w1:
            return a + b
        return a[:-1] + b
    if a.endswith("-") and len(a) > 1 and a[-2].isdigit() and b[:1].isalpha():
        return a + b  # "40-" + "foot radius" -> "40-foot radius"
    return a + " " + b


# --------------------------------------------------------------------------
# Generic body-text renderer (paragraphs, tables, stat blocks)
# --------------------------------------------------------------------------

BODY_FONTS = ("Cambria", "Optima-Regular-9.5", "Optima-BoldItalic-9.5", "Optima-Italic-9.5")


def line_kind(line):
    s = line.first()
    f, z = s.font, s.size
    if f.startswith("Cambria"):
        return "body"
    if f.startswith("Optima") and z == 9.5:
        return "body"
    if f.startswith("GillSans") and z in (9.2, 9.5) and "SC700" not in f:
        return "table"
    if f == "GillSans-SemiBold" and z == 10.5:
        return "title"
    if f == "GillSans-SemiBold" and z == 12.0:
        return "heading"
    if f == "GillSans" and z == 6.0:
        return "skip"  # MOD/SAVE column labels of a stat block
    return "line"  # stat block parts, footnotes, sub-headings


def render_table(rows):
    """rows: list of lists of cell strings, first row is the header."""
    if not rows:
        return []
    header = rows[0]
    n = len(header)
    if n >= 2 and n % 2 == 0 and header[: n // 2] == header[n // 2:]:
        k = n // 2
        left = [r[:k] for r in rows]
        right = [r[k:] for r in rows[1:] if r[k:]]
        rows = left + right
    # a table continued in the next column/page repeats its header row
    rows = [rows[0]] + [r for r in rows[1:] if r != header]
    return [" | ".join(c for c in r) for r in rows]


def row_cells(lines):
    """Group the lines of one table-row block into cells by x position."""
    cells = []  # [x, text]
    for ln in sorted(lines, key=lambda l: (round(l.x), l.y)):
        t = clean(ln.text)
        if not t:
            continue
        for c in cells:
            if abs(c[0] - ln.x) < 3:
                c[1] = join_text(c[1], t)
                break
        else:
            cells.append([ln.x, t])
    cells.sort(key=lambda c: c[0])
    return [c[1] for c in cells]


def render_body(lines):
    """Render a list of lines into paragraphs joined by '\n'."""
    out = []
    para = None
    table_blocks = collections.OrderedDict()
    prev_kind = None
    prev_y = None

    def flush_para():
        nonlocal para
        if para:
            out.append(para)
        para = None

    def flush_table():
        if table_blocks:
            # A row is sometimes split into several blocks (e.g. a wrapped
            # first cell); blocks starting on the same baseline form one row.
            rows = []  # [(page, y), lines]
            for blk, blines in table_blocks.items():
                key = (blines[0].page, min(l.y for l in blines))
                for r in rows:
                    if r[0][0] == key[0] and abs(r[0][1] - key[1]) < 2:
                        r[1].extend(blines)
                        break
                else:
                    rows.append([key, list(blines)])
            out.extend(render_table([row_cells(r[1]) for r in rows]))
            table_blocks.clear()

    for ln in lines:
        k = line_kind(ln)
        if k == "skip":
            continue
        if k == "table":
            flush_para()
            table_blocks.setdefault(ln.block, []).append(ln)
            prev_kind = k
            continue
        flush_table()
        t = clean(ln.text)
        if k == "body":
            f0 = ln.first()
            # hanging-indent lists start each entry with a bold run-in label
            bold_label = (f0.font == "Cambria-Bold" and f0.text.strip().endswith(".")
                          and para is not None and re.search(r"[.:]$", para) is not None)
            starts_new = (para is None or prev_kind != "body" or ln.starts_paragraph
                          or t.startswith("•") or bold_label
                          or f0.font.startswith("Optima-BoldItalic"))
            if starts_new:
                flush_para()
                para = t
            else:
                para = join_text(para, t)
        else:
            flush_para()
            # stat-block rows are split into several lines on the same baseline
            if k == "line" and out and prev_kind == "line" and prev_y is not None and abs(ln.y - prev_y) < 3:
                out[-1] = out[-1] + " " + t
            elif k == "line" and out and prev_kind == "line" and (
                    out[-1].endswith(",") or t[:1] in "“(" or t[:1].islower()):
                out[-1] = join_text(out[-1], t)  # wrapped stat-block or footnote line
            else:
                out.append(t)
        prev_kind = k
        prev_y = ln.y
    flush_para()
    flush_table()
    text = "\n".join(p for p in out if p)
    return fix_known_glyphs(text)


def fix_known_glyphs(text):
    # The PDF draws "1½" with a superscript 1 and subscript 2 that extract as "11/2".
    text = re.sub(r"\b11/2 pints\b", "1½ pints", text)
    return text


# --------------------------------------------------------------------------
# Helpers
# --------------------------------------------------------------------------

def slug(name):
    s = name.replace("’", "").replace("'", "")
    s = re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").lower()
    return re.sub(r"-+", "-", s)


def parse_weight(w):
    w = clean(w)
    if not w or w in ("—", "Varies"):
        return None
    m = re.match(r"^(\d+)?(½|¼|¾)?(?:\s*(\d+)/(\d+))?\s*lb\.", w)
    if not m:
        return None
    val = 0.0
    if m.group(1):
        val += int(m.group(1))
    if m.group(2):
        val += {"½": 0.5, "¼": 0.25, "¾": 0.75}[m.group(2)]
    if m.group(3):
        if m.group(1):  # "1 1/2" form is not used in this PDF
            return None
        val = int(m.group(3)) / int(m.group(4))
    return int(val) if val == int(val) else round(val, 3)


def find_heading_page(doc, text, size, start=0):
    for pno in range(start, doc.page_count):
        for bl in doc[pno].get_text("dict")["blocks"]:
            for ln in bl.get("lines", []):
                for s in ln["spans"]:
                    if s["text"].strip() == text and round(s["size"], 1) == size:
                        return pno + 1
    raise SystemExit(f"heading not found: {text!r} ({size}pt)")


def spans_on_page(doc, pno):
    out = []
    page = doc[pno - 1]
    for bl in page.get_text("dict")["blocks"]:
        for ln in bl.get("lines", []):
            for s in ln["spans"]:
                if s["text"].strip() and not (s["origin"][1] > page.rect.height - 45 and round(s["size"], 1) == 11.0):
                    out.append(Span(s["font"], round(s["size"], 1), s["text"], s["bbox"][0], s["bbox"][1]))
    return out


def group_rows(spans, tol=3.0):
    """Group spans into rows by y (top of bbox)."""
    rows = []
    for s in sorted(spans, key=lambda s: (s.y, s.x)):
        if rows and abs(rows[-1][0] - s.y) <= tol:
            rows[-1][1].append(s)
        else:
            rows.append([s.y, [s]])
    return [(y, sorted(r, key=lambda s: s.x)) for y, r in rows]


def column_of(x, bounds):
    for i, b in enumerate(bounds):
        if x < b:
            return i
    return len(bounds)


def split_top(s, sep=","):
    """Split on sep outside parentheses."""
    parts, depth, cur = [], 0, ""
    for ch in s:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        if ch == sep and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    parts.append(cur)
    return [p.strip() for p in parts if p.strip()]


# --------------------------------------------------------------------------
# Weapons
# --------------------------------------------------------------------------

def parse_weapons(doc):
    pno = find_heading_page(doc, "Weapons", 10.5)
    spans = spans_on_page(doc, pno)
    header = [s for s in spans if s.text.strip() == "Name" and s.size == 9.2]
    top = header[0].y + 5
    body = [s for s in spans if s.y > top]
    bounds = [130, 210, 425, 480, 515]  # name|damage|properties|mastery|weight|cost
    weapons = []
    kind = ranged = None
    for y, row in group_rows(body):
        first = row[0]
        if first.font == "GillSans-Italic" and "Weapons" in first.text:
            t = clean(first.text)
            kind = "simple" if t.startswith("Simple") else "martial"
            ranged = "Ranged" in t
            continue
        cols = collections.defaultdict(str)
        for s in row:
            c = column_of(s.x, bounds)
            cols[c] = (cols[c] + " " + s.text) if cols[c] else s.text
        cols = {k: clean(v) for k, v in cols.items()}
        if 0 not in cols:  # continuation line of the Properties cell
            if weapons and set(cols) == {2}:
                weapons[-1]["_props"] = join_text(weapons[-1]["_props"], cols[2])
                continue
            problem(repr(cols), "unexpected weapon table row")
            continue
        weapons.append({"name": cols[0], "_dmg": cols.get(1, ""), "_props": cols.get(2, ""),
                        "mastery": cols.get(3, ""), "_weight": cols.get(4, ""), "cost": cols.get(5, ""),
                        "kind": kind, "ranged": ranged})
    items = []
    for w in weapons:
        m = re.match(r"^(\d+(?:d\d+)?)\s+(\w+)$", w["_dmg"])
        if not m:
            problem(w["name"], f"damage not parsed: {w['_dmg']!r}")
            continue
        wd = {"kind": w["kind"], "ranged": w["ranged"], "dmg": m.group(1), "type": m.group(2), "properties": []}
        props = [] if w["_props"] in ("—", "") else split_top(w["_props"])
        for p in props:
            pm = re.match(r"^([A-Za-z\-]+(?: [A-Za-z\-]+)?)\s*(?:\((.*)\))?$", p)
            if not pm:
                problem(w["name"], f"property not parsed: {p!r}")
                continue
            pname, arg = pm.group(1), pm.group(2)
            wd["properties"].append(pname)
            if arg is None:
                continue
            rm = re.match(r"^Range (\d+/\d+)(?:; (\w+))?$", arg)
            vm = re.match(r"^(\d+d\d+)$", arg)
            if pname in ("Thrown", "Ammunition") and rm:
                wd["range"] = rm.group(1)
                if rm.group(2):
                    wd["ammo"] = rm.group(2)
            elif pname == "Versatile" and vm:
                wd["versatile"] = vm.group(1)
            else:
                problem(w["name"], f"property qualifier kept only in name list: {p!r}")
        wd["mastery"] = w["mastery"]
        item = {"id": slug(w["name"]), "name": w["name"], "category": "weapon", "cost": w["cost"]}
        wt = parse_weight(w["_weight"])
        if wt is not None:
            item["weight"] = wt
        item["weapon"] = wd
        items.append(item)
    return items


# --------------------------------------------------------------------------
# Armor
# --------------------------------------------------------------------------

def parse_armor(doc):
    pno = find_heading_page(doc, "Armor", 10.5)
    spans = spans_on_page(doc, pno)
    hdr = [s for s in spans if s.text.strip() == "Armor Class (AC)"][0]
    body = [s for s in spans if s.y > hdr.y + 5]
    bounds = [185, 310, 378, 455, 500]  # name|ac|strength|stealth|weight|cost
    items = []
    group = None
    for y, row in group_rows(body):
        first = row[0]
        if first.font == "GillSans-Italic":
            t = clean("".join(s.text for s in row))
            m = re.match(r"^(Light|Medium|Heavy) Armor \((.*)\)$|^(Shield) \((.*)\)$", t)
            if not m:
                problem(t, "armor category row not parsed")
                continue
            gtype = (m.group(1) or m.group(3)).lower()
            spec = m.group(2) or m.group(4)
            dm = re.match(r"^(.*?) to Don or Doff$", spec)
            if dm:
                don = doff = dm.group(1)
            else:
                dm = re.match(r"^(.*?) to Don and (.*?) to Doff$", spec)
                don, doff = dm.group(1), dm.group(2)
            group = (gtype, don, doff)
            continue
        cols = collections.defaultdict(str)
        for s in row:
            c = column_of(s.x, bounds)
            cols[c] = (cols[c] + " " + s.text) if cols[c] else s.text
        cols = {k: clean(v) for k, v in cols.items()}
        name = cols[0]
        gtype, don, doff = group
        a = {"type": gtype}
        acm = re.match(r"^\+?(\d+)(?: \+ Dex modifier(?: \(max (\d+)\))?)?$", cols[1])
        if not acm:
            problem(name, f"AC not parsed: {cols[1]!r}")
            continue
        a["ac"] = int(acm.group(1))
        if gtype == "medium":
            a["dexMax"] = int(acm.group(2)) if acm.group(2) else 2
        elif gtype == "heavy":
            a["dexMax"] = 0
        sm = re.match(r"^Str (\d+)$", cols.get(2, "—"))
        if sm:
            a["strength"] = int(sm.group(1))
        if cols.get(3) == "Disadvantage":
            a["stealthDisadvantage"] = True
        a["don"], a["doff"] = don, doff
        item = {"id": slug(name), "name": name, "category": "armor", "cost": cols.get(5, "")}
        wt = parse_weight(cols.get(4, ""))
        if wt is not None:
            item["weight"] = wt
        item["armor"] = a
        items.append(item)
    return items


# --------------------------------------------------------------------------
# Tools
# --------------------------------------------------------------------------

HEAD_COST_RE = re.compile(r"^(.*?)\s*\(([^()]*)\)$")


def parse_tools(doc):
    start = find_heading_page(doc, "Artisan’s Tools", 14.0)
    end = find_heading_page(doc, "Adventuring Gear", 18.0, start - 1)
    lines = load_lines(doc, start, end)
    # cut to [Artisan’s Tools heading, Adventuring Gear heading)
    i0 = next(i for i, l in enumerate(lines) if clean(l.text) == "Artisan’s Tools")
    i1 = next(i for i, l in enumerate(lines) if clean(l.text) == "Adventuring Gear" and l.first().size == 18.0)
    lines = lines[i0 + 1:i1]
    tools = []
    cur = None
    field = None
    for ln in lines:
        f = ln.first()
        if f.font == "GillSans-SemiBold" and f.size in (12.0, 14.0):
            if f.size == 14.0:
                cur = None
                continue
            heading = clean(ln.text)
            m = HEAD_COST_RE.match(heading)
            cur = {"name": m.group(1), "cost": m.group(2), "fields": []}
            tools.append(cur)
            field = None
            continue
        if cur is None or f.font.startswith("Cambria"):
            continue
        # walk spans: "Label:" spans start a field, others extend the current one
        first_value_span = True
        for s in ln.spans:
            t = s.text.replace("\t", " ")
            if s.font == "GillSans-SemiBold" and t.strip().endswith(":"):
                field = [t.strip()[:-1], ""]
                cur["fields"].append(field)
                first_value_span = True
                continue
            if field is None:
                continue
            if first_value_span and field[1] and s is ln.spans[0]:
                field[1] = join_text(field[1].rstrip(), clean(t))  # new physical line
            else:
                field[1] += t
            first_value_span = False
        for fl in cur["fields"]:
            fl[1] = re.sub(r"[ \t]+", " ", fl[1])

    items = []
    for t in tools:
        fields = [(k, clean(v)) for k, v in t["fields"]]
        fd = dict(fields)
        text_lines = [f"{k}: {v}" for k, v in fields if k not in ("Weight", "Variants")]
        if "Variants" in fd:
            # Each variant is bought (and learned) separately: one entry per variant.
            for vm in re.finditer(r"([A-Za-z][A-Za-z \-]*?) \(([^)]*)\)", fd["Variants"]):
                vname = " ".join(w[:1].upper() + w[1:] for w in vm.group(1).strip().split(" "))
                vname = "-".join(p[:1].upper() + p[1:] for p in vname.split("-"))
                parts = [p.strip() for p in vm.group(2).split(",")]
                item = {"id": slug(vname), "name": vname, "category": "tool", "cost": parts[0]}
                wt = parse_weight(parts[1]) if len(parts) > 1 else parse_weight(fd.get("Weight", ""))
                if wt is not None:
                    item["weight"] = wt
                item["text"] = "\n".join(text_lines)
                items.append(item)
            continue
        item = {"id": slug(t["name"]), "name": t["name"], "category": "tool", "cost": t["cost"]}
        wt = parse_weight(fd.get("Weight", ""))
        if wt is not None:
            item["weight"] = wt
        item["text"] = "\n".join(text_lines)
        items.append(item)
    return items


# --------------------------------------------------------------------------
# Adventuring gear
# --------------------------------------------------------------------------

def parse_gear_table(doc):
    pno = find_heading_page(doc, "Adventuring Gear", 10.5)
    spans = spans_on_page(doc, pno)
    hdrs = [s for s in spans if s.text.strip() == "Item" and s.size == 9.2]
    rows = {}
    order = []
    for half, h in enumerate(sorted(hdrs, key=lambda s: s.x)):
        lo = h.x - 10
        hi = sorted(hdrs, key=lambda s: s.x)[half + 1].x - 10 if half + 1 < len(hdrs) else 10_000
        part = [s for s in spans if lo <= s.x < hi and s.y > h.y + 5]
        for y, row in group_rows(part):
            if len(row) < 3:
                problem(repr([s.text for s in row]), "gear table row with <3 cells")
                continue
            name = clean("".join(s.text for s in row[:-2]))
            rows[name] = (clean(row[-2].text), clean(row[-1].text))
            order.append(name)
    return order, rows


def parse_simple_table(doc, title):
    """Rows (list of cell lists) of a small table identified by its 10.5pt title."""
    pno = find_heading_page(doc, title, 10.5)
    spans = spans_on_page(doc, pno)
    t = [s for s in spans if s.text.strip() == title and s.size == 10.5][0]
    col = [s for s in spans if abs(s.x - t.x) < 260 and s.x >= t.x - 5 and s.y > t.y + 5
           and s.font.startswith("GillSans") and s.size in (9.2, 9.5)]
    out = []
    last_y = None
    for y, row in group_rows(col):
        if last_y is not None and y - last_y > 22:
            break  # end of table
        out.append([clean(s.text) for s in row if clean(s.text)])
        last_y = y
    return out


def parse_gear(doc, magic_names):
    order, table = parse_gear_table(doc)
    start = find_heading_page(doc, "Adventuring Gear", 18.0)
    end = find_heading_page(doc, "Mounts and Vehicles", 18.0, start - 1)
    lines = load_lines(doc, start, end)
    i0 = next(i for i, l in enumerate(lines) if clean(l.text) == "Adventuring Gear" and l.first().size == 18.0)
    i1 = next(i for i, l in enumerate(lines) if clean(l.text) == "Mounts and Vehicles")
    lines = lines[i0 + 1:i1]

    # split into heading-delimited sections; the big gear table and the
    # ammunition table are read positionally, other tables stay in the text.
    sections = []  # [heading text, [lines]]
    skip_table = False
    for ln in lines:
        f = ln.first()
        if f.font == "GillSans-SemiBold" and f.size == 12.0:
            if sections and sections[-1][2]:  # heading continues on the next line
                sections[-1][0] += " " + clean(ln.text)
            else:
                sections.append([clean(ln.text), [], True])
            sections[-1][2] = not clean(sections[-1][0]).endswith(")")
            skip_table = False
            continue
        if f.font == "GillSans-SemiBold" and f.size == 10.5:
            skip_table = clean(ln.text) in ("Adventuring Gear", "Ammunition")
            if not skip_table and sections:
                sections[-1][1].append(ln)
            continue
        if skip_table and line_kind(ln) == "table":
            continue
        skip_table = False if line_kind(ln) != "table" else skip_table
        if sections:
            sections[-1][1].append(ln)

    descs = {}
    for heading, body, _ in sections:
        m = HEAD_COST_RE.match(heading)
        name = m.group(1) if m else heading
        descs[name] = (m.group(2) if m else None, render_body(body))

    items = []
    ammo_rows = parse_simple_table(doc, "Ammunition")
    for name in order:
        weight, cost = table[name]
        base = re.sub(r"\s*\(.*\)$", "", name)
        if base in magic_names:
            continue  # Potion of Healing / Spell Scroll: kept as magic items
        if name == "Ammunition":
            hdr = ammo_rows[0]
            for r in ammo_rows[1:]:
                if len(r) != 5:
                    problem(repr(r), "ammunition row not parsed")
                    continue
                aname, amount, storage, aw, ac = r
                it = {"id": slug(aname), "name": aname, "category": "gear", "cost": ac}
                wt = parse_weight(aw)
                if wt is not None:
                    it["weight"] = wt
                it["text"] = descs["Ammunition"][1] + f"\n{hdr[1]}: {amount}; {hdr[2]}: {storage}"
                items.append(it)
            continue
        if name not in descs:
            problem(name, "no description heading found")
            desc_cost, text = None, ""
        else:
            desc_cost, text = descs.pop(name)
        if desc_cost and cost != desc_cost:
            problem(name, f"cost differs: table {cost!r} vs heading {desc_cost!r}")
        it = {"id": slug(name), "name": name, "category": "gear"}
        if cost and cost != "Varies":
            it["cost"] = cost
        wt = parse_weight(weight)
        if wt is not None:
            it["weight"] = wt
        if text:
            it["text"] = text
        items.append(it)
    leftover = [k for k in descs if k not in ("Ammunition",) and re.sub(r"\s*\(.*\)$", "", k) not in magic_names
                and not k.startswith("Spell Scroll")]
    for k in leftover:
        problem(k, "gear description without table row")
    return items


# --------------------------------------------------------------------------
# Magic items
# --------------------------------------------------------------------------

TYPE_RE = re.compile(r"^(Armor|Weapon|Wondrous Item|Ring|Rod|Staff|Wand|Potion|Scroll)\b")


def parse_type_line(name, t):
    parts = split_top(t)
    mtype = parts[0]
    rest = ", ".join(parts[1:])
    magic = {"type": mtype}
    att = None
    am = re.search(r"\s*\(Requires Attunement(?: ([^)]*))?\)\s*$", rest)
    if am:
        att = am.group(1).strip() if am.group(1) else True
        rest = rest[: am.start()]
    rarity = rest.strip().strip(",").strip().lower()
    if not rarity:
        problem(name, f"no rarity in type line {t!r}")
    magic["rarity"] = rarity
    if att is not None:
        magic["attunement"] = att
    return magic


def parse_magic(doc):
    start = find_heading_page(doc, "Magic Items A–Z", 18.0)
    end_page = None
    for pno in range(start, doc.page_count):
        sizes = [round(s["size"], 1) for bl in doc[pno].get_text("dict")["blocks"]
                 for ln in bl.get("lines", []) for s in ln["spans"]]
        if any(z >= 18.0 for z in sizes):
            end_page = pno + 1
            break
    lines = load_lines(doc, start, end_page)
    i0 = next(i for i, l in enumerate(lines) if clean(l.text) == "Magic Items A–Z")
    # stop at the next chapter-level heading (>= 18pt)
    i1 = next(i for i, l in enumerate(lines) if i > i0 and l.first().size >= 18.0)
    lines = lines[i0 + 1:i1]

    items = []
    cur = None
    route = None
    i = 0
    n = len(lines)
    while i < n:
        ln = lines[i]
        if line_kind(ln) == "heading":
            # collect heading lines of the same block, then the italic type line(s)
            name = clean(ln.text)
            j = i + 1
            while j < n and lines[j].block == ln.block and line_kind(lines[j]) == "heading":
                name = clean(name + " " + clean(lines[j].text))
                j += 1
            type_text = ""
            while j < n and lines[j].first().font == "Cambria-Italic" and (
                    lines[j].block == ln.block or (not type_text and TYPE_RE.match(clean(lines[j].text)))):
                type_text = clean(type_text + " " + clean(lines[j].text))
                j += 1
            if type_text and TYPE_RE.match(type_text):
                cur = {"name": name, "type": type_text, "body": []}
                items.append(cur)
                i = j
                continue
            # a sub-heading inside an item
        kind = line_kind(ln)
        if kind == "title":
            # Full-width tables are placed after both columns in the PDF
            # stream; a titled table belongs to the item its title names
            # (e.g. "Apparatus of the Crab Levers").
            title = clean(ln.text)
            owners = [it for it in items if title.startswith(it["name"])]
            route = max(owners, key=lambda it: len(it["name"])) if owners else cur
        elif kind != "table":
            route = None
        target = route if kind in ("title", "table") and route is not None else cur
        if target is not None:
            target["body"].append(ln)
        i += 1

    out = []
    for it in items:
        magic = parse_type_line(it["name"], it["type"])
        text = render_body(it["body"])
        item = {"id": slug(it["name"]), "name": it["name"], "category": "magic", "magic": magic}
        if text:
            item["text"] = text
        else:
            problem(it["name"], "empty description")
        out.append(item)
    return out


# --------------------------------------------------------------------------
# Self-check
# --------------------------------------------------------------------------

def self_check(data):
    items = data["items"]
    by_id = {i["id"]: i for i in items}
    fails = []

    def check(cond, msg):
        print(("  ok   " if cond else "  FAIL ") + msg)
        if not cond:
            fails.append(msg)

    counts = collections.Counter(i["category"] for i in items)
    print("Counts per category:", dict(sorted(counts.items())), "total", len(items))
    check(len(by_id) == len(items), "ids unique")
    check(all(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", i["id"]) for i in items), "ids are slugs")
    check(counts["weapon"] == 38, f"38 weapons (got {counts['weapon']})")
    check(counts["armor"] == 13, f"13 armor incl. Shield (got {counts['armor']})")

    def w(i):
        return by_id.get(i, {})

    ls = w("longsword")
    check(ls.get("weapon", {}).get("dmg") == "1d8" and ls["weapon"]["type"] == "Slashing"
          and ls["weapon"]["properties"] == ["Versatile"] and ls["weapon"].get("versatile") == "1d10"
          and ls["weapon"]["mastery"] == "Sap" and ls["cost"] == "15 GP" and ls.get("weight") == 3,
          "Longsword 1d8 Slashing Versatile(1d10) Sap 15 GP 3 lb")
    dg = w("dagger")
    check(dg.get("weapon", {}).get("properties") == ["Finesse", "Light", "Thrown"]
          and dg["weapon"].get("range") == "20/60" and dg["weapon"]["mastery"] == "Nick",
          "Dagger Finesse/Light/Thrown 20/60 Nick")
    gs = w("greatsword")
    check(gs.get("weapon", {}).get("dmg") == "2d6" and gs["weapon"]["properties"] == ["Heavy", "Two-Handed"]
          and gs["weapon"]["mastery"] == "Graze", "Greatsword 2d6 Heavy Two-Handed Graze")
    lb = w("longbow")
    check(lb.get("weapon", {}).get("ranged") is True and lb["weapon"].get("range") == "150/600"
          and lb["weapon"].get("ammo") == "Arrow" and lb["weapon"]["kind"] == "martial", "Longbow martial ranged 150/600 Arrow")
    bg = w("blowgun")
    check(bg.get("weapon", {}).get("dmg") == "1" and bg["weapon"].get("ammo") == "Needle", "Blowgun dmg 1, Needle")
    check("musket" in by_id and "pistol" in by_id, "Musket and Pistol present")

    cm = w("chain-mail").get("armor", {})
    check(cm.get("ac") == 16 and cm.get("strength") == 13 and cm.get("stealthDisadvantage") is True
          and w("chain-mail").get("weight") == 55 and w("chain-mail").get("cost") == "75 GP",
          "Chain Mail AC16 Str13 stealth dis. 55 lb 75 GP")
    hp = w("half-plate-armor").get("armor", {})
    check(hp.get("ac") == 15 and hp.get("dexMax") == 2 and hp.get("stealthDisadvantage") is True,
          "Half Plate Armor AC15 dexMax2 stealth dis.")
    sh = w("shield")
    check(sh.get("armor", {}).get("type") == "shield" and sh["armor"]["ac"] == 2 and sh.get("cost") == "10 GP"
          and sh.get("weight") == 6, "Shield +2 10 GP 6 lb")
    la = w("leather-armor").get("armor", {})
    check(la.get("type") == "light" and la.get("ac") == 11 and "dexMax" not in la, "Leather Armor light AC11")
    pa = w("plate-armor").get("armor", {})
    check(pa.get("ac") == 18 and pa.get("strength") == 15 and pa.get("dexMax") == 0, "Plate Armor AC18 Str15")

    def mg(i):
        return w(i).get("magic", {})

    check(mg("gauntlets-of-ogre-power") == {"type": "Wondrous Item", "rarity": "uncommon", "attunement": True},
          f"Gauntlets of Ogre Power {mg('gauntlets-of-ogre-power')}")
    ft = mg("flame-tongue")
    check(ft.get("type", "").startswith("Weapon") and ft.get("rarity") == "rare" and ft.get("attunement") is True,
          f"Flame Tongue {ft}")
    check(mg("ring-of-protection") == {"type": "Ring", "rarity": "rare", "attunement": True},
          f"Ring of Protection {mg('ring-of-protection')}")
    check(mg("cloak-of-protection").get("rarity") == "uncommon", f"Cloak of Protection {mg('cloak-of-protection')}")
    check(mg("bag-of-holding") == {"type": "Wondrous Item", "rarity": "uncommon"},
          f"Bag of Holding {mg('bag-of-holding')}")
    # families stay one entry each, under the name printed in the SRD
    # ("Potions of Healing" is printed in the plural in SRD 5.2.1)
    for fam in ("armor-1-2-or-3", "weapon-1-2-or-3", "belt-of-giant-strength", "potions-of-healing",
                "ioun-stone", "dragon-scale-mail"):
        check(w(fam).get("category") == "magic", f"magic family entry {fam}")
    check(w("potion-of-healing").get("category") == "gear" and w("potion-of-healing").get("cost") == "50 GP",
          "Potion of Healing (50 GP) from the Adventuring Gear table")
    # every gear table row and every tool has a description
    check(all(i.get("text") for i in items if i["category"] in ("gear", "tool", "magic")),
          "every gear/tool/magic item has text")

    # pollution / truncation checks
    bad = []
    for i in items:
        t = i.get("text", "")
        if "System Reference Document" in t:
            bad.append((i["name"], "footer text"))
        if re.search(r"(?m)^\d{2,3}$", t):
            bad.append((i["name"], "bare page number line"))
        if t and i["category"] == "magic" and not re.search(r"[.!?:”)\]]\s*$|\|[^\n]*$|\n• [^\n]*$", t):
            bad.append((i["name"], "text may be cut: ends " + repr(t[-30:])))
        hm = re.search(r".{0,12}\w- \w.{0,8}", t)
        if hm:
            bad.append((i["name"], "possible leftover hyphenation: " + hm.group(0)))
        if "\t" in t or "  " in t:
            bad.append((i["name"], "whitespace artefact"))
    for b in bad:
        print("  WARN", b)
    check(not [b for b in bad if b[1] in ("footer text", "bare page number line")], "no footer/page-number pollution")

    # JSON round trip
    with open(OUT_PATH, encoding="utf-8") as fh:
        back = json.load(fh)
    check(back == data, "written JSON loads back identically")
    return fails, bad


def main():
    if len(sys.argv) != 2:
        raise SystemExit("usage: python scripts/extract-items-2024.py <SRD_CC_v5.2.1.pdf>")
    pdf = sys.argv[1]
    with open(pdf, "rb") as fh:
        digest = hashlib.sha256(fh.read()).hexdigest()
    if digest != EXPECTED_SHA256:
        raise SystemExit(f"sha256 mismatch: {digest}")
    doc = pymupdf.open(pdf)
    VOCAB.update(build_vocab(doc))

    magic = parse_magic(doc)
    magic_names = {m["name"] for m in magic}
    weapons = parse_weapons(doc)
    armor = parse_armor(doc)
    tools = parse_tools(doc)
    gear = parse_gear(doc, magic_names)

    items = weapons + armor + gear + tools + magic
    data = {"edition": "5e-2024", "source": "SRD 5.2.1", "attribution": ATTRIBUTION, "items": items}
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    head = json.dumps({k: v for k, v in data.items() if k != "items"}, ensure_ascii=False)[:-1]
    body = ",\n".join(json.dumps(i, ensure_ascii=False, separators=(",", ":")) for i in items)
    with open(OUT_PATH, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(head + ',"items":[\n' + body + "\n]}\n")

    print(f"Wrote {OUT_PATH}")
    fails, _ = self_check(data)
    print("Items not parsed cleanly:")
    for name, note in PROBLEMS:
        print(f"  - {name}: {note}")
    if not PROBLEMS:
        print("  (none)")
    if fails:
        print(f"{len(fails)} self-check(s) failed")
        sys.exit(1)
    print("All self-checks passed")


if __name__ == "__main__":
    main()
