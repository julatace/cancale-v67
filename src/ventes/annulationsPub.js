// (17 déc. 2026, lot-annule) LA PUBLICATION DES ANNULATIONS NON RELIÉES — UN propriétaire (AppCoeur, src/App.jsx) publie,
// les écrans consomment (§5 « une seule règle par notion, un seul propriétaire »). Rien d'écrit, rien de synchronisé : ce
// qui est publié se recalcule à chaque ouverture à partir des lectures (e-mails, ventes, lectures des listes, décisions).
//   · `suggestions` : Map tx → [{ id, article, at, lotNonLu, plusieurs }] (src/annulationNonReliee.js) ;
//   · `avert` : l'avertissement « Peut-être faux » (`avertissementAnnulation`) — `undefined` pas encore calculé ·
//     `null` pas su (e-mails pas lus : rien n'est dit, jamais un faux « tout va bien ») · objet ;
//   · `vieilles` : [{ uid, nom, lu, jours }] (`ventesVieilles`) ;
//   · `decidees` : Map tx → { at, uid, titre } (sa décision, src/venteAnnuleeLui.js), pour « Elle n'est pas annulée ».
// Le GESTE (confirmer, ranger, défaire) est posé par l'app (`poserGestesAnnulee`) : un écran l'appelle, il ne le refait pas.
import React from 'react';
import { garderSiEgal } from '../poseEgale.js';

const EV = 'vrm:annulations-pub';
let _pub = { suggestions: new Map(), avert: undefined, vieilles: undefined, decidees: new Map() };
let _gestes = { annuler: null, defaire: null };

export function publierAnnulations(x) {
  // (27 déc., fluidité) Recalculée à chaque arrivée d'une lecture, elle réveillait TOUS les moteurs à contenu égal (mesuré : 6 rendus
  // d'Aujourd'hui à l'ouverture). Rien n'a changé ⇒ rien n'est annoncé, et chaque lecteur garde l'objet d'avant.
  const n = { ..._pub }; let change = false;
  for (const k of Object.keys(x || {})) { const v = garderSiEgal(_pub[k], x[k]); if (!Object.is(v, _pub[k])) { n[k] = v; change = true; } }
  if (!change) return;
  _pub = n;
  try { window.dispatchEvent(new Event(EV)); } catch (_) {}
}
export const annulationsPubliees = () => _pub;
export function useAnnulationsPub() {
  const [p, setP] = React.useState(_pub);
  React.useEffect(() => { const f = () => setP(_pub); window.addEventListener(EV, f); f(); return () => window.removeEventListener(EV, f); }, []);
  return p;
}
export const poserGestesAnnulee = (g) => { _gestes = { ..._gestes, ...(g || {}) }; };
// SON toucher : `{ tx, uid, titre }` ⇒ confirmation courte puis la décision rangée (promesse : true si rangée).
export const annulerVente = (v) => (typeof _gestes.annuler === 'function' ? _gestes.annuler(v) : Promise.resolve(false));
export const defaireVenteAnnulee = (tx) => (typeof _gestes.defaire === 'function' ? _gestes.defaire(tx) : Promise.resolve(false));
