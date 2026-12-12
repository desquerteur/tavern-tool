import { useState } from "react";
import type { hitDiceRecovery } from "../rules/multiclassRecovery";

export function DiceRecovery({ dice, save }: {
  dice: ReturnType<typeof hitDiceRecovery>;
  save: (spent: Readonly<Record<number, number>>) => Promise<void>;
}) {
  const [choice, setChoice] = useState<Record<number, number>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const picked = Object.values(choice).reduce((a, b) => a + b, 0);
  return <fieldset className="sh-recovery" disabled={busy}>
    <legend>Hit Dice zurückerhalten · {picked}/{dice.recoverable}</legend>
    {Object.entries(dice.spent).filter(([, n]) => n > 0).map(([size, n]) =>
      <label key={size}>d{size} · {n} verbraucht
        <select value={choice[Number(size)] ?? 0}
          onChange={e => setChoice({ ...choice, [size]: Number(e.target.value) })}>
          {Array.from({ length: Math.min(n, dice.recoverable) + 1 }, (_, i) => <option key={i}>{i}</option>)}
        </select>
      </label>)}
    <button className="primary" disabled={picked !== dice.recoverable} onClick={async () => {
      setBusy(true);
      try { await save(dice.recover(choice)); }
      catch (err) { setError((err as Error).message); }
      finally { setBusy(false); }
    }}>Hit Dice auffüllen</button>
    {error && <p role="alert">{error}</p>}
  </fieldset>;
}
