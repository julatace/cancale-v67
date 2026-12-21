// ════════════════════════════════════════════════════════════════════════════
//  (21 déc. 2026, décision finale de Julien) CE QUE CHAQUE OFFRE COMPREND, EN LIGNES COURTES
// ════════════════════════════════════════════════════════════════════════════
//  Une seule liste pour l'écran Abonnement, la page d'accueil et /tarifs. Les NOMBRES viennent de la source
//  (api/_lib/plan-offres.js `LIMITES_OFFRES`, `PRIX_*_CENTIMES`), les MOTS de tr() (clés `offres.*`, 5 langues).
//  Pur : aucun React, aucune lecture.
// ════════════════════════════════════════════════════════════════════════════
import { LIMITES_OFFRES, OFFRES_VENDUES, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES } from '../../api/_lib/plan-offres.js';

export { OFFRES_VENDUES, LIMITES_OFFRES };
export const PRIX_OFFRES_CENTIMES = Object.freeze({ gratuit: 0, extension: PRIX_EXTENSION_CENTIMES, pro: PRIX_PRO_CENTIMES });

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
  return [
    ['offres.inclus.toutVrm', {}],
    ['offres.inclus.comptesIllimites', {}],
    ['offres.inclus.toutesPlateformes', {}],
    ['offres.inclus.comptaSites', {}],
    ['offres.inclus.filigrane', {}],
    ['offres.inclus.kopsCrm', {}],
  ];
}
// Le nom affiché (traduit) d'une offre.
export const cleNomOffre = (plan) => `offres.nom.${plan}`;
