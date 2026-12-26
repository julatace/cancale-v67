// ════════════════════════════════════════════════════════════════════════════
// « AUTHENTICITÉ GARANTIE » eBAY — LA RÈGLE (9 déc. 2026, lot ebay-europe). Pure : l'app ET la route.
//
// eBay fait vérifier certaines baskets par un authentificateur AVANT qu'elles partent chez l'acheteur
// (« Authenticity Guarantee » ; FR « Garantie d'authenticité », DE « Echtheitsprüfung »). Deux choses ici :
//   1. REPÉRER les annonces qui y sont PEUT-ÊTRE éligibles (catégorie de baskets + seuil de prix du site) — une
//      PROPOSITION : le badge « Authenticité garantie » ne s'affiche que si eBAY le dit (Browse API, `qualifiedPrograms`
//      contient AUTHENTICITY_GUARANTEE, lu par api/_lib/ebay-authenticite.js). La règle seule dit « à confirmer ».
//   2. SUIVRE le parcours d'une commande : vendue → partie chez l'authentificateur → vérifiée → chez l'acheteur, avec
//      les statuts LUS dans la commande (Fulfillment API `lineItems[].program.authenticityVerification`), jamais devinés.
//
// ⚠️⚠️ LES SEUILS — vérifiés le 9 déc. 2026, ce qu'on a pu :
//   · doc officielle : https://www.ebay.com/authenticity-guarantee/sneakers (eBay.com, US) — baskets ≥ 150 USD ;
//     https://pages.ebay.co.uk/authenticity-guarantee-sneakers-seller (eBay.co.uk) — un seuil en GBP ;
//   · eBay.de : 100 € (communiqué repris par la presse, sneakerfreaker.com 1er sept. 2021, highsnobiety.com) — la page
//     d'aide d'eBay.de (ebay.de/help/selling/selling-tools/ebay-authenticity-guarantee?id=4644) n'a PAS pu être ouverte
//     depuis la session (hôte bloqué) : NON vérifié dans la doc officielle ;
//   · eBay.fr, eBay.it, eBay.es : AUCUNE source trouvée le 9 déc. 2026 ⇒ seuil `null` = PAS SU : aucune annonce n'y est
//     proposée « éligible » par la règle ; seul eBay (Browse) peut le dire.
//   GB et US ne sont pas des sites de VRM pour l'argent (§3) : la table s'arrête à la zone euro.
// ⚠️ Les catégories : 15709 (baskets homme), 95672 (baskets femme), 155202 (baskets unisexe) — identifiants de l'arbre
//   US/UK, REPRIS sur les sites européens sans mesure : NON MESURÉ. Une catégorie absente ⇒ « pas éligible » (jamais oui).
// ════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ (23 déc., ebay-huit — Julien : « les vendeurs vendent des ARTICLES de tout type ») LE PROGRAMME COUVRE PLUSIEURS FAMILLES
//   (chaussures, sacs, montres…) : la règle les connaît TOUTES, chacune avec SES catégories et SON seuil PAR SITE. Seul le seuil
//   chaussures d'eBay.de (100 €) a une source ; tout autre couple (famille, site) est `null` = PAS SU ⇒ « pas su », jamais
//   « éligible ». Catégories (arbre US/UK, NON MESURÉES sur les sites européens) : sacs 169291 (sacs et sacs à main femme),
//   montres 31387 (montres-bracelets). Le badge, lui, ne vient QUE de la réponse d'eBay (Browse), quelle que soit la famille.
export const FAMILLES_AG = Object.freeze({
  chaussures: Object.freeze(['15709', '95672', '155202']),
  sacs: Object.freeze(['169291']),
  montres: Object.freeze(['31387']),
});
export const SEUILS_AG = Object.freeze({
  // (24 déc., ebay-finitions2, point 41) Le seuil chaussures d'eBay.de (100 €, presse de 2021, jamais vérifié dans une page d'eBay)
  // est RETIRÉ : un chiffre qu'on ne peut pas vérifier ne se dit pas (§2.7). Tous les seuils sont « pas su » ; seul eBay dit oui.
  DE: Object.freeze({ chaussures: null, sacs: null, montres: null }),
  FR: Object.freeze({ chaussures: null, sacs: null, montres: null }),
  IT: Object.freeze({ chaussures: null, sacs: null, montres: null }),
  ES: Object.freeze({ chaussures: null, sacs: null, montres: null }),
});
export const CATEGORIES_AG = Object.freeze(Object.values(FAMILLES_AG).flat());
export const familleAG = (categorieId) => Object.keys(FAMILLES_AG).find((f) => FAMILLES_AG[f].includes(String(categorieId || ''))) || null;
const ID = /^\d{9,19}$/;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

// La proposition de la RÈGLE pour une annonce. `a` : { categorieId, prixC, devise } ; `site` : FR/DE/IT/ES.
// Rend 'proposee' (catégorie du programme + seuil de CE site et de CETTE famille franchi) · 'non' (catégorie hors programme,
// ou sous le seuil) · 'pas-su' (seuil inconnu, prix ou catégorie pas lus, autre devise). Jamais « oui » : c'est eBay qui dit oui.
export function propositionAG(a, site) {
  const parSite = SEUILS_AG[String(site || '').toUpperCase()];
  if (!parSite || !a) return 'pas-su';
  const cat = String(a.categorieId || '');
  if (!cat) return 'pas-su';
  const fam = familleAG(cat);
  if (!fam) return 'non';
  if (a.devise && a.devise !== 'EUR') return 'pas-su';
  if (!Number.isInteger(a.prixC) || a.prixC <= 0) return 'pas-su';
  const s = parSite[fam];
  if (!s || s.seuilC == null) return 'pas-su';
  return a.prixC >= s.seuilC ? 'proposee' : 'non';
}

// CE QU'eBAY DIT d'une annonce (Browse API `getItem`) : true (dans le programme) · false (lu, pas dedans) · null (pas su).
export function agDitParEbay(item) {
  const x = obj(item);
  if (!x || !(x.itemId || x.legacyItemId)) return null;
  if (obj(x.authenticityGuarantee)) return true;
  if (Array.isArray(x.qualifiedPrograms)) return x.qualifiedPrograms.includes('AUTHENTICITY_GUARANTEE');
  return false;
}
// L'état affiché d'une annonce : eBay d'abord, la règle ensuite. 'garantie' · 'a-confirmer' · 'non' · 'pas-su'.
export function etatAG(lu, proposition) {
  if (lu === true) return 'garantie';
  if (lu === false) return 'non';
  return proposition === 'proposee' ? 'a-confirmer' : proposition === 'non' ? 'non' : 'pas-su';
}

// ── LE PARCOURS D'UNE COMMANDE ─────────────────────────────────────────────
// Statuts de `authenticityVerification.status` (doc Fulfillment API, AuthenticityVerificationStatusEnum) :
// PENDING · PASSED · FAILED · PASSED_WITH_MINOR_DEFECT. `outcomeReason` (FAILED) : NOT_AUTHENTIC, NOT_AS_DESCRIBED,
// CUSTOMIZED, MISCATEGORIZED, NOT_AUTHENTIC_NO_RETURN. ⚠️ NON MESURÉ sur son compte (aucune commande eBay en base).
// Rend null (pas une vente avec authentification) ou { etapes: [{ k, etat }], resultat, raison } ; `etat` de chaque
// étape : 'fait' · 'encours' · 'attente' · 'pas-su' · 'echec'.
export const ETAPES_AG = Object.freeze(['vendue', 'envoyee', 'verifiee', 'acheteur']);
const STATUTS = new Set(['PENDING', 'PASSED', 'FAILED', 'PASSED_WITH_MINOR_DEFECT']);
export function parcoursAG(o) {
  if (!obj(o)) return null;
  const lignes = (Array.isArray(o.lineItems) ? o.lineItems : []).filter((l) => l && obj(l.program) && obj(l.program.authenticityVerification));
  if (!lignes.length) return null;
  const av = lignes[0].program.authenticityVerification;
  const st = String(av.status || '').toUpperCase();
  const statut = STATUTS.has(st) ? st : '';
  const lif = String(lignes[0].lineItemFulfillmentStatus || o.orderFulfillmentStatus || '').toUpperCase();
  const envoyee = lif === 'FULFILLED' ? 'fait' : (lif === 'NOT_STARTED' || lif === 'IN_PROGRESS') ? 'attente' : 'pas-su';
  let verifiee = 'pas-su';
  if (statut === 'PASSED' || statut === 'PASSED_WITH_MINOR_DEFECT') verifiee = 'fait';
  else if (statut === 'FAILED') verifiee = 'echec';
  else if (statut === 'PENDING') verifiee = envoyee === 'fait' ? 'encours' : 'attente';
  // Chez l'acheteur : l'API Fulfillment ne dit pas la livraison FINALE (après l'authentificateur) ⇒ « pas su »
  // après une vérification réussie, « attente » avant ; un échec ne part pas chez l'acheteur.
  const acheteur = verifiee === 'fait' ? 'pas-su' : verifiee === 'echec' ? 'echec' : 'attente';
  const raison = statut === 'FAILED' ? String(av.outcomeReason || '').toUpperCase().replace(/[^A-Z_]/g, '').slice(0, 40) : '';
  return { etapes: [{ k: 'vendue', etat: 'fait' }, { k: 'envoyee', etat: envoyee }, { k: 'verifiee', etat: verifiee }, { k: 'acheteur', etat: acheteur }], resultat: statut || null, raison, itemId: ID.test(String(lignes[0].legacyItemId || '')) ? String(lignes[0].legacyItemId) : '' };
}
