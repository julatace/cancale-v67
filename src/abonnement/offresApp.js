// ═══════════════════════════════════════════════════════════════════════════
// LES OFFRES DU 20 DÉC. DANS L'APP — ce que la réponse du serveur ouvre à l'écran.
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « le gratuit c'est bien » ; l'Extension 10 € « que pour Vinted » (l'extension sans limite,
// et dans l'app les écrans qui pilotent ses gestes) ; 15 € une plateforme au choix ; 20 € toutes ; « quand une
// personne résilie son abonnement, elle a encore ses anciennes données, mais ses nouvelles sont floutées ».
// Le SERVEUR décide (api/compte.js `mode=abonnement` : `plan`, `droits`, `quotas`, `finAncien`) et refuse chaque
// geste payant (`mode=permis`, audit-offres-serveur) ; ici, seulement l'AFFICHAGE de sa réponse :
//   · `apercuDeLEcran(x, tab)` : l'écran est-il en aperçu (extrait net, reste flouté, aucun geste) ?
//       - abonnement fini / jamais pris quand il est obligatoire (`lectureSeule`, la règle du 8 nov.), le Gratuit et
//         l'offre Extension (21 déc. : VRM en aperçu, Aujourd'hui compris) — sauf les écrans sans donnée ;
//     jamais Paramètres (où l'on change d'offre), jamais pour le propriétaire de l'installation.
//   · `netParDate(fin)` : pour un ANCIEN abonné, une ligne datée d'avant la fin de sa période payée reste nette
//     (sa date : `data-vrm-ts` posé par la liste ; pas de date ⇒ floutée, « pas su » n'est pas « avant ») ;
//   · `lignesQuotas(x)` : « 3/5 ce mois-ci », « 1/2 aujourd’hui », par action, tel que le serveur l'a compté (« — » s'il n'a pas pu).
// « Pas su » ne bride jamais : réponse illisible ⇒ aucun aperçu de plus que la règle du 8 nov.
// ═══════════════════════════════════════════════════════════════════════════
import { apresCoupure, QUOTAS_GRATUIT, ACTIONS_QUOTA, etiquetageVendeurPermis } from '../../api/_lib/plan-regle.js';
import { etatAbonnement } from './etatAbonnement.js';

// (21 déc., Julien : « tu peux aller sur VRM, mais en gros, tout sera flouté » ; « même 10 euros, il n'y a pas les
// ventes, il n'y a pas les achats ») Le Gratuit ET l'offre Extension : l'extension (sous leurs quotas), VRM en aperçu
// flouté, Aujourd'hui compris. Restent nets les seuls écrans SANS donnée : Paramètres (où l'on change d'offre), le menu,
// les premiers pas, le parrainage, l'extension et ses connexions, le pilotage à distance.
export const ECRANS_SANS_DONNEES = Object.freeze(['settings', 'menu', 'premierspas', 'parrainage', 'extension', 'connexions', 'adistance']);
// Les offres qui n'ont pas VRM (l'extension seule) : la même règle d'écran.
export const PLANS_APERCU = Object.freeze(['gratuit', 'extension']);
// (21 déc., Julien) L'écran Automatismes reste NET et MODIFIABLE au Gratuit et à l'Extension : ses réglages partent par le
// serveur (route `automatismes`, src/abonnement/automatismesServeur.js).
export const ECRANS_AUTOMATISMES = Object.freeze(['automatisations']);

// (22 déc., Julien : l'offre à 10 € « avec l'étiquetage » — SON N° reconnu, ses bordereaux imprimés à la suite avec SON N°)
// L'écran Étiquetage (src/etiquetage/EcranEtiquetage.jsx) reste NET et utilisable pour toute offre payante
// (`etiquetageVendeurPermis`) ; au Gratuit, il est en aperçu flouté comme le reste. Il ne montre aucun montant.
export const ECRANS_ETIQUETAGE = Object.freeze(['etiquetage']);
// (22 déc., Julien : « l'offre à 10 € c'est vraiment que l'extension, et une toute petite partie de l'application : t'as
// l'impression des bordereaux, tu vois tes ventes mais t'as pas la somme, tu vois tes annonces ; pas de stock, pas de CRM,
// pas de Vestiaire, pas d'eBay ») LA BASE DE L'APP de l'offre Extension : Ventes (SANS total d'argent : `totauxPermis`),
// Annonces, Bordereaux — nets ; tout le reste (Aujourd'hui, Argent, Stock, Achats, Messages…) reste en aperçu flouté.
// Vinted seul : les ventes et annonces des autres sites sont hors de l'offre (`regleVentes`, api/_lib/plan-regle.js).
export const ECRANS_BASE_EXTENSION = Object.freeze(['ventes', 'annonces', 'vinted_annonces', 'cat_bord']);
// Les TOTAUX d'argent (la somme des ventes, le bénéfice d'une vente) : jamais à l'offre Extension. Pas su ⇒ comme avant (montrés).
export function totauxPermis(x) {
  if (!x || typeof x !== 'object') return true;
  if (x.proprietaire === true) return true;
  return x.plan !== 'extension';
}

export function apercuDeLEcran(x, tab) {
  if (tab === 'settings') return { actif: false, raison: null };
  const e = etatAbonnement(x === null ? undefined : x);
  if (e.etat === 'proprietaire') return { actif: false, raison: null };
  const plan = x && typeof x === 'object' ? x.plan : null;
  if (PLANS_APERCU.includes(plan) && (ECRANS_SANS_DONNEES.includes(String(tab || '')) || ECRANS_AUTOMATISMES.includes(String(tab || '')))) return { actif: false, raison: null };
  if (plan === 'extension' && ECRANS_ETIQUETAGE.includes(String(tab || '')) && etiquetageVendeurPermis(plan)) return { actif: false, raison: null };
  if (plan === 'extension' && ECRANS_BASE_EXTENSION.includes(String(tab || ''))) return { actif: false, raison: null };
  // L'offre Extension (abonnement vivant) : sa carte à elle, jamais « ton abonnement a pris fin ».
  if (plan === 'extension') return { actif: true, raison: 'extension' };
  if (e.lectureSeule || plan === 'gratuit') return { actif: true, raison: x && x.finAncien ? 'ancien' : 'fin' };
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
    return { action: a, utilise, plafond, periode: l.periode === 'semaine' || l.periode === 'jour' ? l.periode : 'mois', plein: utilise !== null && utilise >= plafond };
  });
}
