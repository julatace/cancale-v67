// ═══════════════════════════════════════════════════════════════════════════
//  LES PLATEFORMES OUVERTES — UNE règle, UN propriétaire (CLAUDE.md §5 « Une seule règle par notion »)
// ═══════════════════════════════════════════════════════════════════════════
// (22 déc. 2026, décision de Julien) VRM SE LANCE AVEC VINTED SEUL. Leboncoin, Vestiaire Collective et eBay ne sont
// pas encore au niveau : pour les clients, ils sont cachés (ou dits « Bientôt ») tant qu'ils ne valent pas Vinted.
// Julien, PROPRIÉTAIRE de l'installation, garde les quatre : il s'en sert tous les jours.
//
// · `plateformesOuvertes(user)` : la liste des plateformes que CE compte voit et utilise.
//     user.proprietaire === true  ⇒ les quatre ;
//     sinon (false, ou « pas su » : undefined / null / compte absent) ⇒ celles de PLATEFORMES_POUR_TOUS (Vinted).
//   « Pas su » n'ouvre JAMAIS une plateforme à un client.
// · L'INTERRUPTEUR : ouvrir une plateforme à tout le monde = l'ajouter à PLATEFORMES_POUR_TOUS (une constante, pas une
//   migration). Puis `node scripts/audit-vinted-seul.cjs --recopie` (la copie de l'extension) et les pages publiques
//   (`node scripts/seo-pages-publiques.mjs`).
// · Rien n'est effacé : une donnée Leboncoin / Vestiaire / eBay d'un client reste en base, intacte, simplement pas
//   montrée ni captée.
//
// Le bloc ci-dessous est RECOPIÉ TEL QUEL dans l'extension (vinted-sync-extension/background.js) par
// `node scripts/audit-vinted-seul.cjs --recopie` : ne le modifier qu'ICI. L'app l'importe directement.
// <plateformes-ouvertes-regle>
const PLATEFORMES_TOUTES_PO = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);
// Le nom d'une plateforme, quelle que soit l'écriture (« lbc », « vc », Kops et V-Tools lisent des comptes Vinted).
function plateformePO(site) {
  const s = String(site == null ? '' : site).trim().toLowerCase();
  if (['vinted', 'kops', 'vtools', 'v-tools', 'outil'].includes(s)) return 'vinted';
  if (s === 'leboncoin' || s === 'lbc') return 'leboncoin';
  if (s === 'vestiaire' || s === 'vc' || s === 'vestiairecollective') return 'vestiaire';
  if (s === 'ebay') return 'ebay';
  return null;
}
function plateformesOuvertes(user) {
  if (user && typeof user === 'object' && user.proprietaire === true) return PLATEFORMES_TOUTES_PO.slice();
  return PLATEFORMES_TOUTES_PO.filter((p) => PLATEFORMES_POUR_TOUS.includes(p));
}
function plateformeOuverte(user, site) {
  const p = plateformePO(site);
  return !!p && plateformesOuvertes(user).includes(p);
}
// Les plateformes FERMÉES pour ce compte (« Bientôt »), dans l'ordre de l'écran.
function plateformesBientot(user) {
  const o = plateformesOuvertes(user);
  return PLATEFORMES_TOUTES_PO.filter((p) => !o.includes(p));
}
// </plateformes-ouvertes-regle>

export { PLATEFORMES_TOUTES_PO, PLATEFORMES_POUR_TOUS, plateformePO, plateformesOuvertes, plateformeOuverte, plateformesBientot };

// (24 déc., lot ebay-lancement) LES TEXTES « eBay bientôt » suivent CETTE liste, et elle seule : eBay dans
// PLATEFORMES_POUR_TOUS ⇒ chaque clé qui porte une forme `<clé>@ebayOuvert` la rend (src/i18n/index.js `t`, et le `t` des
// pages publiques, src/seo/pagesPubliques.js). Leboncoin et Vestiaire gardent leur « bientôt » (les formes ouvertes le disent).
// Aucune autre constante : l'interrupteur reste l'ajout de 'ebay' ci-dessus. Garde : scripts/audit-ebay-ouverture-textes.cjs.
export const VARIANTE_EBAY_OUVERT = '@ebayOuvert';
export const ebayOuvertATous = () => PLATEFORMES_POUR_TOUS.includes('ebay');

// ── SERVEUR SEUL : QUI EST LE PROPRIÉTAIRE DE L'INSTALLATION ? ─────────────────────────────────────────────────────
// Deux preuves, chacune suffit (aucune ne vient du navigateur) :
//   1. `vrm_acces` lu AU NOM du vendeur (son jeton) : la base compare `auth.uid()` à `vrm_reglages.proprietaire`
//      (migration 006, puis 063) — `acces.proprietaire === true` ;
//   2. `VRM_OWNER_UID` (variable de Vercel) égal à l'identifiant de la session, PROUVÉE par Supabase Auth
//      (`utilisateurDe`). Elle sert quand la base ne répond pas : Julien n'est jamais enfermé hors de ce qu'il utilise.
// Rend true · false · undefined (pas su : base muette ET la variable ne le désigne pas). `undefined` ⇒ Vinted seul.
export function estProprietaireInstallation({ uid = '', acces = undefined, env = (typeof process !== 'undefined' && process.env ? process.env.VRM_OWNER_UID : '') } = {}) {
  const u = String(uid || '').trim().toLowerCase();
  const e = String(env || '').trim().toLowerCase();
  if (u && e && u === e) return true;
  if (acces && typeof acces === 'object' && acces.proprietaire === true) return true;
  if (acces && typeof acces === 'object' && typeof acces.proprietaire === 'boolean') return false;
  return undefined;
}

// Les phrases (le texte de l'écran passe par tr() dans l'app ; celle-ci est le repli du serveur).
// (24 déc., ebay-lancement) DÉRIVÉE de PLATEFORMES_POUR_TOUS (aucune 2e liste) : eBay ouvert ⇒ « Leboncoin et Vestiaire
// Collective arrivent bientôt dans VRM : pour l’instant, VRM sert Vinted et eBay. »
const NOMS_PO = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
const enListe = (l) => (l.length <= 1 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1]);
export function phraseBientot() {
  const fermees = PLATEFORMES_TOUTES_PO.filter((p) => !PLATEFORMES_POUR_TOUS.includes(p)).map((p) => NOMS_PO[p]);
  const ouvertes = PLATEFORMES_TOUTES_PO.filter((p) => PLATEFORMES_POUR_TOUS.includes(p)).map((p) => NOMS_PO[p]);
  if (!fermees.length) return 'Cette plateforme n’est pas ouverte à ton compte. Rien n’est parti.';
  return `${enListe(fermees)} ${fermees.length > 1 ? 'arrivent' : 'arrive'} bientôt dans VRM : pour l’instant, VRM sert ${enListe(ouvertes)}. Rien n’est parti.`;
}
export const PHRASE_BIENTOT = phraseBientot();
