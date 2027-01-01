// (1er janv. 2027) LES FEUILLES DE DONNÉES À 9,99 € — la porte de ce qui s'ouvre par un évènement, pas par un onglet (le Scanner du Menu, l'arrivée
// d'un colis). Règle : `feuillesFermees` (./porteApp.js → api/_lib/plan-regle.js). Posée UNE fois, au chargement de l'app : un évènement lancé sur
// `window` appelle ses écouteurs dans l'ordre où ils sont posés (mesuré, même avec `capture`) ; la porte doit donc précéder leurs hôtes.
import { FEUILLES_DE_DONNEES, feuillesFermees, porteeAppLue } from './porteApp.js';
import { abonnementPublie } from './etatAbonnement.js';
import { cleVue } from './voirComme.js';
import { montrerIleOffreApp } from './ileOffre.js';

let pose = false;
export function garderFeuilles(uidDe, cible = typeof window === 'undefined' ? null : window) {
  if (pose || !cible) return;
  pose = true;
  for (const evt of Object.keys(FEUILLES_DE_DONNEES)) cible.addEventListener(evt, (e) => {
    const portee = porteeAppLue(abonnementPublie(), cleVue(uidDe()));
    if (!feuillesFermees(portee).includes(evt)) return;
    e.stopImmediatePropagation();
    montrerIleOffreApp(portee, evt);
  }, true);
}
