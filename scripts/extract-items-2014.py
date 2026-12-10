#!/usr/bin/env python3
"""Extract the SRD 5.1 item catalog (equipment + magic items) into JSON.

Source: the official SRD 5.1 PDF (CC-BY-4.0) published by Wizards of the Coast,
https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf
(sha256 2504d2a0abb0a4d491a939be4f17910a2dde0312570ab8d208080225ccf0a1f0).

Usage (from the tt-items folder):
    python scripts/extract-items-2014.py <path-to-SRD_CC_v5.1.pdf>

Writes src/data/items/srd-5e-2014.json and prints a self-check report.
Only text that is printed in the PDF is used; nothing is added from other sources.
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path

import pymupdf

EXPECTED_SHA256 = "2504d2a0abb0a4d491a939be4f17910a2dde0312570ab8d208080225ccf0a1f0"
OUT_PATH = Path("src/data/items/srd-5e-2014.json")
ATTRIBUTION = (
    "This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) "
    "by Wizards of the Coast LLC and available at "
    "https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed "
    "under the Creative Commons Attribution 4.0 International License available at "
    "https://creativecommons.org/licenses/by/4.0/legalcode."
)

# Page ranges (1-based, inclusive) of the chapters we read.
EQUIPMENT_PAGES = (62, 73)
MAGIC_PAGES = (206, 254)

# Two-column layout: left column starts at x≈58, right column at x≈329.
RIGHT_COL_X = 315.0
COL_WIDTH = 230.0

problems: list[str] = []


# --------------------------------------------------------------------------- lines

class Line:
    __slots__ = ("page", "x0", "y0", "x1", "size", "spans", "text")

    def __init__(self, page, x0, y0, x1, size, spans):
        self.page, self.x0, self.y0, self.x1, self.size = page, x0, y0, x1, size
        self.spans = spans  # list of (text, kind, x0) with kind in "", "B", "I", "BI"
        self.text = clean("".join(s[0] for s in spans))

    @property
    def right(self) -> bool:
        return self.x0 >= RIGHT_COL_X

    @property
    def colstart(self) -> float:
        return 329.0 if self.right else 58.0

    @property
    def side(self) -> tuple[int, bool]:
        return (self.page, self.right)

    def kinds(self) -> set[str]:
        return {s[1] for s in self.spans if s[0].strip()}

    @property
    def all_italic(self) -> bool:
        ks = self.kinds()
        return bool(ks) and ks <= {"I", "BI"}

    @property
    def all_bold(self) -> bool:
        ks = self.kinds()
        return bool(ks) and ks <= {"B", "BI"}

    @property
    def starts_bold(self) -> bool:
        for t, k, *_ in self.spans:
            if t.strip():
                return k in ("B", "BI")
        return False

    def is_size(self, s: float) -> bool:
        return abs(self.size - s) < 0.25

    def __repr__(self):
        return f"<p{self.page} {self.x0:.0f},{self.y0:.0f} {self.size:.1f} {self.text!r}>"


def clean(s: str) -> str:
    s = s.replace("­", "")
    s = re.sub(r"[-‐‑]{2,}", "-", s)
    s = s.replace("‐", "-").replace("‑", "-")
    s = re.sub(r"\s+", " ", s)
    return s.strip()


def span_kind(font: str) -> str:
    if "BoldItalic" in font or ("Bold" in font and "Italic" in font):
        return "BI"
    if "Bold" in font:
        return "B"
    if "Italic" in font:
        return "I"
    return ""


def read_lines(doc, first: int, last: int) -> list[Line]:
    """All text lines of pages first..last in content-stream order, without the
    running header ('System Reference Document 5.1') and page numbers."""
    out: list[Line] = []
    for pn in range(first - 1, last):
        page = doc[pn]
        for block in page.get_text("dict")["blocks"]:
            for ln in block.get("lines", []):
                spans = [(sp["text"], span_kind(sp["font"]), sp["bbox"][0], sp["bbox"][2]) for sp in ln["spans"]]
                if not any(s[0].strip() for s in spans):
                    continue
                sizes = [sp["size"] for sp in ln["spans"] if sp["text"].strip()]
                x0, y0, x1, _ = ln["bbox"]
                line = Line(pn + 1, x0, y0, x1, sizes[0], spans)
                if y0 > 735 or line.text == "System Reference Document 5.1":
                    continue  # running footer: title + page number
                out.append(line)
    return out


def find(lines: list[Line], text: str, size: float, start: int = 0) -> int:
    for i in range(start, len(lines)):
        if lines[i].is_size(size) and lines[i].text == text:
            return i
    raise SystemExit(f"anchor not found: {text!r} ({size})")


# --------------------------------------------------------------------------- text helpers

SENTENCE_END = (".", ":", "!", "?", ".)", ".”", ".\"", "?”")


def join_text(a: str, b: str) -> str:
    if not a:
        return b
    if a.endswith(("-", "—")) and not a.endswith(" -"):
        return a + b
    return a + " " + b


def paragraphs(lines: list[Line]) -> list[str]:
    """Join body lines (9.8 pt) into paragraphs.

    A new paragraph starts at a bold/bold-italic run-in, a bullet, a first-line
    indent after a finished sentence, or after a short line ending a sentence."""
    paras: list[str] = []
    cur = ""
    prev: Line | None = None
    stat_lead = False
    for ln in lines:
        t = ln.text
        new = cur == ""
        if prev is not None and not new:
            prev_done = prev.text.endswith(SENTENCE_END)
            prev_short = prev.x1 < prev.colstart + COL_WIDTH - 30
            indented = ln.x0 > ln.colstart + 5
            same_row = prev.page == ln.page and abs(prev.y0 - ln.y0) < 2.0
            gap = prev.side == ln.side and ln.y0 - prev.y0 > 15.0
            very_short = prev.x1 < prev.colstart + 150
            if same_row:
                new = False
            elif ln.starts_bold or t.startswith("•") or gap:
                new = True
            elif cur.startswith("•") and indented and not prev.text.endswith((".", ".)", ".”")):
                new = False  # hanging indent of a bullet item
            elif very_short:
                new = True
            elif prev_done and (prev_short or indented):
                new = True
            elif stat_lead and not indented:
                new = True  # a stat line ("Damage Immunities: ...") ends at its line end
            elif prev.all_bold:
                new = True
        if new and cur:
            paras.append(cur)
            cur = ""
        if cur == "":
            lead = next((k for x, k, *_ in ln.spans if x.strip()), "")
            stat_lead = lead == "B" and not ln.all_bold
        cur = join_text(cur, t)
        prev = ln
    if cur:
        paras.append(cur)
    return paras


def name_case(s: str) -> str:
    """Title case for equipment names; text inside parentheses stays as printed."""
    small = {"of", "or", "and", "a", "an", "the", "for", "to", "in", "on"}
    out, depth, first = [], 0, True
    for tok in re.split(r"(\s+)", s):
        if not tok.strip():
            out.append(tok)
            continue
        if depth == 0 and not tok.startswith("("):
            if first or tok.lower() not in small:
                tok = "-".join(p[:1].upper() + p[1:] for p in tok.split("-"))
        depth += tok.count("(") - tok.count(")")
        first = False
        out.append(tok)
    return "".join(out)


def plain_name(s: str) -> str:
    return s.replace("’", "'").replace("‘", "'")


def slug(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = s.lower().replace("'", "")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def weight_of(s: str) -> float | None:
    """'3 lb.' -> 3, '1½ lb.' -> 1.5, '1/4 lb.' -> 0.25, '5 lb. (full)' -> 5, '—' -> None."""
    s = s.strip()
    if s in ("—", "-", "*", ""):
        return None
    m = re.fullmatch(r"(\d+)/(\d+) lb\..*", s)
    if m:
        return int(m.group(1)) / int(m.group(2))
    m = re.match(r"([\d,]+)(½)?\s*lb\.", s)
    if not m:
        problems.append(f"weight not parsed: {s!r}")
        return None
    val = float(m.group(1).replace(",", "")) + (0.5 if m.group(2) else 0.0)
    return int(val) if val == int(val) else val


# --------------------------------------------------------------------------- table rows

def table_rows(lines: list[Line]) -> list[tuple[str, list[str], float]]:
    """Group 8.9 pt table lines into rows by (page, column side, y).

    Returns (kind, cells, indent) with kind 'group' for italic group labels, 'row' else.
    Bold header lines are dropped."""
    rows: list[tuple[str, list[Line]]] = []
    for ln in lines:
        if not ln.is_size(8.9) or ln.all_bold:
            continue
        if rows:
            last = rows[-1][1][0]
            prev = rows[-1][1][-1]
            if (last.page == ln.page and abs(last.y0 - ln.y0) < 2.5
                    and ln.x0 > prev.x0
                    and not (ln.x0 >= RIGHT_COL_X and prev.x0 < RIGHT_COL_X
                             and ln.x0 - prev.x1 > 60)):
                rows[-1][1].append(ln)
                continue
        rows.append(("row", [ln]))
    out = []
    for _, cells in rows:
        cells.sort(key=lambda c: c.x0)
        if len(cells) == 1 and cells[0].all_italic:
            out.append(("group", [cells[0].text], 0.0))
        else:
            out.append(("row", [c.text for c in cells], cells[0].x0 - cells[0].colstart))
    return out


def runins_strict(lines: list[Line]) -> dict[str, str]:
    """Bold-italic run-in descriptions ('Name. text...') -> {name: text}.

    Only paragraphs that start with a bold-italic span count; an indented plain
    paragraph right after one is appended to it."""
    body = [l for l in lines if l.is_size(9.8)]
    res: dict[str, str] = {}
    cur_name, cur = None, ""
    for para_lines in split_para_lines(body):
        first = para_lines[0]
        lead = next((t for t, k, *_ in first.spans if t.strip()), "")
        lead_kind = next((k for t, k, *_ in first.spans if t.strip()), "")
        text = paragraphs(para_lines)[0] if para_lines else ""
        if lead_kind == "BI":
            name = clean(lead).rstrip(".").strip()
            body_text = text[len(clean(lead)):].strip()
            res[name] = body_text
            cur_name = name
        elif cur_name is not None and lead_kind == "" and first.x0 > first.colstart + 5:
            res[cur_name] += "\n" + text
    return res


def split_para_lines(lines: list[Line]) -> list[list[Line]]:
    groups: list[list[Line]] = []
    prev = None
    for ln in lines:
        new = prev is None
        if prev is not None:
            prev_done = prev.text.endswith(SENTENCE_END)
            prev_short = prev.x1 < prev.colstart + COL_WIDTH - 30
            indented = ln.x0 > ln.colstart + 5
            same_row = prev.page == ln.page and abs(prev.y0 - ln.y0) < 2.0
            gap = prev.side == ln.side and ln.y0 - prev.y0 > 15.0
            if not same_row and (ln.starts_bold or ln.text.startswith("•") or gap
                                 or (prev_done and (prev_short or indented))):
                new = True
        if new:
            groups.append([ln])
        else:
            groups[-1].append(ln)
        prev = ln
    return groups


# --------------------------------------------------------------------------- equipment

def match_desc(name: str, group: str | None, descs: dict[str, str]) -> str | None:
    n = plain_name(name).lower()
    norm = {plain_name(k).lower(): v for k, v in descs.items()}
    if n in norm:
        return norm[n]
    for k, v in norm.items():
        if n.startswith(k + " (") or n.startswith(k + ","):
            return v
    if group and plain_name(group).lower() in norm:
        return norm[plain_name(group).lower()]
    return None


def extract_equipment(lines: list[Line]) -> list[dict]:
    items: list[dict] = []
    used_desc: set[str] = set()

    # ---- armor
    a_intro = find(lines, "Armor", 18.0)
    a_tab = find(lines, "Armor", 12.0, a_intro + 1)
    a_end = find(lines, "Getting Into and Out of Armor", 13.9, a_tab)
    armor_desc = runins_strict(lines[a_intro:a_tab])
    group = None
    for kind, cells, indent in table_rows(lines[a_tab + 1:a_end]):
        if kind == "group":
            group = cells[0]
            continue
        if len(cells) != 6:
            problems.append(f"armor row has {len(cells)} cells: {cells}")
            continue
        name, cost, ac, strength, stealth, weight = cells
        atype = {"Light Armor": "light", "Medium Armor": "medium",
                 "Heavy Armor": "heavy", "Shield": "shield"}[group]
        armor: dict = {"type": atype, "ac": int(re.match(r"\+?(\d+)", ac).group(1))}
        if atype == "medium":
            armor["dexMax"] = 2
        elif atype == "heavy":
            armor["dexMax"] = 0
        m = re.match(r"Str (\d+)", strength)
        if m:
            armor["strength"] = int(m.group(1))
        if stealth.startswith("Disadvantage"):
            armor["stealthDisadvantage"] = True
        item = {"name": plain_name(name_case(name)), "category": "armor", "cost": cost}
        w = weight_of(weight)
        if w is not None:
            item["weight"] = w
        item["armor"] = armor
        key = "Shields" if atype == "shield" else None
        desc = armor_desc.get(key) if key else match_desc(name, None, armor_desc)
        if desc:
            item["text"] = desc
            used_desc.add(key or name)
        else:
            problems.append(f"armor without description: {name}")
        items.append(item)

    # ---- weapons
    w_intro = find(lines, "Weapons", 18.0, a_end)
    special = find(lines, "Special Weapons", 12.0, w_intro)
    w_tab = find(lines, "Weapons", 12.0, special + 1)
    w_end = find(lines, "Adventuring Gear", 18.0, w_tab)
    special_desc = runins_strict(lines[special + 1:w_tab])
    group = None
    for kind, cells, indent in table_rows(lines[w_tab + 1:w_end]):
        if kind == "group":
            group = cells[0]
            continue
        if len(cells) != 5:
            problems.append(f"weapon row has {len(cells)} cells: {cells}")
            continue
        name, cost, dmg, weight, props = cells
        weapon: dict = {"kind": "martial" if group.startswith("Martial") else "simple",
                        "ranged": "Ranged" in group}
        if dmg in ("—", "-"):
            weapon["dmg"], weapon["type"] = "", ""
        else:
            d, t = dmg.split(" ", 1)
            weapon["dmg"], weapon["type"] = d, t.strip().capitalize()
        plist: list[str] = []
        if props not in ("—", "-"):
            for p in re.split(r",\s*(?![^()]*\))", props):
                p = p.strip()
                m = re.match(r"([A-Za-z-]+)\s*(?:\((.*)\))?$", p)
                if not m:
                    problems.append(f"weapon property not parsed: {name}: {p!r}")
                    continue
                pname = "-".join(x.capitalize() for x in m.group(1).split("-"))
                plist.append(pname)
                arg = m.group(2)
                if arg and arg.startswith("range "):
                    weapon["range"] = arg[len("range "):]
                elif arg and pname == "Versatile":
                    weapon["versatile"] = arg
        weapon["properties"] = plist
        # key order as in the schema
        weapon = {k: weapon[k] for k in ("kind", "ranged", "dmg", "type", "properties", "range", "versatile") if k in weapon}
        item = {"name": plain_name(name_case(name)), "category": "weapon", "cost": cost}
        w = weight_of(weight)
        if w is not None:
            item["weight"] = w
        item["weapon"] = weapon
        if name in special_desc:
            item["text"] = special_desc[name]
            used_desc.add(name)
        items.append(item)

    # ---- adventuring gear
    g_tab = find(lines, "Adventuring Gear", 12.0, w_end)
    g_desc = runins_strict(lines[w_end + 1:g_tab])
    cap_tab = find(lines, "Container Capacity", 12.0, g_tab)
    packs_h = find(lines, "Equipment Packs", 10.8, cap_tab)
    capacity: dict[str, str] = {}
    for kind, cells, indent in table_rows(lines[cap_tab + 1:packs_h]):
        if kind == "row" and len(cells) == 2:
            capacity[cells[0].rstrip("*").strip().lower()] = cells[1]
    matched_g: set[str] = set()
    group = None
    for kind, cells, indent in table_rows(lines[g_tab + 1:cap_tab]):
        if kind == "group":
            group = cells[0]
            continue
        if indent < 4:
            group = None  # a top-level row ends the previous group
        if len(cells) != 3:
            problems.append(f"gear row has {len(cells)} cells: {cells}")
            continue
        name, cost, weight = cells
        if group and group != "Ammunition":
            full = plain_name(f"{name_case(group)} ({name.lower()})")
        else:
            full = plain_name(name_case(name))
        item = {"name": full, "category": "gear", "cost": cost}
        w = weight_of(weight)
        if w is not None:
            item["weight"] = w
        desc = match_desc(name, group if group != "Ammunition" else None, g_desc)
        parts = []
        if desc:
            parts.append(desc)
            for k in g_desc:
                if g_desc[k] == desc:
                    matched_g.add(k)
        cap = capacity.get(name.lower()) or capacity.get(name.lower().split(",")[0])
        if cap:
            parts.append(f"Capacity: {cap}.")
        if parts:
            item["text"] = "\n".join(parts)
        items.append(item)
    for k in g_desc:
        if k not in matched_g:
            problems.append(f"gear description not matched to a table row: {k}")

    # ---- equipment packs
    tools_h = find(lines, "Tools", 18.0, packs_h)
    pack_lines = [l for l in lines[packs_h + 1:tools_h] if l.is_size(8.9)]
    for para in split_para_lines(pack_lines):
        if not para[0].starts_bold:
            continue
        text = paragraphs(para)[0]
        m = re.match(r"(.+?) \(([\d,]+ [cgsep]p)\)\.\s+(.*)", text)
        if not m:
            problems.append(f"equipment pack not parsed: {text[:60]}")
            continue
        items.append({"name": plain_name(m.group(1)), "category": "gear",
                      "cost": m.group(2), "text": m.group(3)})

    # ---- tools
    t_tab = find(lines, "Tools", 12.0, tools_h)
    t_end = next(i for i in range(t_tab, len(lines)) if lines[i].text.startswith("* See the"))
    mounts = find(lines, "Mounts and Vehicles", 18.0, t_end)
    t_desc = runins_strict(lines[t_end + 1:mounts])
    group = None
    matched_t: set[str] = set()
    for kind, cells, indent in table_rows(lines[t_tab + 1:t_end]):
        if kind == "group":
            group = cells[0]
            continue
        if indent < 4:
            group = None
        name = cells[0]
        if name.startswith("Vehicles"):
            continue  # cost/weight refer to the Mounts and Vehicles section
        if len(cells) != 3:
            problems.append(f"tool row has {len(cells)} cells: {cells}")
            continue
        _, cost, weight = cells
        item = {"name": plain_name(name_case(name)), "category": "tool", "cost": cost}
        w = weight_of(weight)
        if w is not None:
            item["weight"] = w
        desc = match_desc(name, group, t_desc)
        if desc:
            item["text"] = desc
            for k in t_desc:
                if t_desc[k] == desc:
                    matched_t.add(k)
        items.append(item)
    for k in t_desc:
        if k not in matched_t:
            problems.append(f"tool description not matched: {k}")
    return items


# --------------------------------------------------------------------------- magic items

def flatten_table(tlines: list[Line]) -> list[str]:
    """Flatten an 8.9 pt table into 'a | b | c' lines.

    Columns come from the bold header; x is taken relative to its column of the
    page so a table that continues in the next column or page keeps its columns.
    Multi-line cells are joined."""
    def rx(l: Line) -> float:
        return l.x0 - l.colstart

    header = []
    i = 0
    while i < len(tlines) and tlines[i].all_bold:
        header.append(tlines[i])
        i += 1
    body = tlines[i:]
    lines_out: list[str] = []
    if not header:
        # no header: one line per text line (e.g. footnotes)
        return [l.text for l in tlines]
    # header columns: cluster by relative x
    cols: list[list] = []  # [x0, x1, text]
    for h in sorted(header, key=lambda l: (rx(l), l.y0)):
        hx1 = h.x1 - h.colstart
        for c in cols:
            if abs(c[0] - rx(h)) < 6:
                c[2] = join_text(c[2], h.text)
                c[1] = max(c[1], hx1)
                break
        else:
            cols.append([rx(h), hx1, h.text])
    cols.sort(key=lambda c: c[0])
    xs = [c[0] for c in cols]
    ends = [c[1] for c in cols]
    names = [c[2] for c in cols]

    def col_of(l: Line) -> int:
        return col_of_x(rx(l), l.x1 - l.colstart)

    def col_of_x(x: float, x1: float) -> int:
        best = 0
        for k, cx in enumerate(xs):
            if x >= cx - 8:
                best = k
        # a centered cell can start left of its own header but after the
        # previous header ends (e.g. "3 ft. × 5 ft." under "Size")
        if best + 1 < len(xs) and x > ends[best] + 2 and x1 > xs[best + 1]:
            best += 1
        return best

    def split_cells(l: Line) -> list[Line]:
        """A PDF line can hold several cells (e.g. "01–20" and "3 ft. × 5 ft.")."""
        parts: list[list] = []
        for sp in l.spans:
            if not sp[0].strip():
                if parts:
                    parts[-1][1].append(sp)
                continue
            c = col_of_x(sp[2] - l.colstart, sp[3] - l.colstart)
            if parts and parts[-1][0] == c:
                parts[-1][1].append(sp)
            else:
                parts.append([c, [sp]])
        if len(parts) <= 1:
            return [l]
        return [Line(l.page, sps[0][2], l.y0, l.x1, l.size, sps) for _, sps in parts]

    rows: list[dict] = []
    cur: dict | None = None
    maxy = -1.0
    region = None
    body = [p for l in body if l.is_size(8.9) for p in split_cells(l)]
    for l in body:
        if not l.is_size(8.9):
            continue
        c = col_of(l)
        if l.side != region:
            region = l.side
            maxy = -1.0
        if c == 0:
            only_first = cur is not None and set(cur["cells"]) == {0}
            if cur is None or (not only_first and l.y0 > maxy + 1.0):
                cur = {"cells": {}}
                rows.append(cur)
        if cur is None:
            cur = {"cells": {}}
            rows.append(cur)
        cur["cells"][c] = join_text(cur["cells"].get(c, ""), l.text)
        maxy = max(maxy, l.y0)

    n = len(names)
    half = n // 2
    split = n % 2 == 0 and n >= 4 and names[:half] == names[half:]
    if split:
        lines_out.append(" | ".join(names[:half]))
        left, right = [], []
        for r in rows:
            cells = [r["cells"].get(k, "") for k in range(n)]
            if any(cells[:half]):
                left.append(" | ".join(cells[:half]))
            if any(cells[half:]):
                right.append(" | ".join(cells[half:]))
        lines_out += left + right
    else:
        lines_out.append(" | ".join(names))
        for r in rows:
            cells = [r["cells"].get(k, "") for k in range(n)]
            while cells and not cells[-1]:
                cells.pop()
            lines_out.append(" | ".join(cells))
    return lines_out


def parse_type_line(s: str) -> dict:
    depth = 0
    cut = None
    for idx, ch in enumerate(s):
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        elif ch == "," and depth == 0:
            cut = idx
            break
    if cut is None:
        problems.append(f"type line without rarity: {s!r}")
        return {"type": s, "rarity": ""}
    typ, rest = s[:cut].strip(), s[cut + 1:].strip()
    magic: dict = {"type": typ}
    att = None
    m = re.search(r"\s*\(requires attunement(?:\s+([^)]*))?\)", rest)
    if m:
        att = m.group(1).strip() if m.group(1) else True
        rest = (rest[:m.start()] + rest[m.end():]).strip()
    magic["rarity"] = rest.lower()
    if att is not None:
        magic["attunement"] = att
    return magic


ITEM_TYPE_RE = re.compile(r"(Armor|Weapon|Wondrous item|Ring|Rod|Staff|Wand|Potion|Scroll)\b")


def extract_magic(lines: list[Line]) -> list[dict]:
    start = find(lines, "Magic Items A-Z", 18.0)
    sentient = find(lines, "Sentient Magic Items", 18.0, start)
    art = find(lines, "Artifacts", 18.0, sentient)
    mon = find(lines, "Monsters", 25.9, art)
    region = lines[start + 1:sentient] + lines[art + 1:mon]

    items: list[dict] = []
    i = 0
    cur: dict | None = None
    body: list = []  # list of ("p", [Line]) | ("t", [Line]) | ("h", str)

    def flush():
        if cur is None:
            return
        out: list[str] = []
        for kind, payload in body:
            if kind == "p":
                out += paragraphs(payload)
            elif kind == "t":
                out += flatten_table(payload)
            elif kind == "h":
                out.append(payload)
        cur["text"] = "\n".join(out)
        items.append(cur)

    while i < len(region):
        ln = region[i]
        if ln.is_size(12.0) and ln.all_bold:
            j = i
            head = []
            while j < len(region) and region[j].is_size(12.0) and region[j].all_bold:
                head.append(region[j].text)
                j += 1
            title = " ".join(head)
            if (j < len(region) and region[j].is_size(9.8) and region[j].all_italic
                    and ITEM_TYPE_RE.match(region[j].text)):
                # new item: name + italic type line(s)
                flush()
                tl = [region[j].text]
                k = j + 1
                while k < len(region) and region[k].is_size(9.8) and region[k].all_italic:
                    joined = " ".join(tl)
                    open_paren = joined.count("(") > joined.count(")")
                    nxt = region[k].text
                    if open_paren or joined.endswith(",") or nxt.startswith("(") or nxt[:1].islower():
                        tl.append(nxt)
                        k += 1
                    else:
                        break
                cur = {"name": plain_name(title), "category": "magic",
                       "magic": parse_type_line(" ".join(tl))}
                body = []
                i = k
                continue
            body.append(("h", title))  # table title or sub-heading inside an item
            i = j
            continue
        if cur is None:
            i += 1
            continue
        if ln.is_size(8.9):
            if body and body[-1][0] == "t":
                body[-1][1].append(ln)
            else:
                body.append(("t", [ln]))
        elif ln.is_size(10.8) and ln.all_bold:
            body.append(("h", ln.text))  # e.g. "Actions" in an embedded stat block
        elif ln.is_size(9.8):
            if body and body[-1][0] == "p":
                body[-1][1].append(ln)
            else:
                body.append(("p", [ln]))
        else:
            problems.append(f"unexpected line in magic items: {ln!r}")
        i += 1
    flush()
    return items


# --------------------------------------------------------------------------- main

def assign_ids(items: list[dict]) -> None:
    seen: set[str] = set()
    for it in items:
        base = slug(it["name"])
        sid = base
        if sid in seen:
            sid = f"{base}-{it['category']}"
        n = 2
        while sid in seen:
            sid = f"{base}-{n}"
            n += 1
        seen.add(sid)
        it["id"] = sid


def ordered(it: dict) -> dict:
    keys = ["id", "name", "category", "cost", "weight", "weapon", "armor", "magic", "text"]
    return {k: it[k] for k in keys if k in it and it[k] not in (None, "")}


WEAPONS_37 = [
    "Club", "Dagger", "Greatclub", "Handaxe", "Javelin", "Light Hammer", "Mace", "Quarterstaff",
    "Sickle", "Spear", "Crossbow, Light", "Dart", "Shortbow", "Sling", "Battleaxe", "Flail",
    "Glaive", "Greataxe", "Greatsword", "Halberd", "Lance", "Longsword", "Maul", "Morningstar",
    "Pike", "Rapier", "Scimitar", "Shortsword", "Trident", "War Pick", "Warhammer", "Whip",
    "Blowgun", "Crossbow, Hand", "Crossbow, Heavy", "Longbow", "Net",
]
ARMOR_13 = [
    "Padded", "Leather", "Studded Leather", "Hide", "Chain Shirt", "Scale Mail", "Breastplate",
    "Half Plate", "Ring Mail", "Chain Mail", "Splint", "Plate", "Shield",
]


def self_check(data: dict) -> int:
    items = data["items"]
    by_name = {it["name"]: it for it in items}
    fails = 0

    def check(cond: bool, msg: str):
        nonlocal fails
        print(("  ok   " if cond else "  FAIL ") + msg)
        if not cond:
            fails += 1

    counts: dict[str, int] = {}
    for it in items:
        counts[it["category"]] = counts.get(it["category"], 0) + 1
    print("counts:", json.dumps(counts), "total", len(items))
    weapons = [it["name"] for it in items if it["category"] == "weapon"]
    armors = [it["name"] for it in items if it["category"] == "armor"]
    check(weapons == WEAPONS_37, f"37 weapons match the Weapons table ({len(weapons)})")
    check(armors == ARMOR_13, f"13 armor entries match the Armor table ({len(armors)})")
    check(len({it["id"] for it in items}) == len(items), "ids unique")
    check(all(re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", it["id"]) for it in items), "ids are slugs")

    def w(name):
        return by_name.get(name, {})

    ls = w("Longsword")
    check(ls.get("weapon") == {"kind": "martial", "ranged": False, "dmg": "1d8", "type": "Slashing",
                               "properties": ["Versatile"], "versatile": "1d10"}
          and ls.get("cost") == "15 gp" and ls.get("weight") == 3, "Longsword")
    net = w("Net")
    check(net.get("weapon", {}).get("properties") == ["Special", "Thrown"]
          and net["weapon"].get("range") == "5/15" and net["weapon"]["dmg"] == "" and "text" in net, "Net")
    lance = w("Lance")
    check(lance.get("weapon", {}).get("dmg") == "1d12" and lance["weapon"]["properties"] == ["Reach", "Special"]
          and "text" in lance, "Lance")
    check(w("Blowgun").get("weapon", {}).get("dmg") == "1" and w("Blowgun")["weapon"]["range"] == "25/100", "Blowgun")
    check(w("Dart").get("weight") == 0.25 and w("Dart")["cost"] == "5 cp", "Dart 1/4 lb 5 cp")
    check(w("Crossbow, Heavy").get("weapon", {}).get("properties") == ["Ammunition", "Heavy", "Loading", "Two-Handed"],
          "Crossbow, Heavy properties")
    cm = w("Chain Mail")
    check(cm.get("armor") == {"type": "heavy", "ac": 16, "dexMax": 0, "strength": 13, "stealthDisadvantage": True}
          and cm.get("weight") == 55 and cm.get("cost") == "75 gp", "Chain Mail")
    check(w("Studded Leather").get("armor") == {"type": "light", "ac": 12}, "Studded Leather")
    check(w("Half Plate").get("armor") == {"type": "medium", "ac": 15, "dexMax": 2, "stealthDisadvantage": True},
          "Half Plate")
    sh = w("Shield")
    check(sh.get("armor") == {"type": "shield", "ac": 2} and sh.get("cost") == "10 gp" and sh.get("weight") == 6,
          "Shield")
    check(w("Plate").get("cost") == "1,500 gp" and w("Plate")["armor"].get("strength") == 15, "Plate")
    for name, typ, rar, att in [
        ("Gauntlets of Ogre Power", "Wondrous item", "uncommon", True),
        ("Flame Tongue", "Weapon (any sword)", "rare", True),
        ("Ring of Protection", "Ring", "rare", True),
        ("Bag of Holding", "Wondrous item", "uncommon", None),
        ("Cloak of Protection", "Wondrous item", "uncommon", True),
    ]:
        m = w(name).get("magic", {})
        check(m.get("type") == typ and m.get("rarity") == rar and m.get("attunement") == att,
              f"{name}: {m}")
    # no leftovers of running headers/footers in any text
    bad = [it["name"] for it in items
           if re.search(r"System Reference Document|Creative Commons|^\d{2,3}$", it.get("text", ""), re.M)]
    check(not bad, f"no header/footer text in item texts {bad[:5]}")
    # texts end with a full sentence (or a table row)
    cut = []
    for it in items:
        t = it.get("text", "")
        if not t:
            continue
        last = t.split("\n")[-1]
        if " | " in last or last.startswith("•"):
            continue
        if not re.search(r"[.!?:)”\"]$", last):
            cut.append(it["name"])
    check(not cut, f"no text ends mid-sentence {cut[:10]}")
    reloaded = json.loads(OUT_PATH.read_text(encoding="utf-8"))
    check(reloaded == data, "JSON reloads identically")
    return fails


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    pdf = Path(sys.argv[1])
    digest = hashlib.sha256(pdf.read_bytes()).hexdigest()
    if digest != EXPECTED_SHA256:
        raise SystemExit(f"unexpected PDF sha256 {digest}")
    doc = pymupdf.open(pdf)
    eq_lines = read_lines(doc, *EQUIPMENT_PAGES)
    mg_lines = read_lines(doc, *MAGIC_PAGES)
    items = extract_equipment(eq_lines) + extract_magic(mg_lines)
    assign_ids(items)
    items = [ordered(it) for it in items]
    data = {"edition": "5e-2014", "source": "SRD 5.1", "attribution": ATTRIBUTION, "items": items}
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUT_PATH.open("w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"wrote {OUT_PATH} ({len(items)} items)")
    fails = self_check(data)
    if problems:
        print("problems:")
        for p in problems:
            print("  -", p)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
