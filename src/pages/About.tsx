// "Über / Lizenzen": attributions required by the licenses we use, plus device settings.
import { DiceAnimSetting } from "../components/Dice3DSettings";
import { openFeedback } from "../components/Feedback";

const LIBS = [
  { name: "System Reference Document 5.1", by: "Wizards of the Coast LLC", license: "CC-BY-4.0", url: "https://creativecommons.org/licenses/by/4.0/legalcode", note: "This work includes material taken from the System Reference Document 5.1 (SRD 5.1) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode. German interface summaries and data formatting are adaptations; SRD 5.1 data is sourced via Open5e and 5e-bits." },
  {
    name: "System Reference Document 5.2",
    by: "Wizards of the Coast LLC",
    license: "CC-BY-4.0",
    url: "https://creativecommons.org/licenses/by/4.0/legalcode",
    note: "Regeln, Klassen, Spezies, Hintergründe und Zauber. Dieses Werk enthält Material aus dem System Reference Document 5.2 („SRD 5.2“) von Wizards of the Coast LLC, verfügbar unter https://dnd.wizards.com/resources/systems-reference-document. Das SRD 5.2 ist unter der Creative Commons Attribution 4.0 International License lizenziert.",
  },
  {
    name: "Azgaar's Fantasy Map Generator",
    by: "Max Haniyeu (Azgaar)",
    license: "MIT",
    url: "https://github.com/Azgaar/Fantasy-Map-Generator",
    note: "Weltkarten, selbst gehostet unter /azgaar/ mit unveränderter Lizenzdatei.",
  },
  {
    name: "dice-box-threejs",
    by: "3D Dice (basiert auf Major's 3D Dice und Teall Dice)",
    license: "MIT",
    url: "https://github.com/3d-dice/dice-box-threejs",
    note: "3D-Würfelanimation und Würfelgeräusche. Lizenztext: /dice/LICENSE-dice-box-threejs.txt",
  },
  { name: "three.js", by: "three.js authors", license: "MIT", url: "https://github.com/mrdoob/three.js", note: "3D-Darstellung der Würfel." },
  { name: "cannon-es", by: "pmndrs / Stefan Hedman", license: "MIT", url: "https://github.com/pmndrs/cannon-es", note: "Physik der Würfel." },
  { name: "modern-screenshot", by: "qq15725", license: "MIT", url: "https://github.com/qq15725/modern-screenshot", note: "Screenshots im Feedback-Dialog." },
  { name: "React, React Router, Firebase JS SDK, Vite", by: "jeweilige Autoren", license: "MIT / Apache-2.0", url: "https://github.com/desquerteur/tavern-tool", note: "Grundlage der App." },
];

export default function About() {
  return (
    <div className="page">
      <h1>Über Tavern Tool</h1>
      <p>Freie Open-Source-Software (MIT) für Charaktere, Kampagnen, Würfel und Karten. Nicht mit Wizards of the Coast oder D&amp;D Beyond verbunden.
        Quellcode: <a href="https://github.com/desquerteur/tavern-tool">github.com/desquerteur/tavern-tool</a>.</p>

      <section className="card" style={{ margin: "16px 0" }}>
        <h2>Mit der Community, für die Community</h2>
        <p>Spieler und DMs bringen Ideen ein, melden Bugs und können selbst mitwirken. Die Maintainer priorisieren und entwickeln mit der Community für eure Spielrunden. Nicht jede Anfrage kann umgesetzt werden.</p>
        <p>Die Maintainer behalten das Urheberrecht an ihrer eigenen Arbeit und die Verantwortung für Projekt und Marke. Mitwirkende behalten die Rechte an ihren eigenen Beiträgen. Die bestehende MIT-Lizenz und ihre Nutzungsrechte bleiben unverändert; eine Rechteübertragung ist nicht erforderlich.</p>
        <p>Ideen und Bugs meldest du am besten über Feedback. Deine Meldungen sind nur für dich und den Admin sichtbar.</p>
        <button className="primary" onClick={openFeedback}>Feedback öffnen</button>
        <p><a href="https://github.com/desquerteur/tavern-tool/blob/main/CONTRIBUTING.md">Mitmachen: Code, Dokumentation und Tests ↗</a></p>
      </section>

      <section className="card" style={{ margin: "16px 0" }}>
        <h3>Einstellungen auf diesem Gerät</h3>
        <DiceAnimSetting />
        <p className="muted small" style={{ marginTop: 8 }}>„An“ zeigt 3D-Würfel und ist voreingestellt. „Kurz“ zeigt eine schnelle 2D-Animation, „Aus“ nur das Ergebnis im Würfelfenster.</p>
      </section>

      <h2>Lizenzen</h2>
      {LIBS.map((l) => (
        <section key={l.name} className="card" style={{ marginBottom: 12 }}>
          <h3 style={{ marginBottom: 4 }}><a href={l.url}>{l.name}</a></h3>
          <div className="muted small">{l.by} · {l.license}</div>
          <p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>{l.note}</p>
        </section>
      ))}
    </div>
  );
}
