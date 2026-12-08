import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import { login, logout } from "./lib/firebase";
import { useUser } from "./lib/useUser";
import Characters from "./pages/Characters";
import Builder from "./pages/Builder";
import Sheet from "./pages/Sheet";
import Dice from "./pages/Dice";
import Initiative from "./pages/Initiative";
import Campaigns from "./pages/Campaigns";
import Maps from "./pages/Maps";
import Rules from "./pages/Rules";
import Content from "./pages/Content";
import "./App.css";

export default function App() {
  const user = useUser();
  return (
    <BrowserRouter>
      <header className="topnav">
        <NavLink to="/" className="brand">⚔ Tavern Tool</NavLink>
        <nav>
          <NavLink to="/characters">Charaktere</NavLink>
          <NavLink to="/campaigns">Kampagnen</NavLink>
          <NavLink to="/dice">Würfel</NavLink>
          <NavLink to="/initiative">Initiative</NavLink>
          <NavLink to="/maps">Karten</NavLink>
          <NavLink to="/rules">Regeln</NavLink>
          <NavLink to="/content">Inhalte</NavLink>
        </nav>
        <div className="userbox">
          {user ? (<><img src={user.photoURL ?? ""} alt="" /><button onClick={logout}>Abmelden</button></>)
                : user === null ? <button className="primary" onClick={login}>Mit Google anmelden</button> : null}
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Characters />} />
          <Route path="/characters" element={<Characters />} />
          <Route path="/builder" element={<Builder />} />
          <Route path="/builder/:id" element={<Builder />} />
          <Route path="/sheet/:id" element={<Sheet />} />
          <Route path="/campaigns" element={<Campaigns />} />
          <Route path="/campaigns/:id" element={<Campaigns />} />
          <Route path="/dice" element={<Dice />} />
          <Route path="/initiative" element={<Initiative />} />
          <Route path="/maps" element={<Maps />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/content" element={<Content />} />
        </Routes>
      </main>
      <footer className="legal">
        Tavern Tool ist freie, quelloffene Software (MIT). Enthält Material aus dem System Reference Document 5.2 von Wizards of the Coast LLC,
        lizenziert unter <a href="https://creativecommons.org/licenses/by/4.0/legalcode">CC-BY-4.0</a>. Nicht mit Wizards of the Coast oder D&amp;D Beyond verbunden.
        Weltkarten: <a href="https://github.com/Azgaar/Fantasy-Map-Generator">Azgaar's Fantasy Map Generator</a> (MIT).
      </footer>
    </BrowserRouter>
  );
}
