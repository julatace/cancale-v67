// ════════════════════════════════════════════════════════════════════════════
// LA CONNEXION eBAY, BELLE — LES RÈGLES (9 déc., lot ebay-connexion-belle). Julien : « faisait vraiment très très
// brouillon », « un bel onglet de connexion », « plusieurs comptes bien clair », « particulier ou professionnel clair »,
// « un vrai accompagnement ». Le dessin : src/ebay/ConnexionEbayBelle.jsx ; ici, rien que des fonctions pures (audit :
// scripts/audit-ebay-connexion.cjs les EXÉCUTE).
//
// Ce qui est LU, jamais deviné (§5) :
//   · particulier / professionnel = `type` rangé par le serveur depuis GetUser (`SellerInfo.SellerBusinessType` :
//     Commercial ⇒ 'pro', Private ⇒ 'particulier') ; tout le reste (absent, '', « Undefined ») ⇒ null ⇒ « — » ;
//   · le site (eBay.fr, .de…) = `marche.nom` SEULEMENT si `siteLu` (le serveur l'a lu chez eBay, `User.Site`) ;
//     sinon null ⇒ « — » (le serveur suppose eBay.fr pour publier : ce n'est pas une lecture) ;
//   · le compte par défaut = le réglage synchronisé `vrm_ebay_compte_pub` (le même que la publication), s'il désigne un
//     compte RELIÉ ; sinon le premier relié (la règle d'avant, Ebay.jsx `compteDefautPub`).
// Les jetons : jamais ici. Le registre `ebay_comptes` (pseudo, clé, type, site) est rendu par la route `status`, une
// ligne par compte ; les jetons restent dans `ebay_tokens{_cle}`, que l'app ne lit jamais (api/_lib/ebay.js).
// ════════════════════════════════════════════════════════════════════════════

export const CLE_COMPTE_DEFAUT = 'vrm_ebay_compte_pub';
export const CLE_DEPART = 'vrm_ebay_depart';

// La réf d'un compte, comme partout dans l'app : 'principal' ou sa clé.
export const refCompte = (c) => (c && c.principal ? 'principal' : String((c && c.cle) || ''));

// Particulier / professionnel LU : 'pro' · 'particulier' · null (pas lu).
export function typeLu(c) {
  const t = c && c.type;
  return t === 'pro' || t === 'particulier' ? t : null;
}
export const cleType = (c) => (typeLu(c) === 'pro' ? 'ecx.type.pro' : typeLu(c) === 'particulier' ? 'ecx.type.particulier' : null);

// Le site LU (« eBay.fr », « eBay.de »…) ou null.
export function marcheLu(c) {
  if (!c || c.siteLu !== true) return null;
  const m = c.marche;
  return m && typeof m.nom === 'string' && m.nom ? m.nom : null;
}

// Les initiales d'un pseudo (deux au plus : « vendeur_pro » ⇒ « VP », « julien » ⇒ « J ») ; sans pseudo ⇒ « e ».
export function initiales(pseudo) {
  const mots = String(pseudo || '').split(/[^0-9A-Za-zÀ-ÿ]+/).filter(Boolean);
  if (!mots.length) return 'e';
  const a = mots[0].charAt(0), b = mots.length > 1 ? mots[1].charAt(0) : '';
  return (a + b).toLocaleUpperCase();
}

// Le compte par défaut : le réglage s'il désigne un compte RELIÉ, sinon le premier relié, sinon null.
export function compteDefaut(comptes, memo) {
  const relies = (Array.isArray(comptes) ? comptes : []).filter((c) => c && c.relie === true);
  if (!relies.length) return null;
  const m = typeof memo === 'string' ? memo : '';
  return relies.some((c) => refCompte(c) === m) ? m : refCompte(relies[0]);
}

// Le compte que le retour d'eBay désigne (par son pseudo, rendu dans l'adresse) — jamais « le dernier » au hasard :
// sans pseudo, ou pseudo pas trouvé ⇒ null (l'écran dit « — » pour le site et le statut).
export function compteDuRetour(comptes, pseudo) {
  const p = String(pseudo || '').trim().toLowerCase();
  if (!p) return null;
  const l = (Array.isArray(comptes) ? comptes : []).filter((c) => c && String(c.pseudo || '').trim().toLowerCase() === p);
  return l.length === 1 ? l[0] : null;
}

// ── L'ACCOMPAGNEMENT (5 étapes au plus) ─────────────────────────────────────
// État synchronisé `vrm_ebay_depart` : { etapes: { annonces: 'fait'|'passe', … }, fini, ouvertLe }.
// Il s'ouvre SEUL une fois (au retour d'une connexion réussie, s'il n'a jamais été ouvert) ; ensuite seulement sur SON
// toucher (« Reprendre » dans Comptes eBay). Aucune carte qui revient : une fois fini, plus rien.
export const ETAPES = Object.freeze(['annonces', 'numeros', 'politiques', 'automatismes', 'fini']);
// (24 déc., ebay-finitions2, point 31) Vinted relié ⇒ une étape de plus, « Importer mes annonces Vinted », juste après la lecture
// des annonces eBay : pour l'offre complète, c'est le geste qui compte le plus. Pas relié ⇒ les étapes d'avant, inchangées.
export const ETAPES_AVEC_VINTED = Object.freeze(['annonces', 'vinted', 'numeros', 'politiques', 'automatismes', 'fini']);
export const etapesDe = (vintedRelie) => (vintedRelie === true ? ETAPES_AVEC_VINTED : ETAPES);
const ETATS = new Set(['fait', 'passe']);

export function departDepuis(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const e = o.etapes && typeof o.etapes === 'object' ? o.etapes : {};
  const etapes = {};
  for (const k of ETAPES_AVEC_VINTED) if (k !== 'fini' && ETATS.has(e[k])) etapes[k] = e[k];
  return { etapes, fini: o.fini === true, ouvertLe: Number.isFinite(Number(o.ouvertLe)) && Number(o.ouvertLe) > 0 ? Number(o.ouvertLe) : null };
}
export function avecEtape(d, k, etat) {
  const x = departDepuis(d);
  if (k === 'fini') return { ...x, fini: true };
  if (!ETAPES_AVEC_VINTED.includes(k) || !ETATS.has(etat)) return x;
  return { ...x, etapes: { ...x.etapes, [k]: etat } };
}
export const ouvert = (d, quand) => ({ ...departDepuis(d), ouvertLe: departDepuis(d).ouvertLe || quand });
// La première étape ni faite ni passée ; toutes ⇒ 'fini'.
export function etapeSuivante(d, etapes = ETAPES) {
  const x = departDepuis(d);
  return etapes.find((k) => k !== 'fini' && !x.etapes[k]) || 'fini';
}
// Combien d'étapes déjà réglées (faites ou passées), sur 4.
export const etapesReglees = (d) => ETAPES.filter((k) => k !== 'fini' && departDepuis(d).etapes[k]).length;
// S'ouvre seul ? Seulement au retour d'une connexion RÉUSSIE, et s'il n'a JAMAIS été ouvert (ni fini).
export function ouvrirSeul(d, codeRetour) {
  const x = departDepuis(d);
  return codeRetour === 'connecte' && !x.fini && x.ouvertLe == null;
}
// La rangée « Reprendre » : visible tant que ce n'est pas fini (et seulement dans Comptes eBay).
export const reprendreVisible = (d) => !departDepuis(d).fini;

// ── Ce que chaque étape montre (LU, jamais inventé) ──────────────────────────
// Les annonces lues : null = pas lues (« — »), sinon leur nombre.
export const nbAnnonces = (listings) => (Array.isArray(listings) ? listings.length : null);
// Les annonces reliées à un N° par leur SKU « VRM-{n°} » (l'identité, §5) : { relies, total } ou null.
export const SKU_VRM = /^VRM-[A-Z]?\d+$/i;
export function annoncesReliees(listings) {
  if (!Array.isArray(listings)) return null;
  const relies = listings.filter((x) => x && SKU_VRM.test(String(x.sku || '').trim())).length;
  return { relies, total: listings.length };
}
// Les politiques lues chez eBay (route `parametres`, `avecCompte`) : { paiement, retour, expedition, activees } ou null.
export function politiquesLues(compte) {
  if (!compte || typeof compte !== 'object') return null;
  const noms = (l) => (Array.isArray(l) ? l.map((p) => String((p && p.nom) || '').trim()).filter(Boolean) : null);
  return { activees: compte.politiquesActivees === true ? true : compte.politiquesActivees === false ? false : null, paiement: noms(compte.paiement), retour: noms(compte.retour), expedition: noms(compte.expedition) };
}
// Le résumé d'une liste de politiques : « Paiement immédiat », « Retours 30 jours +1 », ou null (« — »).
export function resumePolitiques(noms) {
  if (!Array.isArray(noms)) return null;
  if (!noms.length) return '';
  return noms[0] + (noms.length > 1 ? ' +' + (noms.length - 1) : '');
}
