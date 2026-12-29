// ── src/retrait/placeReservee.js — LA PLACE DE LA RANGÉE « VENDUE SUR X », DÉCIDÉE À LA 1RE IMAGE (29 déc., revue colis) ──────────
// Ma journée (src/ecrans/Comptabilite.jsx `aDesRetraits`) et son squelette (src/Squelette.jsx) réservent 84 px pour la rangée
// avant que le registre soit relu. Avant, ils ne regardaient que `prouve === true && enLigne !== false` : une annonce d'un site qui
// n'est plus montré (`sitesGuideMontres`, Vinted et eBay depuis le 28 déc.) ou déjà marquée « C'est fait » réservait la place, la
// carte (`ventesAMontrer`) ne montrait rien, et tout l'écran remontait de 84 px. Les MÊMES filtres, synchrones, ici ; module léger
// (le squelette est dans le fichier d'entrée) : seulement la liste des sites ouverts.
import { estPropose } from '../../api/_lib/plateformes-ouvertes.js';

// La clé de SON « C'est fait » (`vrm_retraits_main`) : la même que api/_lib/retrait-guide.js `cleMarque` (audit-vendue-bandeau V8).
const NOM = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
export const cleMarquePlace = (site, compte, id) => [NOM[site] || site, String(compte == null ? '' : compte), String(id)].join(':');

export function listeReserveLaPlace(liste, marques = null) {
  if (!liste || !Array.isArray(liste.items)) return false;
  const m = marques && typeof marques === 'object' ? marques : {};
  return liste.items.some((e) => e && e.prouve === true && e.enLigne !== false && !e.pasSur && estPropose(e.site) && !m[cleMarquePlace(e.site, e.compte, e.id)]);
}
