// /world?campaign=<id>&map=<id> – the full-screen world map (Azgaar) with Tavern Tool's slim bar.
import { useNavigate, useSearchParams } from "react-router-dom";
import AzgaarMap from "../components/AzgaarMap";

export default function WorldMap() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const campaignId = params.get("campaign") || undefined;
  const mapId = params.get("map") || undefined;
  const back = () => {
    // Back to where the map was opened from; a direct link falls back to the campaign or the maps page.
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(campaignId ? `/campaigns/${campaignId}?tab=karten` : "/maps");
  };
  return <AzgaarMap key={`${campaignId ?? ""}/${mapId ?? ""}`} campaignId={campaignId} mapId={mapId} onBack={back} />;
}
