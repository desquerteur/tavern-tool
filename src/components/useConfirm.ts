import { tr } from "../i18n/locale";
import { useLayoutEffect, useRef } from "react";
import "./confirm.css";

let active = false;
let sequence = 0;

/**
 * Ask about a snapshot of the caller's relevant data, not a stale render. Never queue
 * a second click. An unrelated component update is harmless, but changing the target,
 * its state or the current route invalidates consent. Transactions still check server state.
 */
export function useConfirm(scope: unknown) {
  const latest = useRef(scope);
  const cancel = useRef<(() => void) | null>(null);
  useLayoutEffect(() => { latest.current = scope; });
  useLayoutEffect(() => () => cancel.current?.(), []);
  return (action: string, message: string, destructive = false): Promise<boolean> => {
    if (active) return Promise.resolve(false);
    const snapshot = JSON.stringify(scope);
    const route = location.href;
    const valid = () => route === location.href && snapshot === JSON.stringify(latest.current);
    const id = "tt-confirm-" + ++sequence;
    const panel = document.createElement("dialog");
    panel.className = "tt-confirm";
    panel.setAttribute("aria-labelledby", id);
    panel.setAttribute("aria-describedby", id + "-body");
    const heading = document.createElement("h2");
    heading.id = id;
    heading.textContent = action;
    const body = document.createElement("p");
    body.id = id + "-body";
    body.textContent = message;
    const buttons = document.createElement("div");
    const back = document.createElement("button");
    back.type = "button";
    back.textContent = tr("Abbrechen", "Cancel");
    const proceed = document.createElement("button");
    proceed.type = "button";
    proceed.textContent = action;
    proceed.className = destructive ? "danger" : "primary";
    buttons.append(back, proceed);
    panel.append(heading, body, buttons);
    document.body.append(panel);
    panel.showModal();
    back.focus();
    active = true;
    return new Promise<boolean>(resolve => {
      let closing = false;
      let approved = false;
      let pushed = false;
      let settled = false;
      const settle = () => {
        if (settled) return;
        settled = true;
        removeEventListener("popstate", popped);
        cancel.current = null;
        panel.close();
        panel.remove();
        active = false;
        resolve(approved && valid());
      };
      const popped = () => {
        if (!closing) approved = false;
        settle();
      };
      const close = (answer: boolean) => {
        if (closing) return;
        closing = true;
        approved = answer;
        if (pushed && history.state?.ttConfirm === id && location.href === route) {
          history.back();
          // Browsers can throttle history traversal. Never leave a blocked screen.
          window.setTimeout(() => { if (!settled) { approved = false; settle(); } }, 1500);
        } else settle();
      };
      cancel.current = () => { approved = false; close(false); };
      addEventListener("popstate", popped);
      try {
        history.pushState({ ...history.state, ttConfirm: id }, "", route);
        pushed = true;
      } catch { /* A sandbox may block history writes. Escape and Cancel remain available. */ }
      panel.onkeydown = e => e.stopPropagation();
      panel.oncancel = e => { e.preventDefault(); close(false); };
      panel.onclick = e => {
        if (e.target !== panel) return;
        const r = panel.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(false);
      };
      back.onclick = () => close(false);
      proceed.onclick = () => {
        if (valid()) { close(true); return; }
        body.textContent = tr("Die Daten haben sich geändert. Bitte schließe das Fenster und prüfe sie erneut.", "The data has changed. Close this dialog and review the current values.");
        body.setAttribute("role", "alert");
        proceed.remove();
        back.textContent = tr("Schließen", "Close");
        back.focus();
      };
    });
  };
}
