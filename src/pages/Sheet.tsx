import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { onSnapshot } from "firebase/firestore";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import { characterRef, patchCharacter, removeCharacter } from "../lib/characters";
import { fmtMod, mod, type Character } from "../lib/types";
import { ABILITIES, ABILITY_NAMES, SKILLS, getClass, profBonus } from "../data/srd";
import {
  SUBCLASS_LEVEL, expertiseCount, featuresFor, isClassFeatureName, spellSlots, subclassOf, SCHOLAR_SKILLS,
} from "../data/progression";
import { advance, armorClass } from "../lib/rules";
import "./Character.css";

const spellUrl = (name: string) =>
  `https://5e.tools/spells.html#${name.toLowerCase().replace(/ /g, "%20")}_xphb`;

interface Roll { key: number; label: string; die: number; bonus: number }

export default function Sheet() {
  const { id } = useParams();
  const user = useUser();
  const navigate = useNavigate();
  const [c, setC] = useState<Character>();
  const [error, setError] = useState("");
  const [rolls, setRolls] = useState<Roll[]>([]);
  const [amount, setAmount] = useState(1);
  const [notes, setNotes] = useState<string>();
  const [newSpell, setNewSpell] = useState("");
  const [newItem, setNewItem] = useState("");

  useEffect(() => {
    if (!user || !id) return;
    return onSnapshot(
      characterRef(user.uid, id),
      (snap) => {
        if (snap.exists()) setC(snap.data() as Character);
        else setError("Charakter nicht gefunden.");
      },
      (e) => setError(e.message),
    );
  }, [user, id]);

  if (user === null) {
    return (
      <div className="chr-page">
        <div className="card chr-center">
          <p>Melde dich an, um deinen Charakterbogen zu sehen.</p>
          <button className="primary" onClick={login}>Mit Google anmelden</button>
        </div>
      </div>
    );
  }
  if (error) return <div className="chr-page"><p className="chr-error">{error}</p><Link to="/characters">Zurück</Link></div>;
  if (!user || !id || !c) return <div className="chr-page muted">Lädt…</div>;

  const uid = user.uid;
  const prof = profBonus(c.level);
  const cls = getClass(c.className);
  const alert = c.features.some((f) => f.startsWith("Alert"));
  const initiative = mod(c.abilities.dex) + (alert ? prof : 0);
  const expertise = c.expertise ?? [];
  const jack = c.className === "Bard" && c.level >= 2 ? Math.floor(prof / 2) : 0;
  const skillMod = (s: string) => mod(c.abilities[SKILLS[s]])
    + (expertise.includes(s) ? 2 * prof : c.skillProficiencies.includes(s) ? prof : jack);
  const expertiseMax = expertiseCount(c.className, c.level);
  const expertiseOptions = c.skillProficiencies.filter((s) =>
    !expertise.includes(s) && (c.className !== "Wizard" || SCHOLAR_SKILLS.includes(s)));
  const slots = spellSlots(c.className, c.level);
  const equipmentAc = armorClass(c.equipment, c.abilities, c.className, c.level, c.subclass);
  const classFeatures = featuresFor(c.className, c.level, c.subclass);
  const otherFeatures = c.features.filter((f) => !isClassFeatureName(c.className, f));

  const patch = (p: Partial<Character>) =>
    patchCharacter(uid, id, p).catch((e: Error) => setError(e.message));

  const roll = (label: string, bonus: number) => {
    const die = 1 + Math.floor(Math.random() * 20);
    setRolls((list) => [{ key: Date.now() + Math.random(), label, die, bonus }, ...list].slice(0, 5));
  };

  // Damage consumes temporary Hit Points first.
  const damage = () => {
    const absorbed = Math.min(c.tempHp, amount);
    patch({ tempHp: c.tempHp - absorbed, currentHp: Math.max(0, c.currentHp - (amount - absorbed)) });
  };
  const heal = () => patch({ currentHp: Math.min(c.maxHp, c.currentHp + amount) });

  const levelUp = () => {
    if (window.confirm(`Auf Level ${c.level + 1} aufsteigen? Hit Points steigen um den Durchschnittswert.`)) {
      patch(advance(c, c.level + 1));
    }
  };

  // Changing equipment also recalculates the Armor Class.
  const setEquipment = (equipment: string[]) =>
    patch({ equipment, ac: armorClass(equipment, c.abilities, c.className, c.level, c.subclass) });

  // Clicking a free pip spends one slot, clicking a used pip gives one back.
  const setSlot = (key: string, index: number) => {
    const used = c.slotsUsed?.[key] ?? 0;
    patch({ slotsUsed: { ...c.slotsUsed, [key]: used + (index < used ? -1 : 1) } });
  };

  async function remove() {
    if (!window.confirm(`„${c!.name}“ wirklich löschen?`)) return;
    await removeCharacter(uid, id!);
    navigate("/characters");
  }

  return (
    <div className="chr-page">
      <div className="card chr-head">
        <div>
          <h1>{c.name}</h1>
          <div className="muted">{c.species} · {c.className} {c.level}{c.subclass ? ` (${c.subclass})` : ""} · {c.background}</div>
        </div>
        <div className="chr-chips">
          {c.level < 20 && cls && <button className="primary" onClick={levelUp}>Level Up</button>}
          <Link to={`/builder/${id}`}><button>Bearbeiten</button></Link>
          <button onClick={remove}>Löschen</button>
        </div>
      </div>

      {c.level >= SUBCLASS_LEVEL && !c.subclass && subclassOf(c.className) && (
        <div className="card chr-head">
          <span>Ab Level {SUBCLASS_LEVEL} hast du eine Subclass.</span>
          <button className="primary" onClick={() => patch(advance(c, c.level, subclassOf(c.className)))}>
            {subclassOf(c.className)} wählen
          </button>
        </div>
      )}

      <div className="chr-abilities">
        {ABILITIES.map((a) => (
          <button key={a} className="chr-box" onClick={() => roll(`${ABILITY_NAMES[a]} Check`, mod(c.abilities[a]))}>
            <span>{ABILITY_NAMES[a]}</span>
            <strong>{fmtMod(mod(c.abilities[a]))}</strong>
            <small>{c.abilities[a]}</small>
          </button>
        ))}
      </div>

      <div className="chr-abilities">
        <div className="chr-box">
          <span>Armor Class</span><strong>{c.ac}</strong>
          {equipmentAc !== c.ac && (
            <button className="chr-small" title="Armor Class aus der Ausrüstung übernehmen" onClick={() => patch({ ac: equipmentAc })}>
              Ausrüstung: {equipmentAc}
            </button>
          )}
        </div>
        <button className="chr-box" onClick={() => roll("Initiative", initiative)}><span>Initiative</span><strong>{fmtMod(initiative)}</strong></button>
        <div className="chr-box"><span>Speed</span><strong>{c.speed}</strong><small>ft</small></div>
        <div className="chr-box"><span>Proficiency</span><strong>{fmtMod(prof)}</strong></div>
        <div className="chr-box"><span>Passive Perception</span><strong>{10 + skillMod("Perception")}</strong></div>
        {cls?.caster && (
          <button className="chr-box" onClick={() => roll("Spell Attack", mod(c.abilities[cls.caster!]) + prof)}>
            <span>Spell Attack</span>
            <strong>{fmtMod(mod(c.abilities[cls.caster]) + prof)}</strong>
            <small>Save DC {8 + mod(c.abilities[cls.caster]) + prof}</small>
          </button>
        )}
      </div>

      <div className="card chr-hp">
        <div>
          <span className="muted">Hit Points</span>
          <strong>{c.currentHp} / {c.maxHp}</strong>
        </div>
        <input type="number" min={1} value={amount} aria-label="Betrag"
          onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))} />
        <button className="primary" onClick={damage}>− Schaden</button>
        <button onClick={heal}>+ Heilen</button>
        <label>Temp HP{" "}
          <input type="number" min={0} value={c.tempHp} onChange={(e) => patch({ tempHp: Math.max(0, Number(e.target.value)) })} />
        </label>
      </div>

      {slots.length > 0 && (
        <div className="card">
          <div className="chr-head">
            <h3>Spell Slots</h3>
            <div className="chr-chips">
              {c.className === "Warlock" && (
                <button onClick={() => patch({ slotsUsed: {} })}>Short Rest</button>
              )}
              <button onClick={() => patch({ slotsUsed: {} })}>Long Rest (Slots)</button>
            </div>
          </div>
          <div className="chr-slots">
            {slots.map((row) => (
              <div key={row.key} className="chr-slot-row">
                <span>{row.label}</span>
                {Array.from({ length: row.total }, (_, i) => {
                  const used = i < (c.slotsUsed?.[row.key] ?? 0);
                  return (
                    <button key={i} className={`chr-pip ${used ? "used" : ""}`} aria-pressed={used}
                      aria-label={`${row.label}, Slot ${i + 1}${used ? " verbraucht" : " frei"}`}
                      onClick={() => setSlot(row.key, i)} />
                  );
                })}
              </div>
            ))}
          </div>
          <small className="muted">Ausgefüllt = frei, leer = verbraucht.</small>
        </div>
      )}

      <div className="chr-columns">
        <div className="card">
          <h3>Saving Throws</h3>
          {ABILITIES.map((a) => {
            const on = c.savingThrows.includes(a);
            const bonus = mod(c.abilities[a]) + (on ? prof : 0);
            return (
              <button key={a} className="chr-row" onClick={() => roll(`${ABILITY_NAMES[a]} Save`, bonus)}>
                <span>{on ? "●" : "○"} {ABILITY_NAMES[a]}</span><strong>{fmtMod(bonus)}</strong>
              </button>
            );
          })}
        </div>

        <div className="card">
          <h3>Skills</h3>
          {Object.keys(SKILLS).map((s) => (
            <button key={s} className="chr-row" onClick={() => roll(s, skillMod(s))}>
              <span>{expertise.includes(s) ? "◆" : c.skillProficiencies.includes(s) ? "●" : "○"} {s} <small className="muted">{SKILLS[s].toUpperCase()}</small></span>
              <strong>{fmtMod(skillMod(s))}</strong>
            </button>
          ))}
          {expertiseMax > 0 && (
            <div className="chr-expertise">
              <small className="muted">◆ Expertise {expertise.length}/{expertiseMax}</small>
              {expertise.length < expertiseMax && expertiseOptions.length > 0 && (
                <select value="" aria-label="Expertise wählen" onChange={(e) => patch({ expertise: [...expertise, e.target.value] })}>
                  <option value="">+ Expertise wählen</option>
                  {expertiseOptions.map((s) => <option key={s}>{s}</option>)}
                </select>
              )}
              {expertise.map((s) => (
                <button key={s} className="chr-small" aria-label={`Expertise ${s} entfernen`}
                  onClick={() => patch({ expertise: expertise.filter((x) => x !== s) })}>{s} ×</button>
              ))}
            </div>
          )}
        </div>

        <div className="chr-stack">
          <div className="card">
            <h3>Spells</h3>
            {c.spells.length === 0 && <p className="muted">Keine Spells.</p>}
            {c.spells.map((s) => (
              <div key={s} className="chr-item">
                <a href={spellUrl(s)} target="_blank" rel="noreferrer">{s}</a>
                <button aria-label={`${s} entfernen`} onClick={() => patch({ spells: c.spells.filter((x) => x !== s) })}>×</button>
              </div>
            ))}
            <form className="chr-add" onSubmit={(e) => {
              e.preventDefault();
              const s = newSpell.trim();
              if (s && !c.spells.includes(s)) patch({ spells: [...c.spells, s] });
              setNewSpell("");
            }}>
              <input value={newSpell} placeholder="Spell hinzufügen (englisch)" onChange={(e) => setNewSpell(e.target.value)} />
              <button type="submit">+</button>
            </form>
          </div>

          <div className="card">
            <h3>Features & Traits</h3>
            {classFeatures.map((f) => (
              <details key={`${f.level}-${f.name}`} className="chr-feature">
                <summary>
                  <small className="muted">Lv {f.level}</small> {f.name}
                  {f.subclass && <small className="chr-gold"> Subclass</small>}
                </summary>
                <p className="muted">{f.summary}</p>
              </details>
            ))}
            <ul>{otherFeatures.map((f) => <li key={f}>{f}</li>)}</ul>
          </div>

          <div className="card">
            <h3>Ausrüstung</h3>
            {c.equipment.map((item, i) => (
              <div key={`${item}-${i}`} className="chr-item">
                <span>{item}</span>
                <button aria-label={`${item} entfernen`} onClick={() => setEquipment(c.equipment.filter((_, x) => x !== i))}>×</button>
              </div>
            ))}
            <form className="chr-add" onSubmit={(e) => {
              e.preventDefault();
              const item = newItem.trim();
              if (item) setEquipment([...c.equipment, item]);
              setNewItem("");
            }}>
              <input value={newItem} placeholder="Gegenstand hinzufügen" onChange={(e) => setNewItem(e.target.value)} />
              <button type="submit">+</button>
            </form>
          </div>

          <div className="card">
            <h3>Notizen</h3>
            <textarea rows={6} value={notes ?? c.notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => { if (notes !== undefined && notes !== c.notes) patch({ notes }); }} />
            <small className="muted">Wird beim Verlassen des Feldes gespeichert.</small>
          </div>
        </div>
      </div>

      {rolls.length > 0 && (
        <div className="chr-toast" role="status">
          <button className="chr-close" onClick={() => setRolls([])} aria-label="Schließen">×</button>
          {rolls.map((r, i) => (
            <div key={r.key} className={i === 0 ? "latest" : "muted"}>
              {r.label}: <strong>{r.die + r.bonus}</strong>{" "}
              <small>(d20 {r.die} {fmtMod(r.bonus)}){r.die === 20 ? " – Natural 20!" : r.die === 1 ? " – Natural 1" : ""}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
