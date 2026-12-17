import { getRuleset, type Ruleset } from "../rules";
import { formatLocale } from "../i18n/locale";
import { rollLabelText } from "../lib/rollText";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useUser } from "../lib/useUser";
import { watchMyCampaigns } from "../lib/campaigns";
import { rollSummary, watchNewRolls, type RollLogEntry } from "../lib/rollLog";
import "./RollToasts.css";

type Toast = RollLogEntry & { cid: string };

/** DM only: a short live toast on any page when a player in one of their campaigns rolls. */
export default function RollToasts() {
  const user = useUser();
  const [owned, setOwned] = useState<Map<string, Ruleset>>(() => new Map());
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    if (!user) { setOwned(new Map()); return; }
    return watchMyCampaigns(user.uid,
      (list) => setOwned(new Map(list.filter((c) => c.ownerId === user.uid).map(c => [c.id, getRuleset(c.settings)]))),
      () => setOwned(new Map()));
  }, [user]);

  const key = [...owned.keys()].sort().join(",");
  useEffect(() => {
    if (!user || !key) return;
    const unsubs = key.split(",").map((cid) => watchNewRolls(cid, (e) => {
      if (e.uid === user.uid) return; // own rolls are already on screen
      const t = { ...e, cid };
      setToasts((list) => [t, ...list].slice(0, 3));
      window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== t.id)), 7000);
    }));
    return () => unsubs.forEach((u) => u());
  }, [user, key]);

  if (!toasts.length) return null;
  return (
    <div className="roll-toasts" aria-live="polite">
      {toasts.map((t) => (
        <Link key={t.id} to={`/campaigns/${t.cid}?tab=wuerfe`}
          className={"roll-toast" + (t.nat20 ? " nat20" : t.nat1 ? " nat1" : "")}
          onClick={() => setToasts((l) => l.filter((x) => x.id !== t.id))}>
          <span className="roll-toast-who">{t.characterName || t.playerName}</span>
          <span className="roll-toast-what">{rollLabelText(t.label, owned.get(t.cid), t.kind)}</span>
          <b className="roll-toast-total">{t.total.toLocaleString(formatLocale())}</b>
          <small>({rollSummary(t)}){t.locked ? " 🔒" : ""}</small>
        </Link>
      ))}
    </div>
  );
}
