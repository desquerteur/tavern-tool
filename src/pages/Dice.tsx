import { tr } from "../i18n/locale";
import { DiceTray } from "../components/DiceFab";
import "./Play.css";

export default function Dice() {
  return (
    <div className="page dice-page">
      <h1>{tr("Würfel", "Dice")}</h1>
      <div className="card">
        <DiceTray historyLimit={30} />
      </div>
    </div>
  );
}
