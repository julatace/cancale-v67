// ═══════════════════════════════════════════════════════════════════════════
// LA GARDE DU PRIX D'UN GESTE D'OFFRE FAIT DEPUIS L'APP (7 déc., lot fix-popups-app, revue n° 51)
// ═══════════════════════════════════════════════════════════════════════════
// Avant : la feuille « Accepter » et la contre-offre jugeaient le prix avec le seuil PAR DÉFAUT (40 %) et un
// plancher calculé SANS la table des achats par N° ; l'extension, elle, relit SON seuil (`vrm_seuil_prix`) et
// ta règle générale (`vinted_buyprice_by_num`). Avec un seuil de 20 % ou un achat rangé sous le N°, l'app ne
// demandait rien, la commande partait sans `confirmeC`, l'extension refusait « confirme ce prix », et la même
// feuille revenait sans jamais pouvoir confirmer : l'offre ne partait jamais.
// UNE règle (CLAUDE.md §5 « une seule règle par notion ») : `gardePrixRegle` (src/gardePrix.js, recopiée telle
// quelle dans l'extension) avec LES MÊMES entrées que l'extension —
//   · le seuil : `vrm_seuil_prix` (la ligne `vrm_reglages_auto` superposée à `main`, posée dans le stockage de
//     l'appareil par `appliquerReglagesAutoLigne`), sinon le défaut ; jamais plus large que ce que l'extension lit ;
//   · le plancher : `plancherBaisse(fiche, vinted_buyprice_by_num)`, la même règle que `plancherPourGarde`.
// Aucun plancher n'est abaissé : la règle n'a pas changé, seules ses entrées sont les mêmes des deux côtés.
// FILET : si l'extension refuse quand même (« garde-confirmer » : un seuil changé sur un autre appareil et pas
// encore relu ici), la ligne de suivi propose « Confirmer N € » — SON toucher redépose LE MÊME geste avec
// `confirmeC` = ce prix exact (jamais un autre chiffre, jamais rejoué seul).
// Module PUR, sauf `lireStockage` (une lecture du stockage de l'appareil, injectable par les audits).
import { gardePrixRegle, gardeSeuil } from '../gardePrix.js';
import { plancherBaisse } from '../reglesAuto.js';
import { prixReferenceDe, regleGeneraleApp } from '../plancherPrix.js';   // (23 déc.) règle générale, prix de référence

export const CLE_SEUIL = 'vrm_seuil_prix';
export const CLE_ACHATS = 'vinted_buyprice_by_num';

export function lireStockage(k) {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null; return v == null ? null : JSON.parse(v); } catch (_) { return null; }
}
// SON seuil, lu comme l'extension le lit (`seuilGardePrix` : `gardeSeuil(vrm_seuil_prix)`).
export const seuilGardeApp = (lire = lireStockage) => gardeSeuil(lire(CLE_SEUIL));
// Le plancher d'une fiche, avec la table des achats par N° (comme `plancherPourGarde` de l'extension).
// (23 déc., Julien : « Prix d'achat plus 10 %, tu enlèves totalement cette règle ») le prix mini, sinon SA règle générale
//    (`vrm_regle_prix`) sur le PRIX DE RÉFÉRENCE (`prixC` vu, `cle` 'vinted:<id>', `prixRefs` de la ligne `vrm_prix_ref`) ;
//    jamais l'achat. Sans prix vu, la règle ne peut rien calculer ⇒ le prix mini seul (l'extension rejuge de toute façon).
export function plancherGardeApp(fiche, lire = lireStockage, { prixC = null, cle = '', prixRefs = null } = {}) {
  if (!fiche || typeof fiche !== 'object') return null;
  const { buyPrice: _ignore, ...sansAchat } = fiche;
  const pC = Number.isInteger(prixC) && prixC > 0 ? prixC : null;
  return plancherBaisse(sansAchat, { prixC: cle ? prixReferenceDe(prixRefs, cle, pC) : pC, regle: regleGeneraleApp(lire) });
}
// Le jugement d'un prix À LA MAIN (son geste) : la règle, avec SON seuil.
export function jugerPrixMain({ prixC, actuelC = null, plancher = null, lire = lireStockage } = {}) {
  return gardePrixRegle({ prixC, actuelC, plancher: plancher && Number.isInteger(plancher.c) ? plancher : null, seuil: seuilGardeApp(lire), mode: 'main' });
}
// Le filet : la commande relue a été refusée par la garde de l'extension, confirmable par SON chiffre ⇒ le prix à
// confirmer (centimes), sinon null. `prixC` : le prix que CE geste a déposé (jamais un autre).
export function prixAReconfirmer(vue, prixC) {
  return vue && typeof vue === 'object' && vue.etat === 'refuse' && vue.code === 'garde-confirmer' && Number.isInteger(prixC) && prixC > 0 ? prixC : null;
}
