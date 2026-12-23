// ════════════════════════════════════════════════════════════════════════════
//  (21 déc. 2026, décision finale de Julien) CE QUE CHAQUE OFFRE COMPREND, EN LIGNES COURTES
// ════════════════════════════════════════════════════════════════════════════
//  Une seule liste pour l'écran Abonnement, la page d'accueil et /tarifs. Les NOMBRES viennent de la source
//  (api/_lib/plan-offres.js `LIMITES_OFFRES`, `PRIX_*_CENTIMES`), les MOTS de tr() (clés `offres.*`, 5 langues).
//  Pur : aucun React, aucune lecture.
// ════════════════════════════════════════════════════════════════════════════
import { LIMITES_OFFRES, OFFRES_VENDUES, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES, IA_EN_LIGNE } from '../../api/_lib/plan-offres.js';

export { OFFRES_VENDUES, LIMITES_OFFRES };
export const PRIX_OFFRES_CENTIMES = Object.freeze({ gratuit: 0, extension: PRIX_EXTENSION_CENTIMES, pro: PRIX_PRO_CENTIMES, illimite: PRIX_ILLIMITE_CENTIMES });
// (22 déc.) L'IA en ligne d'une offre, pour le tableau : « Non » · « 25 annonces par mois » · « Sans limite » (jamais le
// plafond de sécurité caché d'Illimité).
export function valeurIa(plan, t) {
  const D = IA_EN_LIGNE[plan];
  if (!D) return t('offres.cmp.non');
  return D.illimiteAffiche ? t('offres.cmp.illimite') : t('offres.cmp.ia.parMois', { n: D.annonces });
}

// [clé tr, paramètres] pour chaque ligne « ce qui est compris ».
export function inclusDe(plan) {
  const L = LIMITES_OFFRES[plan];
  if (!L) return [];
  if (plan === 'gratuit') return [
    ['offres.inclus.comptes', { n: L.comptesVinted }],
    ['offres.inclus.republications', { n: L.republications }],
    ['offres.inclus.favoris', { n: L.favoris }],
    ['offres.inclus.offresJour', { n: L.offresJour }],
    ['offres.inclus.apercu', {}],
  ];
  if (plan === 'extension') return [
    ['offres.inclus.extensionTout', {}],
    ['offres.inclus.comptesJusqua', { n: L.comptesVinted }],
    ['offres.inclus.vintedSeul', {}],
    ['offres.inclus.essentiel', {}],
    ['offres.inclus.sansCrmKops', {}],
  ];
  if (plan === 'illimite') return [
    ['offres.inclus.toutVrm', {}],
    ['offres.inclus.iaIllimitee', {}],
    ['offres.inclus.toutesPlateformes', {}],
    ['offres.inclus.comptesIllimites', {}],
    ['offres.inclus.kopsCrm', {}],
  ];
  return [
    ['offres.inclus.toutVrm', {}],
    ['offres.inclus.comptesIllimites', {}],
    ['offres.inclus.toutesPlateformes', {}],
    ['offres.inclus.comptaSites', {}],
    ['offres.inclus.filigrane', {}],
    ['offres.inclus.kopsCrm', {}],
    ['offres.inclus.iaEnLigne', { n: IA_EN_LIGNE.pro.annonces }],
  ];
}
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
    ['filigrane', ...OFFRES_VENDUES.map((c) => (L[c].filigrane ? oui : non))],
    ['plateformes', ...OFFRES_VENDUES.map((c) => (L[c].plateformes === 'toutes' ? oui : non))],
    ['crm', ...OFFRES_VENDUES.map((c) => (L[c].crm ? oui : non))],
    ['kops', ...OFFRES_VENDUES.map((c) => (L[c].kops ? oui : non))],
    ['ia', ...OFFRES_VENDUES.map((c) => valeurIa(c, t))],
  ];
}
