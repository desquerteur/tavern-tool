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
      <p>{label} · fest: {prior[key].join(", ")}
        {prior[key].some(s => !tome[key].includes(s)) && <small> Wähle bei den Klassenzaubern einen anderen Zauber.</small>}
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
            <option value="">Bitte wählen</option>
            {current && !tome[key].includes(current) && <option disabled value={current}>{current} · neu wählen</option>}
            {tome[key].map(s => <option key={s} value={s} disabled={current !== s && selected.includes(s)}>{s}</option>)}
          </select>
        </label>
      );
    });
  }

  return (
    <fieldset className="inv-choice" data-testid="invocation-choice">
      <legend>Eldritch Invocations · {picks.length}/{count}</legend>
      {legacy && input.level >= 3 && (prior.boon ? <p>Pact Boon · fest: {prior.boon}</p> :
        <label>Pact Boon
          <select value={value.boon ?? ""} onChange={e => update({ ...value, boon: e.target.value || undefined })}>
            <option value="">Bitte wählen</option>
            {BOONS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>)}
      {!!prior.picks.length && <small className="muted">Du kannst beim Aufstieg eine bisherige Invocation tauschen.</small>}
      {picks.length > 0 && <ul>
        {picks.map((pick, i) => {
          const known = prior.picks.includes(pick);
          const option = options.find(o => o.name === invocationName(pick));
          const fixed = known && !canReplaceInvocation(input, pick);
          return (
            <li key={i + pick}>
              <span>{pick}
                {known && !canonicalInvocation(input.rules, pick) && !(option?.targets && pick === option.name)
                  && <small className="muted">Alter Freitext · kein automatischer Bonus</small>}
                {known && option?.targets && pick === option.name &&
                  <small className="muted">Alte Auswahl ohne Ziel · kein automatischer Bonus</small>}
                {fixed && <small className="muted">{pick === LESSON_SKILLED && input.trainingLock
                  ? input.trainingLock : "Voraussetzung für eine andere Invocation"}</small>}
              </span>
              {!fixed && !(known && removed) && (
                <button type="button" aria-label={(known ? "Tauschen: " : "Entfernen: ") + pick}
                  onClick={() => update({ ...value, picks: picks.filter((_, j) => i !== j) })}>
                  {known ? "Tauschen" : "Entfernen"}
                </button>
              )}
            </li>
          );
        })}
      </ul>}
      {removed && <div className="row">
        <small>Getauscht: {removed}{undoDrops && " → " + undoDrops}</small>
        <button type="button" onClick={() => update({
          ...value, picks: [...prior.picks, ...picks.filter(p => !prior.picks.includes(p) && p !== undoDrops)],
        })}>Tausch zurücksetzen</button>
      </div>}
      {picks.length < count && <>
        <label>Invocation hinzufügen
          <select value="" onChange={e => update({ ...value, picks: [...picks, e.target.value] })}>
            <option disabled value="">Bitte wählen</option>
            {available.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        {!!blocked.length && <details>
          <summary>Fehlende Voraussetzungen ({blocked.length})</summary>
          {blocked.map(o => <p key={o.name}>{o.name} · {o.reason}</p>)}
        </details>}
      </>}
      {!legacy && picks.includes(LESSON_SKILLED) && (fixedTraining
        ? <p>Skilled · fest beim Aufstieg: {fixedTraining.join(", ")}</p>
        : input.trainingOptions && <>
          {hadSkilled && <small className="muted">Deine bisherige Auswahl enthält keine Übungen.
            Lass alle drei Felder leer, um ohne Bonus fortzufahren, oder ergänze alle drei Übungen.</small>}
          <SkilledChoice options={input.trainingOptions} picks={value.training ?? []}
            onChange={training => update({ ...value, training })} />
          {hadSkilled && !!value.training?.length &&
            <button type="button" onClick={() => update({ ...value, training: [] })}>Übungen zurücksetzen</button>}
        </>)}
      {tome.cantripCount > 0 && <>
        <strong>Book of Shadows</strong>
        <small className="muted">Die Cantrips zählen nicht zum Klassenlimit.
          {legacy
            ? tome.ritualCount > 0 && " Die Zauber aus Book of Ancient Secrets kannst du über das Buch nur als Ritual wirken."
            : " Solange du das Buch bei dir trägst, sind seine Zauber vorbereitet. Für die Ritualzauber kannst du auch Spell Slots nutzen."}</small>
        <div className="inv-spells">
          {spellFields("cantrips", "Tome Cantrip", tome.cantripCount)}
          {spellFields("rituals", "Tome Ritual", tome.ritualCount)}
        </div>
      </>}
      <small role="status">{problem ?? "Auswahl vollständig."}</small>
    </fieldset>
  );
}
