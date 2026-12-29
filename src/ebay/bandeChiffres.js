// ── src/ebay/bandeChiffres.js — LA BANDE DE CHIFFRES DE L'ONGLET eBAY (24 déc., propositions 27 et 29, « balance les 50 »). ─────────
// L'onglet eBay redisait son accueil au-dessus de chaque partie ; il porte maintenant UNE bande compacte, en haut, la même sur
// l'accueil et dans chaque partie : En ligne · À envoyer · Offres · Ventes ce mois, chacun touchable (il ouvre SA partie).
// Pure, sans texte (les libellés sont des clés `tr()` existantes, src/ebay/BandeEbay.jsx). Elle ne refait AUCUNE règle :
//   · en ligne      : la lecture des annonces de l'onglet (`lireAnnoncesEspaceEbay`, `enLigne.n`) ;
//   · à envoyer     : la règle `colisEbay` de l'app (`aExpedier`, le nombre de colis à poster) ;
//   · offres        : le tableau eBay (route `tableau`, `offres.n`, « au moins » gardé) ;
//   · ventes ce mois: les commandes déjà lues, celles qui sont des VENTES (`garder` = RECU_EBAY.garder de l'app : payée et
//                     engagée), créées dans le mois courant à Paris (src/dateParis.js, la seule règle de mois de l'app).
// Trois états partout : `undefined` en cours · `null` pas su (« — ») · le nombre. Jamais un 0 inventé.
import { moisParis } from './tableau.js';

export const CLES_BANDE_EBAY = Object.freeze(['enligne', 'expedier', 'offres', 'mois']);

const entier = (x) => (Number.isFinite(x) && x >= 0 ? x : null);

// (29 déc., coutures) LES VENTES DU MOIS elles-mêmes (la liste), par IDENTITÉ (compte + n° de commande) : la case « Ventes ce mois »
// ouvre Ventes filtrée sur CETTE liste (src/ecrans/Ebay.jsx `EbayVentes`, `filtre: 'mois'`) — le nombre de la case est sa longueur.
// Avant, elle ouvrait Chiffres · Le mois, dont « Ventes » compte les VERSEMENTS du mois (une autre notion : vendu ≠ reçu, §5).
export const cleVenteEbay = (o) => (o && o.orderId != null ? String(o._compte || 'principal') + ':' + String(o.orderId) : '');
export function ventesDuMoisEbayListe(commandes, garder, maintenant = Date.now()) {
  if (commandes === undefined) return undefined;
  if (!Array.isArray(commandes) || typeof garder !== 'function') return null;
  const m = moisParis(maintenant);
  const out = [], vus = new Set();
  for (const o of commandes) {
    if (!o || o.orderId == null) continue;
    const t = Date.parse(o.creationDate || '');
    if (!Number.isFinite(t) || moisParis(t) !== m) continue;
    let g = false; try { g = !!garder(o); } catch (_) { g = false; }
    const k = cleVenteEbay(o);
    if (g && !vus.has(k)) { vus.add(k); out.push(o); }
  }
  return out;
}
export function ventesDuMoisEbay(commandes, garder, maintenant = Date.now()) {
  const l = ventesDuMoisEbayListe(commandes, garder, maintenant);
  return Array.isArray(l) ? l.length : l;
}

// ⇒ [{ cle, n, plus, aller: [partie, sous] }] dans l'ordre de CLES_BANDE_EBAY.
export function chiffresBandeEbay({ enLigne, aExpedier, offres, commandes, garder, maintenant = Date.now() } = {}) {
  return [
    { cle: 'enligne', n: enLigne === undefined ? undefined : enLigne ? entier(enLigne.n) : null, plus: false, aller: ['annonces', 'enligne'] },
    { cle: 'expedier', n: aExpedier === undefined ? undefined : entier(aExpedier), plus: false, aller: ['ventes', 'envoyer'] },
    { cle: 'offres', n: offres === undefined ? undefined : offres ? entier(offres.n) : null, plus: !!(offres && offres.auMoins && entier(offres.n) != null), aller: ['echanges', 'offres'] },
    { cle: 'mois', n: ventesDuMoisEbay(commandes, garder, maintenant), plus: false, aller: ['ventes', 'mois'] },
  ];
}
