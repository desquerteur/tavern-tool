import { tr } from "../i18n/locale";
import { term } from "../i18n/terms";
import { summaryText } from "../i18n/summaries";
import { useState } from "react";
import { metaCount, metaOptions, pointKey, sorcererTrack } from "../rules/metamagic";
import type { SheetCharacter } from "../pages/sheetData";

interface Props {
  sheet: SheetCharacter;
  edition: string;
  spend?: (name: string, grade: number) => Promise<void>;
}

/** Not part of the spell-slot action: some options apply only after attacks or damage rolls. */
export function MetamagicPlay({ sheet, edition, spend }: Props) {
  const [grade, setGrade] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>("");
  const ruleset = edition === "5e-2014" ? "5e-2014" : "5e-2024";
  const { level, picks } = sorcererTrack(sheet);
  const options = metaOptions(edition).filter(option => picks.includes(option.name));
  if (!metaCount(edition, level) || !options.length) return null;
  const left = Math.max(0, level - (sheet.usesUsed?.[pointKey] ?? 0));
  const innate = edition === "5e-2024" && level >= 7;
  const pay = async (name: string) => {
    if (busy || !spend) return;
    setError("");
    setBusy(true);
    try { await spend(name, grade); }
    catch (e) { setError(e instanceof Error ? e.message : null); }
    finally { setBusy(false); }
  };
  return (
    <section data-testid="metamagic-play">
      <h4 className="sh-sub">{term("Metamagic", ruleset)} · {left}/{level} {term("Sorcery Points", ruleset)}</h4>
      <p className="muted">{tr("Ein Klick zieht nur Punkte ab. Zauber, Ziele und Effekte separat abhandeln. Normalerweise eine Option pro Zauber.",
        "Clicking only spends points. Resolve spells, targets, and effects separately. Normally, you can use one option per spell.")}
        {innate && tr(" Mit aktiver Intuitiver Zauberei sind bis zu zwei möglich.", " While Innate Sorcery is active, you can use up to two.")}
        {innate && level >= 20 && tr(" Dann ist in jedem eigenen Zug eine Option gratis – dafür keine Punkte abbuchen.", " You also get one free option on each of your turns. Don’t spend points for it.")}
      </p>
      {options.map(option => {
        const cost = option.cost === "level" ? Math.max(1, grade) : option.cost;
        return (
          <div className="sh-use" key={option.name}>
            <div className="sh-use-name">
              <strong>{term(option.name, ruleset)}</strong>
              <small>{summaryText(option.summary, ruleset)}</small>
            </div>
            {option.cost === "level" && spend && (
              <select aria-label={term(option.name, ruleset) + tr(": gewirkter Zaubergrad", ": spell level cast")} value={grade} onChange={e => setGrade(Number(e.target.value))}>
                {Array.from({ length: 10 }, (_, n) => <option key={n} value={n}>{n ? term(`Level ${n}`) : term("Cantrip")}</option>)}
              </select>
            )}
            {spend ? (
              <button className="sh-mini" aria-label={tr(`${term(option.name, ruleset)}: ${cost} ZP ausgeben`, `${option.name}: spend ${cost} SP`)}
                disabled={busy || left < cost} onClick={() => pay(option.name)}>−{cost} {tr("ZP", "SP")}</button>
            ) : <small>{option.cost === "level" ? tr("nach Grad", "by spell level") : cost + tr(" ZP", " SP")}</small>}
          </div>
        );
      })}
      {error !== "" && <p role="alert">{error ?? tr("Punkte konnten nicht abgezogen werden.", "Couldn’t spend points.")}</p>}
    </section>
  );
}
