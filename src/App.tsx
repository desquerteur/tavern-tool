import { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { logout } from "./lib/firebase";
import { useUser } from "./lib/useUser";
import Characters from "./pages/Characters";
import Builder from "./pages/Builder";
import Sheet from "./pages/Sheet";
import Dice from "./pages/Dice";
import Initiative from "./pages/Initiative";
import Campaigns from "./pages/Campaigns";
import Join from "./pages/Join";
import Maps from "./pages/Maps";
import Rules from "./pages/Rules";
import Content from "./pages/Content";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import DiceFab from "./components/DiceFab";
import Dice3DOverlay from "./components/Dice3DOverlay";
import About from "./pages/About";
import RollToasts from "./components/RollToasts";
import { startRollLog } from "./lib/rollLog";
import FeedbackHost, { openFeedback } from "./components/Feedback";
import FeedbackPage from "./pages/FeedbackPage";
import { installErrorBuffer } from "./lib/feedback";
import "./App.css";

// Bottom tab bar (phone). Desktop top nav shows these plus MORE.
const NAV = [
  { to: "/characters", label: "Charaktere", icon: "🛡" },
  { to: "/campaigns", label: "Kampagnen", icon: "🏰" },
  { to: "/dice", label: "Würfel", icon: "🎲" },
  { to: "/maps", label: "Karten", icon: "🗺" },
  { to: "/rules", label: "Regeln", icon: "📖" },
];
const MORE = [
  { to: "/initiative", label: "Initiative", icon: "⚔" },
  { to: "/content", label: "Inhalte", icon: "⬆" },
];

function Shell() {
  const user = useUser();
  const [menu, setMenu] = useState(false);
  const loc = useLocation();

  // Swipe tabs: drop the right-edge fade once a tab strip is scrolled to its end.
  useEffect(() => {
    const onScroll = (e: Event) => {
      const el = e.target as HTMLElement;
      if (!(el instanceof HTMLElement) || !el.classList.contains("tabs")) return;
      el.classList.toggle("at-end", el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    };
    document.addEventListener("scroll", onScroll, true);
    return () => document.removeEventListener("scroll", onScroll, true);
  }, []);

  // Keep the active tab of any tab strip in view after a tap.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as HTMLElement)?.closest?.(".tabs button");
      if (btn) btn.scrollIntoView({ inline: "nearest", block: "nearest", behavior: "smooth" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const isActive = (to: string) =>
    loc.pathname.startsWith(to) ||
    (to === "/characters" && (loc.pathname === "/" || loc.pathname.startsWith("/sheet") || loc.pathname.startsWith("/builder")));

  const loginHref = "/login?next=" + encodeURIComponent(loc.pathname + loc.search);

  return (
    <div className="shell">
      <header className="topbar">
        <button className="icon-btn hamburger" aria-label="Menü" onClick={() => setMenu(true)}>☰</button>
        <NavLink to="/" className="brand"><span className="brand-mark">⚔</span> Tavern Tool</NavLink>
        <nav className="desk-nav">
          {[NAV[0], NAV[1], MORE[0], NAV[2], NAV[3], NAV[4], MORE[1]].map(n => (
            <NavLink key={n.to} to={n.to} className={isActive(n.to) ? "active" : ""}>{n.label}</NavLink>
          ))}
        </nav>
        <div className="userbox">
          <button type="button" className="fb-btn" onClick={openFeedback} aria-label="Feedback geben" title="Feedback geben">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            Feedback
          </button>
          {user ? (
            <NavLink to="/profile" className="btn avatar-btn" title="Profil" aria-label="Profil">
              {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : (user.displayName ?? "?")[0]}
            </NavLink>
          ) : user === null && !loc.pathname.startsWith("/login") ? (
            <NavLink to={loginHref} className="btn primary login-btn">Anmelden</NavLink>
          ) : null}
        </div>
      </header>

      {menu && (
        <div className="drawer-backdrop" onClick={() => setMenu(false)}>
          <aside className="drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-head">
              <span className="brand"><span className="brand-mark">⚔</span> Tavern Tool</span>
              <button className="icon-btn" aria-label="Schließen" onClick={() => setMenu(false)}>✕</button>
            </div>
            {[...NAV, ...MORE].map(n => (
              <NavLink key={n.to} to={n.to} onClick={() => setMenu(false)} className={isActive(n.to) ? "active" : ""}>
                <span className="ico">{n.icon}</span>{n.label}
              </NavLink>
            ))}
            <button type="button" className="drawer-item" onClick={() => { setMenu(false); openFeedback(); }}>
              <span className="ico">💬</span>Feedback
            </button>
            <div className="drawer-foot">
              {user ? (
                <>
                  <NavLink to="/profile" onClick={() => setMenu(false)} className={isActive("/profile") ? "active" : ""}><span className="ico">👤</span>Profil</NavLink>
                  <button onClick={() => { logout(); setMenu(false); }}>Abmelden</button>
                </>
              ) : <NavLink to={loginHref} onClick={() => setMenu(false)} className="btn primary">Anmelden</NavLink>}
            </div>
          </aside>
        </div>
      )}

      <main className="content">
        <Routes>
          <Route path="/" element={<Characters />} />
          <Route path="/characters" element={<Characters />} />
          <Route path="/builder" element={<Builder />} />
          <Route path="/builder/:id" element={<Builder />} />
          <Route path="/sheet/:id" element={<Sheet />} />
          <Route path="/sheet/:uid/:id" element={<Sheet />} />
          <Route path="/campaigns" element={<Campaigns />} />
          <Route path="/campaigns/:id" element={<Campaigns />} />
          <Route path="/join" element={<Join />} />
          <Route path="/join/:token" element={<Join />} />
          <Route path="/dice" element={<Dice />} />
          <Route path="/initiative" element={<Initiative />} />
          <Route path="/maps" element={<Maps />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/content" element={<Content />} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/about" element={<About />} />
          <Route path="/feedback" element={<FeedbackPage />} />
        </Routes>
        <footer className="legal">
          Tavern Tool – freie Open-Source-Software (MIT). Enthält Material aus den System Reference Documents 5.1 und 5.2 von Wizards of the Coast LLC,
          lizenziert unter <a href="https://creativecommons.org/licenses/by/4.0/legalcode">CC-BY-4.0</a>. Nicht mit Wizards of the Coast oder D&amp;D Beyond verbunden.
          Weltkarten: <a href="https://github.com/Azgaar/Fantasy-Map-Generator">Azgaar's Fantasy Map Generator</a> (MIT).
          3D-Würfel: <a href="https://github.com/3d-dice/dice-box-threejs">dice-box-threejs</a> von 3D Dice (MIT). <NavLink to="/about">Über / Lizenzen</NavLink>
        </footer>
      </main>

      <DiceFab />
      <Dice3DOverlay />
      <RollToasts />
      <FeedbackHost />

      <nav className="tabbar">
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to} className={isActive(n.to) ? "active" : ""}>
            <span className="ico">{n.icon}</span><span className="lbl">{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

installErrorBuffer();
startRollLog();

export default function App() {
  return <BrowserRouter><Shell /></BrowserRouter>;
}
