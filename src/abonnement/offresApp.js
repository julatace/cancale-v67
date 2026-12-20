// ═══════════════════════════════════════════════════════════════════════════
// LES OFFRES DU 20 DÉC. DANS L'APP — ce que la réponse du serveur ouvre à l'écran.
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « le gratuit c'est bien » ; l'Extension 10 € « que pour Vinted » (l'extension sans limite,
// et dans l'app les écrans qui pilotent ses gestes) ; 15 € une plateforme au choix ; 20 € toutes ; « quand une
// personne résilie son abonnement, elle a encore ses anciennes données, mais ses nouvelles sont floutées ».
// Le SERVEUR décide (api/compte.js `mode=abonnement` : `plan`, `droits`, `quotas`, `finAncien`) et refuse chaque
// geste payant (`mode=permis`, audit-offres-serveur) ; ici, seulement l'AFFICHAGE de sa réponse :
//   · `apercuDeLEcran(x, tab)` : l'écran est-il en aperçu (extrait net, reste flouté, aucun geste) ?
//       - abonnement fini / jamais pris quand il est obligatoire (`lectureSeule`, la règle du 8 nov.) — sauf
//         Aujourd'hui pour le Gratuit (`ECRAN_GRATUIT`) ;
//       - offre Extension : tout écran qui n'est pas un écran de pilotage ;
//     jamais Paramètres (où l'on change d'offre), jamais pour le propriétaire de l'installation.
//   · `netParDate(fin)` : pour un ANCIEN abonné, une ligne datée d'avant la fin de sa période payée reste nette
//     (sa date : `data-vrm-ts` posé par la liste ; pas de date ⇒ floutée, « pas su » n'est pas « avant ») ;
//   · `lignesQuotas(x)` : « 3/5 ce mois-ci », par action, tel que le serveur l'a compté (« — » s'il n'a pas pu).
// « Pas su » ne bride jamais : réponse illisible ⇒ aucun aperçu de plus que la règle du 8 nov.
// ═══════════════════════════════════════════════════════════════════════════
import { apresCoupure, QUOTAS_GRATUIT, ACTIONS_QUOTA } from '../../api/_lib/plan-regle.js';
import { etatAbonnement } from './etatAbonnement.js';

// Les écrans qui pilotent les gestes de l'extension (Extension 10 €) : l'atelier Republier (Annonces), les favoris
// et les messages, les automatismes, l'extension et ses connexions, ses comptes ; plus ce qui n'est pas une donnée
// payante (menu, premiers pas, parrainage, communauté, Paramètres).
export const ECRANS_PILOTAGE = Object.freeze(['annonces', 'vinted_annonces', 'messages', 'automatisations', 'extension', 'adistance',
  'vintedaccounts', 'connexions', 'settings', 'menu', 'premierspas', 'parrainage', 'communaute']);

// L'écran que le Gratuit voit en entier.
export const ECRAN_GRATUIT = 'journee';

export function apercuDeLEcran(x, tab) {
  if (tab === 'settings') return { actif: false, raison: null };
  const e = etatAbonnement(x === null ? undefined : x);
  if (e.etat === 'proprietaire') return { actif: false, raison: null };
  // Le Gratuit (un ancien abonné y revient) garde Aujourd'hui en entier : « un aperçu de VRM » (Julien, 20 déc.).
  if (e.lectureSeule && x && x.plan === 'gratuit' && tab === ECRAN_GRATUIT) return { actif: false, raison: null };
  if (e.lectureSeule) return { actif: true, raison: x && x.finAncien ? 'ancien' : 'fin' };
  if (x && typeof x === 'object' && x.plan === 'extension' && !ECRANS_PILOTAGE.includes(String(tab || ''))) return { actif: true, raison: 'extension' };
  return { actif: false, raison: null };
}

// La règle d'une ligne pour un ancien abonné : nette si SA date est avant la fin (jamais si la date manque).
export const ATTR_DATE_LIGNE = 'data-vrm-ts';
export function netParDate(finIso) {
  if (!Number.isFinite(Date.parse(finIso || ''))) return null;
  return (el) => {
    if (!el || typeof el.getAttribute !== 'function') return false;
    const porteur = el.hasAttribute(ATTR_DATE_LIGNE) ? el : (el.querySelector ? el.querySelector('[' + ATTR_DATE_LIGNE + ']') : null);
    const t = porteur ? Number(porteur.getAttribute(ATTR_DATE_LIGNE)) : NaN;
    return apresCoupure(t, finIso) === false;
  };
}
// La valeur de l'attribut pour une date (ISO ou ms) ; illisible ⇒ undefined (pas d'attribut : la ligne sera floutée).
export const tsLigne = (d) => { const t = typeof d === 'number' ? d : Date.parse(d || ''); return Number.isFinite(t) && t > 0 ? String(t) : undefined; };

// Les quotas du Gratuit, tels que le serveur les a rendus. `[]` hors Gratuit.
export function lignesQuotas(x) {
  const q = x && typeof x === 'object' && x.quotas && typeof x.quotas === 'object' ? x.quotas : null;
  if (!q) return [];
  return ACTIONS_QUOTA.filter((a) => q[a]).map((a) => {
    const l = q[a];
    const plafond = Number.isInteger(l.plafond) ? l.plafond : QUOTAS_GRATUIT[a].plafond;
    const utilise = Number.isInteger(l.utilise) ? Math.min(l.utilise, plafond) : null;
    return { action: a, utilise, plafond, periode: l.periode === 'semaine' ? 'semaine' : 'mois', plein: utilise !== null && utilise >= plafond };
  });
}
