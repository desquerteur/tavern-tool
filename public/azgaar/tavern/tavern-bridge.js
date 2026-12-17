// Tavern Tool bridge inside Azgaar's Fantasy Map Generator (vendored, MIT).
// Loaded by a one-line patch in ../index.html (see AZGAAR-PATCHES.md in the repo root).
//
// Embedded in Tavern Tool (same-origin parent, src/components/AzgaarMap.tsx) the generator's own tab
// menu is hidden: the parent page shows its controls in five sections and drives the generator through
// window.FMG. This file does what has to happen inside the generator's document:
//   - marks the document as embedded (tavern.css hides the menu, outside links and the help bubble),
//   - keeps Azgaar's floating dialogs inside the viewport (desktop: clamped, phone: docked by tavern.css),
//   - shows a single tab of the original menu as a floating pane where no dialog exists
//     (style editor, heightmap tools) – window.TavernBridge.showPane / hidePane,
//   - tells the parent about layer and edit-mode changes ("tavern:azgaar" events on the parent window),
//   - keeps Azgaar's "reset" from wiping Tavern Tool's own localStorage keys (same origin).
// Opened directly (/azgaar/index.html) nothing changes: the generator runs as upstream ships it.
(() => {
  "use strict";
  let host = null;
  try { if (window.parent !== window && window.parent.location.origin === location.origin) host = window.parent; } catch { /* cross-origin parent */ }
  if (!host) return;

  // The host and generator share a locale at startup. Never reload an unsaved map.
  const tr = (de, en) => host.document.documentElement.lang === "de" ? de : en;
  const root = document.documentElement;
  root.classList.add("tt-embedded");
  const $ = (id) => document.getElementById(id);
  const emit = (type, detail) => {
    try { host.dispatchEvent(new host.CustomEvent("tavern:azgaar", { detail: { type, ...(detail || {}) } })); } catch { /* parent gone */ }
  };

  // Azgaar's "Reset options" / "Cleanup data" call localStorage.clear(). Tavern Tool shares this origin:
  // its own keys ("tavern.*") and Firebase's survive.
  const nativeClear = Storage.prototype.clear;
  Storage.prototype.clear = function clear() {
    if (this !== window.localStorage) return nativeClear.call(this);
    for (const key of Object.keys(this)) {
      if (!key.startsWith("tavern.") && !key.startsWith("firebase:")) this.removeItem(key);
    }
  };

  // Outside links (Patreon, Discord, shops …) are hidden by tavern.css; a click that still reaches one is dropped.
  // Links to the generator's own source and wiki on GitHub stay: licence, credit and help.
  const allowedLink = (href) => {
    try {
      const u = new URL(href, location.href);
      return u.origin === location.origin || (u.hostname === "github.com" && u.pathname.startsWith("/Azgaar/"));
    } catch { return false; }
  };
  window.addEventListener("click", (e) => {
    const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (a && !allowedLink(a.getAttribute("href"))) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* Dialogs stay inside the viewport */

  const PHONE = window.matchMedia("(max-width: 700px)");
  const MARGIN = 8;
  let clampQueued = false;
  function clampDialog(win) {
    if (win.hidden || PHONE.matches) return; // phone: docked by tavern.css
    const r = win.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const maxLeft = Math.max(MARGIN, window.innerWidth - MARGIN - r.width);
    const maxTop = Math.max(MARGIN, window.innerHeight - MARGIN - Math.min(r.height, window.innerHeight - 2 * MARGIN));
    const left = Math.min(Math.max(r.left, MARGIN), maxLeft);
    const top = Math.min(Math.max(r.top, MARGIN), maxTop);
    if (Math.abs(left - r.left) > 1) win.style.left = `${Math.round(left)}px`;
    if (Math.abs(top - r.top) > 1) win.style.top = `${Math.round(top)}px`;
  }
  function clampAll() {
    clampQueued = false;
    document.querySelectorAll("#dialogs > .dialog-window").forEach(clampDialog);
  }
  const queueClamp = () => { if (!clampQueued) { clampQueued = true; requestAnimationFrame(clampAll); } };
  function watchDialogs() {
    const box = $("dialogs");
    if (!box) return false;
    new MutationObserver(queueClamp).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "hidden", "class"] });
    window.addEventListener("resize", queueClamp);
    return true;
  }

  /* One tab of the original menu as a floating pane */

  let pane = null;
  function paneHead() {
    let head = $("ttPaneHead");
    if (head) return head;
    const options = $("options");
    if (!options) return null;
    head = document.createElement("div");
    head.id = "ttPaneHead";
    const title = document.createElement("span");
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "✕";
    close.setAttribute("aria-label", tr("Schließen", "Close"));
    close.addEventListener("click", () => hidePane());
    head.append(title, close);
    options.prepend(head);
    return head;
  }
  function showPane(tab, title) {
    const head = paneHead();
    const tabButton = $(`${tab}Tab`);
    if (!head || !tabButton) return;
    // Azgaar's own handlers open the menu and switch the tab, so its side effects (style editor, heightmap menu) stay intact.
    if ($("options").style.display === "none") $("optionsTrigger")?.click();
    tabButton.click();
    head.firstChild.textContent = title;
    pane = tab;
    root.classList.add("tt-pane");
    root.dataset.ttPane = tab;
    emit("pane", { pane });
  }
  function hidePane() {
    if (!pane) return;
    if ($("options").style.display !== "none") $("optionsHide")?.click();
    pane = null;
    root.classList.remove("tt-pane");
    delete root.dataset.ttPane;
    emit("pane", { pane });
  }
  window.TavernBridge = { showPane, hidePane, pane: () => pane };

  /* Tell the parent what changes inside the generator */

  let mode = null;
  let style = "";
  function watchGenerator() {
    const fmg = window.FMG;
    if (!fmg || !fmg.Layers) return false;
    fmg.Layers.subscribe(() => emit("layers"));
    setInterval(() => {
      const m = fmg.options.app.mode || null;
      if (m !== mode) {
        mode = m;
        // Heightmap editing has no dialog of its own: its tools live in the menu's Tools tab.
        if (mode === "heightmap") showPane("tools", tr("Höhenkarte bearbeiten", "Edit heightmap"));
        else if (pane === "tools") hidePane();
        emit("mode", { mode });
      }
      const s = fmg.options.map.style.preset || "";
      if (s !== style) { style = s; emit("style", { style }); }
    }, 400);
    return true;
  }

  const until = (fn) => { if (!fn()) setTimeout(() => until(fn), 300); };
  const start = () => { until(watchDialogs); until(watchGenerator); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
