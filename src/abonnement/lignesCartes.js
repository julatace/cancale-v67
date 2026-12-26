// ════════════════════════════════════════════════════════════════════════════
//  LES LIGNES DES CARTES D'OFFRES (26 déc. 2026) — la MÊME liste, dans le même ordre, sur chaque carte : on compare d'un coup d'œil.
// ════════════════════════════════════════════════════════════════════════════
//  Chaque valeur vient de la règle du serveur (`DROITS` de catalogueOffres.js ⇒ `droitsDuPlan`, `LIMITES_OFFRES`, `droitsIa`) :
//  un droit fermé ⇒ la ligne est barrée (`ok: false`), jamais retirée ni tournée en promesse. Les mots : tr('co.l.*').
//  ⚠️ 9,99 € : les automatisations sont ouvertes sur Vinted et FERMÉES sur eBay (`porteeApp`, sans les automatismes eBay) : la ligne le DIT.
//  scripts/audit-cartes-offres.cjs rejoue chaque ligne contre la règle, offre par offre.
//  Pur : aucun React, aucune lecture.
// ════════════════════════════════════════════════════════════════════════════
import { DROITS } from './catalogueOffres.js';
import { droitsDuPlan } from '../../api/_lib/plan-regle.js';

// L'ordre des lignes ; `droit` : la clé de DROITS qui décide.
export const LIGNES_CARTES = Object.freeze([
  Object.freeze({ id: 'comptes', droit: 'comptes' }),
  Object.freeze({ id: 'republier', droit: 'republier' }),
  Object.freeze({ id: 'favoris', droit: 'favori' }),
  Object.freeze({ id: 'autos', droit: 'automatismes' }),
  Object.freeze({ id: 'nego', droit: 'negociation' }),   // (26 déc.) la négociation par paliers et par l'IA : dès Pro
  Object.freeze({ id: 'compta', droit: 'compta', aussi: 'stock' }),   // « Stock et comptabilité » : les DEUX droits, ou la croix
  Object.freeze({ id: 'ia', droit: 'iaEnLigne' }),
  Object.freeze({ id: 'partout', droit: 'plusieurs' }),
]);
// « par l'IA » : l'IA en ligne répond ET le serveur a la porte de la négociation (`droitsDuPlan(plan).negociation`). Sinon « par paliers ».
export const negoParIa = (etat) => !!(etat && etat.iaEnLigne === true) && typeof droitsDuPlan('pro').negociation === 'boolean';
const quota = (v) => (v && typeof v === 'object' && 'quota' in v ? v.quota : null);

// { id, ok, cle, vars } par ligne : `cle` = le texte tr() ; `**…**` y met en gras ce qui change d'une carte à l'autre.
// `etat.iaEnLigne` : l'IA en ligne répond aux clients (dit par le serveur, mentionPro.js) ; sinon, seul ce qui marche sans elle est promis.
export function lignesCarte(plan, etat = null) {
  const enLigne = !!(etat && etat.iaEnLigne === true);
  return LIGNES_CARTES.map(({ id, droit, aussi }) => {
    const v = aussi && !DROITS[aussi](plan) ? false : DROITS[droit](plan);
    const L = (cle, vars = {}) => ({ id, ok: !!v, cle: 'co.l.' + cle, vars });
    if (id === 'comptes') return v.comptes == null ? L('comptes.illimites') : v.comptes === 1 ? L('comptes.un', { n: 1 }) : L('comptes.n', { n: v.comptes });
    if (id === 'republier' || id === 'favoris') return quota(v) == null ? L(id + '.illimites') : L(id + '.n', { n: quota(v) });
    // Toutes les automatisations = l'offre qui a aussi l'app complète (eBay compris) ; sinon : sur Vinted seulement.
    if (id === 'autos') return L(!v ? 'autos.non' : DROITS.appComplete(plan) ? 'autos.toutes' : 'autos.vinted');
    if (id === 'ia') return !v ? L('ia.non') : !DROITS.ia(plan) ? L('ia.test', { a: v.annonces }) : enLigne ? L('ia.n', { a: v.annonces, r: v.reponses }) : L('ia.chrome');
    if (id === 'nego') return L(negoParIa(etat) ? 'nego' : 'nego.paliers');
    return L(id);
  });
}
