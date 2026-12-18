import { useConfirm } from "../components/useConfirm";
import ItemRequest from "../components/ItemRequest";
import { getLocale, tr } from "../i18n/locale";
import { itemHistory } from "../i18n/history";
import { term } from "../i18n/terms";
import { itemText } from "../i18n/reference";
import { equipmentLabel } from "../i18n/itemLabels";
import { statLine } from "../lib/itemStats";
// Inventory tab of the character sheet: structured items (SRD presets and custom items) with
// equip / attunement, the SRD picker, the custom item editor with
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

function variantLabel(label: string, edition: Ruleset) {
  // The Ioun Stone variants are not skills or fighting styles with the same names.
  switch (label) {
    case "Agility": return tr("Agilität", label);
    case "Fortitude": return tr("Standhaftigkeit", label);
    case "Insight": return tr("Erkenntnis", label);
    case "Intellect": return tr("Verstand", label);
    case "Leadership": return tr("Führungskraft", label);
    case "Protection": return tr("Schutz", label);
    default: return term(label, edition);
  }
}

/** Translate generated names only. A renamed or custom item keeps the player's text. */
export function inventoryName(item: Pick<InventoryItem, "name" | "srd" | "base" | "variant" | "magicBonus">, edition: Ruleset, catalog?: ItemCatalog): string {
  if (!item.srd || getLocale() === "en") return item.name;
  const entry = catalog?.items.find(e => e.id === item.srd);
  if (!entry) return item.name;
  const name = entry.name.replace(/,? \+1, \+2, or \+3$/i, "");
  const base = catalog?.items.find(e => e.id === item.base);
  const variant = magicRule(edition, entry.id)?.variants?.find(v => v.key === item.variant);
  const variantName = variant && !variant.key.startsWith("+") ? variant.label : "";
  const format = (title: string, option: string, weapon?: string) =>
    [title, option && "(" + option + ")", item.magicBonus && "+" + item.magicBonus, weapon && "(" + weapon + ")"].filter(Boolean).join(" ");
  if (item.name !== format(name, variantName, base?.name)) {
    const overrides: Record<string, string[]> = {
      quarterstaff: ["Quarterstaff (Druidic Focus)", "Quarterstaff (Arcane Focus)"],
      arrows: ["Arrows (20)"], "druidic-focus": ["Druidic Focus (Sprig of Mistletoe)"],
      "arcane-focus": ["Arcane Focus (Crystal)", "Arcane Focus (Orb)"],
      book: ["Book (Occult Lore)", "Book (Prayers)", "Book (History)"], shield: ["Shield (wooden)"],
    };
    return overrides[item.srd]?.includes(item.name) ? term(item.name, edition) : item.name;
  }
  return format(itemText(entry, edition).name.replace(/,? \+1, \+2 (?:oder|und) \+3$/i, ""),
    variantLabel(variantName, edition), base && itemText(base, edition).name);
}

export function effectCondition(when: string) {
  switch (when) {
    case "entflammt": return tr("entflammt", "while ablaze");
    case "gegen Fiends und Undead": return tr("gegen Unholde und Untote", "against Fiends and Undead");
    case "gegen Dragons": return tr("gegen Drachen", "against Dragons");
    case "gegen Giants": return tr("gegen Riesen", "against Giants");
    case "gegen Undead": return tr("gegen Untote", "against Undead");
    case "geworfen": return tr("geworfen", "thrown");
    case "Fernkampf (geworfen)": return tr("Fernkampf (geworfen)", "ranged (thrown)");
    default: return when;
  }
}

export function effectText(e: ItemEffect, generated = false): string {
  switch (e.kind) {
    case "ability": return e.mode === "set" ? `${term(ABILITY_SHORT[e.ability])} ${tr("wird", "set to")} ${e.value}`
      : `${term(ABILITY_SHORT[e.ability])} ${fmtMod(e.value)}${e.max ? ` (max. ${e.max})` : ""}`;
    case "ac": return `${tr("RK", "AC")} ${fmtMod(e.value)}${e.unarmored ? tr(" (ohne Rüstung und Schild)", " (without armor or shield)") : ""}`;
    case "save": return `${tr("Rettungswürfe", "Saving throws")} ${e.ability ? term(ABILITY_SHORT[e.ability]) + " " : ""}${fmtMod(e.value)}`;
    case "check": return `${tr("Attributswürfe", "Ability checks")} ${fmtMod(e.value)}`;
    case "attack": return `${tr("Angriff", "Attack")} ${fmtMod(e.value)}`;
    case "damage": return `${tr("Schaden", "Damage")} ${fmtMod(e.value)}`;
    case "extraDamage": return `+${e.dice} ${term(e.type) || tr("Waffenschaden", "weapon damage")}${e.when ? ` (${generated ? effectCondition(e.when) : e.when})` : ""}`;
    case "critDamage": return `${tr("Kritisch", "Critical hit")}: +${e.dice} ${term(e.type) || tr("Waffenschaden", "weapon damage")}`;
  }
}

interface Props {
  useControls?: (item: InventoryItem) => ReactNode;
  edition: Ruleset;
  items: InventoryItem[];
  /** Free-text lines (legacy and builder starting equipment), without coin entries. */
  legacy: string[];
  catalog?: ItemCatalog;
  /** Ask the sheet to load the catalog (picker opened, legacy lines to convert). */
  needCatalog: () => void;
  canEdit: boolean;
  /** Icon of a free-text line (weapon/armor recognised by the sheet). */
  legacyName?: (line: string) => string;
  legacyIcon?: (line: string) => string;
  /** AC summary line from the sheet. */
  acLine?: ReactNode;
  onItems: (next: InventoryItem[], summary?: string) => void;
  onLegacy: (next: string[]) => void;
  /** Writes items and legacy lines in one update (conversion). */
  onBoth: (items: InventoryItem[], legacy: string[], summary?: string) => void;
}

export default function Inventory({ useControls, edition, items, legacy, catalog, needCatalog, canEdit, legacyName, legacyIcon, acLine, onItems, onLegacy, onBoth }: Props) {
  const ask = useConfirm([edition, items, canEdit]);
  const [picker, setPicker] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | "new">();
  const [open, setOpen] = useState<string>();
  const [newLine, setNewLine] = useState("");
  const [error, setError] = useState<"" | "attunement" | "capacity">("");
  const attuned = items.filter((i) => i.attuned).length;
  const full = items.length >= MAX_ITEMS;
  const byId = useMemo(() => new Map(catalog?.items.map((i) => [i.id, i])), [catalog]);

  const update = (id: string, change: Partial<InventoryItem>, summary?: string) =>
    onItems(items.map((i) => (i.id === id ? clean({ ...i, ...change }) : i)), summary);

  const toggleEquip = (item: InventoryItem) => {
    setError("");
    if (item.equipped) { update(item.id, { equipped: undefined, attuned: undefined }, itemHistory("unequip", [item])); return; }
    // One body armor and one shield at a time.
    const slot = item.armor ? (item.armor.type === "shield" ? "shield" : "body") : undefined;
    const next = items.map((i) => {
      if (i.id === item.id) return clean({ ...i, equipped: true });
      if (slot && i.equipped && i.armor && (i.armor.type === "shield" ? "shield" : "body") === slot) return clean({ ...i, equipped: undefined });
      return i;
    });
    onItems(next, itemHistory("equip", [item]));
  };
  const toggleAttune = (item: InventoryItem) => {
    setError("");
    if (!item.attuned && attuned >= MAX_ATTUNED) { setError("attunement"); return; }
    update(item.id, { attuned: item.attuned ? undefined : true, ...(!item.attuned && { equipped: true }) },
      itemHistory(item.attuned ? "unattune" : "attune", [item]));
  };
  const remove = async (item: InventoryItem, name: string) => {
    if (!await ask(tr("Entfernen", "Remove"), tr(`„${name}“ aus dem Inventar entfernen?`, `Remove “${name}” from your inventory?`), true)) return;
    onItems(items.filter((i) => i.id !== item.id), itemHistory("remove", [item]));
  };
  const add = (list: InventoryItem[], summary: string) => {
    if (items.length + list.length > MAX_ITEMS) { setError("capacity"); return false; }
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
    if (items.length + made.length > MAX_ITEMS) { setError("capacity"); return; }
    // Starting equipment: equip the best body armor and one shield only.
    let body = false, shield = false;
    for (const it of [...made].sort((a, b) => (b.armor?.ac ?? 0) - (a.armor?.ac ?? 0))) {
      if (!it.armor) continue;
      const isShield = it.armor.type === "shield";
      if ((isShield && shield) || (!isShield && body) || items.some((i) => i.equipped && i.armor && (i.armor.type === "shield") === isShield)) delete it.equipped;
      if (isShield) shield = true; else body = true;
    }
    onBoth([...items, ...made], rest, itemHistory("convert", made));
  };
  const convertible = catalog ? legacy.map((line, i) => (matchLegacy(line) ? i : -1)).filter((i) => i >= 0) : [];

  return (
    <div className="sh-panel inv">
      <div className="inv-head">
        <h4 className="sh-sub">{tr("Ausrüstung", "Equipment")}</h4>
        {items.some((i) => i.attunement) && <span className={`inv-attune-count ${attuned >= MAX_ATTUNED ? "full" : ""}`}>{tr("Eingestimmt", "Attuned")} {attuned}/{MAX_ATTUNED}</span>}
      </div>
      {acLine}
      {canEdit && (
        <div className="inv-actions">
          <button className="primary" disabled={full} onClick={() => { needCatalog(); setPicker(true); }}>{tr("+ Aus Regelwerk", "+ From the rules")}</button>
          <button disabled={full} onClick={() => setEditing("new")}>{tr("+ Eigener Gegenstand", "+ Custom item")}</button>
        </div>
      )}
      {error && <p className="inv-error" role="alert">{error === "capacity"
        ? tr(`Höchstens ${MAX_ITEMS} Gegenstände.`, `Maximum of ${MAX_ITEMS} items.`)
        : tr(`Höchstens ${MAX_ATTUNED} eingestimmte Gegenstände – löse zuerst eine Einstimmung.`, `You can attune to at most ${MAX_ATTUNED} items. End an attunement first.`)}</p>}
      {items.length === 0 && legacy.length === 0 && <p className="muted">{tr("Keine Gegenstände.", "No items.")}</p>}
      <ul className="inv-list">
        {items.map((item) => {
          const fx = itemEffects(edition, item);
          const active = isActive(item);
          const entry = item.srd ? byId.get(item.srd) : undefined;
          const srd = entry && itemText(entry, edition);
          const name = inventoryName(item, edition, catalog);
          const expanded = open === item.id;
          return (
            <li key={item.id} className={`inv-item ${item.equipped ? "equipped" : ""}`}>
              <div className="inv-row">
                <span className="inv-ico" aria-hidden>{ICON[item.category]}</span>
                <button className="inv-name" aria-expanded={expanded} onClick={() => { setOpen(expanded ? undefined : item.id); if (item.srd) needCatalog(); }}>
                  <strong>{name}{item.qty > 1 && <span className="inv-qty"> ×{item.qty}</span>}
                    {!item.srd && <span className="sh-badge hb" title={tr("Eigener Gegenstand", "Custom item")}>{tr("Eigen", "Custom")}</span>}</strong>
                  <small>{statLine(item, edition, false) || (item.category === "tool" ? tr("Werkzeug", "Tool") : item.category === "gear" ? tr("Ausrüstung", "Equipment") : "")}</small>
                </button>
                {canEdit && canEquip(item) && (
                  <button className={`inv-toggle ${item.equipped ? "on" : ""}`} aria-pressed={!!item.equipped} onClick={() => toggleEquip(item)}
                    title={item.equipped ? tr("Ablegen", "Unequip") : tr("Anlegen", "Equip")}>{item.equipped ? tr("✓ Angelegt", "✓ Equipped") : tr("Anlegen", "Equip")}</button>
                )}
                {!canEdit && item.equipped && <span className="inv-toggle on">✓</span>}
              </div>
              {item.attunement && (
                <div className="inv-sub">
                  {canEdit ? <button className={`inv-toggle sm ${item.attuned ? "on" : ""}`} aria-pressed={!!item.attuned} onClick={() => toggleAttune(item)}>
                    {item.attuned ? tr("✦ Eingestimmt", "✦ Attuned") : tr("Einstimmen", "Attune")}</button> : item.attuned && <span className="inv-toggle sm on">{tr("✦ Eingestimmt", "✦ Attuned")}</span>}
                  {item.equipped && !item.attuned && <small className="muted">{tr("Ohne Einstimmung keine magische Wirkung.", "No magical effect until attuned.")}</small>}
                </div>
              )}
              {fx.length > 0 && (
                <div className={`inv-effects ${active ? "on" : ""}`}>
                  {fx.map((e, i) => <span key={i} className="chip" title={active ? tr("Aktiv", "Active") : item.attunement ? tr("Wirkt nur angelegt und eingestimmt", "Requires equipment and attunement") : tr("Wirkt nur angelegt", "Only active while equipped")}>{effectText(e, !item.effects?.includes(e))}</span>)}
                </div>
              )}
              {expanded && (
                <div className="inv-detail">
                  <p className="muted">{statLine(item, edition)}</p>
                  {canEdit && useControls?.(item)}
                  {item.notes && <p>{item.notes}</p>}
                  {srd?.text && <p className="inv-text">{srd.text}</p>}
                  {item.srd && <small className="muted">{catalog?.source ?? (edition === "5e-2014" ? "SRD 5.1" : "SRD 5.2.1")}, CC-BY-4.0.</small>}
                  {canEdit && (
                    <div className="inv-detail-actions">
                      <label className="inv-qty-edit">{tr("Anzahl", "Quantity")}
                        <input type="number" min={1} max={999} inputMode="numeric" value={item.qty}
                          onChange={(e) => update(item.id, { qty: Math.max(1, Math.min(999, Math.floor(Number(e.target.value) || 1))) })} />
                      </label>
                      <button onClick={() => setEditing(item)}>{item.srd ? tr("Effekte & Notizen", "Effects & notes") : tr("Bearbeiten", "Edit")}</button>
                      <button className="danger" onClick={() => remove(item, name)}>{tr("Entfernen", "Remove")}</button>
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
          <h4 className="sh-sub">{tr("Weitere Gegenstände (Freitext)", "Other items (free text)")}</h4>
          {canEdit && catalog && convertible.length > 0 && (
            <button className="inv-convert-all" onClick={() => convert(convertible)}>⇄ {tr(`${convertible.length} als SRD-Gegenstände übernehmen (anlegbar)`, `Convert ${convertible.length} to equippable SRD items`)}</button>
          )}
          {legacy.map((line, i) => {
            const label = legacyName?.(line) ?? line;
            return <div key={`${line}-${i}`} className="sh-item">
              <span className="sh-item-ico" aria-hidden>{legacyIcon?.(line) ?? "•"}</span>
              <span className="sh-item-name">{label}</span>
              {canEdit && convertible.includes(i) && <button className="sh-mini" title={tr("Als SRD-Gegenstand übernehmen", "Convert to an SRD item")} onClick={() => convert([i])}>⇄</button>}
              {canEdit && <button className="sh-x" aria-label={tr(`${label} entfernen`, `Remove ${label}`)} onClick={() => onLegacy(legacy.filter((_, x) => x !== i))}>×</button>}
            </div>;
          })}
        </>
      )}
      {canEdit && (
        <form className="sh-add" onSubmit={(e) => {
          e.preventDefault();
          const line = newLine.trim();
          if (line) onLegacy([...legacy, line]);
          setNewLine("");
        }}>
          <input value={newLine} placeholder={tr("Freitext-Gegenstand hinzufügen", "Add a free-text item")} onChange={(e) => setNewLine(e.target.value)} />
          <button type="submit" aria-label={tr("Freitext-Gegenstand hinzufügen", "Add a free-text item")}>+</button>
        </form>
      )}
      <small className="muted">{tr("Angelegte Rüstung und Schilde zählen zur Rüstungsklasse, angelegte Waffen erscheinen unter Aktionen. Effekte wirken nur angelegt (und eingestimmt, falls nötig).", "Equipped armor and shields count toward Armor Class. Equipped weapons appear under Actions. Effects apply only while equipped (and attuned, if required).")}</small>

      {picker && (
        <ItemPicker edition={edition} catalog={catalog} attunedFull={attuned >= MAX_ATTUNED}
          onClose={() => setPicker(false)}
          onAdd={(item) => { if (add([item], itemHistory(item.equipped ? "wear" : "add", [item]))) setPicker(false); }} />
      )}
      {editing && (
        <ItemEditor edition={edition} catalog={catalog} item={editing === "new" ? undefined : editing} onClose={() => setEditing(undefined)}
          onSave={(item) => {
            if (editing === "new") { if (add([item], itemHistory("custom", [item]))) setEditing(undefined); return; }
            onItems(items.map((i) => (i.id === item.id ? item : i)), itemHistory("edit", [item]));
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
  const locale = getLocale();
  const list = useMemo(() => {
    const q = query.trim().toLocaleLowerCase(locale);
    return (catalog?.items ?? []).filter(i => cat === "all" || i.category === cat)
      .map(entry => ({ entry, display: itemText(entry, edition) }))
      .filter(({ entry, display }) => !q || [entry.name, entry.magic?.type, display.name, display.magic?.type]
        .some(value => value?.toLocaleLowerCase(locale).includes(q)));
  }, [catalog, query, cat, edition, locale]);

  return (
    <div className="sh-sheet-backdrop" onClick={onClose}>
      <div className="sh-sheet tall inv-picker" role="dialog" aria-modal="true" aria-labelledby="inv-picker-title" onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
        <div className="sh-sheet-head">
          <h3 id="inv-picker-title">{pick ? itemText(pick, edition).name : tr("Aus Regelwerk hinzufügen", "Add from the rules")}</h3>
          <button className="sh-x" aria-label={tr("Schließen", "Close")} onClick={onClose}>×</button>
        </div>
        {pick ? <PickDetail edition={edition} entry={pick} catalog={catalog!} attunedFull={attunedFull} onBack={() => setPick(undefined)} onAdd={onAdd} /> : <>
          <input type="search" value={query} placeholder={tr("Suche (z. B. Langschwert, Kettenpanzer, Ring)", "Search (e.g. Longsword, Chain Mail, Ring)")} aria-label={tr("Gegenstände suchen", "Search items")}
            onChange={(e) => { setQuery(e.target.value); setLimit(60); }} autoFocus />
          <div className="inv-cats" role="tablist" aria-label={tr("Kategorie", "Category")}>
            {[{ id: "all" as const, label: tr("Alle", "All") }, ...ITEM_CATEGORIES].map((c) => (
              <button key={c.id} role="tab" aria-selected={cat === c.id} className={`inv-cat ${cat === c.id ? "on" : ""}`}
                onClick={() => { setCat(c.id); setLimit(60); }}>{c.label}</button>
            ))}
          </div>
          <ItemRequest edition={edition} query={query} />
          {!catalog ? <p className="muted" role="status">{tr("Lädt SRD-Gegenstände…", "Loading SRD items…")}</p> : (
            <>
              <small className="muted">{list.length} {list.length === 1 ? tr("Gegenstand", "item") : tr("Gegenstände", "items")} · {catalog.source}</small>
              <ul className="inv-results">
                {list.slice(0, limit).map(({ entry: i, display }) => (
                  <li key={i.id}>
                    <button className="inv-result" onClick={() => setPick(i)}>
                      <span className="inv-ico" aria-hidden>{ICON[i.category]}</span>
                      <span className="inv-result-main"><strong>{display.name}</strong><small>{statLine(i, edition) || display.magic?.type}</small></span>
                      <span aria-hidden className="inv-chev">›</span>
                    </button>
                  </li>
                ))}
              </ul>
              {list.length > limit && <button onClick={() => setLimit((l) => l + 60)}>{tr("Mehr anzeigen", "Show more")} ({list.length - limit})</button>}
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
  const display = itemText(entry, edition);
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
      <button className="inv-back" onClick={onBack}>{tr("‹ Zurück zur Liste", "‹ Back to list")}</button>
      <p className="muted">{[display.magic?.type, statLine(entry, edition)].filter(Boolean).join(" · ")}</p>
      {bases.length > 1 && (
        <label className="inv-field">{bases[0].weapon ? tr("Grundwaffe", "Base weapon") : tr("Grundrüstung", "Base armor")}
          <select value={baseId} onChange={(e) => setBaseId(e.target.value)}>
            <option value="">{tr("– wählen –", "– choose –")}</option>
            {bases.map((b) => <option key={b.id} value={b.id}>{itemText(b, edition).name} · {statLine(b, edition, false)}</option>)}
          </select>
        </label>
      )}
      {rule?.variants && (
        <label className="inv-field">{tr("Variante", "Variant")}
          <select value={variant} onChange={(e) => setVariant(e.target.value)}>
            {rule.variants.map((v) => <option key={v.key} value={v.key}>{variantLabel(v.label, edition)}{v.rarity ? ` (${equipmentLabel(v.rarity)})` : ""}</option>)}
          </select>
        </label>
      )}
      {(entry.category === "gear" || entry.category === "weapon" || entry.category === "tool") && (
        <label className="inv-field">{tr("Anzahl", "Quantity")}
          <input type="number" min={1} max={999} inputMode="numeric" value={qty} onChange={(e) => setQty(Math.max(1, Math.min(999, Math.floor(Number(e.target.value) || 1))))} />
        </label>
      )}
      {fx.length > 0 && <div className="inv-effects on">{fx.map((e, i) => <span key={i} className="chip">{effectText(e, true)}</span>)}</div>}
      {display.text && <p className="inv-text">{display.text}</p>}
      <div className="inv-pick-actions">
        <button disabled={!draft} onClick={() => draft && onAdd(draft)}>{tr("Hinzufügen", "Add")}</button>
        {equipable && <button className="primary" disabled={!draft} onClick={() => draft && onAdd({ ...draft, equipped: true,
          ...(draft.attunement && !attunedFull && { attuned: true }) })}>{draft?.attunement ? (attunedFull ? tr("Hinzufügen & anlegen", "Add & equip") : tr("Anlegen & einstimmen", "Equip & attune")) : tr("Hinzufügen & anlegen", "Add & equip")}</button>}
      </div>
      {draft?.attunement && attunedFull && <small className="muted">{tr(`Bereits ${MAX_ATTUNED} Gegenstände eingestimmt – Einstimmung später im Inventar.`, `Already attuned to ${MAX_ATTUNED} items. Attune later in your inventory.`)}</small>}
      <small className="muted">{catalog.source}, CC-BY-4.0.</small>
    </div>
  );
}

// ---- Custom item / effects editor -------------------------------------------------------------------

const emptyWeapon = (): ItemWeapon => ({ kind: "simple", ranged: false, dmg: "1d6", type: "Slashing", properties: [] });
const emptyArmor = (): ItemArmor => ({ type: "light", ac: 11 });

function ItemEditor({ edition, catalog, item, onClose, onSave }: {
  catalog?: ItemCatalog;
  edition: Ruleset; item?: InventoryItem; onClose: () => void; onSave: (item: InventoryItem) => void;
}) {
  const srd = !!item?.srd;
  const [d, setD] = useState<InventoryItem>(() => item ? JSON.parse(JSON.stringify(item))
    : { id: newItemId(), name: "", qty: 1, category: "weapon", weapon: emptyWeapon() });
  const [error, setError] = useState<"" | "name" | "damage" | "extra">("");
  const set = (change: Partial<InventoryItem>) => setD((x) => ({ ...x, ...change }));
  const kind: "weapon" | "armor" | "gear" | "tool" | "magic" = d.category;
  const setKind = (k: ItemCategory) => set({ category: k, weapon: k === "weapon" ? d.weapon ?? emptyWeapon() : k === "magic" ? d.weapon : undefined,
    armor: k === "armor" ? d.armor ?? emptyArmor() : k === "magic" ? d.armor : undefined });
  const effects = d.effects ?? [];
  const setEffects = (list: ItemEffect[]) => set({ effects: list.length ? list : undefined });

  const save = () => {
    const name = d.name.trim();
    if (!name) { setError("name"); return; }
    if (d.weapon && !srd && (!validDice(d.weapon.dmg) || (d.weapon.versatile && !validDice(d.weapon.versatile)))) { setError("damage"); return; }
    if (effects.some((e) => (e.kind === "extraDamage" || e.kind === "critDamage") && !validDice(e.dice))) { setError("extra"); return; }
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
          <h3 id="inv-editor-title">{srd ? inventoryName(d, edition, catalog) : item ? tr("Gegenstand bearbeiten", "Edit item") : tr("Eigener Gegenstand", "Custom item")}</h3>
          <button className="sh-x" aria-label={tr("Schließen", "Close")} onClick={onClose}>×</button>
        </div>
        {!srd && <>
          <label className="inv-field">{tr("Name", "Name")}<input value={d.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} placeholder={tr("z. B. Drachenzahn-Klinge", "e.g. Dragonfang Blade")} /></label>
          <div className="inv-cats" role="radiogroup" aria-label={tr("Art", "Type")}>
            {ITEM_CATEGORIES.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={kind === c.id} className={`inv-cat ${kind === c.id ? "on" : ""}`} onClick={() => setKind(c.id)}>{c.label}</button>
            ))}
          </div>
          {kind === "magic" && (
            <div className="inv-grid">
              <label className="inv-check"><input type="checkbox" checked={!!d.weapon} onChange={(e) => set({ weapon: e.target.checked ? emptyWeapon() : undefined, armor: undefined })} />{tr(" Ist eine Waffe", " Is a weapon")}</label>
              <label className="inv-check"><input type="checkbox" checked={!!d.armor} onChange={(e) => set({ armor: e.target.checked ? emptyArmor() : undefined, weapon: undefined })} />{tr(" Ist Rüstung/Schild", " Is armor or a shield")}</label>
            </div>
          )}
          {d.weapon && <WeaponFields w={d.weapon} onChange={(weapon) => set({ weapon })} edition={edition} />}
          {d.weapon && (
            <label className="inv-check"><input type="checkbox" checked={d.proficient !== false} onChange={(e) => set({ proficient: e.target.checked ? undefined : false })} />{tr(" Geübt (Übungsbonus auf den Angriff)", " Proficient (add Proficiency Bonus to the attack)")}</label>
          )}
          {d.armor && <ArmorFields a={d.armor} onChange={(armor) => set({ armor })} />}
          {(d.weapon || d.armor) && (
            <label className="inv-field">{d.weapon ? tr("Magischer Bonus (Angriff und Schaden)", "Magic bonus (attack and damage)") : tr("Magischer Bonus (RK)", "Magic bonus (AC)")}
              <input type="number" min={0} max={5} inputMode="numeric" value={d.magicBonus ?? 0} onChange={(e) => set({ magicBonus: clamp(e.target.value, 0, 5) || undefined })} />
            </label>
          )}
          <div className="inv-grid">
            <label className="inv-field">{tr("Preis", "Cost")}<input value={d.cost ?? ""} maxLength={30} placeholder={tr("z. B. 50 GM", "e.g. 50 GP")} onChange={(e) => set({ cost: e.target.value })} /></label>
            <label className="inv-field">{tr("Gewicht (Pfund)", "Weight (lb.)")}<input type="number" min={0} max={2000} step={0.5} inputMode="decimal" value={d.weight ?? ""}
              onChange={(e) => set({ weight: e.target.value === "" ? undefined : Math.max(0, Math.min(2000, Number(e.target.value) || 0)) })} /></label>
            <label className="inv-field">{tr("Anzahl", "Quantity")}<input type="number" min={1} max={999} inputMode="numeric" value={d.qty} onChange={(e) => set({ qty: Math.max(1, clamp(e.target.value, 1, 999)) })} /></label>
            <label className="inv-field">{tr("Seltenheit", "Rarity")}<input value={d.rarity ?? ""} maxLength={30} placeholder={tr("z. B. selten", "e.g. rare")} onChange={(e) => set({ rarity: e.target.value || undefined })} /></label>
          </div>
          <label className="inv-check"><input type="checkbox" checked={!!d.attunement} onChange={(e) => set({ attunement: e.target.checked || undefined, attuned: e.target.checked ? d.attuned : undefined })} />{tr(" Benötigt Einstimmung", " Requires attunement")}</label>
        </>}

        <fieldset className="inv-fx">
          <legend>{tr("Effekte", "Effects")} ({effects.length}/{MAX_EFFECTS})</legend>
          <small className="muted">{d.attunement ? tr("Wirken nur, solange der Gegenstand angelegt und eingestimmt ist.", "Active only while equipped and attuned.") : tr("Wirken nur, solange der Gegenstand angelegt ist.", "Active only while equipped.")}</small>
          {effects.map((e, i) => (
            <EffectRow key={i} effect={e} weapon={!!d.weapon} onChange={(next) => setEffects(effects.map((x, j) => (j === i ? next : x)))}
              onRemove={() => setEffects(effects.filter((_, j) => j !== i))} />
          ))}
          {effects.length < MAX_EFFECTS && (
            <select value="" aria-label={tr("Effekt hinzufügen", "Add effect")} onChange={(e) => {
              const k = e.target.value as ItemEffect["kind"];
              if (k) setEffects([...effects, defaultEffect(k)]);
            }}>
              <option value="">{tr("+ Effekt hinzufügen", "+ Add effect")}</option>
              {EFFECT_KINDS.filter((k) => d.weapon || !["attack", "damage", "extraDamage", "critDamage"].includes(k.id)).map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </select>
          )}
        </fieldset>
        <label className="inv-field">{tr("Notizen", "Notes")}<textarea rows={3} maxLength={500} value={d.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} /></label>
        {error && <p className="inv-error" role="alert">{error === "name" ? tr("Bitte einen Namen eingeben.", "Enter a name.")
          : error === "damage" ? tr("Schadenswürfel wie 1d8 oder 2d6 angeben.", "Enter damage dice such as 1d8 or 2d6.")
          : tr("Zusatzschaden wie 1d6 oder 2d8 angeben.", "Enter extra damage such as 1d6 or 2d8.")}</p>}
        <div className="inv-pick-actions">
          <button onClick={onClose}>{tr("Abbrechen", "Cancel")}</button>
          <button className="primary" onClick={save}>{tr("Speichern", "Save")}</button>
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
        <label className="inv-field">{tr("Schaden", "Damage")}<input value={w.dmg} maxLength={20} placeholder={tr("1d8", "1d8")} onChange={(e) => set({ dmg: e.target.value.replace(/\s/g, "") })} /></label>
        <label className="inv-field">{tr("Schadensart", "Damage type")}<select value={w.type} onChange={(e) => set({ type: e.target.value })}>
          {DAMAGE_TYPES.map((t) => <option key={t} value={t}>{term(t)}</option>)}</select></label>
        <label className="inv-field">{tr("Kategorie", "Category")}<select value={w.kind} onChange={(e) => set({ kind: e.target.value as ItemWeapon["kind"] })}>
          <option value="simple">{tr("Einfach", "Simple")}</option><option value="martial">{tr("Kriegswaffe", "Martial")}</option></select></label>
        <label className="inv-field">{tr("Angriff", "Attack")}<select value={w.ranged ? "ranged" : "melee"} onChange={(e) => set({ ranged: e.target.value === "ranged" })}>
          <option value="melee">{tr("Nahkampf", "Melee")}</option><option value="ranged">{tr("Fernkampf", "Ranged")}</option></select></label>
      </div>
      <div className="inv-props" aria-label={tr("Eigenschaften", "Properties")}>
        {WEAPON_PROPS.map((p) => <label key={p} className="inv-check"><input type="checkbox" checked={w.properties.includes(p)} onChange={() => toggle(p)} /> {equipmentLabel(p)}</label>)}
      </div>
      <div className="inv-grid">
        {w.properties.includes("Versatile") && <label className="inv-field">{tr("Vielseitig", "Versatile")}<input value={w.versatile ?? ""} maxLength={20} placeholder={tr("1d10", "1d10")} onChange={(e) => set({ versatile: e.target.value.replace(/\s/g, "") })} /></label>}
        {(w.ranged || w.properties.includes("Thrown")) && <label className="inv-field">{tr("Reichweite", "Range")}<input value={w.range ?? ""} maxLength={20} placeholder="80/320" onChange={(e) => set({ range: e.target.value })} /></label>}
        {edition === "5e-2024" && <label className="inv-field">{tr("Meisterschaft", "Mastery")}<input value={w.mastery ?? ""} maxLength={20} placeholder={tr("z. B. Auslaugen", "e.g. Sap")} onChange={(e) => set({ mastery: e.target.value || undefined })} /></label>}
      </div>
    </div>
  );
}

function ArmorFields({ a, onChange }: { a: ItemArmor; onChange: (a: ItemArmor) => void }) {
  const set = (c: Partial<ItemArmor>) => onChange({ ...a, ...c });
  return (
    <div className="inv-sub-form">
      <div className="inv-grid">
        <label className="inv-field">{tr("Typ", "Type")}<select value={a.type} onChange={(e) => {
          const type = e.target.value as ItemArmor["type"];
          set({ type, ac: type === "shield" ? 2 : a.ac, dexMax: type === "medium" ? 2 : type === "heavy" ? 0 : undefined });
        }}>{ARMOR_TYPES.map((t) => <option key={t.id} value={t.id}>{term(t.label)}</option>)}</select></label>
        <label className="inv-field">{a.type === "shield" ? tr("RK-Bonus", "AC bonus") : tr("Basis-RK", "Base AC")}<input type="number" min={0} max={30} inputMode="numeric" value={a.ac} onChange={(e) => set({ ac: clamp(e.target.value, 0, 30) })} /></label>
        {a.type === "medium" && <label className="inv-field">{tr("Max. GES-Bonus", "Max. DEX bonus")}<input type="number" min={0} max={10} inputMode="numeric" value={a.dexMax ?? 2} onChange={(e) => set({ dexMax: clamp(e.target.value, 0, 10) })} /></label>}
        {a.type !== "shield" && <label className="inv-field">{tr("Benötigte Stärke", "Strength required")}<input type="number" min={0} max={30} inputMode="numeric" value={a.strength ?? ""} onChange={(e) => set({ strength: clamp(e.target.value, 0, 30) || undefined })} /></label>}
      </div>
      {a.type !== "shield" && <label className="inv-check"><input type="checkbox" checked={!!a.stealthDisadvantage} onChange={(e) => set({ stealthDisadvantage: e.target.checked || undefined })} />{tr(" Nachteil auf Heimlichkeit", " Disadvantage on Stealth")}</label>}
    </div>
  );
}

function EffectRow({ effect: e, weapon, onChange, onRemove }: { effect: ItemEffect; weapon: boolean; onChange: (e: ItemEffect) => void; onRemove: () => void }) {
  const num = (value: number, change: (n: number) => void, label: string, min = -10, max = 30) => (
    <label className="inv-field sm">{label}<input type="number" min={min} max={max} inputMode="numeric" value={value} onChange={(ev) => change(clamp(ev.target.value, min, max))} /></label>
  );
  const typeSelect = (type: string, change: (t: string) => void) => (
    <label className="inv-field sm">{tr("Art", "Type")}<select value={type} onChange={(ev) => change(ev.target.value)}>
      {weapon && <option value="">{tr("Waffenschaden", "Weapon damage")}</option>}
      {DAMAGE_TYPES.map((t) => <option key={t} value={t}>{term(t)}</option>)}</select></label>
  );
  const dice = (value: string, change: (d: string) => void) => (
    <label className="inv-field sm">{tr("Würfel", "Dice")}<input value={value} maxLength={12} placeholder={tr("1d6", "1d6")} onChange={(ev) => change(ev.target.value.replace(/\s/g, ""))} /></label>
  );
  let fields: ReactNode;
  switch (e.kind) {
    case "ability":
      fields = <>
        <label className="inv-field sm">{tr("Attribut", "Ability")}<select value={e.ability} onChange={(ev) => onChange({ ...e, ability: ev.target.value as Ability })}>
          {ABILITIES.map((a) => <option key={a} value={a}>{term(ABILITY_SHORT[a])}</option>)}</select></label>
        <label className="inv-field sm">{tr("Art", "Type")}<select value={e.mode} onChange={(ev) => onChange({ ...e, mode: ev.target.value as "bonus" | "set" })}>
          <option value="bonus">{tr("Bonus", "Bonus")}</option><option value="set">{tr("Wert setzen", "Set score")}</option></select></label>
        {num(e.value, (value) => onChange({ ...e, value }), e.mode === "set" ? tr("Wert", "Value") : tr("Bonus", "Bonus"), e.mode === "set" ? 1 : -10, 30)}
      </>;
      break;
    case "ac": fields = <>{num(e.value, (value) => onChange({ ...e, value }), tr("Bonus", "Bonus"))}
      <label className="inv-check"><input type="checkbox" checked={!!e.unarmored} onChange={(ev) => onChange({ ...e, unarmored: ev.target.checked || undefined })} />{tr(" nur ohne Rüstung/Schild", " only without armor or shield")}</label></>; break;
    case "save": fields = <>{num(e.value, (value) => onChange({ ...e, value }), tr("Bonus", "Bonus"))}
      <label className="inv-field sm">{tr("Für", "For")}<select value={e.ability ?? ""} onChange={(ev) => onChange({ ...e, ability: (ev.target.value || undefined) as Ability | undefined })}>
        <option value="">{tr("alle", "all")}</option>{ABILITIES.map((a) => <option key={a} value={a}>{term(ABILITY_SHORT[a])}</option>)}</select></label></>; break;
    case "check": case "attack": case "damage": fields = num(e.value, (value) => onChange({ ...e, value }), tr("Bonus", "Bonus")); break;
    case "extraDamage": fields = <>{dice(e.dice, (d) => onChange({ ...e, dice: d }))}{typeSelect(e.type, (t) => onChange({ ...e, type: t }))}
      <label className="inv-field sm">{tr("Nur wenn (optional)", "Only when (optional)")}<input value={e.when ?? ""} maxLength={40} placeholder={tr("z. B. gegen Untote", "e.g. against Undead")} onChange={(ev) => onChange({ ...e, when: ev.target.value || undefined })} /></label></>; break;
    case "critDamage": fields = <>{dice(e.dice, (d) => onChange({ ...e, dice: d }))}{typeSelect(e.type, (t) => onChange({ ...e, type: t }))}</>; break;
  }
  return (
    <div className="inv-fx-row">
      <div className="inv-fx-head"><strong>{EFFECT_KINDS.find((k) => k.id === e.kind)?.label}</strong>
        <button type="button" className="sh-x" aria-label={tr("Effekt entfernen", "Remove effect")} onClick={onRemove}>×</button></div>
      <div className="inv-grid">{fields}</div>
    </div>
  );
}
