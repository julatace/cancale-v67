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
  const f = [...new Set(o.f.filter((x) => x === 'tout' || COUPABLES.includes(x)))];
  return { f, jusqua: j };
}
// 23 déc. soir (coordinateur, route serveur `claude/ext-pilotage-23dec`) : les gestes d'un SITE entier se coupent aussi —
//   `lbc` (Leboncoin), `vestiaire` (Vestiaire Collective), lus par la porte de sécurité de leurs gestes (`secuGeste`).
//   « tout » est l'ARRÊT D'URGENCE (coordinateur, 23 déc. soir) : il coupe TOUTES les écritures, Vinted, Leboncoin et
//   Vestiaire — sinon Julien croirait tout arrêté sans que ce le soit. Les lectures (captures) ne passent par aucune porte
//   de geste : elles continuent.
export const SITES_COUPABLES = ['lbc', 'vestiaire'];
export const COUPABLES = [...SOLIDE_FONCTIONS, ...SITES_COUPABLES];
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
  // 31 déc. (<raison-vraie-regle>) : la session de la page ⇒ la recharger ; le frein, un 403 ⇒ ça reprend seul ; plus en ligne ⇒ rien.
  'session-vinted': 'recharger', frein: 'seul', bloque: 'seul', 'annonce-absente': 'rien',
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
  return { id: String(e.id || ''), at: Number(e.at) || 0, p: e.p || '', c: e.c || '', s: v.s || 'autre', n: v.n || '', ...(v.a ? { a: v.a } : {}), ...(v.t ? { t: v.t } : {}), ...(v.fi ? { fi: v.fi } : {}), i: v.i, r, parti, geste };
}
// ══ 31 déc. (<cr-vrai-regle>, Julien, photo de 18:59 : « 6 actions n'ont pas abouti » ; « des fois ce n'est pas très fiable ») ══
//  Un COMPTE VRAI : une ligne = une action, sur un article, qui n'a PAS abouti et que rien n'a réglé depuis. N'en sont pas :
//   · une action refaite depuis avec succès (même sorte, même article — son identifiant, sinon son N° —, même compte) ;
//   · la même action ratée plusieurs fois : UNE ligne, la dernière ;
//   · un arrêt VOULU par lui (« Tout arrêter », la file en pause, une action qu'il a retirée) ;
//   · ce que VRM refera seul (un moteur ou une série qui attend l'heure, la pause, son tour, la session) — jamais un échec ;
//   · une ligne qu'il a mise de côté (« Ignorer », `ignores`) ou que l'état relu dit réglée (`regle(cr)` ⇒ true).
const CR_VOULUS = ['tout-arrete', 'file-pause', 'retiree'];
const CR_SEULS = ['plafond', 'plafond-jour', 'plafond-bordereaux', 'prudence', 'tour', 'pause', 'occupee', 'hors-file', 'frein', 'bloque', 'session-vinted'];
const CR_MOTEURS = ['republier', 'baisse', 'masquer', 'publier', 'favori', 'lot', 'relance', 'apresvente', 'bordereau', 'evaluation', 'agent'];
const crCle = (x) => [x.s, x.a || (x.n ? 'n' + x.n : ''), x.c].join('|');
// Le journal (propre, le plus récent d'abord) ⇒ les comptes rendus des échecs, les plus récents d'abord, CR_MAX au plus.
export function crListe(journal, site, compte, opts) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const ignores = new Set(Array.isArray(o.ignores) ? o.ignores.map(String) : []);
  const l = Array.isArray(journal) ? journal : [];
  const out = [], vues = new Set();
  for (const e of l) {
    if (e && e.v && (e.k === 'action' || e.k === 'auto') && e.v.i === 'faite') {   // réussie : tout échec PLUS ANCIEN de la même action est réglé
      const c = e.c || '', s = e.v.s || 'autre';
      if (e.v.a) vues.add([s, e.v.a, c].join('|'));
      if (e.v.n) { vues.add([s, 'n' + e.v.n, c].join('|')); vues.add('N|' + [s, e.v.n, c].join('|')); }
      continue;
    }
    const cr = crDeFait(e);
    if (!cr) continue;
    if (site && cr.p && cr.p !== site) continue;
    if (site && compte && cr.c && String(cr.c) !== String(compte)) continue;
    if (CR_VOULUS.includes(cr.r) || cr.i === 'retiree') continue;
    if (CR_SEULS.includes(cr.r) && CR_MOTEURS.includes(cr.s)) continue;
    const k = crCle(cr), anonyme = !cr.a && !cr.n;   // sans article nommé : jamais confondue avec une autre
    if (!anonyme && (vues.has(k) || (cr.n && vues.has('N|' + [cr.s, cr.n, cr.c].join('|'))))) continue;
    if (!anonyme) vues.add(k);
    if (ignores.has(cr.id)) continue;
    let regle = false; try { regle = typeof o.regle === 'function' && o.regle(cr) === true; } catch (_) { regle = false; }
    if (regle) continue;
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
// ── 5. LES SIGNAUX DE PANNE ANONYMES (route `POST /api/compte?mode=rapport-extension&quoi=panne`) ─────────────────────────
// Un événement de la vigie (forme d'une réponse de Vinted) ⇒ une ligne { fonction, version, type, champ?, n } — le CONTRAT
//   de la route (docs/passation/2026-12-23-ext-pilotage.md) : aucune autre clé, aucun chiffre en série de 4, aucun « @ ».
//   Un chemin douteux part SANS champ (jamais tout le lot refusé pour lui) ; une ligne illisible ne part pas.
export const PANNE_LOT_MAX = 20;          // lignes par envoi (la route en refuse plus)
export const PANNE_HEURE_MAX = 30;        // lignes par heure (le plafond de la route)
export const PANNE_PAUSE_MS = 3600000;    // une réponse ratée (503 « migration-070 », 429, réseau…) : rien avant 1 h
const PANNE_FONCTION_RE = /^[a-z][a-z0-9_-]{1,31}$/;
const PANNE_CHAMP_RE = /^[A-Za-z_][A-Za-z0-9_.[\]-]{0,59}$/;
const PANNE_VERSION_RE = /^\d{1,4}\.\d{1,5}\.\d{1,6}$/;
export const panneSure = (x) => !/\d{4}|@/.test(String(x == null ? '' : x));
export const panneCle = (x) => (x ? `${x.p}|${x.ch}|${x.prem}` : '');
export function ligneDePanne(x, dejaEnvoye) {
  if (!x || typeof x !== 'object') return null;
  const ch = String(x.ch || ''), fonction = String(x.p || ''), version = String(x.ver || '');
  if (!PANNE_FONCTION_RE.test(fonction) || !PANNE_VERSION_RE.test(version) || !panneSure(fonction) || !panneSure(version)) return null;
  if (!(Number(x.n) >= Number(x.seuil || 1))) return null;                              // jamais arrivé au seuil : pas une panne
  const reste = Math.floor(Number(x.n) || 0) - Math.max(0, Math.floor(Number(dejaEnvoye) || 0));
  if (!(reste >= 1)) return null;
  let type = '', champ = '';
  let m;
  if ((m = /^cle-disparue:(.+)$/.exec(ch))) { type = 'champ-manquant'; champ = m[1]; }
  else if ((m = /^type-change:(.+?):[^:]*$/.exec(ch))) { type = 'forme-changee'; champ = m[1]; }
  else if (/^statut:\d{3}$/.test(ch)) type = 'statut-http';
  else if (ch === 'pas-json') type = 'autre';
  else return null;
  const o = { fonction, version, type, n: Math.min(100, reste) };
  if (champ && PANNE_CHAMP_RE.test(champ) && panneSure(champ)) o.champ = champ;
  return o;
}
// </ext-solide-regle>
