// ── src/extSolide.js — L'EXTENSION QUI TIENT DEBOUT (23 déc. 2026, ext. 5.774) ──────────────────────────────────────────────
// Julien (23 déc., « Lance les 8 idées » ; « tu dois être sûr que tout fonctionne, elle doit s'adapter si elle rencontre des
// problèmes », « envisage tous les cas de figure ») — trois idées de l'extension, UNE règle pure chacune, recopiée dans
// background.js par scripts/recopier-gardes-extension.cjs (jamais réécrite à la main) et relue par l'app (src/robot/) :
//
//  1. LA PORTE DE FORME (`formeCoupe`) : la vigie (`VIGIE_POINTS` de l'extension) compare chaque réponse de Vinted à la FORME
//     attendue (noms et genres des champs LUS, jamais une valeur). Un champ lu disparu ou d'un autre genre, sur un point dont
//     dépend une fonction, ARRÊTE cette fonction dans CETTE version : aucune action ne part (les écritures en base, elles, sont
//     déjà refusées par `formeBloque`, 5.357). Un champ EN PLUS ne déclenche rien ; un 404, une page HTML, un refus : rien
//     non plus (ce n'est pas une forme). La forme revue entière (`rev`) ou une nouvelle version ⇒ la fonction repart.
//  2. L'INTERRUPTEUR À DISTANCE, côté extension (`coupeesLues`) : la LISTE des fonctions coupées par VRM, signée, lue à côté
//     de la configuration distante ; pas lue, mal signée, périmée ⇒ rien ne change (jamais « coupé » sur un « pas su »).
//  7. « QUE S'EST-IL PASSÉ ? » (`crDeFait`, `crListe`) : chaque action ratée du journal (fait `action`, issue ≠ faite) devient
//     un compte rendu court : ce qui a échoué, si quelque chose est parti (« non » PROUVÉ, « oui » prouvé, sinon « pas su »),
//     et LE geste à faire (un code, traduit par chacun : tr('rj.cr.g.*') dans l'app, ses dictionnaires dans l'extension).
//  8. LE BILAN DE SANTÉ (`santeVerdict`, `santeADire`) : une fois par jour, des constats (lus par le fond) ⇒ UN code, le plus
//     important, ou rien. Tout va bien ⇒ rien n'est dit ; la même ligne n'est pas redite tant que rien n'a changé (§2.10).
// Rien ici ne lit ni n'écrit ; aucune valeur personnelle n'entre ni ne sort (des codes, des nombres, des heures).
// <ext-solide-regle>
// Les fonctions que l'extension peut arrêter (forme) ou que VRM peut couper (à distance). `tout` : toutes les actions.
export const SOLIDE_FONCTIONS = ['republier', 'publier', 'favoris', 'offres', 'modifier', 'baisse', 'masquer', 'messages', 'evaluation', 'bordereau'];
// La sorte d'un geste (celle que portent `gardeStricte` / `garde` : `opts.sorte`, sinon `opts.secu.sorte`) ⇒ sa fonction.
const SORTE_FONCTION = {
  republier: 'republier', republication: 'republier', publication: 'publier', publier: 'publier', favori: 'favoris', lot: 'favoris',
  offre: 'offres', nego: 'offres', modif_annonce: 'modifier', prix: 'modifier', baisse_prix: 'baisse', baisse: 'baisse', masquer: 'masquer',
  message: 'messages', reponse: 'messages', relance: 'messages', evaluation: 'evaluation', bordereau: 'bordereau',
};
export function fonctionDeSorte(sorte, secuSorte) {
  const a = SORTE_FONCTION[String(sorte || '')];
  if (a) return a;
  return SORTE_FONCTION[String(secuSorte || '')] || '';
}
// Ce que chaque fonction LIT chez Vinted (les familles de la vigie : `f` de chaque point).
export const FORME_DEPENDANCES = {
  republier: ['dressing', 'edition', 'creation'],
  publier: ['creation'],
  favoris: ['favoris', 'conversations'],
  offres: ['conversations', 'transactions'],
  modifier: ['dressing', 'edition'],
  baisse: ['dressing', 'edition'],
  masquer: ['dressing', 'edition'],
  messages: ['conversations'],
  evaluation: ['transactions'],
  bordereau: ['transactions'],
};
// Seul un CHAMP compte : disparu, ou d'un autre genre. (Un statut, une page qui n'est pas du JSON : pas une forme.)
const RE_CH_FORME = /^(?:cle-disparue|type-change):/;
// `evenements` : les événements de la vigie [{ f, ch, n, seuil, rev, ver, dern }] ; rend le premier qui arrête `fonction`
//   dans la version `version`, ou null. Un événement d'une AUTRE version ne compte pas (la nouvelle sait peut-être lire).
export function formeCoupe(evenements, fonction, version, maintenant, oubliMs = 14 * 864e5) {
  const deps = FORME_DEPENDANCES[fonction];
  if (!deps || !Array.isArray(evenements)) return null;
  const t = Number(maintenant) || 0;
  for (const x of evenements) {
    if (!x || typeof x !== 'object' || !deps.includes(x.f)) continue;
    if (!RE_CH_FORME.test(String(x.ch || ''))) continue;
    if (x.rev) continue;
    if (!(Number(x.n) >= Math.max(1, Number(x.seuil) || 1))) continue;
    if (String(x.ver || '') !== String(version || '')) continue;
    if (t && t - Number(x.dern || 0) > oubliMs) continue;
    return { f: String(x.f), ch: String(x.ch), p: String(x.p || '') };
  }
  return null;
}
// La liste des fonctions coupées par VRM (la charge SIGNÉE, déjà vérifiée par l'appelant) :
//   { format: 1, nom: 'vrm-ext-coupees', emise: ms, jusqua: ms, f: ['republier', …] }
// Rend { f: [...], jusqua } (codes connus seulement, `tout` compris) ou null (illisible, périmée, trop longue : RIEN de coupé).
export const COUPEES_MAX_MS = 72 * 3600000;
export function coupeesLues(o, maintenant) {
  const t = Number(maintenant) || 0;
  if (!o || typeof o !== 'object' || Array.isArray(o) || o.format !== 1 || o.nom !== 'vrm-ext-coupees') return null;
  const e = Number(o.emise), j = Number(o.jusqua);
  if (!Number.isFinite(e) || !Number.isFinite(j) || e <= 0 || j <= e || j - e > COUPEES_MAX_MS) return null;
  if (t && (j <= t || e > t + 10 * 60000)) return null;
  if (!Array.isArray(o.f) || o.f.length > 20) return null;
  const f = [...new Set(o.f.filter((x) => x === 'tout' || SOLIDE_FONCTIONS.includes(x)))];
  return { f, jusqua: j };
}
export function coupeePour(coupees, fonction) {
  if (!coupees || !Array.isArray(coupees.f) || !fonction) return false;
  return coupees.f.includes('tout') || coupees.f.includes(fonction);
}
// ── 7. « QUE S'EST-IL PASSÉ ? » ─────────────────────────────────────────────────────────────────────────────────────────
// Les raisons posées par une PORTE (avant toute requête) : rien n'a pu partir — c'est prouvé par le chemin du code.
const CR_PORTES = ['plafond', 'plafond-jour', 'plafond-bordereaux', 'prudence', 'tour', 'file-pause', 'retiree', 'verification', 'tout-arrete',
  'pause', 'stockage', 'hors-file', 'occupee', 'secu-robot', 'compte', 'onglet', 'restreint', 'forme', 'coupee'];
// Le geste, par raison (codes traduits : `rj.cr.g.<code>`).
const CR_GESTES = {
  plafond: 'attendre', 'plafond-jour': 'demain', 'plafond-bordereaux': 'attendre', tour: 'attendre', prudence: 'seul', pause: 'seul',
  'file-pause': 'reprendre', 'tout-arrete': 'reprendre', verification: 'verifier', 'secu-robot': 'verifier', compte: 'compte',
  onglet: 'onglet', restreint: 'restreint', stockage: 'chrome', retiree: 'rien', occupee: 'seul', 'hors-file': 'seul',
  forme: 'maj', coupee: 'vrm', 'refus-vinted': 'site',
};
export const CR_MAX = 10;
// Un fait du journal (déjà propre : rjFait) ⇒ son compte rendu, ou null (ce n'est pas un échec d'action).
//   parti : 'non' (prouvé : une porte l'a arrêté, ou l'action dit `rp: 'non'`) · 'oui' (prouvé : `rp: 'oui'`) · 'passu'.
export function crDeFait(e) {
  if (!e || typeof e !== 'object' || e.k !== 'action' || !e.v || typeof e.v !== 'object') return null;
  const v = e.v;
  if (!v.i || v.i === 'faite') return null;
  const r = typeof v.r === 'string' ? v.r : '';
  let parti = 'passu';
  if (v.rp === 'oui') parti = 'oui';
  else if (v.rp === 'non' || v.i === 'pas-partie' || v.i === 'retiree' || CR_PORTES.includes(r)) parti = 'non';
  let geste = CR_GESTES[r] || '';
  if (!geste) geste = v.i === 'incertaine' || v.i === 'erreur' || parti === 'passu' ? 'site' : 'reessayer';
  if (parti === 'passu' && geste !== 'site' && !CR_PORTES.includes(r)) geste = 'site';   // pas su ⇒ d'abord regarder sur le site
  return { id: String(e.id || ''), at: Number(e.at) || 0, p: e.p || '', c: e.c || '', s: v.s || 'autre', n: v.n || '', i: v.i, r, parti, geste };
}
// Le journal (propre, le plus récent d'abord) ⇒ les comptes rendus des échecs, les plus récents d'abord, CR_MAX au plus.
export function crListe(journal, site, compte) {
  const l = Array.isArray(journal) ? journal : [];
  const out = [];
  for (const e of l) {
    const cr = crDeFait(e);
    if (!cr) continue;
    if (site && cr.p && cr.p !== site) continue;
    if (site && compte && cr.c && String(cr.c) !== String(compte)) continue;
    out.push(cr);
    if (out.length >= CR_MAX) break;
  }
  return out;
}
// Les phrases d'un compte rendu : { quoi: { cle, v }, parti: { cle }, geste: { cle } } — l'appelant les traduit (rjTexte).
export function crPhrases(cr) {
  if (!cr) return null;
  return {
    quoi: { cle: 'cr.quoi' + (cr.n ? '_n' : ''), v: Object.assign({ s: cr.s }, cr.n ? { n: cr.n } : {}, cr.r ? { r: cr.r } : {}) },
    parti: { cle: 'cr.parti_' + cr.parti, v: {} },
    geste: { cle: 'cr.g.' + cr.geste, v: {} },
  };
}
// ── 8. LE BILAN DE SANTÉ ────────────────────────────────────────────────────────────────────────────────────────────────
// Les constats `c` (chacun : true = problème PROUVÉ, false = vu bon, null/undefined = pas su ⇒ ne dit rien) :
//   vrm (pas relié à VRM, prouvé) · stockage (écriture refusée) · version (une version plus récente est servie, ou une
//   capacité dépassée) · vinted (la session de l'onglet refusée par Vinted : 401 sur une LECTURE) · file (une action « en
//   cours » depuis plus de 30 min) · alarmes (les réveils manquent encore après les avoir reposés) · place (disque presque plein).
// Rend le code du plus important, ou '' (tout va bien, ou rien de prouvé).
export const SANTE_CODES = ['vrm', 'stockage', 'version', 'vinted', 'file', 'alarmes', 'place'];
export const SANTE_JOUR_MS = 24 * 3600000;
export function santeVerdict(c) {
  const x = c && typeof c === 'object' ? c : {};
  for (const k of SANTE_CODES) if (x[k] === true) return k;
  return '';
}
// Faut-il le dire ? `memo` = { dit: code déjà dit ('' : rien) } ; rend { dire: code | '', taire: bool (retour au calme),
//   memo } — la même ligne n'est jamais redite tant qu'elle n'a pas changé ; le retour au calme est noté sans parler.
export function santeADire(memo, code, maintenant) {
  const m = memo && typeof memo === 'object' ? memo : {};
  const dit = SANTE_CODES.includes(m.dit) ? m.dit : '';
  const t = Number(maintenant) || 0;
  const k = SANTE_CODES.includes(code) ? code : '';
  if (k && k !== dit) return { dire: k, taire: false, memo: { at: t, dit: k } };
  if (!k && dit) return { dire: '', taire: true, memo: { at: t, dit: '' } };
  return { dire: '', taire: false, memo: { at: t, dit } };
}
export function santeDue(memo, maintenant) {
  const t = Number(maintenant) || 0;
  const at = memo && typeof memo === 'object' ? Number(memo.at) || 0 : 0;
  return !at || at > t + 60000 || t - at >= SANTE_JOUR_MS;
}
// </ext-solide-regle>
