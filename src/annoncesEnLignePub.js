// ── src/annoncesEnLignePub.js — « EN LIGNE » PAR SITE, PUBLIÉ PAR ANNONCES (19 déc., lot onglets-sites) ─────────────────────────
// Julien (19 déc.) : « dans l'onglet Vinted je ne vois que 2 annonces en ligne, c'est bizarre ». Mesuré en lecture seule sur sa base :
// le gros compte (59 annonces ouvertes) n'avait pas été relu depuis 27 h — ses annonces étaient « à confirmer » (<enligne-regle>,
// 24 h) — et seuls deux petits comptes relus le jour même comptaient (1 + 1). L'onglet écrivait ce « 2 » en grand, SEUL, avec SA
// propre addition (`liveStats.online` de la coque : les annonces, pas les articles ; sans les masquées ni les en pause), sans dire
// les 59 qui attendaient une relecture.
// UNE RÈGLE, UN PROPRIÉTAIRE (§5) : l'écran Annonces (src/ecrans/AnnoncesEgalite.jsx) PUBLIE ici, pour chaque site LU, le nombre de
// son segment « En ligne » (`compterArticles(…)[site].enligne`, le nombre que sa rangée montre) et le nombre d'articles « à confirmer »
// (une annonce de ce site présente dans une lecture de plus de 24 h, aucune en ligne sur ce site). L'onglet d'un site LIT, il ne
// compte plus rien. Un site pas lu n'est pas publié (« pas su », jamais 0) ; la publication vaut 12 h, pour SON compte VRM seulement.
// Module PUR pour `aConfirmerParSite` et `lirePubEnLigne` (scripts/audit-onglets-sites.cjs les exécute et les mute).
export const CLE_PUB_ENLIGNE = 'vrm_annonces_enligne';
export const EVT_PUB_ENLIGNE = 'vrm:annonces-enligne';
export const PUB_ENLIGNE_MAX_MS = 12 * 3600e3;
export const SITES_PUB = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
// (29 déc., revue vinted-annonces) LA règle d'« à confirmer » est `nAConfirmer` (src/articles/modele.js) : en ligne nulle part au sens
// du segment « En ligne » (`ETATS_FILTRE.enligne`), ni en vérification (son filtre à elle depuis le 1er janv. 2027). Ce module, copié seul par ses
// audits, n'importe pas modele.js : il en garde LA MÊME liste, et la publication prend d'abord le nombre déjà compté par le
// propriétaire (`compte[site].aconfirmer`). Avant : masquée et pause excluaient ici, « en vérification » non — deux règles.
const EN_VENTE = new Set(['enligne', 'verification']);   // = ETATS_FILTRE.enligne + verification (`nAConfirmer`, src/articles/modele.js), audit-revue-vinted-annonces

// Les articles « à confirmer » d'un site : une annonce de ce site « aconfirmer », et aucune annonce de ce site en vente.
export function aConfirmerParSite(articles, site) {
  let n = 0;
  for (const a of Array.isArray(articles) ? articles : []) {
    const ann = (a && Array.isArray(a.annonces) ? a.annonces : []).filter((x) => x && x.site === site);
    if (ann.some((x) => x.etat === 'aconfirmer') && !ann.some((x) => EN_VENTE.has(x.etat))) n++;
  }
  return n;
}

// Ce que l'écran publie : { owner, at, parSite: { site: { enligne, aconfirmer } } } — les sites de `manque` (pas lus) absents.
export function pubEnLigne({ compte, articles, manque = [], owner = '', maintenant = Date.now() }) {
  const parSite = {};
  for (const site of SITES_PUB) {
    if (manque.includes(site)) continue;
    const n = compte && compte[site] ? compte[site].enligne : NaN;
    if (!Number.isFinite(n)) continue;
    const ac = compte[site].aconfirmer;   // le nombre du propriétaire (`nAConfirmer`), sinon la même règle ici
    parSite[site] = { enligne: Math.max(0, Math.floor(n)), aconfirmer: Number.isFinite(ac) ? Math.max(0, Math.floor(ac)) : aConfirmerParSite(articles, site) };
  }
  return { owner: String(owner || ''), at: maintenant, parSite };
}

// Lire la publication pour UN site : undefined (rien publié) · null (vieille, d'un autre compte, site pas lu) · { enligne, aconfirmer }.
export function lirePubEnLigne(pub, site, { owner = '', maintenant = Date.now() } = {}) {
  if (pub == null) return undefined;
  if (typeof pub !== 'object' || !pub.parSite || typeof pub.parSite !== 'object') return null;
  if (owner && String(pub.owner || '') !== String(owner)) return null;
  if (!(maintenant - (Number(pub.at) || 0) < PUB_ENLIGNE_MAX_MS)) return null;
  const x = pub.parSite[site];
  if (!x || !Number.isFinite(x.enligne)) return null;
  return { enligne: Math.max(0, Math.floor(x.enligne)), aconfirmer: Number.isFinite(x.aconfirmer) ? Math.max(0, Math.floor(x.aconfirmer)) : null };
}

// L'écriture (navigateur seulement) : localStorage, seulement quand le contenu change ; dite par `EVT_PUB_ENLIGNE`.
export function publierEnLigne(p) {
  try {
    const avant = JSON.parse(localStorage.getItem(CLE_PUB_ENLIGNE) || 'null');
    const meme = avant && avant.owner === p.owner && JSON.stringify(avant.parSite) === JSON.stringify(p.parSite) && p.at - (Number(avant.at) || 0) < 600e3;
    if (meme) return false;
    localStorage.setItem(CLE_PUB_ENLIGNE, JSON.stringify(p));
  } catch (_) { return false; }
  try { window.dispatchEvent(new CustomEvent(EVT_PUB_ENLIGNE, { detail: p })); } catch (_) {}
  return true;
}
export function lirePubEnLigneBrute() { try { return JSON.parse(localStorage.getItem(CLE_PUB_ENLIGNE) || 'null'); } catch (_) { return null; } }
