import { tr } from "../i18n/locale";
import germanSources from "../data/officialSrd/de/sources.json";
// "Über / Lizenzen": attributions required by the licenses we use, plus device settings.
import { DiceAnimSetting } from "../components/Dice3DSettings";
import { openFeedback } from "../components/Feedback";
import sources from "../data/officialSrd/sources.json";

function notices() {
  const adaptation = tr("Regeltexte, Auszüge, Gegenstände und Spielwerte wurden extrahiert, zusammengefasst oder angepasst.",
    "Rule text, excerpts, items and stat blocks were extracted, summarized or adapted.");
  return [
  ...Object.values(germanSources).map(source => ({
    name: tr("Systemreferenzdokument ", "System Reference Document ") + source.version + " (DE)",
    url: source.pdf, license: source.license, by: source.publisher,
    note: source.attribution + " " + adaptation,
  })),
  { name: "System Reference Document 5.1 (EN)", by: sources["5e-2014"].publisher, license: sources["5e-2014"].license, url: sources["5e-2014"].pdf, note: sources["5e-2014"].attribution + " " + adaptation + tr(" Ältere Daten stammen teilweise von Open5e und 5e-bits.", " Some older data comes from Open5e and 5e-bits.") },
  {
    name: "System Reference Document 5.2",
    by: "Wizards of the Coast LLC",
    license: "CC-BY-4.0",
    url: "https://creativecommons.org/licenses/by/4.0/legalcode",
    note: tr("Regeln, Klassen, Spezies, Hintergründe und Zauber. Dieses Werk enthält Material aus dem System Reference Document 5.2 („SRD 5.2“) von Wizards of the Coast LLC, verfügbar unter https://dnd.wizards.com/resources/systems-reference-document. Das SRD 5.2 ist unter der Creative Commons Attribution 4.0 International License lizenziert.", "This work includes material from the System Reference Document 5.2 (SRD 5.2) by Wizards of the Coast LLC, available at https://dnd.wizards.com/resources/systems-reference-document and licensed under the Creative Commons Attribution 4.0 International License."),
  },
  {
    name: "System Reference Document 5.2.1 (EN)",
    by: sources["5e-2024"].publisher,
    license: sources["5e-2024"].license,
    url: sources["5e-2024"].pdf,
    note: sources["5e-2024"].attribution + " " + adaptation,
  },
  {
    name: "Azgaar's Fantasy Map Generator",
    by: "Max Haniyeu (Azgaar)",
    license: "MIT",
    url: "https://github.com/Azgaar/Fantasy-Map-Generator",
    note: tr("Weltkarten, selbst gehostet unter /azgaar/ mit unveränderter Lizenzdatei.", "World maps, self-hosted under /azgaar/ with the original license file."),
  },
  {
    name: "dice-box-threejs",
    by: tr("3D Dice (basiert auf Major's 3D Dice und Teall Dice)", "3D Dice (based on Major’s 3D Dice and Teall Dice)"),
    license: "MIT",
    url: "https://github.com/3d-dice/dice-box-threejs",
    note: tr("3D-Würfelanimation und Würfelgeräusche. Lizenztext: /dice/LICENSE-dice-box-threejs.txt", "3D dice animation and sound. License: /dice/LICENSE-dice-box-threejs.txt"),
  },
  { name: "three.js", by: "three.js authors", license: "MIT", url: "https://github.com/mrdoob/three.js", note: tr("3D-Darstellung der Würfel.", "3D dice rendering.") },
  { name: "cannon-es", by: "pmndrs / Stefan Hedman", license: "MIT", url: "https://github.com/pmndrs/cannon-es", note: tr("Physik der Würfel.", "Dice physics.") },
  { name: "modern-screenshot", by: "qq15725", license: "MIT", url: "https://github.com/qq15725/modern-screenshot", note: tr("Screenshots im Feedback-Dialog.", "Feedback screenshots.") },
  { name: "React, React Router, Firebase JS SDK, Vite", by: tr("jeweilige Autoren", "respective authors"), license: "MIT / Apache-2.0", url: "https://github.com/desquerteur/tavern-tool", note: tr("Grundlage der App.", "Core app libraries.") },
];
}

export default function About() {
  return (
    <div className="page">
      <h1>{tr("Über Tavern Tool", "About Tavern Tool")}</h1>
      <p>{tr("Freie Open-Source-Software (MIT) für Charaktere, Kampagnen, Würfel und Karten. Nicht mit Wizards of the Coast oder D&D Beyond verbunden. Quellcode: ",
        "Free, open-source software (MIT) for characters, campaigns, dice and maps. Not affiliated with Wizards of the Coast or D&D Beyond. Source: ")}<a href="https://github.com/desquerteur/tavern-tool">github.com/desquerteur/tavern-tool</a>.</p>

      <section className="card" style={{ margin: "16px 0" }}>
        <h2>{tr("Mit der Community, für die Community", "With the community, for the community")}</h2>
        <p>{tr("Spieler und DMs bringen Ideen ein, melden Bugs und können selbst mitwirken. Eure Rückmeldungen gestalten die Weiterentwicklung für eure Spielrunden. Nicht jede Anfrage kann umgesetzt werden.", "Players and GMs share ideas, report bugs and contribute directly. Your feedback shapes what we build for your games. We can’t implement every request.")}</p>
        <p>{tr("Ideen und Bugs meldest du am besten über Feedback. Deine Meldungen sind nur für dich und den Admin sichtbar.", "Use Feedback for ideas and bug reports. Only you and the admin can see your reports.")}</p>
        <button className="primary" onClick={openFeedback}>{tr("Feedback öffnen", "Open feedback")}</button>
        <p><a href="https://github.com/desquerteur/tavern-tool/blob/main/CONTRIBUTING.md">{tr("Mitmachen: Code, Dokumentation und Tests ↗", "Contribute code, documentation and tests ↗")}</a></p>
      </section>

      <section className="card" style={{ margin: "16px 0" }}>
        <h3>{tr("Einstellungen auf diesem Gerät", "Settings on this device")}</h3>
        <DiceAnimSetting />
        <p className="muted small" style={{ marginTop: 8 }}>{tr("„An“ zeigt 3D-Würfel und ist voreingestellt. „Kurz“ zeigt eine schnelle 2D-Animation, „Aus“ nur das Ergebnis im Würfelfenster.", "On shows 3D dice by default. Short plays a quick 2D animation. Off shows only the result in the dice tray.")}</p>
      </section>

      <h2>{tr("Lizenzen", "Licenses")}</h2>
      {notices().map((l) => (
        <section key={l.name} className="card" style={{ marginBottom: 12 }}>
          <h3 style={{ marginBottom: 4 }}><a href={l.url}>{l.name}</a></h3>
          <div className="muted small">{l.by} · {l.license}</div>
          <p style={{ margin: "6px 0 0", overflowWrap: "anywhere" }}>{l.note}</p>
        </section>
      ))}
    </div>
  );
}
