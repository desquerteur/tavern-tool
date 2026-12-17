import type { GeneratedLabel } from "../i18n/importText";
export { entryText } from "../i18n/importText";
import { tr } from "../i18n/locale";
// User-imported content packs (5etools data format). Stored privately per user:
// users/{uid}/content/{packId}            -> meta
// users/{uid}/content/{packId}/items/{n}  -> chunk of entries (JSON string)
// Nothing is bundled with the app; users bring their own data.
import { collection, deleteDoc, doc, getDocs, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "./firebase";
import { parseSporesImport, type SporesImport } from "../rules/druidSpores";

export const CONTENT_TYPES = ["spell", "monster", "class", "subclass", "race", "background", "feat", "item", "condition"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const TYPE_LABELS: Record<ContentType, string> = {
  get spell() { return tr("Zauber", "Spells"); },
  get monster() { return tr("Monster", "Monsters"); },
  get class() { return tr("Klassen", "Classes"); },
  get subclass() { return tr("Unterklassen", "Subclasses"); },
  get race() { return tr("Spezies", "Species"); },
  get background() { return tr("Hintergründe", "Backgrounds"); },
  get feat() { return tr("Talente", "Feats"); },
  get item() { return tr("Gegenstände", "Items"); },
  get condition() { return tr("Bedingungen", "Conditions"); },
};

export interface ContentEntry {
  type: ContentType;
  name: string;
  source: string;
  level?: number;
  school?: string;
  cr?: string;
  info: Record<string, string>;
  entriesText: string;
  generatedLabels?: GeneratedLabel[];
  spores?: SporesImport;
  /** Resolved from the private Firestore path on read, never trusted from imported JSON. */
  packId?: string;
}

export interface ContentPack {
  id: string;
  name: string;
  createdAt: number;
  chunks: number;
  total: number;
  counts: Partial<Record<ContentType, number>>;
  sporesVersion?: number;
}

type Raw = Record<string, unknown>;

const isObj = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

const ABILITIES: Record<string, string> = {
  str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma",
};
const ATTACKS: Record<string, string> = {
  mw: "Melee Weapon Attack:", rw: "Ranged Weapon Attack:", "mw,rw": "Melee or Ranged Weapon Attack:",
  ms: "Melee Spell Attack:", rs: "Ranged Spell Attack:", "ms,rs": "Melee or Ranged Spell Attack:",
  m: "Melee Attack Roll:", r: "Ranged Attack Roll:", "m,r": "Melee or Ranged Attack Roll:",
};
const SCHOOLS: Record<string, string> = {
  A: "Abjuration", C: "Conjuration", D: "Divination", E: "Enchantment",
  V: "Evocation", I: "Illusion", N: "Necromancy", T: "Transmutation",
};
const SIZES: Record<string, string> = { T: "Tiny", S: "Small", M: "Medium", L: "Large", H: "Huge", G: "Gargantuan" };

function renderTag(tag: string, body: string): string {
  const parts = body.split("|");
  const first = parts[0] ?? "";
  switch (tag) {
    case "h": return "Hit: ";
    case "m": return "Miss: ";
    case "hom": return "Hit or Miss: ";
    case "hit": return first.startsWith("-") ? first : `+${first}`;
    case "dc": return `DC ${first}`;
    case "atk":
    case "atkr": return ATTACKS[first] ?? "Attack:";
    case "recharge": return first ? `(Recharge ${first}-6)` : "(Recharge 6)";
    case "actSave": return `${ABILITIES[first] ?? first} Saving Throw:`;
    case "actSaveFail": return "Failure:";
    case "actSaveSuccess": return "Success:";
    case "actSaveSuccessOrFail": return "Failure or Success:";
    case "actTrigger": return "Trigger:";
    case "actResponse": return "Response:";
    case "dice":
    case "damage":
    case "d20":
    case "scaledice":
    case "scaledamage": return tag.startsWith("scale") ? (parts[2] ?? first) : (parts[1] || first);
    case "chance": return parts[1] || `${first}%`;
    case "b":
    case "bold":
    case "i":
    case "italic":
    case "note": return body;
    case "filter":
    case "link":
    case "book":
    case "adventure": return first;
    case "quickref": return parts[4] || first;
    case "subclass": return parts[4] || first;
    case "classFeature": return parts[5] || first;
    case "subclassFeature": return parts[7] || first;
    case "deity": return parts[3] || first;
    default: return parts[2] || first;
  }
}

/** Replaces 5etools `{@tag text|...}` markup with its display text. */
export function stripTags(text: string): string {
  let prev = "";
  let out = text;
  while (out !== prev) {
    prev = out;
    out = out.replace(/\{@(\w+)(?:\s+([^{}]*))?\}/g, (_, tag: string, body?: string) => renderTag(tag, body ?? ""));
  }
  return out;
}

/** Turns a 5etools `entries` tree into plain text (Firestore cannot store the nested arrays of tables anyway). */
export function entriesToText(node: unknown, depth = 0): string {
  if (depth > 12 || node === null || node === undefined) return "";
  if (typeof node === "string") return stripTags(node);
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map((n) => entriesToText(n, depth + 1)).filter(Boolean).join("\n\n");
  if (!isObj(node)) return "";
  const name = typeof node.name === "string" ? stripTags(node.name) : "";
  if (node.type === "table") {
    const row = (r: unknown) => {
      const cells = Array.isArray(r) ? r : isObj(r) && Array.isArray(r.row) ? r.row : [r];
      return cells.map((c) => entriesToText(c, depth + 1)).join(" | ");
    };
    const rows = Array.isArray(node.rows) ? node.rows.map(row) : [];
    const head = Array.isArray(node.colLabels) ? [row(node.colLabels)] : [];
    const caption = typeof node.caption === "string" ? [stripTags(node.caption)] : [];
    return [...caption, ...head, ...rows].join("\n");
  }
  if (isObj(node.roll)) {
    const { exact, min, max } = node.roll;
    return exact !== undefined ? String(exact) : `${min}–${max}`;
  }
  if (Array.isArray(node.items)) {
    const list = node.items.map((i) => `• ${entriesToText(i, depth + 1)}`).join("\n");
    return name ? `${name}\n${list}` : list;
  }
  const body = entriesToText(node.entries ?? node.entry ?? node.headerEntries, depth + 1);
  return name ? (body ? `${name}. ${body}` : name) : body;
}

function section(title: string, node: unknown): string {
  const text = entriesToText(node);
  return text ? `— ${title} —\n\n${text}` : "";
}

/** Short readable form of a summary field (speed, range, type ...). */
function brief(v: unknown): string {
  if (typeof v === "string") return stripTags(v);
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return v.map(brief).filter(Boolean).join(", ");
  if (isObj(v)) {
    return Object.entries(v)
      .map(([k, x]) => (k === "type" || k === "number" ? brief(x) : x === true ? k : `${k} ${brief(x)}`))
      .join(" ");
  }
  return "";
}

function normalize(type: ContentType, raw: Raw, features: Raw[]): ContentEntry | null {
  const name = typeof raw.name === "string" ? raw.name : "";
  if (!name) return null;
  const entry: ContentEntry = {
    type,
    name,
    source: typeof raw.source === "string" ? raw.source : "Homebrew",
    info: {},
    entriesText: "",
  };
  const add = (label: string, value: unknown) => {
    const text = brief(value).slice(0, 300);
    if (text) entry.info[label] = text;
  };

  if (typeof raw.level === "number") entry.level = raw.level;
  if (typeof raw.school === "string") entry.school = SCHOOLS[raw.school] ?? raw.school;

  if (type === "spell") {
    if (Array.isArray(raw.time)) add("Zeitaufwand", raw.time.map((t) => (isObj(t) ? `${t.number} ${t.unit}` : "")));
    if (isObj(raw.range)) {
      const d = isObj(raw.range.distance) ? raw.range.distance : undefined;
      add("Reichweite", d ? `${d.amount ?? ""} ${d.type}`.trim() : raw.range.type);
    }
    if (isObj(raw.components)) {
      const c = raw.components;
      const m = isObj(c.m) ? c.m.text : c.m;
      add("Komponenten", [c.v ? "V" : "", c.s ? "S" : "", m ? `M${typeof m === "string" ? ` (${m})` : ""}` : ""].filter(Boolean));
    }
    if (Array.isArray(raw.duration)) {
      add("Dauer", raw.duration.map((d) => {
        if (!isObj(d)) return "";
        const t = isObj(d.duration) ? `${d.duration.amount} ${d.duration.type}` : String(d.type);
        return d.concentration ? `Concentration, ${t}` : t;
      }));
    }
  } else if (type === "monster") {
    const cr = isObj(raw.cr) ? raw.cr.cr : raw.cr;
    if (typeof cr === "string" || typeof cr === "number") entry.cr = String(cr);
    if (Array.isArray(raw.size)) add("Größe", raw.size.map((s) => SIZES[String(s)] ?? s));
    add("Typ", raw.type);
    if (Array.isArray(raw.ac)) add("AC", raw.ac.map((a) => (isObj(a) ? a.ac ?? a.special : a)));
    if (isObj(raw.hp)) add("HP", raw.hp.average !== undefined ? `${raw.hp.average} (${raw.hp.formula})` : raw.hp.special);
    add("Speed", raw.speed);
    add("Werte", ["str", "dex", "con", "int", "wis", "cha"]
      .filter((k) => typeof raw[k] === "number")
      .map((k) => `${k.toUpperCase()} ${raw[k]}`));
    add("Saves", raw.save);
    add("Skills", raw.skill);
    add("Senses", raw.senses);
    add("Languages", raw.languages);
  } else if (type === "class") {
    if (isObj(raw.hd)) add("Hit Die", `d${raw.hd.faces}`);
    add("Saves", raw.proficiency);
  } else if (type === "subclass") {
    add("Klasse", raw.className);
  } else if (type === "race") {
    add("Größe", Array.isArray(raw.size) ? raw.size.map((s) => SIZES[String(s)] ?? s) : raw.size);
    add("Speed", raw.speed);
    add("Unterart von", raw.raceName);
  } else if (type === "item") {
    add("Seltenheit", raw.rarity === "none" ? "" : raw.rarity);
    add("Attunement", raw.reqAttune);
    add("Gewicht", raw.weight);
    if (typeof raw.value === "number") add("Wert", `${raw.value / 100} GP`);
    add("Schaden", raw.dmg1);
  }

  entry.entriesText = [raw.entries, raw.additionalEntries, raw.entriesHigherLevel]
    .map(node => entriesToText(node)).filter(Boolean).join("\n\n").slice(0, 60_000);
  const generated: GeneratedLabel[] = [];
  function append(text: string, ...marks: GeneratedLabel[]) {
    if (!text || entry.entriesText.length >= 60_000) return;
    if (entry.entriesText) entry.entriesText += "\n\n";
    const offset = entry.entriesText.length;
    for (const [at, key] of marks) {
      if (offset + at + key.length <= 60_000) generated.push([offset + at, key]);
    }
    entry.entriesText = (entry.entriesText + text).slice(0, 60_000);
  }
  for (const [label, node] of [
    ["Spellcasting", raw.spellcasting], ["Traits", raw.trait], ["Actions", raw.action],
    ["Bonus Actions", raw.bonus], ["Reactions", raw.reaction], ["Legendary Actions", raw.legendary],
  ] as const) append(section(label, node), [2, label]);
  for (const f of features) append(section(`Level ${f.level}: ${f.name}`, f.entries), [2, "Level"]);
  if (isObj(raw._copy)) {
    const prefix = "(Basiert auf „";
    const suffix = "“ – diese Daten sind in der Datei nicht enthalten.)";
    const copy = prefix + brief(raw._copy.name);
    append(copy + suffix, [0, prefix], [copy.length, suffix]);
  }
  if (generated.length) entry.generatedLabels = generated;
  return entry;
}

/** Reads all supported top-level arrays of a 5etools / homebrew JSON. */
export function parsePack(json: unknown): ContentEntry[] {
  if (!isObj(json)) throw new Error(tr("Die Datei enthält kein JSON-Objekt im 5etools-Format.", "This file does not contain a 5etools JSON object."));
  const list = (key: string): Raw[] => {
    const v = json[key];
    return Array.isArray(v) ? v.filter(isObj) : [];
  };
  const classFeatures = list("classFeature");
  const subclassFeatures = list("subclassFeature");
  const keys: [string, ContentType][] = [
    ...CONTENT_TYPES.map((t): [string, ContentType] => [t, t]),
    ["subrace", "race"],
    ["baseitem", "item"],
    ["itemGroup", "item"],
    ["disease", "condition"],
  ];
  const out: ContentEntry[] = [];
  for (const [key, type] of keys) {
    for (const raw of list(key)) {
      let features: Raw[] = [];
      if (type === "class") {
        features = classFeatures.filter((f) => f.className === raw.name && f.classSource === raw.source);
      } else if (type === "subclass") {
        features = subclassFeatures.filter((f) =>
          f.subclassShortName === (raw.shortName ?? raw.name) && f.className === raw.className && f.subclassSource === raw.source);
      }
      const named = key === "subrace" && raw.raceName
        ? { ...raw, name: raw.name ? `${raw.raceName} (${raw.name})` : raw.raceName }
        : raw;
      const e = normalize(type, named, features);
      if (e) {
        const spores = type === "subclass" ? parseSporesImport(raw, features, entriesToText) : undefined;
        out.push(spores ? { ...e, spores } : e);
      }
    }
  }
  if (!out.length) {
    throw new Error(tr(`Keine passenden Einträge gefunden. Erwartet werden Listen wie ${CONTENT_TYPES.join(", ")}.`, `No matching entries. Expected lists such as ${CONTENT_TYPES.join(", ")}.`));
  }
  return out;
}

// Firestore limits a document to 1 MiB, so chunks are capped by count and by bytes.
function chunk(entries: ContentEntry[]): string[] {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let current: string[] = [];
  let size = 0;
  for (const e of entries) {
    const json = JSON.stringify(e);
    const bytes = encoder.encode(json).length + 1;
    if (current.length && (current.length >= 300 || size + bytes > 900_000)) {
      chunks.push(`[${current.join(",")}]`);
      current = [];
      size = 0;
    }
    current.push(json);
    size += bytes;
  }
  if (current.length) chunks.push(`[${current.join(",")}]`);
  return chunks;
}

export async function savePack(uid: string, name: string, entries: ContentEntry[]): Promise<void> {
  const ref = doc(collection(db, "users", uid, "content"));
  const chunks = chunk(entries);
  const counts: ContentPack["counts"] = {};
  for (const e of entries) counts[e.type] = (counts[e.type] ?? 0) + 1;
  for (let i = 0; i < chunks.length; i++) {
    await setDoc(doc(ref, "items", String(i)), { json: chunks[i] });
  }
  // Meta is written last, so a half-finished upload never shows up as a pack.
  await setDoc(ref, {
    name, createdAt: Date.now(), chunks: chunks.length, total: entries.length, counts,
    ...(entries.filter(e => e.spores?.version === 1).length === 1 ? { sporesVersion: 1 } : {}),
  });
}

export async function listPacks(uid: string): Promise<ContentPack[]> {
  const snap = await getDocs(collection(db, "users", uid, "content"));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<ContentPack, "id">), id: d.id }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function loadEntries(uid: string, packId: string): Promise<ContentEntry[]> {
  const snap = await getDocs(collection(db, "users", uid, "content", packId, "items"));
  return snap.docs.flatMap((d) => (JSON.parse(d.data().json as string) as ContentEntry[]).map(e => ({ ...e, packId })));
}

/** Imports are immutable in the app. Follow private pack metadata so deletion revokes grants in open sheets. */
export function watchPackEntries(uid: string, include: (pack: ContentPack) => boolean, update: (entries: ContentEntry[]) => void) {
  let generation = 0;
  let previous: ContentEntry[] = [];
  const stop = onSnapshot(collection(db, "users", uid, "content"), (snap) => {
    const current = ++generation;
    const packs = snap.docs
      .map(d => ({ ...(d.data() as Omit<ContentPack, "id">), id: d.id }))
      .filter(include)
      .sort((a, b) => b.createdAt - a.createdAt);
    const ids = new Set(packs.map(p => p.id));
    const metadata = new Set(packs.filter(p => p.sporesVersion === 1).map(p => p.id));
    const withVerifiedMetadata = (entries: ContentEntry[]) => entries.map(e => e.spores && !metadata.has(e.packId ?? "")
      ? { ...e, spores: undefined } : e);
    update(withVerifiedMetadata(previous.filter(e => e.packId && ids.has(e.packId))));
    void Promise.all(packs.map(p => loadEntries(uid, p.id).catch(() => []))).then(lists => {
      if (current !== generation) return;
      previous = lists.flat();
      update(withVerifiedMetadata(previous));
    });
  }, () => { ++generation; previous = []; update([]); });
  return () => { ++generation; stop(); };
}

export async function deletePack(uid: string, packId: string): Promise<void> {
  const snap = await getDocs(collection(db, "users", uid, "content", packId, "items"));
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  await deleteDoc(doc(db, "users", uid, "content", packId));
}
