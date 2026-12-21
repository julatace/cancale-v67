// ════════════════════════════════════════════════════════════════════════════
//  LA PUBLICATION DES ACHATS PAR TRANSPORTEUR — lue par Argent (au démarrage) et par l'écran Points relais.
//  (21 déc.) Sortie de PointsRelais.jsx telle quelle : importer ce hook ne charge plus l'écran (ni ses textes) au démarrage
//  — l'écran Points relais arrive à la demande (lazySur), son français avec lui (audit-francais-differe).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { reunirPubTransp } from '../../statsTransporteurs.js';

// La publication des achats par transporteur (l'écran Achats l'écrit sur cet appareil, de CE compte VRM). null = pas su.
export function lirePubAchats(owner) {
  const lireCle = (cle) => { try { const v = JSON.parse(localStorage.getItem(cle) || 'null'); return v && Array.isArray(v.L) && owner && v.owner === owner ? v.L : null; } catch (_) { return null; } };
  return reunirPubTransp('achats', lireCle).L;
}
export function usePubAchats(owner) {
  const [L, setL] = React.useState(() => lirePubAchats(owner));
  React.useEffect(() => {
    // La publication passe par `save` (src/App.jsx), qui écrit l'appareil APRÈS un court délai : le signal arrive avant
    // l'écriture. On relit tout de suite, puis une fois l'écriture faite.
    let minuteurs = [];
    const lireMaintenant = () => setL(lirePubAchats(owner));
    const relire = () => { lireMaintenant(); minuteurs.forEach(clearTimeout); minuteurs = [400, 1500].map((ms) => setTimeout(lireMaintenant, ms)); };
    relire(); window.addEventListener('vrm:stats-transporteurs', relire); window.addEventListener('storage', relire);
    return () => { minuteurs.forEach(clearTimeout); window.removeEventListener('vrm:stats-transporteurs', relire); window.removeEventListener('storage', relire); };
  }, [owner]);
  return L;
}

