// ════════════════════════════════════════════════════════════════════════════
//  (21 déc. 2026, décision finale de Julien) CE QUE CHAQUE OFFRE COMPREND, EN LIGNES COURTES
// ════════════════════════════════════════════════════════════════════════════
//  Une seule liste pour l'écran Abonnement, la page d'accueil et /tarifs. Les NOMBRES viennent de la source
//  (api/_lib/plan-offres.js `LIMITES_OFFRES`, `PRIX_*_CENTIMES`), les MOTS de tr() (clés `offres.*`, 5 langues).
//  Pur : aucun React, aucune lecture.
// ════════════════════════════════════════════════════════════════════════════
import { LIMITES_OFFRES, OFFRES_VENDUES, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES } from '../../api/_lib/plan-offres.js';

export { OFFRES_VENDUES, LIMITES_OFFRES };
export const PRIX_OFFRES_CENTIMES = Object.freeze({ gratuit: 0, extension: PRIX_EXTENSION_CENTIMES, pro: PRIX_PRO_CENTIMES, illimite: PRIX_ILLIMITE_CENTIMES });

// [clé tr, paramètres] pour chaque ligne « ce qui est compris ».
export function inclusDe(plan) {
  const L = LIMITES_OFFRES[plan];
  if (!L) return [];
  // (23 déc., Julien : « tu peux pas mettre Kops dans les propositions. "Extension", ça veut rien dire ») Plus aucune ligne
  // « Kops » ni « l'extension » : chaque ligne dit ce que VRM FAIT. Le détail complet, ligne par ligne et réglé sur le
  // serveur : src/abonnement/catalogueOffres.js (le comparatif) ; ici, le résumé de chaque carte.
  if (plan === 'gratuit') return [
    ['offres.inclus.comptes', { n: L.comptesVinted }],
    ['offres.inclus.republications', { n: L.republications }],
    ['offres.inclus.favoris', { n: L.favoris }],
    ['offres.inclus.offresJour', { n: L.offresJour }],
    ['offres.inclus.bordereaux', {}],
    ['offres.inclus.apercu', {}],
  ];
  // (22 déc., grille) 9,99 € : une plateforme, toutes les automatisations sans IA ; 19,99 € : tout VRM sur une plateforme ;
  // 24,99 € : tout VRM, Vinted et eBay (puis Leboncoin et Vestiaire).
  if (plan === 'extension') return [
    ['offres.inclus.automatisations', {}],
    ['offres.inclus.autoListe', {}],
    ['offres.inclus.comptesJusqua', { n: L.comptesVinted }],
    ['offres.inclus.unePlateforme', {}],
    ['offres.inclus.essentiel', {}],   // (23 déc.) « Le détail de tes ventes et de tes achats » — jamais « tout VRM » (le nom de l'offre à 19,99 €)
    ['offres.inclus.numerosRelies', {}],
    ['offres.inclus.sansCompta', {}],  // (23 déc., Julien) « totaux, analyses et comptabilité à partir de 19,99 € »
    ['offres.inclus.sansIa', {}],
  ];
  if (plan === 'pro') return [
    ['offres.inclus.toutVrmUne', {}],
    ['offres.inclus.unePlateforme', {}],
    ['offres.inclus.comptesIllimites', {}],
    ['offres.inclus.compta', {}],
    ['offres.inclus.bots', {}],
    ['offres.inclus.iaComprise', {}],
    ['offres.inclus.crm', {}],
  ];
  return [
    ['offres.inclus.toutVrm', {}],
    ['offres.inclus.deuxPlateformes', {}],
    ['offres.inclus.comptesIllimites', {}],
    ['offres.inclus.retirerPartout', {}],
    ['offres.inclus.compta', {}],
    ['offres.inclus.bots', {}],
    ['offres.inclus.iaComprise', {}],
  ];
}
// (23 déc.) Chaque ligne de carte et le droit du serveur qui la tient (audit-offres-detail : aucune ligne promise sans droit,
// aucune ligne à une offre où le serveur la refuse). Les lignes « sans… » disent un droit ABSENT (`!`).
export const DROIT_DES_LIGNES = Object.freeze({
  'offres.inclus.comptes': 'comptes', 'offres.inclus.comptesJusqua': 'comptes', 'offres.inclus.comptesIllimites': 'comptes',
  'offres.inclus.republications': 'republier', 'offres.inclus.favoris': 'favori', 'offres.inclus.offresJour': 'offre',
  'offres.inclus.bordereaux': 'bordereau', 'offres.inclus.apercu': '!historique',
  'offres.inclus.automatisations': 'automatismes', 'offres.inclus.autoListe': 'automatismes',
  'offres.inclus.unePlateforme': 'plateformes', 'offres.inclus.deuxPlateformes': 'plusieurs',
  'offres.inclus.essentiel': 'historique', 'offres.inclus.numerosRelies': 'achatsRelies',
  'offres.inclus.sansCompta': '!compta', 'offres.inclus.sansIa': '!ia',
  'offres.inclus.toutVrmUne': 'compta', 'offres.inclus.toutVrm': 'plusieurs',
  'offres.inclus.compta': 'compta', 'offres.inclus.bots': 'bots', 'offres.inclus.iaComprise': 'ia', 'offres.inclus.crm': 'crm',
  'offres.inclus.retirerPartout': 'plusieurs',
});
// Le nom affiché (traduit) d'une offre.
export const cleNomOffre = (plan) => `offres.nom.${plan}`;

// (21 déc. nuit) Le tableau « côte à côte » : [clé de ligne, valeur par offre]. Mêmes lignes que /tarifs (Tarifs.jsx garde
// sa copie, épinglée par ses audits) ; `t` = tr.
// (21 déc., landing-seo) `court` : les mêmes valeurs en version courte (« Illimité », « 5/mois », ✓ / —) pour le
// tableau de l'accueil sur téléphone ; la version longue reste lue par les lecteurs d'écran. Mêmes règles, mêmes lignes.
export function lignesComparaison(t, { court = false } = {}) {
  const L = LIMITES_OFFRES;
  const pre = court ? 'offres.cmp.court.' : 'offres.cmp.';
  const oui = t(pre + 'oui'), non = t(pre + 'non'), ill = t(pre + 'illimite');
  const par = (v, cle) => (v == null ? ill : t(pre + cle, { n: v }));
  return [
    ['comptes', ...OFFRES_VENDUES.map((c) => (L[c].comptesVinted == null ? ill : String(L[c].comptesVinted)))],
    ['republications', ...OFFRES_VENDUES.map((c) => par(L[c].republications, 'parMois'))],
    ['favoris', ...OFFRES_VENDUES.map((c) => par(L[c].favoris, 'parMois'))],
    ['offres', ...OFFRES_VENDUES.map((c) => par(L[c].offresJour, 'parJour'))],
    ['bordereaux', ...OFFRES_VENDUES.map((c) => (L[c].app === 'apercu' ? non : t(pre + (L[c].numerosVrm ? 'bordereaux.pro' : 'bordereaux.extension'))))],
    ['numeros', ...OFFRES_VENDUES.map((c) => (L[c].numerosVrm && L[c].achatsRelies ? oui : non))],
    ['compta', ...OFFRES_VENDUES.map((c) => (L[c].compta ? oui : non))],   // (23 déc.) totaux, analyses, compta : dès 19,99 €
    ['filigrane', ...OFFRES_VENDUES.map((c) => (L[c].filigrane ? oui : non))],
    // (22 déc., grille) une plateforme au choix (10 €, 20 €) ou Vinted et eBay (25 €) ; l'IA dès 20 €.
    ['plateformes', ...OFFRES_VENDUES.map((c) => t(L[c].plateformes === 'toutes' ? 'offres.cmp.toutes' : L[c].plateformes === 'une' ? 'offres.cmp.unePlateforme' : 'offres.cmp.vinted'))],
    ['ia', ...OFFRES_VENDUES.map((c) => (L[c].ia ? oui : non))],
    ['crm', ...OFFRES_VENDUES.map((c) => (L[c].crm ? oui : non))],
    ['kops', ...OFFRES_VENDUES.map((c) => (L[c].kops ? oui : non))],
  ];
}
