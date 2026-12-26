// ════════════════════════════════════════════════════════════════════════════
//  LES ERREURS D'eBAY, EN CLAIR, AVEC LE GESTE À FAIRE (23 déc. 2026, lot ebay-gestion, point 45)
// ════════════════════════════════════════════════════════════════════════════
// Julien (« lance tout », 23 déc.) : une erreur d'eBay se lit en clair, avec le geste à faire (CLAUDE.md §2.7 : une alerte
// qui ne dit pas quoi faire ne sert à rien). UNE table, la seule : l'agent « bases eBay » (annonce refusée, « Corriger »)
// la consomme, il n'en fait pas de seconde.
//   · `erreurEbayClaire(code)` : l'ErrorCode du Trading (« 21919303 »), l'errorId du REST (25007), ou l'objet erreur entier
//     ({ ErrorCode | errorId | code }). Rend { cle, geste, code } ou null (code inconnu : le message d'eBay reste, jamais une
//     phrase inventée).
//   · `erreursEbayClaires(liste)` : les erreurs d'une réponse (Errors[] du Trading, errors[] du REST) ; les connues, sans
//     doublon de clé, les bloquantes (Error) avant les avertissements (Warning).
//   · Le TEXTE : `tr('eec.' + cle)` et `tr('eec.' + cle + '.geste')` (src/i18n/langues/<l>/ebayErreurs.js, 5 langues).
//   · `geste` (fermé, `GESTES_EBAY`) : ce que l'écran propose — 'politiques' · 'photo' · 'categorie' · 'aspects' · 'prix' ·
//     'titre' · 'description' · 'reconnecter' · 'attendre' · 'limites' · 'quantite' · 'compte' · null.
// ⚠️ Les codes viennent de la DOCUMENTATION d'eBay (Trading « Errors by number », Inventory/Account/Fulfillment « Error
// codes ») : AUCUN n'a été mesuré sur son compte (aucun appel réel). Un code absent ne se devine pas.
// PUR : aucun import, importable par l'app et par api/.
// ════════════════════════════════════════════════════════════════════════════

export const GESTES_EBAY = Object.freeze(['politiques', 'photo', 'categorie', 'aspects', 'prix', 'titre', 'description', 'reconnecter', 'attendre', 'limites', 'quantite', 'compte']);

// code (texte) ⇒ [cle, geste]. Trading (nombres longs) et REST (5 chiffres de 1xxxx / 2xxxx) partagent la table : leurs
// plages ne se recouvrent pas sur les codes retenus.
const TABLE = Object.freeze({
  // ── Connexion et quotas (Trading + REST) ──
  '931': ['jeton', 'reconnecter'],            // Trading : jeton d'accès invalide
  '932': ['jeton', 'reconnecter'],            // Trading : jeton expiré définitivement
  '16110': ['jeton', 'reconnecter'],          // Trading : jeton révoqué
  '1001': ['jeton', 'reconnecter'],           // REST : jeton d'accès invalide
  '1100': ['droit', 'reconnecter'],           // REST : droit (scope) pas accordé
  '518': ['quota', 'attendre'],               // Trading : limite d'appels de l'application atteinte
  '10007': ['panne', 'attendre'],             // Trading : erreur interne d'eBay
  '25001': ['panne', 'attendre'],             // Inventory : erreur système
  // ── L'annonce elle-même ──
  '17': ['pasVendeur', null],                 // Trading : annonce supprimée ou d'un autre vendeur
  '291': ['terminee', null],                  // Trading : annonce terminée, plus modifiable
  '488': ['doublonUuid', null],               // Trading : UUID déjà utilisé (déjà publiée : point 44)
  '21919067': ['doublon', null],              // Trading : annonce en double d'une annonce en ligne
  '107': ['categorie', 'categorie'],          // Trading : catégorie invalide
  '25005': ['categorie', 'categorie'],        // Inventory : catégorie invalide
  '21919301': ['aspects', 'aspects'],         // Trading : caractéristique obligatoire manquante
  '21919303': ['aspects', 'aspects'],         // Trading : caractéristique obligatoire manquante (variante)
  '25017': ['champsManquants', 'aspects'],    // Inventory : champs obligatoires manquants
  '25016': ['aspects', 'aspects'],            // Inventory : caractéristique invalide
  '25021': ['etat', 'aspects'],               // Inventory : état de l'article invalide
  '25003': ['prix', 'prix'],                  // Inventory : prix invalide
  '25004': ['quantite', 'quantite'],          // Inventory : quantité invalide
  '25014': ['photo', 'photo'],                // Inventory : photos invalides
  '25015': ['photo', 'photo'],                // Inventory : adresse de photo invalide
  '25007': ['politiqueExpedition', 'politiques'],   // Inventory : politique d'expédition invalide
  '25008': ['politiquePaiement', 'politiques'],     // Inventory : politique de paiement invalide
  '25009': ['politiqueRetour', 'politiques'],       // Inventory : politique de retour invalide
  '25020': ['colis', 'politiques'],           // Inventory : poids ou dimensions du colis invalides
  '25018': ['compteIncomplet', 'compte'],     // Inventory : informations du compte vendeur incomplètes
  '25019': ['pasModifiable', null],           // Inventory : l'annonce ne peut pas être modifiée maintenant
  // ── Le compte ──
  '21919188': ['limite', 'limites'],          // Trading : limite de vente atteinte (nombre ou montant)
  // ── (24 déc., ebay-p0) Les codes de l'ancienne table de src/ebay/parametres.js (`CODES`), fondus ICI : une table, un texte ──
  '17470': ['jeton', 'reconnecter'],          // Trading : jeton expiré
  '21916984': ['jeton', 'reconnecter'],       // Trading : jeton invalide pour ce site
  '87': ['categorie', 'categorie'],           // Trading : catégorie pas une feuille
  '21919136': ['categorie', 'categorie'],     // Trading : catégorie non acceptée pour ce site
  '21919308': ['aspects', 'aspects'],         // Trading : valeur de caractéristique refusée
  '21916884': ['etat', 'aspects'],            // Trading : état non valide pour la catégorie
  '21917091': ['etat', 'aspects'],            // Trading : état exigé
  '21919189': ['etat', 'aspects'],            // Trading : état non accepté
  '21919144': ['photo', 'photo'],             // Trading : photo exigée
  '21916589': ['photo', 'photo'],             // Trading : photo trop petite ou illisible
  '21919165': ['limite', 'limites'],          // Trading : limite de vente (nombre d'articles)
  '21916829': ['limite', 'limites'],          // Trading : limite de vente (montant)
  '21920214': ['politique', 'politiques'],    // Trading : règles de vente (business policies) exigées
  '21919151': ['politique', 'politiques'],    // Trading : règle de vente du compte invalide
});

const codeDe = (x) => {
  if (x == null) return '';
  if (typeof x === 'number' || typeof x === 'string') return String(x).trim();
  if (typeof x === 'object') return String(x.ErrorCode ?? x.errorId ?? x.code ?? '').trim();
  return '';
};
const severiteDe = (x) => (x && typeof x === 'object' && /warning/i.test(String(x.SeverityCode ?? x.severity ?? x.category ?? ''))) ? 'Warning' : 'Error';

export function erreurEbayClaire(x) {
  const code = codeDe(x);
  if (!/^\d{1,9}$/.test(code)) return null;
  const e = TABLE[code];
  return e ? Object.freeze({ cle: e[0], geste: e[1], code }) : null;
}

export function erreursEbayClaires(liste) {
  const l = Array.isArray(liste) ? liste : liste == null ? [] : [liste];
  const vues = new Set(), out = [];
  const tries = l.map((x, i) => ({ x, i, s: severiteDe(x) })).sort((a, b) => (a.s === b.s ? a.i - b.i : a.s === 'Error' ? -1 : 1));
  for (const { x, s } of tries) {
    const c = erreurEbayClaire(x);
    if (!c || vues.has(c.cle)) continue;
    vues.add(c.cle); out.push(Object.freeze({ ...c, severite: s }));
  }
  return out;
}

// Les clés de texte (une phrase + un geste chacune) : l'audit vérifie que chaque clé a ses deux textes en 5 langues.
export const CLES_ERREURS_EBAY = Object.freeze([...new Set(Object.values(TABLE).map((e) => e[0]))]);
