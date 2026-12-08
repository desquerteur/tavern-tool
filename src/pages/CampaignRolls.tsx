import { useEffect, useMemo, useState } from "react";
import { Timestamp } from "firebase/firestore";
import { settingsOf, setPlayersSeeRolls, type CampaignDoc } from "../lib/campaigns";
import { KIND_LABELS, pruneRollLog, watchRollLog, type RollLogEntry } from "../lib/rollLog";
import type { RollKind } from "../lib/rollEvents";
import "./CampaignRolls.css";

const ago = (min: number) => Timestamp.fromMillis(Date.now() - min * 60_000);
/** Demo log so the signed-out demo campaign shows how the tab looks. */
export const DEMO_ROLLS: RollLogEntry[] = [
  { id: "d1", uid: "demo-p1", playerName: "Lena", characterId: "c1", characterName: "Grom Eisenfaust", label: "Longsword – Angriff", kind: "attack",
    expression: "1d20+5", dice: [{ sides: 20, value: 20, kept: true }], modifier: 5, total: 25, mode: "normal", nat20: true, nat1: false, locked: false, hidden: false, createdAt: ago(1) },
  { id: "d2", uid: "demo-p1", playerName: "Lena", characterId: "c1", characterName: "Grom Eisenfaust", label: "Longsword – Schaden (Slashing)", kind: "damage",
    expression: "2d8+3", dice: [{ sides: 8, value: 6, kept: true }, { sides: 8, value: 4, kept: true }], modifier: 3, total: 13, mode: "normal", nat20: false, nat1: false, locked: false, hidden: false, createdAt: ago(1) },
  { id: "d3", uid: "demo-p2", playerName: "Tom", characterId: "c2", characterName: "Elara", label: "Wahrnehmung", kind: "skill",
    expression: "1d20+4", dice: [{ sides: 20, value: 7, kept: false }, { sides: 20, value: 15, kept: true }], modifier: 4, total: 19, mode: "adv", nat20: false, nat1: false, locked: false, hidden: false, createdAt: ago(3) },
  { id: "d4", uid: "demo-dm", playerName: "Mira", characterId: null, characterName: null, label: "Verdeckter Wurf", kind: "tray",
    expression: "1d20+2", dice: [{ sides: 20, value: 12, kept: true }], modifier: 2, total: 14, mode: "normal", nat20: false, nat1: false, locked: false, hidden: true, createdAt: ago(4) },
  { id: "d5", uid: "demo-p2", playerName: "Tom", characterId: "c2", characterName: "Elara", label: "Rettungswurf GES", kind: "save",
    expression: "1d20+6", dice: [{ sides: 20, value: 1, kept: true }], modifier: 6, total: 7, mode: "normal", nat20: false, nat1: true, locked: false, hidden: false, createdAt: ago(6) },
  { id: "d6", uid: "demo-p2", playerName: "Tom", characterId: "c2", characterName: "Elara", label: "Attributswurf 1 (4d6, niedrigster fällt weg)", kind: "builder",
    expression: "4d6kh3", dice: [{ sides: 6, value: 5, kept: true }, { sides: 6, value: 2, kept: false }, { sides: 6, value: 6, kept: true }, { sides: 6, value: 4, kept: true }], modifier: 0, total: 15, mode: "normal", nat20: false, nat1: false, locked: true, hidden: false, createdAt: ago(60 * 26) },
];

const fmt = (t: Timestamp | null) => {
  if (!t) return "gerade eben";
  const d = t.toDate();
  const today = new Date().toDateString() === d.toDateString();
  return d.toLocaleString("de-AT", today ? { timeStyle: "short" } : { dateStyle: "short", timeStyle: "short" });
};

export default function CampaignRolls({ campaign, uid, demo }: { campaign: CampaignDoc; uid: string; demo?: boolean }) {
  const isDm = campaign.ownerId === uid;
  const seeOthers = settingsOf(campaign).playersSeeRolls !== false;
  const [list, setList] = useState<RollLogEntry[]>(demo ? DEMO_ROLLS : []);
  const [error, setError] = useState("");
  const [player, setPlayer] = useState("");
  const [kind, setKind] = useState<"" | RollKind>("");

  useEffect(() => {
    if (demo) return;
    setError("");
    return watchRollLog(campaign.id, uid, isDm, seeOthers, setList, (e) => setError(e.message));
  }, [demo, campaign.id, uid, isDm, seeOthers]);

  // Retention: the DM's client trims the log (30 days / 500 entries) once per visit.
  useEffect(() => { if (isDm && !demo) void pruneRollLog(campaign.id); }, [isDm, demo, campaign.id]);

  const players = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of list) m.set(e.uid, campaign.memberNames?.[e.uid] ?? e.playerName);
    return [...m];
  }, [list, campaign.memberNames]);
  const kinds = useMemo(() => [...new Set(list.map((e) => e.kind))], [list]);
  const shown = list.filter((e) => (!player || e.uid === player) && (!kind || e.kind === kind));

  return (
    <section className="camp-section rolls">
      <div className="rolls-head">
        <h2>Würfe</h2>
        <p className="muted">
          {isDm ? "Jeder Wurf der Spieler landet hier automatisch – vom Bogen, aus der Würfelschale und aus der Charaktererstellung."
            : seeOthers ? "Alle Würfe der Gruppe. Verdeckte Würfe der Spielleitung sind nicht sichtbar." : "Deine eigenen Würfe. Die Spielleitung sieht alle Würfe."}
        </p>
        {isDm && (
          <label className="rolls-toggle">
            <input type="checkbox" checked={seeOthers} disabled={demo}
              onChange={(e) => setPlayersSeeRolls(campaign.id, e.target.checked).catch((err: Error) => setError(err.message))} />
            Spieler sehen die Würfe der anderen
          </label>
        )}
      </div>

      <div className="rolls-filter">
        <select value={player} onChange={(e) => setPlayer(e.target.value)} aria-label="Spieler filtern">
          <option value="">Alle Spieler</option>
          {players.map(([u, n]) => <option key={u} value={u}>{n}</option>)}
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value as RollKind | "")} aria-label="Wurfart filtern">
          <option value="">Alle Wurfarten</option>
          {kinds.map((k) => <option key={k} value={k}>{KIND_LABELS[k] ?? k}</option>)}
        </select>
      </div>

      {error && <p className="error">{error.includes("index") ? "Das Würfelprotokoll wird gerade eingerichtet – bitte in ein paar Minuten neu laden." : error}</p>}
      {!shown.length && !error && <p className="muted rolls-empty">Noch keine Würfe.</p>}

      <ol className="rolls-list">
        {shown.map((e) => (
          <li key={e.id} className={"roll-row" + (e.nat20 ? " nat20" : e.nat1 ? " nat1" : "") + (e.hidden ? " hidden" : "")}>
            <div className="roll-main">
              <div className="roll-who">
                <b>{e.characterName || campaign.memberNames?.[e.uid] || e.playerName}</b>
                {e.characterName && <span className="muted"> · {campaign.memberNames?.[e.uid] ?? e.playerName}</span>}
              </div>
              <div className="roll-what">
                {e.label}
                {e.mode !== "normal" && <span className={"roll-tag " + e.mode}>{e.mode === "adv" ? "ADV" : "DIS"}</span>}
                {e.locked && <span className="roll-tag locked" title="Einmaliger, gesperrter Wurf">🔒 gesperrt</span>}
                {e.hidden && <span className="roll-tag hidden">🙈 verdeckt</span>}
                {e.nat20 && <span className="roll-tag crit">Natural 20</span>}
                {e.nat1 && <span className="roll-tag fumble">Natural 1</span>}
              </div>
              <div className="roll-dice">
                <span className="muted">{e.expression}:</span>{" "}
                {e.dice.map((d, i) => (
                  <span key={i} className={"roll-die" + (d.kept ? "" : " dropped") + (d.sides === 20 && d.kept && d.value === 20 ? " crit" : "")
                    + (d.sides === 20 && d.kept && d.value === 1 ? " fumble" : "")} title={`d${d.sides}`}>{d.value}</span>
                ))}
                {e.modifier !== 0 && <span className="muted"> {e.modifier > 0 ? "+" : "−"}{Math.abs(e.modifier)}</span>}
              </div>
            </div>
            <div className="roll-side">
              <b className="roll-total">{e.total}</b>
              <small className="muted">{fmt(e.createdAt)}</small>
            </div>
          </li>
        ))}
      </ol>
      <p className="muted rolls-note">Würfe werden im Browser berechnet und gespeichert (keine Server-Prüfung). Das Protokoll behält die letzten 500 Würfe bzw. 30 Tage.</p>
    </section>
  );
}
