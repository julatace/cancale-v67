// ════════════════════════════════════════════════════════════════════════════
//  (21 déc. 2026, décision finale de Julien) CE QUE CHAQUE OFFRE COMPREND, EN LIGNES COURTES
// ════════════════════════════════════════════════════════════════════════════
//  Une seule liste pour l'écran Abonnement, la page d'accueil et /tarifs. Les NOMBRES viennent de la source
//  (api/_lib/plan-offres.js `LIMITES_OFFRES`, `PRIX_*_CENTIMES`), les MOTS de tr() (clés `offres.*`, 5 langues).
//  Pur : aucun React, aucune lecture.
// ════════════════════════════════════════════════════════════════════════════
import { droitsDuPlan, iaOfferte, iaEnLigneDuPlan, porteeApp } from '../../api/_lib/plan-regle.js';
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
  // (23 déc., essentiel-leger) 9,99 € « Essentiel » : Vinted ou eBay, au choix ; ventes, achats, messages, favoris, colis, bordereaux à SON numéro ;
  // stock, numérotation VRM, achats reliés, compta, IA : Tout VRM. 19,99 € « Tout VRM » : Vinted ou eBay, au choix, tout.
  if (plan === 'extension') return [
    ['offres.inclus.automatisations', {}],
    ['offres.inclus.autoListe', {}],
    ['offres.inclus.comptesJusqua', { n: L.comptesVinted }],
    ['offres.inclus.unePlateforme', {}],
    // (24 déc., Julien : « 9,99 € = l'extension seule » ; « eBay garde l'app ») plus de « détail dans VRM » : Vinted dans l'extension,
    // eBay ses écrans de base (la portée `porteeApp`, plan-regle.js).
    ['offres.inclus.appVinted', {}],
    // (24 déc., Julien : « on fait ça ») « À distance » est dans l'offre Vinted (api/_lib/plan-regle.js `ECRANS_APP_EXTENSION`).
    ['offres.inclus.distance', {}],
    ['offres.inclus.appEbay', {}],
    ['offres.inclus.messagesColis', {}],
    ['offres.inclus.emails', {}],   // (1er janv. 2027) dès 9,99 €, Vinted et eBay (26 déc.) : dit nulle part jusque-là
    ['offres.inclus.tonNumero', {}],
    ['offres.inclus.sansStock', {}],
    ['offres.inclus.sansCompta', {}],
    ['offres.inclus.iaOffertes', { n: (iaEnLigneDuPlan('extension') || {}).annonces }],   // (23 déc., Julien) 10 annonces IA offertes par mois
  ];
  if (plan === 'pro') return [
    ['offres.inclus.toutVrmUne', {}],
    ['offres.inclus.unePlateforme', {}],
    ['offres.inclus.comptesIllimites', {}],
    ['offres.inclus.stockNumeros', {}],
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
  'offres.inclus.messagesColis': 'historique', 'offres.inclus.emails': 'emails', 'offres.inclus.tonNumero': 'bordereau', 'offres.inclus.sansStock': '!stock',
  'offres.inclus.toutVrmUne': 'compta', 'offres.inclus.stockNumeros': 'stock',
  'offres.inclus.essentiel': 'historique',
  'offres.inclus.appVinted': '!appComplete', 'offres.inclus.appEbay': '!appComplete', 'offres.inclus.distance': 'distance',
  'offres.inclus.sansCompta': '!compta', 'offres.inclus.sansIa': '!ia', 'offres.inclus.iaOffertes': 'iaOffertes',
  'offres.inclus.toutVrm': 'plusieurs',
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
    // (24 déc.) L'app VRM : complète · aperçu (Gratuit) · 9,99 € : Vinted dans l'extension, eBay restreinte (`porteeApp`, site Vinted).
    ['app', ...OFFRES_VENDUES.map((c) => { const p = porteeApp(c, 'vinted'); return p === 'extension' ? t(pre + 'app.extension') : t('offres.cmp.app.' + (p === 'apercu' ? 'apercu' : 'complete')); })],
    ['comptes', ...OFFRES_VENDUES.map((c) => (L[c].comptesVinted == null ? ill : String(L[c].comptesVinted)))],
    ['republications', ...OFFRES_VENDUES.map((c) => par(L[c].republications, 'parMois'))],
    ['favoris', ...OFFRES_VENDUES.map((c) => par(L[c].favoris, 'parMois'))],
    ['offres', ...OFFRES_VENDUES.map((c) => par(L[c].offresJour, 'parJour'))],
    ['bordereaux', ...OFFRES_VENDUES.map((c) => (L[c].app === 'apercu' ? non : t(pre + (L[c].numerosVrm ? 'bordereaux.pro' : 'bordereaux.extension'))))],
    ['numeros', ...OFFRES_VENDUES.map((c) => (L[c].numerosVrm && L[c].achatsRelies ? oui : non))],
    // (23 déc., essentiel-leger) « Stock et numéros : Tout VRM » — lu de la règle du serveur (`droitsDuPlan(plan).stock`).
    ['stock', ...OFFRES_VENDUES.map((c) => (droitsDuPlan(c).stock ? oui : non))],
    ['compta', ...OFFRES_VENDUES.map((c) => (L[c].compta ? oui : non))],   // (23 déc.) totaux, analyses, compta : dès 19,99 €
    ['filigrane', ...OFFRES_VENDUES.map((c) => (L[c].filigrane ? oui : non))],
    // (23 déc.) Vinted (Gratuit) · Vinted ou eBay au choix (9,99 €, 19,99 €) · les deux (24,99 €) ; l'IA dès 19,99 €.
    ['plateformes', ...OFFRES_VENDUES.map((c) => t(L[c].plateformes === 'toutes' ? 'offres.cmp.toutes' : L[c].plateformes === 'une' ? 'offres.cmp.unePlateforme' : 'offres.cmp.vinted'))],
    // (23 déc., Julien) 9,99 € : « 10 annonces/mois » offertes (IA_EN_LIGNE.extension, porte serveur `iaOfferte`).
    ['ia', ...OFFRES_VENDUES.map((c) => (L[c].ia ? oui : iaOfferte(c) ? t(pre + 'iaOffertes', { n: iaEnLigneDuPlan(c).annonces }) : non))],
    ['crm', ...OFFRES_VENDUES.map((c) => (L[c].crm ? oui : non))],
    ['kops', ...OFFRES_VENDUES.map((c) => (L[c].kops ? oui : non))],
  ];
}
