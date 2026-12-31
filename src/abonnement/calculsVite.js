// ═══════════════════════════════════════════════════════════════════════════
// LES SOMMES D'AUJOURD'HUI ET L'OFFRE (31 déc. 2026, Julien : « voir comme Gratuit : je vois mon chiffre d'affaires, mes
// bénéfices, absolument tout »)
// ═══════════════════════════════════════════════════════════════════════════
// Aujourd'hui, refait le 9 déc., ne lisait plus l'offre : ses sommes restaient en clair au Gratuit. La règle est toujours
// `calculsDansOffreApp` (./calculsOffre.js) ; ici, seulement QUAND la dire :
//   true ouvert · false fermé (LU) · undefined on attend la réponse (squelette) · null pas su après 10 s (« — »).
// Pour ne pas ralentir l'ouverture d'un abonné : la dernière offre LUE de ce compte sur cet appareil (`vrm_abo_dernier_`) suffit
// à OUVRIR en attendant le serveur ; elle ne sert jamais à fermer, et jamais pendant « Voir comme ».
import React from 'react';
import { calculsDansOffreApp } from './calculsOffre.js';
import { abonnementPublie, suivreAbonnement } from './etatAbonnement.js';
import { vueSansCopie } from './voirComme.js';
import { cleAboDernier } from '../porteHorsLigne.js';
import { effacerCopiesEcrans } from '../copieEcran.js';
import { effacerInstantanes } from '../instantaneEcran.js';

const uidSession = () => { try { const s = JSON.parse(localStorage.getItem('vrm_session') || 'null'); return s && s.user && s.user.id ? String(s.user.id) : ''; } catch (_) { return ''; } };
const dernierOuvert = () => {
  if (vueSansCopie()) return false;
  try { const uid = uidSession(); const l = JSON.parse(localStorage.getItem(cleAboDernier(uid)) || 'null'); return !!l && l.uid === uid && calculsDansOffreApp(l.x).etat === 'oui'; } catch (_) { return false; }
};
// Pur : la réponse et ce que l'appareil sait ⇒ true · false · undefined.
export const calculsVite = (x, retenuOuvert = false) => { const e = calculsDansOffreApp(x).etat; return e === 'oui' ? true : e === 'non' ? false : retenuOuvert ? true : undefined; };
export const ATTENTE_OFFRE_MS = 10000;
export function useCalculsVite() {
  const [v, setV] = React.useState(() => calculsVite(abonnementPublie(), dernierOuvert()));
  const [tard, setTard] = React.useState(false);
  React.useEffect(() => { const f = (x) => setV(calculsVite(x, dernierOuvert())); f(abonnementPublie()); return suivreAbonnement(f); }, []);
  React.useEffect(() => { if (v !== undefined) return undefined; const t = setTimeout(() => setTard(true), ATTENTE_OFFRE_MS); return () => clearTimeout(t); }, [v]);
  return v === undefined && tard ? null : v;
}

// Une offre qui se FERME (fin d'essai, descente) : les copies d'écran prises quand les sommes étaient ouvertes sont effacées, une fois.
const CLE_FERME = 'vrm_calculs_fermes_';
export function effacerCopiesSiFerme(uid, x) {
  if (!uid || vueSansCopie()) return false;
  const e = calculsDansOffreApp(x).etat;
  try {
    if (e === 'oui') { localStorage.removeItem(CLE_FERME + uid); return false; }
    if (e !== 'non' || localStorage.getItem(CLE_FERME + uid) === '1') return false;
    effacerCopiesEcrans(); effacerInstantanes();
    localStorage.setItem(CLE_FERME + uid, '1');
    return true;
  } catch (_) { return false; }
}
