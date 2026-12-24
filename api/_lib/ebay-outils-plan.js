// (22 déc., lot ebay-complet) LES OUTILS eBAY ET L'OFFRE — une liste PURE, sans aucune dépendance, pour que la règle des
// offres (`decisionEbayPlan`, api/_lib/plan-regle.js, branche `claude/gratuits-legers-22dec`) l'importe sans boucle.
//
// La grille du 22 déc. : 9,99 € = UNE plateforme, tout illimité, SANS IA ; 19,99 € et 24,99 € = avec l'IA. Les outils
// eBay ci-dessous n'utilisent AUCUNE IA (ni clé, ni modèle : lectures et écritures de l'API officielle d'eBay) : ils sont
// donc ouverts à TOUTE offre payante qui comprend eBay, y compris le plan `extension` (9,99 €) quand eBay est SA
// plateforme choisie (rangée côté serveur). Seule une action d'IA irait dans `ACTIONS_EBAY_IA`, réservée à 19,99/24,99.
//
// Comment la brancher (plan-regle.js) :
//   import { ACTIONS_EBAY_OUTILS, decisionOutilEbay } from './ebay-outils-plan.js';
//   export const ACTIONS_EBAY_EXTENSION = Object.freeze([...lesActionsActuelles, ...ACTIONS_EBAY_OUTILS]);
//   // et, dans decisionEbayPlan, pour une action de la liste :
//   //   const d = decisionOutilEbay({ payant: r.plan !== PLAN_GRATUIT, plateformeEbay: plateformeDansOffre(r, 'ebay'),
//   //                                 avecIA: PLANS_AVEC_IA.includes(r.plan) }, action);
//   //   if (d) return d;
// Une action absente des deux listes ne regarde pas ce module (`decisionOutilEbay` rend null).
//
// Garde-fous inchangés quel que soit le plan : automatismes éteints par défaut, plancher jamais franchi, geste d'argent
// confirmé et sous SON plafond (pub : `refusBudget` ; une campagne qui tourne n'est jamais coupée faute de plafond).
export const ACTIONS_EBAY_OUTILS = Object.freeze([
  // stock et quantités
  'quantiteslire', 'vitesse', 'niveaualerte',
  // masse par CSV, export
  'masseapercu', 'masseappliquer', 'exporter',
  // pub, toujours sous SON plafond
  'pubbudgetlire', 'pubbudgetregler', 'promotion', 'promouvoir', 'changertaux', 'arreterpromo',
  'marketinglire', 'marketingregler', 'promorentable', 'pubrapport', 'pubarreter',
  // frais
  'fraisventes',
  // seconde chance, colis multiples, port et paiement groupés
  'secondechancelire', 'secondechanceoffrir', 'colismultiples', 'portcombinelire', 'portcombineregler', 'paiementlire',
  // boutique, catalogue, conseils d'eBay
  'boutiquelire', 'cataloguechercher', 'conseilslire',
]);
// Aucune action eBay d'IA aujourd'hui. Une action qui en utiliserait une se range ICI (et pas dans la liste du dessus).
export const ACTIONS_EBAY_IA = Object.freeze([]);
export const PLATEFORME_OUTILS = 'ebay';

// La décision, pure. `offre` : { payant, plateformeEbay, avecIA } (booléens lus CÔTÉ SERVEUR). Rend null si l'action
// n'est pas un outil de ce module ; sinon { ok, raison } avec raison 'plan' (gratuit, ou IA hors 19,99/24,99) ou
// 'plateforme' (eBay n'est pas dans son offre).
export function decisionOutilEbay(offre, action) {
  const a = String(action == null ? '' : action);
  const ia = ACTIONS_EBAY_IA.includes(a);
  if (!ia && !ACTIONS_EBAY_OUTILS.includes(a)) return null;
  const o = offre && typeof offre === 'object' ? offre : {};
  if (o.payant !== true) return Object.freeze({ ok: false, raison: 'plan' });
  if (o.plateformeEbay !== true) return Object.freeze({ ok: false, raison: 'plateforme' });
  if (ia && o.avecIA !== true) return Object.freeze({ ok: false, raison: 'plan' });
  return Object.freeze({ ok: true, raison: null });
}
