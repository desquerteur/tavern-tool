import { RULESETS, normalizeRuleset, useRules } from "../rules";
import { useEffect, useState, type ReactNode } from "react";

import { listPacks, loadEntries } from "../lib/contentPacks";
import {
  DEFAULT_SETTINGS, REST_VARIANTS, clampLevel, inviteUrl, readCampaign,
  type AbilityMethod, type CampaignSettings, type HpMethod, type RestVariant,
} from "../lib/campaigns";
import { BANNER_MOTIFS, BANNER_PALETTES, Banner } from "./CampaignBanner";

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

const STEPS = ["Basis", "Start", "Charaktere", "Rast & Spiel", "Karten", "Übersicht", "Einladen"] as const;

const ABILITY_LABELS: Record<AbilityMethod, string> = { standard: "Standard Array", pointbuy: "Point Buy", roll: "Würfeln (4d6)" };
const HP_LABELS: Record<HpMethod, string> = { average: "Durchschnitt", roll: "Würfeln", max: "Maximum" };
const GOLD_LABELS = { fixed: "Fester Betrag", class: "Nach Klasse & Hintergrund", rolled: "Gewürfelt" } as const;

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

/** Multi-select chips; undefined = everything allowed. */
function MultiChips({ label, all, value, onChange }: { label: string; all: string[]; value?: string[]; onChange: (v?: string[]) => void }) {
  const sel = value ?? all;
  const toggle = (n: string) => {
    const next = sel.includes(n) ? sel.filter((x) => x !== n) : [...sel, n];
    onChange(next.length === all.length ? undefined : next);
  };
  return (
    <fieldset className="wiz-field">
      <legend>{label} <small className="muted">{value ? `${sel.length} von ${all.length}` : "alle erlaubt"}</small></legend>
      <div className="wiz-chips">
        {all.map((n) => (
          <button type="button" key={n} className={sel.includes(n) ? "on" : ""} aria-pressed={sel.includes(n)} onClick={() => toggle(n)}>{n}</button>
        ))}
      </div>
      {value && <button type="button" className="ghost wiz-reset" onClick={() => onChange(undefined)}>Alle erlauben</button>}
    </fieldset>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <fieldset className="wiz-field"><legend>{label}</legend>{children}</fieldset>;
}

export default function CampaignWizard({ mode, uid, initial, inviteLink, onSubmit, onClose, onFinish, initialStep = 0 }: Props & { initialStep?: number }) {
  const [step, setStep] = useState(Math.max(0, Math.min(5, initialStep)));
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [s, setS] = useState<CampaignSettings>(initial?.settings ?? DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
    setError("");
    try {
      const id = await onSubmit(result);
      if (mode === "create" && id) {
        setCreatedId(id);
        const created = await readCampaign(id);
        setLink(created?.invite?.token ? inviteUrl(created.invite.token) : `${location.origin}/campaigns/${id}`);
      }
      setStep(6);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const next = () => (step === lastFormStep ? submit() : setStep(step + 1));
  const classNames = [...R.classes.map((c) => c.name), ...imported.class.filter((n) => !R.classes.some((c) => c.name === n))];
  const speciesNames = [...R.species.map((c) => c.name), ...imported.race.filter((n) => !R.species.some((c) => c.name === n))];
  const bgNames = [...R.backgrounds.map((c) => c.name), ...imported.background.filter((n) => !R.backgrounds.some((c) => c.name === n))];

  return (
    <div className="wiz-backdrop">
      <div className="wiz" role="dialog" aria-modal="true" aria-label={mode === "create" ? "Kampagne erstellen" : "Kampagnen-Einstellungen"}>
        <header className="wiz-head">
          <div>
            <span className="camp-kicker">{mode === "create" ? "Neue Kampagne" : "Kampagnen-Einstellungen"}</span>
            <h2>{STEPS[step]}</h2>
          </div>
          <button className="ghost" onClick={onClose} aria-label="Schließen">✕</button>
        </header>
        <ol className="wiz-steps" aria-label="Schritte">
          {STEPS.map((t, i) => (
            <li key={t} className={i === step ? "on" : i < step ? "done" : ""}>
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
              <label className="wiz-label">Name der Kampagne
                <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Die verlorene Mine" />
              </label>
              <label className="wiz-label">Beschreibung
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Worum geht es? (optional)" />
              </label>
              <Field label="Banner">
                <div className="wiz-banners">
                  <button type="button" className={!s.banner ? "on" : ""} onClick={() => set({ banner: undefined })}>
                    <Banner seed={name || "neu"}><b>Automatisch</b></Banner>
                  </button>
                  {BANNER_MOTIFS.flatMap((m, motif) => [0, 2, 4].map((offset) => {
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

          {step === 0 && <label>Regelwerk<select disabled={mode !== "create"} value={normalizeRuleset(s.ruleset)} onChange={(e) => set({ ruleset: normalizeRuleset(e.target.value), allowedClasses: undefined, allowedSpecies: undefined })}>{RULESETS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select><small>Nach der Erstellung unveränderlich. Bestehende Kampagnen verwenden 2024.</small></label>}
          {step === 1 && (
            <>
              <Field label="Startlevel">
                <div className="camp-stepper">
                  <button type="button" aria-label="Level senken" disabled={s.startLevel <= 1} onClick={() => set({ startLevel: s.startLevel - 1 })}>−</button>
                  <b>{s.startLevel}</b>
                  <button type="button" aria-label="Level erhöhen" disabled={s.startLevel >= 20} onClick={() => set({ startLevel: clampLevel(s.startLevel + 1) })}>+</button>
                </div>
                <small className="muted">Neue und beitretende Charaktere starten auf diesem Level.</small>
              </Field>
              <Field label="Startgold">
                <Choice value={s.startGold.mode} options={["class", "fixed", "rolled"] as const} labels={GOLD_LABELS}
                  onChange={(mode) => set({ startGold: { ...s.startGold, mode } })} />
                {s.startGold.mode === "fixed" && (
                  <label className="wiz-label">Gold (gp)
                    <input type="number" min={0} inputMode="numeric" value={s.startGold.gp}
                      onChange={(e) => set({ startGold: { ...s.startGold, gp: Math.max(0, Math.floor(+e.target.value) || 0) } })} />
                  </label>
                )}
              </Field>
              <Field label="Startausrüstung">
                <Choice value={s.startEquipment} options={["packages", "gold"] as const}
                  labels={{ packages: "SRD-Ausrüstungspakete", gold: "Nur Gold" }} onChange={(startEquipment) => set({ startEquipment })} />
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <Field label="Erlaubte Methoden für Attributswerte">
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
                  <p className="muted">Jeder Wurf zählt genau einmal – neu würfeln geht nicht. Nur du als DM kannst Würfe eines Spielers zurücksetzen.</p>
                )}
              </Field>
              <Toggle label="Freies Bearbeiten" hint="An: Spieler dürfen Klasse, Spezies, Attribute und Zauber ohne deine Freigabe ändern. Aus: solche Änderungen warten auf dich."
                checked={s.freeEdit ?? false} onChange={(freeEdit) => set({ freeEdit })} />
              <Toggle label="Spieler nutzen die Gruppenkasse" hint="An: Spieler dürfen selbst Geld in die Gruppenkasse einzahlen und entnehmen. Aus: nur du."
                checked={s.playersUseFunds ?? false} onChange={(playersUseFunds) => set({ playersUseFunds })} />
              <Toggle label="Spieler sehen die Würfe der anderen" hint="An: alle Spieler sehen das Würfelprotokoll der Gruppe. Aus: jeder sieht nur die eigenen Würfe. Verdeckte Würfe sieht immer nur du."
                checked={s.playersSeeRolls ?? true} onChange={(playersSeeRolls) => set({ playersSeeRolls })} />
              <Field label="Hit Points beim Levelaufstieg">
                <Choice value={s.hpMethod} options={["average", "roll", "max"] as const} labels={HP_LABELS} onChange={(hpMethod) => set({ hpMethod })} />
              </Field>
              <Toggle label="Homebrew & importierte Inhalte" hint="Zauber und Optionen aus eigenen Content-Paketen erlauben"
                checked={s.allowHomebrew} onChange={(allowHomebrew) => set({ allowHomebrew })} />
              <Toggle label="Multiclassing" checked={s.multiclass} onChange={(multiclass) => set({ multiclass })} />
              <Toggle label="Feats" checked={s.feats} onChange={(feats) => set({ feats })} />
              <Toggle label="Traglast (Encumbrance)" checked={s.encumbrance} onChange={(encumbrance) => set({ encumbrance })} />
              <MultiChips label="Erlaubte Klassen" all={classNames} value={s.allowedClasses} onChange={(allowedClasses) => set({ allowedClasses })} />
              <MultiChips label="Erlaubte Spezies" all={speciesNames} value={s.allowedSpecies} onChange={(allowedSpecies) => set({ allowedSpecies })} />
              <MultiChips label="Erlaubte Hintergründe" all={bgNames} value={s.allowedBackgrounds} onChange={(allowedBackgrounds) => set({ allowedBackgrounds })} />
            </>
          )}

          {step === 3 && (
            <>
              <Field label="Rastregeln">
                <div className="wiz-cards">
                  {(Object.keys(REST_VARIANTS) as RestVariant[]).map((v) => (
                    <button type="button" key={v} className={s.rest.variant === v ? "on" : ""}
                      onClick={() => set({ rest: { ...s.rest, variant: v, shortHours: REST_VARIANTS[v].shortHours, longHours: REST_VARIANTS[v].longHours } })}>
                      <b>{REST_VARIANTS[v].label}</b><small>{REST_VARIANTS[v].text}</small>
                    </button>
                  ))}
                </div>
              </Field>
              <Field label="Long Rest stellt wieder her">
                <Choice value={s.rest.longRestHp} options={["all", "half"] as const} labels={{ all: "Alle HP", half: "Halbe HP" }}
                  onChange={(longRestHp) => set({ rest: { ...s.rest, longRestHp } })} />
                <Choice value={s.rest.longRestHitDice} options={["half", "all"] as const} labels={{ half: "Halbe Hit Dice", all: "Alle Hit Dice" }}
                  onChange={(longRestHitDice) => set({ rest: { ...s.rest, longRestHitDice } })} />
              </Field>
              <Toggle label="Spieler dürfen selbst rasten" hint="Aus: nur der DM löst Rasten für die Gruppe aus"
                checked={s.rest.playersMayRest} onChange={(playersMayRest) => set({ rest: { ...s.rest, playersMayRest } })} />
              <Field label="Levelaufstieg">
                <Choice value={s.progression} options={["milestone", "xp"] as const} labels={{ milestone: "Meilensteine", xp: "Erfahrungspunkte (XP)" }}
                  onChange={(progression) => set({ progression })} />
              </Field>
              <Toggle label="Death Saves aus dem gemeinsamen Würfelprotokoll ausblenden"
                hint="Das Ergebnis bleibt lokal. HP und Zähler sind auf dem Charakterbogen weiterhin sichtbar."
                checked={s.deathSavesPrivate} onChange={(deathSavesPrivate) => set({ deathSavesPrivate })} />
            </>
          )}

          {step === 4 && (
            <>
              <Field label="Weltkarte">
                <Choice value={s.maps.generateWorld} options={["now", "later"] as const}
                  labels={{ now: "Gleich nach dem Erstellen generieren", later: "Später" }}
                  onChange={(generateWorld) => set({ maps: { ...s.maps, generateWorld } })} />
              </Field>
              <Toggle label="Neue Karten für Spieler sichtbar" hint="Aus: Spieler sehen eine Karte erst, wenn du sie freigibst – nicht einmal ihren Namen"
                checked={s.maps.defaultVisible} onChange={(defaultVisible) => set({ maps: { ...s.maps, defaultVisible } })} />
            </>
          )}

          {step === 5 && (
            <div className="wiz-summary">
              <Banner seed={name || "neu"} style={s.banner}><h3>{name || "Ohne Namen"}</h3><span>Level {s.startLevel}</span></Banner>
              {description && <p className="muted">{description}</p>}
              <dl>
                <dt>Startgold</dt><dd>{GOLD_LABELS[s.startGold.mode]}{s.startGold.mode === "fixed" ? ` · ${s.startGold.gp} gp` : ""}</dd>
                <dt>Ausrüstung</dt><dd>{s.startEquipment === "packages" ? "SRD-Pakete" : "Nur Gold"}</dd>
                <dt>Attribute</dt><dd>{s.abilityMethods.map((m) => ABILITY_LABELS[m]).join(", ")}</dd>
                <dt>Bearbeiten</dt><dd>{s.freeEdit ? "frei" : "mechanische Änderungen nur mit DM-Freigabe"}</dd>
                <dt>HP pro Level</dt><dd>{HP_LABELS[s.hpMethod]}</dd>
                <dt>Optionen</dt>
                <dd>{[s.multiclass && "Multiclassing", s.feats && "Feats", s.encumbrance && "Traglast", s.allowHomebrew && "Homebrew"].filter(Boolean).join(", ") || "Nur Grundregeln"}</dd>
                <dt>Klassen</dt><dd>{s.allowedClasses ? s.allowedClasses.join(", ") : "Alle"}</dd>
                <dt>Spezies</dt><dd>{s.allowedSpecies ? s.allowedSpecies.join(", ") : "Alle"}</dd>
                <dt>Hintergründe</dt><dd>{s.allowedBackgrounds ? s.allowedBackgrounds.join(", ") : "Alle"}</dd>
                <dt>Rasten</dt><dd>{REST_VARIANTS[s.rest.variant].label} · {s.rest.playersMayRest ? "Spieler dürfen rasten" : "nur DM"}</dd>
                <dt>Long Rest</dt><dd>{s.rest.longRestHp === "all" ? "alle HP" : "halbe HP"}, {s.rest.longRestHitDice === "all" ? "alle" : "halbe"} Hit Dice</dd>
                <dt>Aufstieg</dt><dd>{s.progression === "xp" ? "XP" : "Meilensteine"}</dd>
                <dt>Death Saves</dt><dd>{s.deathSavesPrivate ? "nicht protokolliert" : "im Würfelprotokoll"}</dd>
                <dt>Karten</dt><dd>{s.maps.generateWorld === "now" ? "Weltkarte gleich erstellen" : "später"} · {s.maps.defaultVisible ? "sichtbar" : "versteckt"} für Spieler</dd>
              </dl>
              {error && <p className="error">{error}</p>}
            </div>
          )}

          {step === 6 && (
            <div className="wiz-invite">
              <p>{mode === "create" ? "Deine Kampagne ist bereit. Lade jetzt deine Gruppe ein:" : "Gespeichert. Einladungslink deiner Kampagne:"}</p>
              {!link && <p className="muted">Der Einladungslink ist aus oder noch nicht aktiviert – schalte ihn in der Kampagne unter „Gruppe“ ein.</p>}
              {link && <input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Einladungslink" />}
              {link && <p className="muted">Den Link kannst du jederzeit unter „Gruppe“ ausschalten, erneuern oder befristen.</p>}
              {link && <div className="row">
                <button type="button" onClick={() => navigator.clipboard.writeText(link).catch(() => {})}>Link kopieren</button>
                {typeof navigator.share === "function" && (
                  <button type="button" onClick={() => navigator.share({ title: name, url: link }).catch(() => {})}>Teilen</button>
                )}
              </div>}
            </div>
          )}
        </div>

        <footer className="wiz-foot">
          {step === 6 ? (
            <button className="primary wiz-next" onClick={() => onFinish?.(createdId, result)}>
              {mode === "create" && s.maps.generateWorld === "now" ? "Weltkarte erstellen" : mode === "create" ? "Zur Kampagne" : "Fertig"}
            </button>
          ) : (
            <>
              <button onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Abbrechen" : "Zurück"}</button>
              <button className="primary wiz-next" disabled={!canNext || busy} onClick={next}>
                {step === lastFormStep ? (busy ? "Speichere…" : mode === "create" ? "Erstellen" : "Speichern") : "Weiter"}
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
