// La publication `vrm_achats_stats`, relue quand l'écran Achats la réécrit (signal, puis une fois l'écriture faite : `save` écrit après un délai).
// (31 déc.) Sortie de StatsAchats.jsx : la bande « Dépensé » d'Achats la lit sans emporter toutes les Statistiques.
import React from 'react';
import { lirePubStatsAchats, EVT_STATS_ACHATS } from './statsAchats.js';
export function usePubStatsAchats(owner) {
  const [P, setP] = React.useState(() => lirePubStatsAchats(owner));
  React.useEffect(() => {
    let minuteurs = [];
    const lire = () => setP(lirePubStatsAchats(owner));
    const relire = () => { lire(); minuteurs.forEach(clearTimeout); minuteurs = [400, 1500].map((ms) => setTimeout(lire, ms)); };
    relire(); window.addEventListener(EVT_STATS_ACHATS, relire); window.addEventListener('storage', relire);
    return () => { minuteurs.forEach(clearTimeout); window.removeEventListener(EVT_STATS_ACHATS, relire); window.removeEventListener('storage', relire); };
  }, [owner]);
  return P;
}
