import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { spellName } from "../i18n/reference";
import {
  BOONS, canonicalInvocation, canReplaceInvocation, invocationCountFor, invocationDraft, invocationName, invocationOptions,
  invocationProblem, tomeChoices, type InvocationDraft, type InvocationInput,
} from "../rules/invocations";
import { LESSON_SKILLED } from "../rules/skilled";
import { SkilledChoice } from "./SkilledChoice";
import "./InvocationChoice.css";

export function InvocationChoice({ input, value, onChange }: {
  input: InvocationInput;
  value: InvocationDraft;
  onChange: (next: InvocationDraft) => void;
}) {
  const legacy = input.rules.id === "5e-2014";
  const prior = invocationDraft(input.previous ?? []);
  const hadSkilled = !legacy && prior.picks.includes(LESSON_SKILLED);
  const fixedTraining = hadSkilled && prior.training?.length === 3 ? prior.training : undefined;
  const { picks } = value;
  const count = invocationCountFor(input.rules, input.level);
  const removed = prior.picks.find(p => !picks.includes(p));
  const options = invocationOptions(input, value);
  const tome = tomeChoices(input, value);
  const problem = invocationProblem(input, value);
  const labelFor = (name: string) => term(name, input.rules.id);
  const spell = (name: string) => spellName(name, input.rules.id);
  function pickLabel(pick: string) {
    // Preserve unrecognized legacy free text, even if part of it resembles a rule term.
    const name = invocationName(pick);
    if (!canonicalInvocation(input.rules, pick)) return options.some(o => o.name === pick) ? labelFor(pick) : pick;
    if (name === pick) return labelFor(name);
    const target = pick.slice(name.length + 2);
    return labelFor(name) + ": " + (name === "Lessons of the First Ones" ? labelFor(target) : spell(target));
  }

  // Remove hidden choices on a swap and restore saved choices on undo.
  function update(next: InvocationDraft) {
    const { cantripCount, ritualCount } = tomeChoices(input, next);
    onChange({
      ...next,
      training: !legacy && next.picks.includes(LESSON_SKILLED) ? fixedTraining ?? next.training : undefined,
      cantrips: (next.cantrips.length ? next.cantrips : prior.cantrips).slice(0, cantripCount),
      rituals: (next.rituals.length ? next.rituals : prior.rituals).slice(0, ritualCount),
    });
  }

  // New choices are appended. If full, undo only the last addition to restore the previous pick.
  const undoDrops = removed && picks.length >= count ? picks.findLast(p => !prior.picks.includes(p)) : undefined;
  const available = options.flatMap(({ name, reason, targets }) => {
    if (reason) return [];
    return targets ? targets.map(target => name + ": " + target) : [name];
  }).filter(p => !picks.includes(p) && p !== removed);
  const blocked = options.filter(o => o.reason && o.level <= input.level);

  function spellFields(key: "cantrips" | "rituals", label: string, total: number) {
    if (!total) return null;
    if (legacy && prior[key].length) return (
      <p>{label} · {tr("fest", "fixed")}: {prior[key].map(spell).join(", ")}
        {prior[key].some(s => !tome[key].includes(s)) && <small> {tr("Wähle bei den Klassenzaubern einen anderen Zauber.", "Choose a different spell in your class spell list.")}</small>}
      </p>
    );
    const selected = value[key];
    return Array.from({ length: total }, (_, index) => {
      const current = selected[index] ?? "";
      return (
        <label key={key + index}>{label} {index + 1}
          <select value={current} onChange={e => {
            const spells = Array.from({ length: total }, (_, i) => i === index ? e.target.value : selected[i] ?? "");
            onChange({ ...value, [key]: spells });
          }}>
            <option value="">{tr("Bitte wählen", "Please choose")}</option>
            {current && !tome[key].includes(current) && <option disabled value={current}>{spell(current)} · {tr("neu wählen", "choose again")}</option>}
            {tome[key].map(s => <option key={s} value={s} disabled={current !== s && selected.includes(s)}>{spell(s)}</option>)}
          </select>
        </label>
      );
    });
  }

  return (
    <fieldset className="inv-choice" data-testid="invocation-choice">
      <legend>{labelFor("Eldritch Invocations")} · {picks.length}/{count}</legend>
      {legacy && input.level >= 3 && (prior.boon ? <p>{labelFor("Pact Boon")} · {tr("fest", "fixed")}: {labelFor(prior.boon)}</p> :
        <label>{labelFor("Pact Boon")}
          <select value={value.boon ?? ""} onChange={e => update({ ...value, boon: e.target.value || undefined })}>
            <option value="">{tr("Bitte wählen", "Please choose")}</option>
            {BOONS.map(b => <option key={b} value={b}>{labelFor(b)}</option>)}
          </select>
        </label>)}
      {!!prior.picks.length && <small className="muted">{tr("Du kannst beim Aufstieg eine bisherige Anrufung tauschen.", "When you level up, you can replace one previous invocation.")}</small>}
      {picks.length > 0 && <ul>
        {picks.map((pick, i) => {
          const known = prior.picks.includes(pick);
          const option = options.find(o => o.name === invocationName(pick));
          const fixed = known && !canReplaceInvocation(input, pick);
          return (
            <li key={i + pick}>
              <span>{pickLabel(pick)}
                {known && !canonicalInvocation(input.rules, pick) && !(option?.targets && pick === option.name)
                  && <small className="muted">{tr("Alter Freitext · kein automatischer Bonus", "Legacy free text · no automatic bonus")}</small>}
                {known && option?.targets && pick === option.name &&
                  <small className="muted">{tr("Alte Auswahl ohne Ziel · kein automatischer Bonus", "Legacy choice without a target · no automatic bonus")}</small>}
                {fixed && <small className="muted">{pick === LESSON_SKILLED && input.trainingLock
                  ? input.trainingLock : tr("Voraussetzung für eine andere Anrufung", "Required for another invocation")}</small>}
              </span>
              {!fixed && !(known && removed) && (
                <button type="button" aria-label={(known ? tr("Tauschen", "Replace") : tr("Entfernen", "Remove")) + ": " + pickLabel(pick)}
                  onClick={() => update({ ...value, picks: picks.filter((_, j) => i !== j) })}>
                  {known ? tr("Tauschen", "Replace") : tr("Entfernen", "Remove")}
                </button>
              )}
            </li>
          );
        })}
      </ul>}
      {removed && <div className="row">
        <small>{tr("Getauscht", "Replaced")}: {pickLabel(removed)}{undoDrops && " → " + pickLabel(undoDrops)}</small>
        <button type="button" onClick={() => update({
          ...value, picks: [...prior.picks, ...picks.filter(p => !prior.picks.includes(p) && p !== undoDrops)],
        })}>{tr("Tausch zurücksetzen", "Undo replacement")}</button>
      </div>}
      {picks.length < count && <>
        <label>{tr("Anrufung hinzufügen", "Add invocation")}
          <select value="" onChange={e => update({ ...value, picks: [...picks, e.target.value] })}>
            <option disabled value="">{tr("Bitte wählen", "Please choose")}</option>
            {available.map(p => <option key={p} value={p}>{pickLabel(p)}</option>)}
          </select>
        </label>
        {!!blocked.length && <details>
          <summary>{tr("Fehlende Voraussetzungen", "Unmet prerequisites")} ({blocked.length})</summary>
          {blocked.map(o => <p key={o.name}>{labelFor(o.name)} · {o.reason}</p>)}
        </details>}
      </>}
      {!legacy && picks.includes(LESSON_SKILLED) && (fixedTraining
        ? <p>{labelFor("Skilled")} · {tr("fest beim Aufstieg", "fixed at level-up")}: {fixedTraining.map(labelFor).join(", ")}</p>
        : input.trainingOptions && <>
          {hadSkilled && <small className="muted">{tr("Deine bisherige Auswahl enthält keine Übungen. Lass alle drei Felder leer, um ohne Bonus fortzufahren, oder ergänze alle drei Übungen.",
            "Your previous choice has no proficiencies. Leave all three fields blank to continue without a bonus, or choose all three proficiencies.")}</small>}
          <SkilledChoice options={input.trainingOptions} picks={value.training ?? []}
            onChange={training => update({ ...value, training })} />
          {hadSkilled && !!value.training?.length &&
            <button type="button" onClick={() => update({ ...value, training: [] })}>{tr("Übungen zurücksetzen", "Reset proficiencies")}</button>}
        </>)}
      {tome.cantripCount > 0 && <>
        <strong>{tr("Buch der Schatten", "Book of Shadows")}</strong>
        <small className="muted">{tr("Die Zaubertricks zählen nicht zum Klassenlimit.", "The cantrips don’t count against your class limit.")}
          {legacy
            ? tome.ritualCount > 0 && tr(" Die Zauber aus dem Buch der uralten Geheimnisse kannst du über das Buch nur als Ritual wirken.", " You can cast spells from Book of Ancient Secrets through the book only as rituals.")
            : tr(" Solange du das Buch bei dir trägst, sind seine Zauber vorbereitet. Für die Ritualzauber kannst du auch Zauberplätze nutzen.", " While you carry the book, its spells are prepared. You can also use spell slots to cast the ritual spells.")}</small>
        <div className="inv-spells">
          {spellFields("cantrips", labelFor("Tome Cantrip"), tome.cantripCount)}
          {spellFields("rituals", labelFor("Tome Ritual"), tome.ritualCount)}
        </div>
      </>}
      <small role="status">{problem ?? tr("Auswahl vollständig.", "Selection complete.")}</small>
    </fieldset>
  );
}
