import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getDoc } from "firebase/firestore";
import { login } from "../lib/firebase";
import { useUser } from "../lib/useUser";
import { characterRef, saveCharacter } from "../lib/characters";
import { fmtMod, mod, type Abilities, type Ability, type Character } from "../lib/types";
import {
  ABILITIES, ABILITY_NAMES, BACKGROUNDS, CLASSES, SKILLS, SPECIES, SPELLS, STANDARD_ARRAY,
  getClass, profBonus,
} from "../data/srd";
import "./Character.css";

const STEPS = ["Klasse", "Spezies", "Attribute", "Hintergrund", "Ausrüstung", "Name & Fertig"];
const DEFAULT_SCORES: Abilities = { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 };

export default function Builder() {
  const { id } = useParams();
  const user = useUser();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [existing, setExisting] = useState<Character>();
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [level, setLevel] = useState(1);
  const [className, setClassName] = useState("");
  const [speciesName, setSpeciesName] = useState("");
  const [backgroundName, setBackgroundName] = useState("");
  const [method, setMethod] = useState<"array" | "manual">("array");
  const [base, setBase] = useState<Abilities>(DEFAULT_SCORES);
  const [plus2, setPlus2] = useState<Ability | "">("");
  const [plus1, setPlus1] = useState<Ability | "">("");
  const [classSkills, setClassSkills] = useState<string[]>([]);
  const [humanSkill, setHumanSkill] = useState("");
  const [spells, setSpells] = useState<string[]>([]);
  const [pack, setPack] = useState<"keep" | "class" | "gold">("class");

  useEffect(() => {
    if (!id || !user) return;
    getDoc(characterRef(user.uid, id)).then((snap) => {
      if (!snap.exists()) {
        setError("Charakter nicht gefunden.");
      } else {
        const c = snap.data() as Character;
        const bgSkills = BACKGROUNDS.find((b) => b.name === c.background)?.skills ?? [];
        const own = c.skillProficiencies.filter((s) => !bgSkills.includes(s));
        const cls = getClass(c.className);
        const extra = c.species === "Human" && cls && own.length > cls.skillCount ? own[own.length - 1] : "";
        setExisting(c);
        setName(c.name);
        setLevel(c.level);
        setClassName(c.className);
        setSpeciesName(c.species);
        setBackgroundName(c.background);
        setMethod("manual");
        setBase(c.abilities); // already includes bonuses
        setClassSkills(own.filter((s) => s !== extra));
        setHumanSkill(extra);
        setSpells(c.spells);
        setPack("keep");
      }
      setLoading(false);
    }).catch((e: Error) => { setError(e.message); setLoading(false); });
  }, [id, user]);

  const cls = getClass(className);
  const species = SPECIES.find((s) => s.name === speciesName);
  const background = BACKGROUNDS.find((b) => b.name === backgroundName);

  const abilities = { ...base };
  if (plus2) abilities[plus2] = Math.min(20, abilities[plus2] + 2);
  if (plus1) abilities[plus1] = Math.min(20, abilities[plus1] + 1);

  const conMod = mod(abilities.con);
  const maxHp = cls
    ? Math.max(1, cls.hitDie + conMod)
      + (level - 1) * Math.max(1, cls.hitDie / 2 + 1 + conMod)
      + (speciesName === "Dwarf" ? level : 0)
    : 0;

  function armorClass() {
    const dex = mod(abilities.dex);
    if (!cls) return 10 + dex;
    if (pack === "keep" && existing && existing.className === className) return existing.ac;
    if (pack === "gold") return 10 + dex + (cls.unarmored ? mod(abilities[cls.unarmored]) : 0);
    const a = cls.armor;
    return a.base + Math.min(dex, a.dexMax ?? 99) + (a.extra ? mod(abilities[a.extra]) : 0) + (a.shield ? 2 : 0);
  }

  function chooseClass(next: string) {
    if (next === className) return;
    setClassName(next);
    setClassSkills([]);
    setSpells([]);
    setPack("class");
  }

  function chooseBackground(next: string) {
    if (next === backgroundName) return;
    const skills = BACKGROUNDS.find((b) => b.name === next)?.skills ?? [];
    setBackgroundName(next);
    setPlus2("");
    setPlus1("");
    setClassSkills((list) => list.filter((s) => !skills.includes(s)));
  }

  /** Standard array: assigning a value swaps it with the ability that held it. */
  function assign(ability: Ability, value: number) {
    setBase((scores) => {
      const other = ABILITIES.find((a) => scores[a] === value);
      const next = { ...scores, [ability]: value };
      if (other) next[other] = scores[ability];
      return next;
    });
  }

  const toggle = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  async function save() {
    if (!user || !cls || !species || !background) return;
    setSaving(true);
    setError("");
    const equipment = pack === "keep" && existing && existing.className === className
      ? existing.equipment
      : pack === "gold" ? ["Startgold (statt Ausrüstungspaket)"] : cls.equipment;
    const features = [
      ...cls.features,
      ...species.traits.map((t) => `${t} (${species.name})`),
      `${background.feat} (Feat)`,
    ];
    const skills = new Set([...background.skills, ...classSkills]);
    if (species.name === "Human" && humanSkill) skills.add(humanSkill);
    const character: Character = {
      ownerId: user.uid,
      name: name.trim(),
      className: cls.name,
      subclass: existing?.subclass,
      species: species.name,
      background: background.name,
      level,
      abilities,
      maxHp,
      currentHp: existing ? Math.max(0, Math.min(maxHp, existing.currentHp + maxHp - existing.maxHp)) : maxHp,
      tempHp: existing?.tempHp ?? 0,
      ac: armorClass(),
      speed: species.speed,
      skillProficiencies: [...skills],
      savingThrows: cls.saves,
      spells,
      equipment,
      features,
      notes: existing?.notes ?? "",
      campaignId: existing?.campaignId,
    };
    try {
      navigate(`/sheet/${await saveCharacter(user.uid, character, id)}`);
    } catch (e) {
      setError(`Speichern fehlgeschlagen: ${(e as Error).message}`);
      setSaving(false);
    }
  }

  if (user === undefined || (user && loading)) return <div className="chr-page muted">Lädt…</div>;
  if (user === null) {
    return (
      <div className="chr-page">
        <div className="card chr-center">
          <p>Melde dich an, um einen Charakter zu erstellen.</p>
          <button className="primary" onClick={login}>Mit Google anmelden</button>
        </div>
      </div>
    );
  }

  const missing = [
    !cls && "Klasse", !species && "Spezies", !background && "Hintergrund", !name.trim() && "Name",
  ].filter(Boolean);
  const spellList = SPELLS[className];

  return (
    <div className="chr-page">
      <div className="chr-head">
        <h1>{id ? "Charakter bearbeiten" : "Charakter erstellen"}</h1>
        <label>Level{" "}
          <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
            {Array.from({ length: 20 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
      </div>
      <div className="chr-steps">
        {STEPS.map((label, i) => (
          <button key={label} className={i === step ? "primary" : ""} onClick={() => setStep(i)}>{i + 1}. {label}</button>
        ))}
      </div>
      {error && <p className="chr-error">{error}</p>}

      {step === 0 && (<>
        <div className="grid">
          {CLASSES.map((c) => (
            <button key={c.name} className={`card chr-choice ${c.name === className ? "selected" : ""}`} onClick={() => chooseClass(c.name)}>
              <h3>{c.name}</h3>
              <div>Hit Die d{c.hitDie} · {c.primary}</div>
              <div className="muted">{c.features.join(", ")}</div>
              {c.caster && <div className="chr-gold">Spellcaster</div>}
            </button>
          ))}
        </div>
        {cls && (
          <div className="card">
            <h3>Skills wählen ({classSkills.length}/{cls.skillCount})</h3>
            <div className="chr-chips">
              {cls.skills.map((s) => {
                const fromBackground = background?.skills.includes(s) ?? false;
                const on = fromBackground || classSkills.includes(s);
                return (
                  <button key={s} className={on ? "selected" : ""}
                    disabled={fromBackground || (!on && classSkills.length >= cls.skillCount)}
                    onClick={() => setClassSkills((l) => toggle(l, s))}>{s}</button>
                );
              })}
            </div>
            {spellList && (<>
              <h3>Spells</h3>
              {([["Cantrips", spellList.cantrips], ["Level 1", spellList.level1]] as const).map(([label, names]) => names.length > 0 && (
                <div key={label}>
                  <p className="muted">{label}</p>
                  <div className="chr-chips">
                    {names.map((s) => (
                      <button key={s} className={spells.includes(s) ? "selected" : ""} onClick={() => setSpells((l) => toggle(l, s))}>{s}</button>
                    ))}
                  </div>
                </div>
              ))}
            </>)}
          </div>
        )}
      </>)}

      {step === 1 && (<>
        <div className="grid">
          {SPECIES.map((s) => (
            <button key={s.name} className={`card chr-choice ${s.name === speciesName ? "selected" : ""}`} onClick={() => setSpeciesName(s.name)}>
              <h3>{s.name}</h3>
              <div>Speed {s.speed} ft</div>
              <div className="muted">{s.traits.join(", ")}</div>
            </button>
          ))}
        </div>
        {speciesName === "Human" && (
          <label className="card">Skillful – zusätzlicher Skill:{" "}
            <select value={humanSkill} onChange={(e) => setHumanSkill(e.target.value)}>
              <option value="">– wählen –</option>
              {Object.keys(SKILLS)
                .filter((s) => !classSkills.includes(s) && !background?.skills.includes(s))
                .map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        )}
      </>)}

      {step === 2 && (
        <div className="card">
          <div className="chr-chips">
            <button className={method === "array" ? "selected" : ""} onClick={() => { setMethod("array"); setBase(DEFAULT_SCORES); }}>Standard Array</button>
            <button className={method === "manual" ? "selected" : ""} onClick={() => setMethod("manual")}>Manuell</button>
          </div>
          <p className="muted">
            {method === "array" ? "Verteile 15, 14, 13, 12, 10, 8. Ein bereits vergebener Wert wird getauscht." : "Trage die Werte frei ein (3–20), z. B. gewürfelt."}
          </p>
          <div className="chr-abilities">
            {ABILITIES.map((a) => (
              <label key={a} className="chr-box">
                <span>{ABILITY_NAMES[a]}</span>
                {method === "array" ? (
                  <select value={base[a]} onChange={(e) => assign(a, Number(e.target.value))}>
                    {STANDARD_ARRAY.map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                ) : (
                  <input type="number" min={3} max={20} value={base[a] || ""}
                    onChange={(e) => setBase({ ...base, [a]: Math.min(20, Math.max(0, Number(e.target.value))) })} />
                )}
                <strong>{fmtMod(mod(abilities[a]))}</strong>
              </label>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (<>
        <div className="grid">
          {BACKGROUNDS.map((b) => (
            <button key={b.name} className={`card chr-choice ${b.name === backgroundName ? "selected" : ""}`} onClick={() => chooseBackground(b.name)}>
              <h3>{b.name}</h3>
              <div>{b.skills.join(", ")}</div>
              <div className="muted">Feat: {b.feat}</div>
              <div className="muted">{b.abilities.map((a) => ABILITY_NAMES[a]).join(", ")}</div>
            </button>
          ))}
        </div>
        {background && (
          <div className="card">
            <h3>Attributsboni</h3>
            {id && <p className="muted">Die gespeicherten Werte enthalten die Boni bereits. Nur wählen, wenn zusätzlich erhöht werden soll.</p>}
            {([["+2", plus2, setPlus2, plus1], ["+1", plus1, setPlus1, plus2]] as const).map(([label, value, set, other]) => (
              <label key={label} className="chr-inline">{label}{" "}
                <select value={value} onChange={(e) => set(e.target.value as Ability | "")}>
                  <option value="">– wählen –</option>
                  {background.abilities.filter((a) => a !== other).map((a) => <option key={a} value={a}>{ABILITY_NAMES[a]}</option>)}
                </select>
              </label>
            ))}
          </div>
        )}
      </>)}

      {step === 4 && (cls ? (
        <div className="grid">
          {existing && existing.className === className && (
            <button className={`card chr-choice ${pack === "keep" ? "selected" : ""}`} onClick={() => setPack("keep")}>
              <h3>Aktuelle behalten</h3>
              <div className="muted">{existing.equipment.join(", ")}</div>
            </button>
          )}
          <button className={`card chr-choice ${pack === "class" ? "selected" : ""}`} onClick={() => setPack("class")}>
            <h3>{cls.name}-Paket</h3>
            <div className="muted">{cls.equipment.join(", ")}</div>
          </button>
          <button className={`card chr-choice ${pack === "gold" ? "selected" : ""}`} onClick={() => setPack("gold")}>
            <h3>Startgold</h3>
            <div className="muted">Ohne Rüstung starten und selbst einkaufen.</div>
          </button>
        </div>
      ) : <p className="muted">Wähle zuerst eine Klasse.</p>)}

      {step === 5 && (
        <div className="card">
          <label className="chr-inline">Name <input value={name} maxLength={60} autoFocus onChange={(e) => setName(e.target.value)} /></label>
          <p>{[speciesName, className, backgroundName].filter(Boolean).join(" · ") || "Noch nichts gewählt"} · Level {level}</p>
          <p>Hit Points {maxHp} · Armor Class {armorClass()} · Proficiency Bonus {fmtMod(profBonus(level))}</p>
          <p className="muted">{ABILITIES.map((a) => `${a.toUpperCase()} ${abilities[a]}`).join("  ")}</p>
          {missing.length > 0 && <p className="chr-error">Es fehlt noch: {missing.join(", ")}</p>}
          <button className="primary" disabled={missing.length > 0 || saving} onClick={save}>{saving ? "Speichert…" : "Charakter speichern"}</button>
        </div>
      )}

      <div className="chr-head">
        <button disabled={step === 0} onClick={() => setStep(step - 1)}>← Zurück</button>
        <button className="primary" disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)}>Weiter →</button>
      </div>
    </div>
  );
}
