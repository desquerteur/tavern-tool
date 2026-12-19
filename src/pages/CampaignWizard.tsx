import { VISIBLE_AREAS, enabled, setAll, setArea, type Automation, type AutomationArea } from "../lib/automation";
import { formatLocale, tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { RULESETS, normalizeRuleset, useRules } from "../rules";
import { useEffect, useState, type ReactNode } from "react";

import { listPacks, loadEntries } from "../lib/contentPacks";
import {
  DEFAULT_SETTINGS, REST_VARIANTS, clampLevel, inviteUrl, readCampaign,
  type AbilityMethod, type CampaignSettings, type HpMethod, type RestVariant,
} from "../lib/campaigns";
import { bannerMotifs, BANNER_PALETTES, Banner } from "./CampaignBanner";

/**
 * Campaign setup wizard (create) and "Kampagnen-Einstellungen" (edit, DM only).
 * Phone: full-screen sheet with Zurück / Weiter at the bottom. Desktop: centered dialog.
 */
export interface WizardResult { name: string; description: string; settings: CampaignSettings }

interface Props {
  mode: "create" | "edit";
  uid?: string;                       // for imported content-pack options
  initial?: Partial<WizardResult>;
  inviteLink?: string;                // edit: known; create: set after onSubmit resolves
  onSubmit: (r: WizardResult) => Promise<string | void>; // create: resolves to the new campaign id
  onClose: () => void;
  onFinish?: (id: string | undefined, r: WizardResult) => void; // after the invite step
}

function Choice<T extends string>({ value, options, onChange, labels }: {
  value: T; options: readonly T[]; onChange: (v: T) => void; labels: Record<T, string>;
}) {
  return (
    <div className="wiz-choice" role="radiogroup">
      {options.map((o) => (
        <button type="button" key={o} role="radio" aria-checked={value === o} className={value === o ? "on" : ""} onClick={() => onChange(o)}>
          {labels[o]}
        </button>
      ))}
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="wiz-toggle">
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function AutomationControls({ value, onChange }: { value?: Automation; onChange: (value: Automation) => void }) {
  const labels: Record<AutomationArea, string> = {
    rolls: tr("Wurfvorteile und Wiederholungen", "Roll benefits and rerolls"),
    concentration: tr("Konzentrationswürfe bei Schaden", "Concentration saves on damage"),
    damage: tr("Schaden und Ziele", "Damage and targeting"),
    conditions: tr("Zustände", "Conditions"),
    reactions: tr("Reaktionen", "Reactions"),
    monsters: tr("Monsteraktionen", "Monster actions"),
    items: tr("Gegenstandseffekte", "Item effects"),
    resources: tr("Erholung bei Rasten", "Rest recovery"),
    slots: tr("Zauberplatzverbrauch", "Spell slot spending"),
    healing: tr("Selbstheilung durch Klassenmerkmale", "Class self-healing"),
    temporaryHp: tr("Temporäre TP gewähren", "Temporary HP grants"),
    movement: tr("Bewegung und Sicht", "Movement and visibility"),
  };
  const count = VISIBLE_AREAS.filter(key => enabled(value, key)).length;
  return (
    <Field label={tr("Automatisierung", "Automation")}>
      <small aria-live="polite">{count}/{VISIBLE_AREAS.length} {tr("Bereiche aktiv. Gilt für künftige Aktionen der ganzen Gruppe.", "areas on. Applies to future actions for the entire party.")}</small>
      <div className="wiz-choice">
        <button type="button" onClick={() => onChange(setAll(true))}>{tr("Alle an", "All on")}</button>
        <button type="button" onClick={() => onChange(setAll(false))}>{tr("Alle aus", "All off")}</button>
      </div>
      {VISIBLE_AREAS.map(key => <Toggle key={key} label={labels[key]} checked={enabled(value, key)}
        onChange={on => onChange(setArea(value, key, on))} />)}
    </Field>
  );
}

/** Multi-select chips; undefined = everything allowed. */
function MultiChips({ label, all, value, onChange, display }: { label: string; all: string[]; display: (name: string) => string; value?: string[]; onChange: (v?: string[]) => void }) {
  const sel = value ?? all;
  const toggle = (n: string) => {
    const next = sel.includes(n) ? sel.filter((x) => x !== n) : [...sel, n];
    onChange(next.length === all.length ? undefined : next);
  };
  return (
    <fieldset className="wiz-field">
      <legend>{label} <small className="muted">{value ? tr(`${sel.length} von ${all.length}`, `${sel.length} of ${all.length}`) : tr("alle erlaubt", "all allowed")}</small></legend>
      <div className="wiz-chips">
        {all.map((n) => (
          <button type="button" key={n} className={sel.includes(n) ? "on" : ""} aria-pressed={sel.includes(n)} onClick={() => toggle(n)}>{display(n)}</button>
        ))}
      </div>
      {value && <button type="button" className="ghost wiz-reset" onClick={() => onChange(undefined)}>{tr("Alle erlauben", "Allow all")}</button>}
    </fieldset>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <fieldset className="wiz-field"><legend>{label}</legend>{children}</fieldset>;
}

export default function CampaignWizard({ mode, uid, initial, inviteLink, onSubmit, onClose, onFinish, initialStep = 0 }: Props & { initialStep?: number }) {
  const STEPS = [tr("Basis", "Basics"), tr("Start", "Start"), tr("Charaktere", "Characters"), tr("Rast & Spiel", "Rest & play"), tr("Karten", "Maps"), tr("Übersicht", "Overview"), tr("Einladen", "Invite")] as const;

  const ABILITY_LABELS: Record<AbilityMethod, string> = { standard: tr("Standardwerte", "Standard array"), pointbuy: tr("Punktekauf", "Point buy"), roll: tr("Würfeln (4W6)", "Roll (4d6)") };
  const HP_LABELS: Record<HpMethod, string> = { average: tr("Durchschnitt", "Average"), roll: tr("Würfeln", "Roll"), max: tr("Maximum", "Maximum") };
  const GOLD_LABELS = { fixed: tr("Fester Betrag", "Fixed amount"), class: tr("Nach Klasse & Hintergrund", "By class & background"), rolled: tr("Gewürfelt", "Rolled") } as const;
  const [step, setStep] = useState(Math.max(0, Math.min(5, initialStep)));
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [s, setS] = useState<CampaignSettings>(initial?.settings ?? DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"save" | "invite">();
  const [createdId, setCreatedId] = useState<string>();
  const [link, setLink] = useState(inviteLink ?? "");
  const [imported, setImported] = useState<{ class: string[]; race: string[]; background: string[] }>({ class: [], race: [], background: [] });
  const { rules: R } = useRules(s.ruleset);
  const set = (patch: Partial<CampaignSettings>) => setS((x) => ({ ...x, ...patch }));

  // Imported options (classes, species, backgrounds) from the DM's own content packs, loaded on step 3.
  useEffect(() => {
    if (step !== 2 || !uid) return;
    let alive = true;
    listPacks(uid)
      .then((packs) => Promise.all(packs.map((p) => loadEntries(uid, p.id))))
      .then((lists) => {
        if (!alive) return;
        const names = (t: string) => [...new Set(lists.flat().filter((e) => e.type === t).map((e) => e.name))].sort();
        setImported({ class: names("class"), race: names("race"), background: names("background") });
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [step, uid]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  const result: WizardResult = { name: name.trim(), description: description.trim(), settings: s };
  const lastFormStep = 5;
  const canNext = step !== 0 || name.trim().length > 0;

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const id = await onSubmit(result);
      if (mode === "create" && id) {
        setCreatedId(id);
        const created = await readCampaign(id);
        if (created?.invite?.token) setLink(inviteUrl(created.invite.token));
        else setError("invite");
      }
      setStep(6);
    } catch {
      setError("save");
    } finally {
      setBusy(false);
    }
  };

  const next = () => (step === lastFormStep ? submit() : setStep(step + 1));
  const official = (entries: readonly { name: string }[]) => (name: string) =>
    entries.some((entry) => entry.name === name) ? term(name, s.ruleset) : name;
  const classNames = [...R.classes.map((c) => c.name), ...imported.class.filter((n) => !R.classes.some((c) => c.name === n))];
  const speciesNames = [...R.species.map((c) => c.name), ...imported.race.filter((n) => !R.species.some((c) => c.name === n))];
  const bgNames = [...R.backgrounds.map((c) => c.name), ...imported.background.filter((n) => !R.backgrounds.some((c) => c.name === n))];

  return (
    <div className="wiz-backdrop">
      <div className="wiz" role="dialog" aria-modal="true" aria-label={mode === "create" ? tr("Kampagne erstellen", "Create campaign") : tr("Kampagnen-Einstellungen", "Campaign settings")}>
        <header className="wiz-head">
          <div>
            <span className="camp-kicker">{mode === "create" ? tr("Neue Kampagne", "New campaign") : tr("Kampagnen-Einstellungen", "Campaign settings")}</span>
            <h2>{STEPS[step]}</h2>
          </div>
          <button className="ghost" onClick={onClose} aria-label={tr("Schließen", "Close")}>✕</button>
        </header>
        <ol className="wiz-steps" aria-label={tr("Schritte", "Steps")}>
          {STEPS.map((t, i) => (
            <li key={i} className={i === step ? "on" : i < step ? "done" : ""}>
              <button type="button" disabled={step === 6 || (i > step && !canNext) || i === 6}
                onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}>
                <span>{i + 1}</span><em>{t}</em>
              </button>
            </li>
          ))}
        </ol>

        <div className="wiz-body">
          {step === 0 && (
            <>
              <label className="wiz-label">{tr("Name der Kampagne", "Campaign name")}
                <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("z. B. Die verlorene Mine", "e.g. The Lost Mine")} />
              </label>
              <label className="wiz-label">{tr("Beschreibung", "Description")}
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={tr("Worum geht es? (optional)", "What is it about? (optional)")} />
              </label>
              <Field label={tr("Banner", "Banner")}>
                <div className="wiz-banners">
                  <button type="button" className={!s.banner ? "on" : ""} onClick={() => set({ banner: undefined })}>
                    <Banner seed={name || "neu"}><b>{tr("Automatisch", "Automatic")}</b></Banner>
                  </button>
                  {bannerMotifs().flatMap((m, motif) => [0, 2, 4].map((offset) => {
                    const palette = (motif * 2 + offset) % BANNER_PALETTES.length;
                    const on = s.banner?.motif === motif && s.banner?.palette === palette;
                    return (
                      <button type="button" key={`${motif}-${palette}`} className={on ? "on" : ""} onClick={() => set({ banner: { motif, palette } })}>
                        <Banner seed={`preset-${motif}-${palette}`} style={{ motif, palette }}><b>{m}</b></Banner>
                      </button>
                    );
                  }))}
                </div>
              </Field>
            </>
          )}

          {step === 0 && <label>{tr("Regelwerk", "Ruleset")}<select disabled={mode !== "create"} value={normalizeRuleset(s.ruleset)} onChange={(e) => set({ ruleset: normalizeRuleset(e.target.value), allowedClasses: undefined, allowedSpecies: undefined })}>{RULESETS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select><small>{tr("Nach der Erstellung unveränderlich. Bestehende Kampagnen verwenden 2024.", "You can’t change this after creation. Existing campaigns use the 2024 rules.")}</small></label>}
          {step === 1 && (
            <>
              <Field label={tr("Startstufe", "Starting level")}>
                <div className="camp-stepper">
                  <button type="button" aria-label={tr("Stufe senken", "Lower level")} disabled={s.startLevel <= 1} onClick={() => set({ startLevel: s.startLevel - 1 })}>−</button>
                  <b>{s.startLevel}</b>
                  <button type="button" aria-label={tr("Stufe erhöhen", "Raise level")} disabled={s.startLevel >= 20} onClick={() => set({ startLevel: clampLevel(s.startLevel + 1) })}>+</button>
                </div>
                <small className="muted">{tr("Neue und beitretende Charaktere starten auf dieser Stufe.", "New characters and those joining the campaign start at this level.")}</small>
              </Field>
              <Field label={tr("Startgold", "Starting gold")}>
                <Choice value={s.startGold.mode} options={["class", "fixed", "rolled"] as const} labels={GOLD_LABELS}
                  onChange={(mode) => set({ startGold: { ...s.startGold, mode } })} />
                {s.startGold.mode === "fixed" && (
                  <label className="wiz-label">{tr("Gold (GM)", "Gold (gp)")}
                    <input type="number" min={0} inputMode="numeric" value={s.startGold.gp}
                      onChange={(e) => set({ startGold: { ...s.startGold, gp: Math.max(0, Math.floor(+e.target.value) || 0) } })} />
                  </label>
                )}
              </Field>
              <Field label={tr("Startausrüstung", "Starting equipment")}>
                <Choice value={s.startEquipment} options={["packages", "gold"] as const}
                  labels={{ packages: tr("SRD-Ausrüstungspakete", "SRD equipment packs"), gold: tr("Nur Gold", "Gold only") }} onChange={(startEquipment) => set({ startEquipment })} />
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <Field label={tr("Erlaubte Methoden für Attributswerte", "Allowed ability score methods")}>
                <div className="wiz-chips">
                  {(Object.keys(ABILITY_LABELS) as AbilityMethod[]).map((m) => {
                    const on = s.abilityMethods.includes(m);
                    return (
                      <button type="button" key={m} className={on ? "on" : ""} aria-pressed={on}
                        onClick={() => {
                          const nextList = on ? s.abilityMethods.filter((x) => x !== m) : [...s.abilityMethods, m];
                          if (nextList.length) set({ abilityMethods: nextList });
                        }}>{ABILITY_LABELS[m]}</button>
                    );
                  })}
                </div>
                {s.abilityMethods.includes("roll") && (
                  <p className="muted">{tr("Jeder Wurf zählt genau einmal – neu würfeln geht nicht. Nur du als DM kannst Würfe eines Spielers zurücksetzen.", "Each roll counts once. No rerolls. Only you as DM can reset a player’s rolls.")}</p>
                )}
              </Field>
              <Toggle label={tr("Freies Bearbeiten", "Unrestricted editing")} hint={tr("An: Spieler dürfen Klasse, Spezies, Attribute und Zauber ohne deine Freigabe ändern. Aus: solche Änderungen warten auf dich.", "On: players can change their class, species, abilities and spells without your approval. Off: you review those changes first.")}
                checked={s.freeEdit ?? false} onChange={(freeEdit) => set({ freeEdit })} />
              <Toggle label={tr("Spieler nutzen die Gruppenkasse", "Players can use party funds")} hint={tr("An: Spieler dürfen selbst Geld in die Gruppenkasse einzahlen und entnehmen. Aus: nur du.", "On: players can deposit and withdraw money themselves. Off: only you can.")}
                checked={s.playersUseFunds ?? false} onChange={(playersUseFunds) => set({ playersUseFunds })} />
              <Toggle label={tr("Spieler sehen die Würfe der anderen", "Players can see each other’s rolls")} hint={tr("An: Alle Spieler sehen das Würfelprotokoll der Gruppe. Aus: Jeder sieht nur die eigenen Würfe. Verdeckte Würfe siehst immer nur du.", "On: everyone sees the party roll log. Off: players see only their own rolls. Only you can see hidden rolls.")}
                checked={s.playersSeeRolls ?? true} onChange={(playersSeeRolls) => set({ playersSeeRolls })} />
              <Field label={tr("Trefferpunkte beim Stufenaufstieg", "Hit points on level up")}>
                <Choice value={s.hpMethod} options={["average", "roll", "max"] as const} labels={HP_LABELS} onChange={(hpMethod) => set({ hpMethod })} />
              </Field>
              <Toggle label={tr("Eigene und importierte Inhalte", "Homebrew & imported content")} hint={tr("Zauber und Optionen aus eigenen Content-Paketen erlauben", "Allow spells and options from custom content packs")}
                checked={s.allowHomebrew} onChange={(allowHomebrew) => set({ allowHomebrew })} />
              <Toggle label={tr("Klassenkombinationen", "Multiclassing")} checked={s.multiclass} onChange={(multiclass) => set({ multiclass })} />
              <Toggle label={tr("Talente", "Feats")} checked={s.feats} onChange={(feats) => set({ feats })} />
              <Toggle label={tr("Traglast", "Encumbrance")} checked={s.encumbrance} onChange={(encumbrance) => set({ encumbrance })} />
              <MultiChips label={tr("Erlaubte Klassen", "Allowed classes")} all={classNames} display={official(R.classes)} value={s.allowedClasses} onChange={(allowedClasses) => set({ allowedClasses })} />
              <MultiChips label={s.ruleset === "5e-2014" ? tr("Erlaubte Völker", "Allowed races") : tr("Erlaubte Spezies", "Allowed species")} all={speciesNames} display={official(R.species)} value={s.allowedSpecies} onChange={(allowedSpecies) => set({ allowedSpecies })} />
              <MultiChips label={tr("Erlaubte Hintergründe", "Allowed backgrounds")} all={bgNames} display={official(R.backgrounds)} value={s.allowedBackgrounds} onChange={(allowedBackgrounds) => set({ allowedBackgrounds })} />
            </>
          )}

          {step === 3 && (
            <>
              <AutomationControls value={s.automation} onChange={(automation) => set({ automation })} />
              <Field label={tr("Rastregeln", "Rest rules")}>
                <div className="wiz-cards">
                  {(Object.keys(REST_VARIANTS) as RestVariant[]).map((v) => (
                    <button type="button" key={v} className={s.rest.variant === v ? "on" : ""}
                      onClick={() => set({ rest: { ...s.rest, variant: v, shortHours: REST_VARIANTS[v].shortHours, longHours: REST_VARIANTS[v].longHours } })}>
                      <b>{REST_VARIANTS[v].label}</b><small>{REST_VARIANTS[v].text}</small>
                    </button>
                  ))}
                </div>
              </Field>
              <Field label={tr("Eine lange Rast stellt wieder her", "A long rest restores")}>
                <Choice value={s.rest.longRestHp} options={["all", "half"] as const} labels={{ all: tr("Alle TP", "All HP"), half: tr("Halbe TP", "Half HP") }}
                  onChange={(longRestHp) => set({ rest: { ...s.rest, longRestHp } })} />
                <Choice value={s.rest.longRestHitDice} options={["half", "all"] as const} labels={{ half: tr(`Halbe ${term("Hit Dice", s.ruleset)}`, "Half hit dice"), all: tr(`Alle ${term("Hit Dice", s.ruleset)}`, "All hit dice") }}
                  onChange={(longRestHitDice) => set({ rest: { ...s.rest, longRestHitDice } })} />
              </Field>
              <Toggle label={tr("Spieler dürfen selbst rasten", "Players can rest on their own")} hint={tr("Aus: nur der DM löst Rasten für die Gruppe aus", "Off: only the DM can start a rest for the party")}
                checked={s.rest.playersMayRest} onChange={(playersMayRest) => set({ rest: { ...s.rest, playersMayRest } })} />
              <Field label={tr("Stufenaufstieg", "Level advancement")}>
                <Choice value={s.progression} options={["milestone", "xp"] as const} labels={{ milestone: tr("Meilensteine", "Milestones"), xp: tr("Erfahrungspunkte (EP)", "Experience points (XP)") }}
                  onChange={(progression) => set({ progression })} />
              </Field>
              <Toggle label={tr("Todesrettungswürfe im gemeinsamen Würfelprotokoll ausblenden", "Hide death saves from the shared roll log")}
                hint={tr("Das Ergebnis bleibt lokal. TP und Zähler sind auf dem Charakterbogen weiterhin sichtbar.", "Results stay on your device. HP and counters are still visible on the character sheet.")}
                checked={s.deathSavesPrivate} onChange={(deathSavesPrivate) => set({ deathSavesPrivate })} />
            </>
          )}

          {step === 4 && (
            <>
              <Field label={tr("Weltkarte", "World map")}>
                <Choice value={s.maps.generateWorld} options={["now", "later"] as const}
                  labels={{ now: tr("Gleich nach dem Erstellen generieren", "Generate when creating the campaign"), later: tr("Später", "Later") }}
                  onChange={(generateWorld) => set({ maps: { ...s.maps, generateWorld } })} />
              </Field>
              <Toggle label={tr("Neue Karten für Spieler sichtbar", "New maps visible to players")} hint={tr("Aus: Spieler sehen eine Karte erst, wenn du sie freigibst – nicht einmal ihren Namen", "Off: players can’t see a map or even its name until you share it")}
                checked={s.maps.defaultVisible} onChange={(defaultVisible) => set({ maps: { ...s.maps, defaultVisible } })} />
            </>
          )}

          {step === 5 && (
            <div className="wiz-summary">
              <Banner seed={name || "neu"} style={s.banner}><h3>{name || tr("Ohne Namen", "Untitled")}</h3><span>{tr("Stufe", "Level")} {s.startLevel}</span></Banner>
              {description && <p className="muted">{description}</p>}
              <dl>
                <dt>{tr("Startgold", "Starting gold")}</dt><dd>{GOLD_LABELS[s.startGold.mode]}{s.startGold.mode === "fixed" ? tr(` · ${s.startGold.gp.toLocaleString(formatLocale())} GM`, ` · ${s.startGold.gp.toLocaleString(formatLocale())} gp`) : ""}</dd>
                <dt>{tr("Ausrüstung", "Equipment")}</dt><dd>{s.startEquipment === "packages" ? tr("SRD-Pakete", "SRD packs") : tr("Nur Gold", "Gold only")}</dd>
                <dt>{tr("Attribute", "Abilities")}</dt><dd>{s.abilityMethods.map((m) => ABILITY_LABELS[m]).join(", ")}</dd>
                <dt>{tr("Bearbeiten", "Editing")}</dt><dd>{s.freeEdit ? tr("frei", "unrestricted") : tr("mechanische Änderungen nur mit DM-Freigabe", "rule changes require DM approval")}</dd>
                <dt>{tr("TP pro Stufe", "HP per level")}</dt><dd>{HP_LABELS[s.hpMethod]}</dd>
                <dt>{tr("Optionen", "Options")}</dt>
                <dd>{[s.multiclass && tr("Klassenkombinationen", "Multiclassing"), s.feats && tr("Talente", "Feats"), s.encumbrance && tr("Traglast", "Encumbrance"), s.allowHomebrew && tr("Eigene Inhalte", "Homebrew")].filter(Boolean).join(", ") || tr("Nur Grundregeln", "Basic rules only")}</dd>
                <dt>{tr("Klassen", "Classes")}</dt><dd>{s.allowedClasses ? s.allowedClasses.map(official(R.classes)).join(", ") : tr("Alle", "All")}</dd>
                <dt>{s.ruleset === "5e-2014" ? tr("Völker", "Races") : tr("Spezies", "Species")}</dt><dd>{s.allowedSpecies ? s.allowedSpecies.map(official(R.species)).join(", ") : tr("Alle", "All")}</dd>
                <dt>{tr("Hintergründe", "Backgrounds")}</dt><dd>{s.allowedBackgrounds ? s.allowedBackgrounds.map(official(R.backgrounds)).join(", ") : tr("Alle", "All")}</dd>
                <dt>{tr("Rasten", "Rests")}</dt><dd>{REST_VARIANTS[s.rest.variant].label} · {s.rest.playersMayRest ? tr("Spieler dürfen rasten", "players can rest") : tr("nur DM", "DM only")}</dd>
                <dt>{tr("Lange Rast", "Long rest")}</dt><dd>{s.rest.longRestHp === "all" ? tr("alle TP", "all HP") : tr("halbe TP", "half HP")}, {s.rest.longRestHitDice === "all" ? tr("alle", "all") : tr("halbe", "half")} {tr(term("Hit Dice", s.ruleset), "hit dice")}</dd>
                <dt>{tr("Aufstieg", "Advancement")}</dt><dd>{s.progression === "xp" ? tr("EP", "XP") : tr("Meilensteine", "Milestones")}</dd>
                <dt>{tr("Todesrettungswürfe", "Death saves")}</dt><dd>{s.deathSavesPrivate ? tr("nicht protokolliert", "not logged") : tr("im Würfelprotokoll", "in the roll log")}</dd>
                <dt>{tr("Karten", "Maps")}</dt><dd>{s.maps.generateWorld === "now" ? tr("Weltkarte gleich erstellen", "create world map now") : tr("später", "later")} · {s.maps.defaultVisible ? tr("für Spieler sichtbar", "visible to players") : tr("für Spieler versteckt", "hidden from players")}</dd>
              </dl>
              {error === "save" && <p className="error" role="alert">{mode === "create"
                ? tr("Erstellung konnte nicht bestätigt werden. Prüfe vor einem neuen Versuch, ob die Kampagne schon in deiner Liste steht.", "Could not confirm creation. Check your campaign list before trying again.")
                : tr("Änderungen konnten nicht gespeichert werden. Prüfe deine Verbindung und versuche es erneut.", "Could not save changes. Check your connection and try again.")}</p>}
            </div>
          )}

          {step === 6 && (
            <div className="wiz-invite">
              <p>{error === "invite" ? tr("Deine Kampagne ist bereit.", "Your campaign is ready.") : mode === "create" ? tr("Deine Kampagne ist bereit. Lade jetzt deine Gruppe ein:", "Your campaign is ready. Invite your party:") : tr("Gespeichert. Einladungslink deiner Kampagne:", "Saved. Here’s your campaign invite link:")}</p>
              {error === "invite" && <p className="error" role="alert">{tr("Einladungslink konnte nicht geladen werden. Öffne in der Kampagne den Reiter „Gruppe“, um den Link zu kopieren.", "Could not load the invite link. Open the Party tab in your campaign to copy it.")}</p>}
              {!link && error !== "invite" && <p className="muted">{tr("Der Einladungslink ist aus oder noch nicht aktiviert – schalte ihn in der Kampagne unter „Gruppe“ ein.", "The invite link is off or not yet active. Turn it on in the Party tab.")}</p>}
              {link && <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label={tr("Einladungslink", "Invite link")} />}
              {link && <p className="muted">{tr("Den Link kannst du jederzeit unter „Gruppe“ ausschalten, erneuern oder befristen.", "You can disable, replace or set an expiry date for the link in the Party tab at any time.")}</p>}
              {link && <div className="row">
                <button type="button" onClick={() => navigator.clipboard.writeText(link).catch(() => {})}>{tr("Link kopieren", "Copy link")}</button>
                {typeof navigator.share === "function" && (
                  <button type="button" onClick={() => navigator.share({ title: name, url: link }).catch(() => {})}>{tr("Teilen", "Share")}</button>
                )}
              </div>}
            </div>
          )}
        </div>

        <footer className="wiz-foot">
          {step === 6 ? (
            <button className="primary wiz-next" onClick={() => onFinish?.(createdId, result)}>
              {mode === "create" && s.maps.generateWorld === "now" ? tr("Weltkarte erstellen", "Create world map") : mode === "create" ? tr("Zur Kampagne", "Go to campaign") : tr("Fertig", "Done")}
            </button>
          ) : (
            <>
              <button onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? tr("Abbrechen", "Cancel") : tr("Zurück", "Back")}</button>
              <button className="primary wiz-next" disabled={!canNext || busy} onClick={next}>
                {step === lastFormStep ? (busy ? tr("Speichere…", "Saving…") : mode === "create" ? tr("Erstellen", "Create") : tr("Speichern", "Save")) : tr("Weiter", "Next")}
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
