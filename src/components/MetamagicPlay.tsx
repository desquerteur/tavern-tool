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
  const [error, setError] = useState("");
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
    catch (e) { setError(e instanceof Error ? e.message : "Punkte konnten nicht abgezogen werden."); }
    finally { setBusy(false); }
  };
  return (
    <section data-testid="metamagic-play">
      <h4 className="sh-sub">Metamagic · {left}/{level} Sorcery Points</h4>
      <p className="muted">Ein Klick zieht nur Punkte ab. Zauber, Ziele und Effekte separat abhandeln.
        Normalerweise eine Option pro Zauber.
        {innate && " Mit aktiver Innate Sorcery bis zu zwei."}
        {innate && level >= 20 && " Dann ist in jedem eigenen Zug eine Option gratis – dafür keine Punkte abbuchen."}
      </p>
      {options.map(option => {
        const cost = option.cost === "level" ? Math.max(1, grade) : option.cost;
        return (
          <div className="sh-use" key={option.name}>
            <div className="sh-use-name">
              <strong>{option.name}</strong>
              <small>{option.summary}</small>
            </div>
            {option.cost === "level" && spend && (
              <select aria-label="Twinned Spell: gewirkter Zaubergrad" value={grade} onChange={e => setGrade(Number(e.target.value))}>
                {Array.from({ length: 10 }, (_, n) => <option key={n} value={n}>{n ? "Grad " + n : "Cantrip"}</option>)}
              </select>
            )}
            {spend ? (
              <button className="sh-mini" aria-label={option.name + ": " + cost + " SP ausgeben"}
                disabled={busy || left < cost} onClick={() => pay(option.name)}>−{cost} SP</button>
            ) : <small>{option.cost === "level" ? "nach Grad" : cost + " SP"}</small>}
          </div>
        );
      })}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
