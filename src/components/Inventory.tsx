// Inventory tab of the character sheet: structured items (SRD presets and custom items) with
// equip / attunement, the SRD picker ("Aus Regelwerk hinzufügen"), the custom item editor with
// effects, and the legacy free-text equipment lines.
import { useMemo, useState, type ReactNode } from "react";
import {
  baseOptions, canEquip, DAMAGE_TYPES, EFFECT_KINDS, isActive, ITEM_CATEGORIES, itemEffects, itemFromCatalog, MAX_ATTUNED,
  MAX_EFFECTS, MAX_ITEMS, newItemId, validDice, type InventoryItem, type ItemArmor, type ItemCatalog, type ItemCategory,
  type ItemEffect, type ItemWeapon, type SrdItem,
} from "../rules/items";
import { magicRule } from "../rules/magicItems";
import type { Ruleset } from "../rules/types";
import { fmtMod, type Ability } from "../lib/types";

/** Ability abbreviations as the sheet shows them (STR, DEX …). */
const ABILITY_SHORT = Object.fromEntries((["str", "dex", "con", "int", "wis", "cha"] as Ability[]).map((a) => [a, a.toUpperCase()])) as Record<Ability, string>;
import "./Inventory.css";

const ABILITIES: Ability[] = ["str", "dex", "con", "int", "wis", "cha"];
const WEAPON_PROPS = ["Ammunition", "Finesse", "Heavy", "Light", "Loading", "Reach", "Thrown", "Two-Handed", "Versatile"];
const ARMOR_TYPES: { id: ItemArmor["type"]; label: string }[] = [
  { id: "light", label: "Light Armor" }, { id: "medium", label: "Medium Armor" }, { id: "heavy", label: "Heavy Armor" }, { id: "shield", label: "Shield" },
];
const ICON: Record<ItemCategory, string> = { weapon: "⚔", armor: "🛡", gear: "•", tool: "⚒", magic: "✦" };

/** One-line key stats of a catalog entry or an inventory item. */
export function statLine(x: { weapon?: ItemWeapon; armor?: ItemArmor; magic?: SrdItem["magic"]; rarity?: string; attunement?: boolean;
  magicBonus?: number; cost?: string; weight?: number }, edition: Ruleset, withCost = true): string {
  const parts: string[] = [];
  if (x.weapon) {
    const w = x.weapon;
    parts.push(`${w.dmg || "—"} ${w.type}`.trim());
    const props = w.properties.map((p) => p === "Versatile" && w.versatile ? `Versatile (${w.versatile})`
      : (p === "Thrown" || p === "Ammunition") && w.range ? `${p} (${w.range})` : p);
    if (w.ranged && w.range && !w.properties.some((p) => p === "Ammunition" || p === "Thrown")) props.push(w.range);
    if (props.length) parts.push(props.join(", "));
    if (edition === "5e-2024" && w.mastery) parts.push(`Mastery: ${w.mastery}`);
  }
  if (x.armor) {
    const a = x.armor;
    parts.push(a.type === "shield" ? `AC +${a.ac}` : `AC ${a.ac}${a.type === "light" ? " + DEX" : a.type === "medium" ? ` + DEX (max ${a.dexMax ?? 2})` : ""}`);
    if (a.strength) parts.push(`Str ${a.strength}`);
    if (a.stealthDisadvantage) parts.push("Stealth: Disadvantage");
  }
  if (x.magicBonus) parts.push(`+${x.magicBonus}`);
  const rarity = x.magic?.rarity ?? x.rarity;
  if (rarity) parts.push(rarity);
  if (x.magic?.attunement || x.attunement) parts.push(typeof x.magic?.attunement === "string" ? `Attunement ${x.magic.attunement}` : "Attunement");
  if (withCost && x.cost) parts.push(x.cost);
  if (withCost && x.weight) parts.push(`${x.weight} lb.`);
  return parts.join(" · ");
}

export function effectText(e: ItemEffect): string {
  switch (e.kind) {
    case "ability": return e.mode === "set" ? `${ABILITY_SHORT[e.ability]} wird ${e.value}` : `${ABILITY_SHORT[e.ability]} ${fmtMod(e.value)}${e.max ? ` (max ${e.max})` : ""}`;
    case "ac": return `AC ${fmtMod(e.value)}${e.unarmored ? " (ohne Rüstung und Schild)" : ""}`;
    case "save": return `Saving Throws ${e.ability ? ABILITY_SHORT[e.ability] + " " : ""}${fmtMod(e.value)}`;
    case "check": return `Attributswürfe ${fmtMod(e.value)}`;
    case "attack": return `Angriff ${fmtMod(e.value)}`;
    case "damage": return `Schaden ${fmtMod(e.value)}`;
    case "extraDamage": return `+${e.dice} ${e.type || "Waffenschaden"}${e.when ? ` (${e.when})` : ""}`;
    case "critDamage": return `Kritisch: +${e.dice} ${e.type || "Waffenschaden"}`;
  }
}

interface Props {
  edition: Ruleset;
  items: InventoryItem[];
  /** Free-text lines (legacy and builder starting equipment), without coin entries. */
  legacy: string[];
  catalog?: ItemCatalog;
  /** Ask the sheet to load the catalog (picker opened, legacy lines to convert). */
  needCatalog: () => void;
  canEdit: boolean;
  /** Icon of a free-text line (weapon/armor recognised by the sheet). */
  legacyIcon?: (line: string) => string;
  /** AC summary line from the sheet. */
  acLine?: ReactNode;
  onItems: (next: InventoryItem[], summary?: string) => void;
  onLegacy: (next: string[]) => void;
  /** Writes items and legacy lines in one update (conversion). */
  onBoth: (items: InventoryItem[], legacy: string[], summary?: string) => void;
}

export default function Inventory({ edition, items, legacy, catalog, needCatalog, canEdit, legacyIcon, acLine, onItems, onLegacy, onBoth }: Props) {
  const [picker, setPicker] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | "new">();
  const [open, setOpen] = useState<string>();
  const [newLine, setNewLine] = useState("");
  const [error, setError] = useState("");
  const attuned = items.filter((i) => i.attuned).length;
  const full = items.length >= MAX_ITEMS;
  const byId = useMemo(() => new Map(catalog?.items.map((i) => [i.id, i])), [catalog]);

  const update = (id: string, change: Partial<InventoryItem>, summary?: string) =>
    onItems(items.map((i) => (i.id === id ? clean({ ...i, ...change }) : i)), summary);

  const toggleEquip = (item: InventoryItem) => {
    setError("");
    if (item.equipped) { update(item.id, { equipped: undefined, attuned: undefined }, `${item.name} abgelegt`); return; }
    // One body armor and one shield at a time.
    const slot = item.armor ? (item.armor.type === "shield" ? "shield" : "body") : undefined;
    const next = items.map((i) => {
      if (i.id === item.id) return clean({ ...i, equipped: true });
      if (slot && i.equipped && i.armor && (i.armor.type === "shield" ? "shield" : "body") === slot) return clean({ ...i, equipped: undefined });
      return i;
    });
    onItems(next, `${item.name} angelegt`);
  };
  const toggleAttune = (item: InventoryItem) => {
    setError("");
    if (!item.attuned && attuned >= MAX_ATTUNED) { setError(`Höchstens ${MAX_ATTUNED} eingestimmte Gegenstände – löse zuerst eine Einstimmung.`); return; }
    update(item.id, { attuned: item.attuned ? undefined : true, ...(!item.attuned && { equipped: true }) },
      `${item.name} ${item.attuned ? "nicht mehr eingestimmt" : "eingestimmt"}`);
  };
  const remove = (item: InventoryItem) => {
    if (!window.confirm(`„${item.name}“ aus dem Inventar entfernen?`)) return;
    onItems(items.filter((i) => i.id !== item.id), `${item.name} entfernt`);
  };
  const add = (list: InventoryItem[], summary: string) => {
    if (items.length + list.length > MAX_ITEMS) { setError(`Höchstens ${MAX_ITEMS} Gegenstände.`); return false; }
    // Equipping a new armor/shield takes off the old one.
    let next = items;
    for (const item of list) {
      if (item.equipped && item.armor) {
        const slot = item.armor.type === "shield";
        next = next.map((i) => i.equipped && i.armor && (i.armor.type === "shield") === slot ? clean({ ...i, equipped: undefined }) : i);
      }
    }
    onItems([...next, ...list], summary);
    return true;
  };

  // Legacy line → catalog entry ("2 Daggers" → Dagger ×2, "Chain Mail" → Chain Mail).
  const matchLegacy = (line: string) => {
    if (!catalog) return undefined;
    const m = /^(\d+)\s+(.*)$/.exec(line.trim());
    const qty = m ? Number(m[1]) : 1;
    const name = (m ? m[2] : line).trim().toLowerCase();
    const candidates = [name, name.replace(/s$/, ""), name.replace(/es$/, ""), name.replace(/ armor$/, ""), `${name} armor`];
    const entry = catalog.items.find((i) => i.category !== "magic" && candidates.includes(i.name.toLowerCase()));
    return entry ? { entry, qty } : undefined;
  };
  const convert = (lines: number[]) => {
    const made: InventoryItem[] = [];
    const rest = legacy.filter((line, i) => {
      if (!lines.includes(i)) return true;
      const hit = matchLegacy(line);
      if (!hit) return true;
      made.push(itemFromCatalog(edition, hit.entry, { qty: hit.qty, equipped: !!hit.entry.weapon || !!hit.entry.armor }));
      return false;
    });
    if (!made.length) return;
    if (items.length + made.length > MAX_ITEMS) { setError(`Höchstens ${MAX_ITEMS} Gegenstände.`); return; }
    // Starting equipment: equip the best body armor and one shield only.
    let body = false, shield = false;
    for (const it of [...made].sort((a, b) => (b.armor?.ac ?? 0) - (a.armor?.ac ?? 0))) {
      if (!it.armor) continue;
      const isShield = it.armor.type === "shield";
      if ((isShield && shield) || (!isShield && body) || items.some((i) => i.equipped && i.armor && (i.armor.type === "shield") === isShield)) delete it.equipped;
      if (isShield) shield = true; else body = true;
    }
    onBoth([...items, ...made], rest, `Ausrüstung übernommen: ${made.map((i) => i.name).join(", ")}`);
  };
  const convertible = catalog ? legacy.map((line, i) => (matchLegacy(line) ? i : -1)).filter((i) => i >= 0) : [];

  return (
    <div className="sh-panel inv">
      <div className="inv-head">
        <h4 className="sh-sub">Ausrüstung</h4>
        {items.some((i) => i.attunement) && <span className={`inv-attune-count ${attuned >= MAX_ATTUNED ? "full" : ""}`}>Eingestimmt {attuned}/{MAX_ATTUNED}</span>}
      </div>
      {acLine}
      {canEdit && (
        <div className="inv-actions">
          <button className="primary" disabled={full} onClick={() => { needCatalog(); setPicker(true); }}>+ Aus Regelwerk</button>
          <button disabled={full} onClick={() => setEditing("new")}>+ Eigener Gegenstand</button>
        </div>
      )}
      {error && <p className="inv-error" role="alert">{error}</p>}
      {items.length === 0 && legacy.length === 0 && <p className="muted">Keine Gegenstände.</p>}
      <ul className="inv-list">
        {items.map((item) => {
          const fx = itemEffects(edition, item);
          const active = isActive(item);
          const srd = item.srd ? byId.get(item.srd) : undefined;
          const expanded = open === item.id;
          return (
            <li key={item.id} className={`inv-item ${item.equipped ? "equipped" : ""}`}>
              <div className="inv-row">
                <span className="inv-ico" aria-hidden>{ICON[item.category]}</span>
                <button className="inv-name" aria-expanded={expanded} onClick={() => { setOpen(expanded ? undefined : item.id); if (item.srd) needCatalog(); }}>
                  <strong>{item.name}{item.qty > 1 && <span className="inv-qty"> ×{item.qty}</span>}
                    {!item.srd && <span className="sh-badge hb" title="Eigener Gegenstand">Eigen</span>}</strong>
                  <small>{statLine(item, edition, false) || (item.category === "tool" ? "Werkzeug" : item.category === "gear" ? "Ausrüstung" : "")}</small>
                </button>
                {canEdit && canEquip(item) && (
                  <button className={`inv-toggle ${item.equipped ? "on" : ""}`} aria-pressed={!!item.equipped} onClick={() => toggleEquip(item)}
                    title={item.equipped ? "Ablegen" : "Anlegen"}>{item.equipped ? "✓ Angelegt" : "Anlegen"}</button>
                )}
                {!canEdit && item.equipped && <span className="inv-toggle on">✓</span>}
              </div>
              {item.attunement && (
                <div className="inv-sub">
                  {canEdit ? <button className={`inv-toggle sm ${item.attuned ? "on" : ""}`} aria-pressed={!!item.attuned} onClick={() => toggleAttune(item)}>
                    {item.attuned ? "✦ Eingestimmt" : "Einstimmen"}</button> : item.attuned && <span className="inv-toggle sm on">✦ Eingestimmt</span>}
                  {item.equipped && !item.attuned && <small className="muted">Ohne Einstimmung keine magische Wirkung.</small>}
                </div>
              )}
              {fx.length > 0 && (
                <div className={`inv-effects ${active ? "on" : ""}`}>
                  {fx.map((e, i) => <span key={i} className="chip" title={active ? "Aktiv" : "Wirkt nur angelegt" + (item.attunement ? " und eingestimmt" : "")}>{effectText(e)}</span>)}
                </div>
              )}
              {expanded && (
                <div className="inv-detail">
                  <p className="muted">{statLine(item, edition)}</p>
                  {item.notes && <p>{item.notes}</p>}
                  {srd?.text && <p className="inv-text">{srd.text}</p>}
                  {item.srd && <small className="muted">{catalog?.source ?? (edition === "5e-2014" ? "SRD 5.1" : "SRD 5.2.1")}, CC-BY-4.0.</small>}
                  {canEdit && (
                    <div className="inv-detail-actions">
                      <label className="inv-qty-edit">Anzahl
                        <input type="number" min={1} max={999} inputMode="numeric" value={item.qty}
                          onChange={(e) => update(item.id, { qty: Math.max(1, Math.min(999, Math.floor(Number(e.target.value) || 1))) })} />
                      </label>
                      <button onClick={() => setEditing(item)}>{item.srd ? "Effekte & Notizen" : "Bearbeiten"}</button>
                      <button className="danger" onClick={() => remove(item)}>Entfernen</button>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {legacy.length > 0 && (
        <>
          <h4 className="sh-sub">Weitere Gegenstände (Freitext)</h4>
          {canEdit && catalog && convertible.length > 0 && (
            <button className="inv-convert-all" onClick={() => convert(convertible)}>⇄ {convertible.length} als SRD-Gegenstände übernehmen (anlegbar)</button>
          )}
          {legacy.map((line, i) => (
            <div key={`${line}-${i}`} className="sh-item">
              <span className="sh-item-ico" aria-hidden>{legacyIcon?.(line) ?? "•"}</span>
              <span className="sh-item-name">{line}</span>
              {canEdit && convertible.includes(i) && <button className="sh-mini" title="Als SRD-Gegenstand übernehmen" onClick={() => convert([i])}>⇄</button>}
              {canEdit && <button className="sh-x" aria-label={`${line} entfernen`} onClick={() => onLegacy(legacy.filter((_, x) => x !== i))}>×</button>}
            </div>
          ))}
        </>
      )}
      {canEdit && (
        <form className="sh-add" onSubmit={(e) => {
          e.preventDefault();
          const line = newLine.trim();
          if (line) onLegacy([...legacy, line]);
          setNewLine("");
        }}>
          <input value={newLine} placeholder="Freitext-Gegenstand hinzufügen" onChange={(e) => setNewLine(e.target.value)} />
          <button type="submit" aria-label="Freitext-Gegenstand hinzufügen">+</button>
        </form>
      )}
      <small className="muted">Angelegte Rüstung und Schild zählen zur Armor Class, angelegte Waffen erscheinen unter Aktionen. Effekte wirken nur angelegt (und eingestimmt, falls nötig).</small>

      {picker && (
        <ItemPicker edition={edition} catalog={catalog} attunedFull={attuned >= MAX_ATTUNED}
          onClose={() => setPicker(false)}
          onAdd={(item) => { if (add([item], `${item.name} hinzugefügt${item.equipped ? " und angelegt" : ""}`)) setPicker(false); }} />
      )}
      {editing && (
        <ItemEditor edition={edition} item={editing === "new" ? undefined : editing} onClose={() => setEditing(undefined)}
          onSave={(item) => {
            if (editing === "new") { if (add([item], `Eigener Gegenstand: ${item.name}`)) setEditing(undefined); return; }
            onItems(items.map((i) => (i.id === item.id ? item : i)), `${item.name} bearbeitet`);
            setEditing(undefined);
          }} />
      )}
    </div>
  );
}

/** Firestore rejects undefined values: drop them. */
function clean<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

// ---- SRD picker ----------------------------------------------------------------------------------

function ItemPicker({ edition, catalog, attunedFull, onClose, onAdd }: {
  edition: Ruleset; catalog?: ItemCatalog; attunedFull: boolean; onClose: () => void; onAdd: (item: InventoryItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<ItemCategory | "all">("all");
  const [limit, setLimit] = useState(60);
  const [pick, setPick] = useState<SrdItem>();
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (catalog?.items ?? []).filter((i) => (cat === "all" || i.category === cat)
      && (!q || i.name.toLowerCase().includes(q) || (i.magic?.type.toLowerCase().includes(q) ?? false)));
  }, [catalog, query, cat]);

  return (
    <div className="sh-sheet-backdrop" onClick={onClose}>
      <div className="sh-sheet tall inv-picker" role="dialog" aria-modal="true" aria-labelledby="inv-picker-title" onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
        <div className="sh-sheet-head">
          <h3 id="inv-picker-title">{pick ? pick.name : "Aus Regelwerk hinzufügen"}</h3>
          <button className="sh-x" aria-label="Schließen" onClick={onClose}>×</button>
        </div>
        {pick ? <PickDetail edition={edition} entry={pick} catalog={catalog!} attunedFull={attunedFull} onBack={() => setPick(undefined)} onAdd={onAdd} /> : <>
          <input type="search" value={query} placeholder="Suchen (z. B. Longsword, Chain Mail, Ring)" aria-label="Gegenstände suchen"
            onChange={(e) => { setQuery(e.target.value); setLimit(60); }} autoFocus />
          <div className="inv-cats" role="tablist" aria-label="Kategorie">
            {[{ id: "all" as const, label: "Alle" }, ...ITEM_CATEGORIES].map((c) => (
              <button key={c.id} role="tab" aria-selected={cat === c.id} className={`inv-cat ${cat === c.id ? "on" : ""}`}
                onClick={() => { setCat(c.id); setLimit(60); }}>{c.label}</button>
            ))}
          </div>
          {!catalog ? <p className="muted" role="status">Lädt SRD-Gegenstände…</p> : (
            <>
              <small className="muted">{list.length} Gegenstände · {catalog.source}</small>
              <ul className="inv-results">
                {list.slice(0, limit).map((i) => (
                  <li key={i.id}>
                    <button className="inv-result" onClick={() => setPick(i)}>
                      <span className="inv-ico" aria-hidden>{ICON[i.category]}</span>
                      <span className="inv-result-main"><strong>{i.name}</strong><small>{statLine(i, edition) || i.magic?.type}</small></span>
                      <span aria-hidden className="inv-chev">›</span>
                    </button>
                  </li>
                ))}
              </ul>
              {list.length > limit && <button onClick={() => setLimit((l) => l + 60)}>Mehr anzeigen ({list.length - limit})</button>}
              <small className="muted">{catalog.attribution}</small>
            </>
          )}
        </>}
      </div>
    </div>
  );
}

function PickDetail({ edition, entry, catalog, attunedFull, onBack, onAdd }: {
  edition: Ruleset; entry: SrdItem; catalog: ItemCatalog; attunedFull: boolean; onBack: () => void; onAdd: (item: InventoryItem) => void;
}) {
  const rule = magicRule(edition, entry.id);
  const bases = entry.category === "magic" ? baseOptions(edition, entry, catalog.items) : [];
  const [baseId, setBaseId] = useState(bases.length === 1 ? bases[0].id : "");
  const [variant, setVariant] = useState(rule?.variants?.[0]?.key ?? "");
  const [qty, setQty] = useState(1);
  const base = bases.find((b) => b.id === baseId);
  const ready = (!bases.length || !!base) && (!rule?.variants || !!variant);
  const draft = ready ? itemFromCatalog(edition, entry, { base, variant: variant || undefined, qty }) : undefined;
  const fx = draft ? itemEffects(edition, draft) : [];
  const equipable = draft ? canEquip(draft) : false;
  return (
    <div className="inv-pick-detail">
      <button className="inv-back" onClick={onBack}>‹ Zurück zur Liste</button>
      <p className="muted">{[entry.magic?.type, statLine(entry, edition)].filter(Boolean).join(" · ")}</p>
      {bases.length > 1 && (
        <label className="inv-field">{bases[0].weapon ? "Grundwaffe" : "Grundrüstung"}
          <select value={baseId} onChange={(e) => setBaseId(e.target.value)}>
            <option value="">– wählen –</option>
            {bases.map((b) => <option key={b.id} value={b.id}>{b.name} · {statLine(b, edition, false)}</option>)}
          </select>
        </label>
      )}
      {rule?.variants && (
        <label className="inv-field">Variante
          <select value={variant} onChange={(e) => setVariant(e.target.value)}>
            {rule.variants.map((v) => <option key={v.key} value={v.key}>{v.label}{v.rarity ? ` (${v.rarity})` : ""}</option>)}
          </select>
        </label>
      )}
      {(entry.category === "gear" || entry.category === "weapon" || entry.category === "tool") && (
        <label className="inv-field">Anzahl
          <input type="number" min={1} max={999} inputMode="numeric" value={qty} onChange={(e) => setQty(Math.max(1, Math.min(999, Math.floor(Number(e.target.value) || 1))))} />
        </label>
      )}
      {fx.length > 0 && <div className="inv-effects on">{fx.map((e, i) => <span key={i} className="chip">{effectText(e)}</span>)}</div>}
      {entry.text && <p className="inv-text">{entry.text}</p>}
      <div className="inv-pick-actions">
        <button disabled={!draft} onClick={() => draft && onAdd(draft)}>Hinzufügen</button>
        {equipable && <button className="primary" disabled={!draft} onClick={() => draft && onAdd({ ...draft, equipped: true,
          ...(draft.attunement && !attunedFull && { attuned: true }) })}>{draft?.attunement ? (attunedFull ? "Hinzufügen & anlegen" : "Anlegen & einstimmen") : "Hinzufügen & anlegen"}</button>}
      </div>
      {draft?.attunement && attunedFull && <small className="muted">Bereits {MAX_ATTUNED} Gegenstände eingestimmt – Einstimmung später im Inventar.</small>}
      <small className="muted">{catalog.source}, CC-BY-4.0.</small>
    </div>
  );
}

// ---- Custom item / effects editor -------------------------------------------------------------------

const emptyWeapon = (): ItemWeapon => ({ kind: "simple", ranged: false, dmg: "1d6", type: "Slashing", properties: [] });
const emptyArmor = (): ItemArmor => ({ type: "light", ac: 11 });

function ItemEditor({ edition, item, onClose, onSave }: {
  edition: Ruleset; item?: InventoryItem; onClose: () => void; onSave: (item: InventoryItem) => void;
}) {
  const srd = !!item?.srd;
  const [d, setD] = useState<InventoryItem>(() => item ? JSON.parse(JSON.stringify(item))
    : { id: newItemId(), name: "", qty: 1, category: "weapon", weapon: emptyWeapon() });
  const [error, setError] = useState("");
  const set = (change: Partial<InventoryItem>) => setD((x) => ({ ...x, ...change }));
  const kind: "weapon" | "armor" | "gear" | "tool" | "magic" = d.category;
  const setKind = (k: ItemCategory) => set({ category: k, weapon: k === "weapon" ? d.weapon ?? emptyWeapon() : k === "magic" ? d.weapon : undefined,
    armor: k === "armor" ? d.armor ?? emptyArmor() : k === "magic" ? d.armor : undefined });
  const effects = d.effects ?? [];
  const setEffects = (list: ItemEffect[]) => set({ effects: list.length ? list : undefined });

  const save = () => {
    const name = d.name.trim();
    if (!name) { setError("Bitte einen Namen eingeben."); return; }
    if (d.weapon && !srd && (!validDice(d.weapon.dmg) || (d.weapon.versatile && !validDice(d.weapon.versatile)))) { setError("Schadenswürfel wie 1d8 oder 2d6 angeben."); return; }
    if (effects.some((e) => (e.kind === "extraDamage" || e.kind === "critDamage") && !validDice(e.dice))) { setError("Zusatzschaden wie 1d6 oder 2d8 angeben."); return; }
    const out: InventoryItem = clean({ ...d, name: name.slice(0, 80), notes: d.notes?.trim().slice(0, 500) || undefined,
      cost: d.cost?.trim().slice(0, 30) || undefined,
      weapon: d.weapon && { ...d.weapon, versatile: d.weapon.properties.includes("Versatile") ? d.weapon.versatile || undefined : undefined,
        range: d.weapon.range?.trim() || undefined } });
    onSave(out);
  };

  return (
    <div className="sh-sheet-backdrop" onClick={onClose}>
      <div className="sh-sheet tall inv-editor" role="dialog" aria-modal="true" aria-labelledby="inv-editor-title" onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
        <div className="sh-sheet-head">
          <h3 id="inv-editor-title">{srd ? d.name : item ? "Gegenstand bearbeiten" : "Eigener Gegenstand"}</h3>
          <button className="sh-x" aria-label="Schließen" onClick={onClose}>×</button>
        </div>
        {!srd && <>
          <label className="inv-field">Name<input value={d.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} placeholder="z. B. Drachenzahn-Klinge" /></label>
          <div className="inv-cats" role="radiogroup" aria-label="Art">
            {ITEM_CATEGORIES.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={kind === c.id} className={`inv-cat ${kind === c.id ? "on" : ""}`} onClick={() => setKind(c.id)}>{c.label}</button>
            ))}
          </div>
          {kind === "magic" && (
            <div className="inv-grid">
              <label className="inv-check"><input type="checkbox" checked={!!d.weapon} onChange={(e) => set({ weapon: e.target.checked ? emptyWeapon() : undefined, armor: undefined })} /> Ist eine Waffe</label>
              <label className="inv-check"><input type="checkbox" checked={!!d.armor} onChange={(e) => set({ armor: e.target.checked ? emptyArmor() : undefined, weapon: undefined })} /> Ist Rüstung/Schild</label>
            </div>
          )}
          {d.weapon && <WeaponFields w={d.weapon} onChange={(weapon) => set({ weapon })} edition={edition} />}
          {d.weapon && (
            <label className="inv-check"><input type="checkbox" checked={d.proficient !== false} onChange={(e) => set({ proficient: e.target.checked ? undefined : false })} /> Geübt (Proficiency Bonus auf den Angriff)</label>
          )}
          {d.armor && <ArmorFields a={d.armor} onChange={(armor) => set({ armor })} />}
          {(d.weapon || d.armor) && (
            <label className="inv-field">Magischer Bonus ({d.weapon ? "Angriff und Schaden" : "AC"})
              <input type="number" min={0} max={5} inputMode="numeric" value={d.magicBonus ?? 0} onChange={(e) => set({ magicBonus: clamp(e.target.value, 0, 5) || undefined })} />
            </label>
          )}
          <div className="inv-grid">
            <label className="inv-field">Preis<input value={d.cost ?? ""} maxLength={30} placeholder="z. B. 50 GP" onChange={(e) => set({ cost: e.target.value })} /></label>
            <label className="inv-field">Gewicht (lb.)<input type="number" min={0} max={2000} step={0.5} inputMode="decimal" value={d.weight ?? ""}
              onChange={(e) => set({ weight: e.target.value === "" ? undefined : Math.max(0, Math.min(2000, Number(e.target.value) || 0)) })} /></label>
            <label className="inv-field">Anzahl<input type="number" min={1} max={999} inputMode="numeric" value={d.qty} onChange={(e) => set({ qty: Math.max(1, clamp(e.target.value, 1, 999)) })} /></label>
            <label className="inv-field">Seltenheit<input value={d.rarity ?? ""} maxLength={30} placeholder="z. B. rare" onChange={(e) => set({ rarity: e.target.value || undefined })} /></label>
          </div>
          <label className="inv-check"><input type="checkbox" checked={!!d.attunement} onChange={(e) => set({ attunement: e.target.checked || undefined, attuned: e.target.checked ? d.attuned : undefined })} /> Benötigt Einstimmung (Attunement)</label>
        </>}

        <fieldset className="inv-fx">
          <legend>Effekte ({effects.length}/{MAX_EFFECTS})</legend>
          <small className="muted">Wirken nur, solange der Gegenstand angelegt{d.attunement ? " und eingestimmt" : ""} ist.</small>
          {effects.map((e, i) => (
            <EffectRow key={i} effect={e} weapon={!!d.weapon} onChange={(next) => setEffects(effects.map((x, j) => (j === i ? next : x)))}
              onRemove={() => setEffects(effects.filter((_, j) => j !== i))} />
          ))}
          {effects.length < MAX_EFFECTS && (
            <select value="" aria-label="Effekt hinzufügen" onChange={(e) => {
              const k = e.target.value as ItemEffect["kind"];
              if (k) setEffects([...effects, defaultEffect(k)]);
            }}>
              <option value="">+ Effekt hinzufügen</option>
              {EFFECT_KINDS.filter((k) => d.weapon || !["attack", "damage", "extraDamage", "critDamage"].includes(k.id)).map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </select>
          )}
        </fieldset>
        <label className="inv-field">Notizen<textarea rows={3} maxLength={500} value={d.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} /></label>
        {error && <p className="inv-error" role="alert">{error}</p>}
        <div className="inv-pick-actions">
          <button onClick={onClose}>Abbrechen</button>
          <button className="primary" onClick={save}>Speichern</button>
        </div>
      </div>
    </div>
  );
}

const clamp = (v: string, min: number, max: number) => Math.max(min, Math.min(max, Math.round(Number(v) || 0)));

function defaultEffect(kind: ItemEffect["kind"]): ItemEffect {
  switch (kind) {
    case "ability": return { kind, ability: "str", mode: "bonus", value: 2 };
    case "extraDamage": return { kind, dice: "1d6", type: "Fire" };
    case "critDamage": return { kind, dice: "1d8", type: "Cold" };
    case "ac": case "save": case "check": case "attack": case "damage": return { kind, value: 1 };
  }
}

function WeaponFields({ w, onChange, edition }: { w: ItemWeapon; onChange: (w: ItemWeapon) => void; edition: Ruleset }) {
  const set = (c: Partial<ItemWeapon>) => onChange({ ...w, ...c });
  const toggle = (p: string) => set({ properties: w.properties.includes(p) ? w.properties.filter((x) => x !== p) : [...w.properties, p].sort() });
  return (
    <div className="inv-sub-form">
      <div className="inv-grid">
        <label className="inv-field">Schaden<input value={w.dmg} maxLength={20} placeholder="1d8" onChange={(e) => set({ dmg: e.target.value.replace(/\s/g, "") })} /></label>
        <label className="inv-field">Schadensart<select value={w.type} onChange={(e) => set({ type: e.target.value })}>
          {DAMAGE_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="inv-field">Kategorie<select value={w.kind} onChange={(e) => set({ kind: e.target.value as ItemWeapon["kind"] })}>
          <option value="simple">Simple</option><option value="martial">Martial</option></select></label>
        <label className="inv-field">Angriff<select value={w.ranged ? "ranged" : "melee"} onChange={(e) => set({ ranged: e.target.value === "ranged" })}>
          <option value="melee">Nahkampf</option><option value="ranged">Fernkampf</option></select></label>
      </div>
      <div className="inv-props" aria-label="Eigenschaften">
        {WEAPON_PROPS.map((p) => <label key={p} className="inv-check"><input type="checkbox" checked={w.properties.includes(p)} onChange={() => toggle(p)} /> {p}</label>)}
      </div>
      <div className="inv-grid">
        {w.properties.includes("Versatile") && <label className="inv-field">Versatile<input value={w.versatile ?? ""} maxLength={20} placeholder="1d10" onChange={(e) => set({ versatile: e.target.value.replace(/\s/g, "") })} /></label>}
        {(w.ranged || w.properties.includes("Thrown")) && <label className="inv-field">Reichweite<input value={w.range ?? ""} maxLength={20} placeholder="80/320" onChange={(e) => set({ range: e.target.value })} /></label>}
        {edition === "5e-2024" && <label className="inv-field">Mastery<input value={w.mastery ?? ""} maxLength={20} placeholder="z. B. Sap" onChange={(e) => set({ mastery: e.target.value || undefined })} /></label>}
      </div>
    </div>
  );
}

function ArmorFields({ a, onChange }: { a: ItemArmor; onChange: (a: ItemArmor) => void }) {
  const set = (c: Partial<ItemArmor>) => onChange({ ...a, ...c });
  return (
    <div className="inv-sub-form">
      <div className="inv-grid">
        <label className="inv-field">Typ<select value={a.type} onChange={(e) => {
          const type = e.target.value as ItemArmor["type"];
          set({ type, ac: type === "shield" ? 2 : a.ac, dexMax: type === "medium" ? 2 : type === "heavy" ? 0 : undefined });
        }}>{ARMOR_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
        <label className="inv-field">{a.type === "shield" ? "AC-Bonus" : "Basis-AC"}<input type="number" min={0} max={30} inputMode="numeric" value={a.ac} onChange={(e) => set({ ac: clamp(e.target.value, 0, 30) })} /></label>
        {a.type === "medium" && <label className="inv-field">Max. DEX-Bonus<input type="number" min={0} max={10} inputMode="numeric" value={a.dexMax ?? 2} onChange={(e) => set({ dexMax: clamp(e.target.value, 0, 10) })} /></label>}
        {a.type !== "shield" && <label className="inv-field">Strength nötig<input type="number" min={0} max={30} inputMode="numeric" value={a.strength ?? ""} onChange={(e) => set({ strength: clamp(e.target.value, 0, 30) || undefined })} /></label>}
      </div>
      {a.type !== "shield" && <label className="inv-check"><input type="checkbox" checked={!!a.stealthDisadvantage} onChange={(e) => set({ stealthDisadvantage: e.target.checked || undefined })} /> Disadvantage auf Stealth</label>}
    </div>
  );
}

function EffectRow({ effect: e, weapon, onChange, onRemove }: { effect: ItemEffect; weapon: boolean; onChange: (e: ItemEffect) => void; onRemove: () => void }) {
  const num = (value: number, change: (n: number) => void, label: string, min = -10, max = 30) => (
    <label className="inv-field sm">{label}<input type="number" min={min} max={max} inputMode="numeric" value={value} onChange={(ev) => change(clamp(ev.target.value, min, max))} /></label>
  );
  const typeSelect = (type: string, change: (t: string) => void) => (
    <label className="inv-field sm">Art<select value={type} onChange={(ev) => change(ev.target.value)}>
      {weapon && <option value="">Waffenschaden</option>}
      {DAMAGE_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
  );
  const dice = (value: string, change: (d: string) => void) => (
    <label className="inv-field sm">Würfel<input value={value} maxLength={12} placeholder="1d6" onChange={(ev) => change(ev.target.value.replace(/\s/g, ""))} /></label>
  );
  let fields: ReactNode;
  switch (e.kind) {
    case "ability":
      fields = <>
        <label className="inv-field sm">Attribut<select value={e.ability} onChange={(ev) => onChange({ ...e, ability: ev.target.value as Ability })}>
          {ABILITIES.map((a) => <option key={a} value={a}>{ABILITY_SHORT[a]}</option>)}</select></label>
        <label className="inv-field sm">Art<select value={e.mode} onChange={(ev) => onChange({ ...e, mode: ev.target.value as "bonus" | "set" })}>
          <option value="bonus">Bonus</option><option value="set">Wert setzen</option></select></label>
        {num(e.value, (value) => onChange({ ...e, value }), e.mode === "set" ? "Wert" : "Bonus", e.mode === "set" ? 1 : -10, 30)}
      </>;
      break;
    case "ac": fields = <>{num(e.value, (value) => onChange({ ...e, value }), "Bonus")}
      <label className="inv-check"><input type="checkbox" checked={!!e.unarmored} onChange={(ev) => onChange({ ...e, unarmored: ev.target.checked || undefined })} /> nur ohne Rüstung/Schild</label></>; break;
    case "save": fields = <>{num(e.value, (value) => onChange({ ...e, value }), "Bonus")}
      <label className="inv-field sm">Für<select value={e.ability ?? ""} onChange={(ev) => onChange({ ...e, ability: (ev.target.value || undefined) as Ability | undefined })}>
        <option value="">alle</option>{ABILITIES.map((a) => <option key={a} value={a}>{ABILITY_SHORT[a]}</option>)}</select></label></>; break;
    case "check": case "attack": case "damage": fields = num(e.value, (value) => onChange({ ...e, value }), "Bonus"); break;
    case "extraDamage": fields = <>{dice(e.dice, (d) => onChange({ ...e, dice: d }))}{typeSelect(e.type, (t) => onChange({ ...e, type: t }))}
      <label className="inv-field sm">Nur wenn (optional)<input value={e.when ?? ""} maxLength={40} placeholder="z. B. gegen Undead" onChange={(ev) => onChange({ ...e, when: ev.target.value || undefined })} /></label></>; break;
    case "critDamage": fields = <>{dice(e.dice, (d) => onChange({ ...e, dice: d }))}{typeSelect(e.type, (t) => onChange({ ...e, type: t }))}</>; break;
  }
  return (
    <div className="inv-fx-row">
      <div className="inv-fx-head"><strong>{EFFECT_KINDS.find((k) => k.id === e.kind)?.label}</strong>
        <button type="button" className="sh-x" aria-label="Effekt entfernen" onClick={onRemove}>×</button></div>
      <div className="inv-grid">{fields}</div>
    </div>
  );
}
