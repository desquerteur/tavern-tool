import { DiceTray } from "../components/DiceFab";
import "./Play.css";

export default function Dice() {
  return (
    <div className="page dice-page">
      <h1>Würfel</h1>
      <div className="card">
        <DiceTray historyLimit={30} />
      </div>
    </div>
  );
}
