// ════════════════════════════════════════════════════════════════════════════
//  LA COPIE D'UN ÉCRAN — L'AFFICHAGE INSTANTANÉ (20 nov., Julien : « trop long à
//  charger », « les écrans de chargement sont atroces, ça fait vraiment appli de
//  merde »).
//
//  Chaque onglet (Aujourd'hui, Annonces, Ventes, Achats, Argent, Messages) et chaque
//  fiche s'affiche TOUT DE SUITE avec sa dernière copie connue, puis la lecture
//  réelle prend sa place, au même endroit.
//
//  CE QUI EST GARDÉ : la PROJECTION RENDUE de l'écran — ce que l'écran vrai a déjà
//  calculé et dessiné (titres, photos, N°, prix, statuts, en-têtes de groupe, la
//  bande de chiffres), relue dans son DOM une fois TOUTES ses données là, coupée
//  à deux hauteurs d'écran, NETTOYÉE (liste blanche de balises et d'attributs :
//  aucun script, aucun lien, aucun gestionnaire, aucun identifiant de document) et
//  rangée avec l'index de ses rangées (`rangees` : id, titre, photo, N°, prix,
//  statut). Jamais une ligne brute de la base, jamais un PDF (une image `data:`
//  de plus de `MAX_DATA_IMAGE` est retirée), au plus `MAX_HTML` caractères.
//
//  OÙ : IndexedDB (`vrm-copies-ecrans`), clé `vrm_copie_{owner}_{ecran}`, version
//  de schéma `SCHEMA_COPIE`, l'owner AUSSI dans la valeur (vérifié à la lecture).
//  Écrire pour un owner efface les copies de tout autre owner ; la déconnexion et
//  le changement de compte effacent tout (`effacerCopiesEcrans`, appelé par
//  `wipeLocalData` et par la fin de session). Un petit index synchrone
//  (`vrm_copie_index:{owner}` dans localStorage, préfixe `vrm_` : effacé avec les
//  données locales) dit seulement QUELS écrans ont une copie et le cadre où peindre
//  — il permet de décider avant l'app sans ouvrir la base.
//
//  ⚠️ CE QUI NE DOIT JAMAIS ARRIVER (§5) :
//   · une copie présentée comme fraîche : elle est toujours datée (« Mis à jour il
//     y a 3 min ») et se montre seulement le JOUR de sa capture (les écrans disent
//     « aujourd'hui », « ce mois », des heures sans date) ;
//   · une copie qui écrit ou décide : elle est INERTE (`inert`, aucun geste), rien
//     ne la relit pour un N°, un prix, un envoi — ce module n'exporte rien qui
//     rende une donnée à l'app, seulement du HTML à montrer ;
//   · la copie d'un autre compte : clé ET valeur portent l'owner ; une copie d'un
//     autre owner n'est jamais rendue (et part à la première écriture) ;
//   · une copie qui fige « lecture… » ou un écran à moitié lu : la capture n'a lieu
//     que l'écran PRÊT (toutes ses données essentielles), jamais au plafond, jamais
//     hors ligne ni base injoignable, et refuse un texte encore « lecture… ».
// Exécuté par scripts/tests/copie-ecran.test.mjs et scripts/bancs/copie-ecran.cjs.
// ════════════════════════════════════════════════════════════════════════════

import { feuilleEnRoute } from './feuillesEnRoute.js';
import { DRAPEAUX } from './drapeauxRacine.table.js';
// (1er déc.) L'heure « hh:mm » d'une copie ou d'un instantané (« Vu à 14:05 ») ; '' si l'instant n'est pas su.
import { vueSansCopie } from './abonnement/voirComme.js';   // (31 déc.) « Voir comme » : ni montrée, ni prise
export const heureCopie = (t) => { const d = new Date(Number(t) || 0); return Number.isFinite(d.getTime()) && Number(t) > 0 ? String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') : ''; };
// ⚠️ (8 déc., onglets v3 — vidéo de l'iPhone de Julien) LA DISPOSITION DES ÉCRANS fait partie du schéma : une copie prise par
// une version où l'écran avait D'AUTRES blocs (Aujourd'hui d'avant : « À envoyer », « N° à écrire », Ce matin, le graphique) se
// peignait, puis l'écran vrai la remplaçait — tout l'écran sautait. Toute version qui change les blocs d'un écran MONTE ce
// numéro : une copie d'une autre disposition n'est jamais montrée (l'écran vrai, seul, à sa place). 2 = la v3 du téléphone. 3 = Achats en trois cases (10 déc.).
export const SCHEMA_COPIE = 6;   // 6 (31 déc.) : la copie porte son contexte (`ctx`, src/cleCopie.js) — une copie d'avant ne dit pas de quel site elle est ; et la barre de l'espace (« ‹ Achats ») y est (v19-horsligne)
                                 // 4 (26 déc.) : `data-tot-double` — une copie d'avant ne sait pas taire sa rangée fixe
// La MUTATION des bancs (scripts/bancs/copie-ecran.cjs, scripts/tests/copie-ecran.test.mjs) : `compte` affaiblit la règle
// « une copie par compte » (clé sans owner, owner non vérifié, rien d'effacé) ; `panne` ne garde plus la copie sur une
// lecture ratée. Vide en production (vite.config.js `define`) ; jamais lue ailleurs que dans ces deux règles.
// eslint-disable-next-line no-undef
export const MUTATION_COPIE = (() => { try { return typeof __VRM_COPIE_MUTATION__ !== 'undefined' ? String(__VRM_COPIE_MUTATION__ || '') : String((globalThis && globalThis.__VRM_COPIE_MUTATION_TEST__) || ''); } catch (_) { return ''; } })();
const MUT_COMPTE = MUTATION_COPIE === 'compte';
export const MAX_HTML = 600000;
export const MAX_DATA_IMAGE = 40000;
export const MAX_RANGEES = 80;
const NOM_BASE = 'vrm-copies-ecrans';
const MAGASIN = 'copies';
export const PREFIXE_INDEX = 'vrm_copie_index:';
// Les écrans qui ont une copie. `fiche:<id>` pour une fiche (même règle).
export const ECRANS_COPIE = Object.freeze(['journee', 'annonces', 'ventes', 'achats', 'compta', 'messages', 'garage']);   // garage (Stock) : 31 déc., v19 — il s'ouvrait seul sur des blocs gris
export const ecranCopiable = (e) => ECRANS_COPIE.includes(e) || /^fiche:[\w.:-]{1,80}$/.test(String(e || ''));

const propreOwner = (o) => String(o || '').replace(/[^\w-]/g, '').slice(0, 64);

// (22 nov., choix 3 de Julien — « zéro saut à l'ouverture ») LES FEUILLES DE STYLE DE L'ÉCRAN. Un écran chargé à la
// demande apporte sa propre feuille (`/assets/<morceau>-<empreinte>.css`, posée par Vite avec son morceau) : la copie peinte
// AVANT ce morceau se mettait en page sans elle (mesuré au banc couches-chargement : Ventes au téléphone, rangées sans leur
// mise en page puis −126 / +136 px à l'arrivée du morceau, CLS 0,15 ; Argent, « Reçu en novembre » en texte brut, 0,058).
// La copie retient les feuilles `/assets/*.css` posées dans la page quand elle est prise ; elle n'est peinte qu'avec elles
// (src/OuvertureInstantanee.jsx `peindreCopie`, et `chargerFeuillesCopie` avant une copie dans l'app). Une feuille d'un
// build précédent (404) n'empêche rien : elle est ignorée.
export const RE_FEUILLE = /^\/assets\/[\w.-]+\.css$/;
export function feuillesDocument(doc = (typeof document !== 'undefined' ? document : null)) {
  if (!doc) return [];
  const out = [];
  try {
    for (const l of doc.querySelectorAll('link[rel="stylesheet"][href]:not([data-vrm-differee])')) {   // (10 déc.) une feuille préchargée pas encore appliquée ne sert pas à l'écran copié
      let h = l.getAttribute('href') || '';
      try { const u = new URL(h, doc.baseURI); if (u.origin === (doc.location && doc.location.origin)) h = u.pathname; } catch (_) {}
      if (RE_FEUILLE.test(h) && !out.includes(h)) out.push(h);
    }
  } catch (_) {}
  // (8 déc., cases-fixes-2) Plus de coupe à 40 : après quelques onglets la page en porte plus (108 feuilles au build), et celle
  // de l'écran copié, chargée la DERNIÈRE, tombait hors des 40 — la copie de Messages se peignait sans `messages-visuel.css`
  // (rangées de 59 px sans leur tuile, puis 72 px à l'arrivée du morceau : CLS 0,39 au banc cases-fixes, chaud).
  return out.slice(0, MAX_FEUILLES);
}
export const MAX_FEUILLES = 400;
// (22 nov.) LES DRAPEAUX DE LA RACINE (`data-vrm-*` sur <html> et <body>, src/drapeauxRacine.js — ce qu'une règle `:has()`
// d'hier disait) : posés par l'app, ils manquaient à la copie peinte AVANT elle (mesuré à 1512 sur Argent : le titre et les
// rangées 8 à 12 px plus serrés, puis tout descendait de 21 px à l'arrivée de l'app, CLS 0,054). La copie les retient ;
// `poserDrapeauxCopie` les pose avant de peindre (l'app les réévalue ensuite d'elle-même).
// (31 déc., v19) `data-design` aussi : posé par l'app, il manquait à la copie peinte avant elle — des règles entières (src/designV2/*.css) ne
// s'appliquaient pas encore (« Saint-Malo · Casier Gare » 7 px trop bas, puis remis en place à l'arrivée de l'app).
const RE_DRAPEAU = /^data-(vrm-(?!boot|clavier|preparations)[\w-]{1,40}|design)$/;
export function drapeauxRacineDe(doc = (typeof document !== 'undefined' ? document : null)) {
  const lire = (el) => { const o = {}; try { for (const a of el ? el.attributes : []) if (RE_DRAPEAU.test(a.name) && String(a.value).length <= 40) o[a.name] = a.value; } catch (_) {} return o; };
  return doc ? { html: lire(doc.documentElement), body: lire(doc.body) } : null;
}
export function poserDrapeauxCopie(copie, doc = (typeof document !== 'undefined' ? document : null)) {
  const d = copie && copie.drapeaux;
  if (!doc || !d || typeof d !== 'object') return;
  for (const [cle, el] of [['html', doc.documentElement], ['body', doc.body]]) {
    const o = d[cle]; if (!el || !o || typeof o !== 'object') continue;
    for (const [k, v] of Object.entries(o)) if (RE_DRAPEAU.test(k) && !el.hasAttribute(k)) { try { el.setAttribute(k, String(v).slice(0, 40)); } catch (_) {} }
  }
}
// Pose (une fois) les feuilles d'une copie ; rend une promesse résolue quand elles sont là, ou au plus tard `ms`.
// ⚠️ (5 déc., audit-site-3 — iPhone de Julien : « l'écran s'affiche d'abord en NOIR, puis passe en gris ») Les feuilles d'une copie
// prise par une AUTRE version ne sont JAMAIS posées : gardées par le service worker, elles entraient dans la page de la nouvelle
// version (src/App.jsx les précharge pour chaque écran) avec la palette d'hier — l'app neuve se peignait en noir. La copie, elle,
// se montre avec les feuilles de la version qui tourne.
// (17 déc.) Une copie de la version d'avant : les feuilles de CETTE version, sous les mêmes noms de morceau (`feuillesIci`).
export function chargerFeuillesCopie(copie, ms = 1500, doc = (typeof document !== 'undefined' ? document : null)) {
  const L = (feuillesIci(copie, doc) || []).filter((h) => RE_FEUILLE.test(String(h)));
  if (!doc || !L.length) return Promise.resolve(true);
  const une = (href) => new Promise((ok) => {
    const deja = doc.querySelector(`link[href="${href}"][rel="stylesheet"]`);
    if (deja) { if (deja.sheet) ok(); else { deja.addEventListener('load', ok, { once: true }); deja.addEventListener('error', ok, { once: true }); } return; }
    const l = doc.createElement('link');
    l.rel = 'stylesheet'; l.crossOrigin = ''; l.href = href;
    l.addEventListener('load', ok, { once: true }); l.addEventListener('error', () => { FEUILLES_ABSENTES.add(href); try { l.remove(); } catch (_) {} ok(); }, { once: true });
    feuilleEnRoute(l); doc.head.appendChild(l);
  });
  return Promise.race([Promise.all(L.map(une)).then(() => true), new Promise((r) => setTimeout(() => r(false), ms))]);
}
// (1er janv. 2027, WebKit — Achats : « Saint Malo · Casier Gare » et « Trajet » en vrac puis recomposés) LES FEUILLES D'UNE COPIE SONT-ELLES LÀ ? La
// copie se montre aussi DANS l'app, dès son premier rendu : sur un réseau lent elle se peignait avant la feuille de son écran. Elle attend (la
// forme de l'écran tient la place) ; une feuille que le serveur n'a pas ne l'empêche jamais (comme `chargerFeuillesCopie`).
const FEUILLES_ABSENTES = new Set(), FEUILLES_VUES = new WeakSet();   // vues une fois : plus relu (l'app se rend souvent)
export function feuillesPosees(copie, doc = (typeof document !== 'undefined' ? document : null)) {
  try {
    if (!doc || !copie || FEUILLES_VUES.has(copie)) return true;
    const L = (feuillesIci(copie, doc) || []).filter((h) => RE_FEUILLE.test(String(h)) && !FEUILLES_ABSENTES.has(h)); if (!L.length) return true;
    const la = new Set(); for (const l of doc.querySelectorAll('link[rel="stylesheet"][href]')) if (l.sheet) la.add(l.getAttribute('href'));
    if (!L.every((h) => la.has(h))) return false;
    FEUILLES_VUES.add(copie); return true;
  } catch (_) { return true; }
}
// (30 nov., copie fraîche — « installe la 5.465.0 » montré par la copie, puis « 5.467.0 » par l'écran vrai) LA VERSION DU CODE.
// Une copie retient le build qui l'a prise (`build`). Prise par un AUTRE build, ce qui vient du code (la version d'extension
// attendue, toute version « 5.465.0 » écrite dans une phrase) n'est pas repris d'elle : la phrase qui porte un numéro de
// version est masquée (sa place gardée, rien ne bouge) jusqu'à l'écran vrai, qui l'écrit avec la valeur du code chargé.
// eslint-disable-next-line no-undef
export const BUILD_COPIE = (() => { try { return typeof __BUILD__ !== 'undefined' ? String(__BUILD__ || '') : String((globalThis && globalThis.__VRM_BUILD_TEST__) || ''); } catch (_) { return ''; } })();
export const RE_VERSION_CODE = /\b\d{1,2}\.\d{2,4}\.\d{1,3}\b/;
export const copieAutreBuild = (c, build = BUILD_COPIE) => !!c && String(c.build || '') !== String(build || '');
// Masque (visibility, la place reste) chaque élément qui écrit un numéro de version, si la copie vient d'un autre build.
// Rend le nombre d'éléments masqués. Ne lève jamais.
export function masquerVersionsAutreBuild(hote, copie, build = BUILD_COPIE) {
  let n = 0;
  try {
    if (!hote || !copieAutreBuild(copie, build) || typeof document === 'undefined') return 0;
    const w = document.createTreeWalker(hote, 4 /* NodeFilter.SHOW_TEXT */);
    const els = new Set();
    for (let t = w.nextNode(); t; t = w.nextNode()) if (RE_VERSION_CODE.test(t.nodeValue || '') && t.parentElement) els.add(t.parentElement);
    for (const el of els) { el.style.visibility = 'hidden'; el.setAttribute('data-copie-version-masquee', ''); n++; }
  } catch (_) {}
  return n;
}
// ⚠️ (17 déc., ouverture instantanée — Julien : « ça prend du temps au chargement et ça bouge encore ») UNE COPIE PRISE PAR LA
// VERSION D'AVANT. VRM est mis en ligne 20 à 27 fois par jour : refusée pour son seul build (10 déc.), la copie ne servait
// presque jamais (mesuré : 2026-12-17-ouverture-instantanee.md), l'ouverture retombait sur l'attente. Elle se montre de nouveau
// quand RIEN de sa mise en page n'a changé de nom : même schéma (`SCHEMA_COPIE`, monté à chaque changement de blocs), même table
// de drapeaux de la racine (`dt`), et CHAQUE feuille qu'elle portait existe dans la version qui tourne sous le même nom de
// morceau (`data-css-noms`, posé dans index.html par vite.config.js) — c'est la feuille de CETTE version qui est posée, jamais
// celle d'hier (5 déc. : la palette d'hier peinte avant l'app). Un nom absent ⇒ jamais montrée (l'attente à sa place).
export const SIG_DRAPEAUX = DRAPEAUX.length + ':' + empreinteTexte(JSON.stringify(DRAPEAUX));
const RE_NOM_FEUILLE = /^\/assets\/(.+)-[\w-]{8}\.css$/;
let _noms = null;
export function feuillesDuBuild(doc = (typeof document !== 'undefined' ? document : null)) {
  if (_noms && _noms.doc === doc) return _noms.m;
  const m = new Map();
  try {
    const s = doc && doc.querySelector('script[data-css-noms]');
    const l = s ? [...String(s.getAttribute('data-css') || '').split(','), ...String(s.getAttribute('data-css-noms')).split(',').map((n) => '/assets/' + n + '.css')] : [];
    for (const h of l) { const x = RE_NOM_FEUILLE.exec(h.trim()); if (x) m.set(x[1], m.has(x[1]) && m.get(x[1]) !== h.trim() ? '' : h.trim()); }   // un nom porté par deux morceaux : ambigu
  } catch (_) {}
  _noms = { doc, m };
  return m;
}
// Les feuilles à poser pour cette copie, dans la version qui tourne ; null = pas montrable.
export function feuillesIci(c, doc = (typeof document !== 'undefined' ? document : null)) {
  if (!c) return null;
  if (!copieAutreBuild(c)) return Array.isArray(c.feuilles) ? c.feuilles : [];
  if (!Array.isArray(c.feuilles)) return null;
  const noms = feuillesDuBuild(doc);
  if (c.dt !== SIG_DRAPEAUX || !noms.size) return null;
  const out = [];
  for (const h of c.feuilles) {
    const x = RE_NOM_FEUILLE.exec(String(h)); if (!x) continue;
    const ici = noms.get(x[1]);
    if (!ici) { if (MUTATION_COPIE === 'feuilles') continue; return null; }
    if (!out.includes(ici)) out.push(ici);
  }
  return out;
}
// (31 déc. — Julien : « Je suis sur Vinted et ça me montre eBay ») + `ctx` : site, onglet, comptes, filtres, offre (src/cleCopie.js).
export const cleCopie = (owner, ecran, ctx = '') => `vrm_copie_${MUT_COMPTE ? '' : propreOwner(owner)}_${ecran}${ctx ? '~' + ctx : ''}`;
export const MAX_CONTEXTES = 6;   // copies gardées par écran (les plus récentes)

// ── Le jour local (une copie ne se montre que le jour de sa capture) ─────────
const jourIso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ── NETTOYAGE (liste blanche) ───────────────────────────────────────────────
// Les balises gardées. Tout le reste part avec son contenu (script, iframe, object, embed, template, canvas…).
// (30 nov., copie fraîche) `bdi` : les montants de l'app (`sb-nb`, « 8 680 € », « 75 € ») sont des <bdi> — absents de la liste,
// ils partaient de la copie avec leur contenu : la copie d'Argent et de Ma journée n'avait pas son grand chiffre, qui
// arrivait ensuite avec l'écran vrai et poussait tout de 20 px.
const BALISES = new Set(['bdi', 'div', 'span', 'section', 'header', 'footer', 'main', 'nav', 'article', 'aside', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li',
  'dl', 'dt', 'dd', 'b', 'strong', 'i', 'em', 'small', 'sup', 'sub', 'br', 'hr', 'img', 'picture', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th',
  'caption', 'colgroup', 'col', 'button', 'a', 'label', 'input', 'form', 'time', 'abbr', 'mark', 'output', 'progress', 'meter', 'details', 'summary', 'svg', 'g', 'path', 'circle',
  'rect', 'line', 'polyline', 'polygon', 'ellipse', 'defs', 'lineargradient', 'radialgradient', 'stop', 'use', 'symbol', 'title', 'text', 'tspan', 'clippath', 'mask', 'style', 'select', 'option', 'optgroup', 'textarea']);
// Attributs gardés (en plus de `data-*` et `aria-*` sûrs). Jamais un `on*`, un `href`, un `for`, un `name`…
// L'`id` est GARDÉ (des feuilles le visent : `#vrm-achats-retirer-corps`, sans lui Achats se décalait de 16 px) : la copie est
// posée APRÈS l'écran vrai caché dans l'attente (src/AttenteEcran.jsx), donc `getElementById` rend toujours l'écran vrai
// dès qu'il est monté ; un `id` qui n'est pas un nom simple (`:r1:` de React) part.
// (1er janv. 2027) `hidden` est GARDÉ : l'ombre d'un bloc caché (`copierElague`) le perdait, et la règle « les factures sont montrées ⇒ la page d'Argent se tait »
// (`[data-argent-vue="factures"]:not([hidden])`, argent-v2.css) cachait toute la copie d'Argent à l'ordinateur : 0 px au lieu de l'écran.
const ATTRS = new Set(['id', 'class', 'style', 'hidden', 'role', 'width', 'height', 'alt', 'title', 'src', 'srcset', 'sizes', 'loading', 'decoding', 'type', 'placeholder', 'value', 'checked', 'disabled', 'readonly',
  'colspan', 'rowspan', 'dir', 'lang', 'datetime', 'open', 'max', 'min', 'low', 'high', 'optimum',
  // SVG
  'viewbox', 'd', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'fill-rule', 'clip-rule', 'cx', 'cy', 'r', 'rx', 'ry',
  'x', 'y', 'x1', 'x2', 'y1', 'y2', 'points', 'transform', 'opacity', 'fill-opacity', 'stroke-opacity', 'offset', 'stop-color', 'stop-opacity', 'preserveaspectratio', 'xmlns',
  'gradientunits', 'gradienttransform', 'vector-effect', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline', 'clip-path', 'mask']);
// `aria-*` qui ne désignent pas un autre élément par son identifiant.
const ARIA_OK = /^aria-(hidden|label|current|pressed|selected|checked|expanded|busy|level|valuenow|valuemin|valuemax|valuetext|roledescription|disabled|live|atomic)$/;
// Les `data-*` qui pilotent l'app (attente, démarrage, fiche…) : retirés, la copie ne doit jamais être prise pour l'écran vrai.
const DATA_INTERDITS = /^data-(attente|demarrage|fiche-ligne|fiche-paire|n-onglet|reactroot|copie)/;
const URL_IMAGE = /^https:\/\/[^\s"'<>]+$/i;

function srcSur(v) {
  const s = String(v || '').trim();
  if (URL_IMAGE.test(s)) return s;
  if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(s) && s.length <= MAX_DATA_IMAGE) return s;
  return null;
}
// Le style en ligne : aucune `url(` (sauf rien), aucune `expression`, aucun `behavior`.
const styleSur = (v) => (/url\s*\(|expression\s*\(|behavio(u)?r\s*:|javascript:|@import/i.test(String(v || '')) ? null : String(v || ''));

// Nettoie un élément (déjà COPIÉ, hors du document) en place. Rend le nombre d'éléments retirés.
export function nettoyer(el) { return tout(nettoyerParPas(el)); }
function* nettoyerParPas(el) {
  let retires = 0;
  const pile = [el];
  while (pile.length) {
    const n = pile.pop();
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 8) { c.remove(); continue; }          // commentaire
      if (c.nodeType !== 1) continue;
      const tag = String(c.localName || c.nodeName || '').toLowerCase();
      if (!BALISES.has(tag)) { c.remove(); retires++; continue; }
      if (tag === 'style' && /url\s*\(|@import|expression\s*\(/i.test(c.textContent || '')) { c.remove(); retires++; continue; }
      for (const a of [...c.attributes]) {
        const nom = a.name.toLowerCase();
        let garde = ATTRS.has(nom) || ARIA_OK.test(nom) || (nom.startsWith('data-') && !DATA_INTERDITS.test(nom) && !/^data-cible-(notif|eclaire)/.test(nom));   // (31 déc.) la mise en évidence d'une notification n'est pas copiée : elle désignait encore l'élément d'hier
        if (garde && nom === 'id' && !/^[A-Za-z][\w-]{0,80}$/.test(a.value)) garde = false;
        if (garde && (nom === 'src')) { const s = srcSur(a.value); if (s == null) garde = false; }
        if (garde && nom === 'srcset' && !String(a.value).split(',').every((p) => srcSur(p.trim().split(/\s+/)[0]) != null)) garde = false;
        if (garde && nom === 'style' && styleSur(a.value) == null) garde = false;
        if (garde && /^(javascript|vbscript|data):/i.test(String(a.value).trim()) && nom !== 'src') garde = false;
        if (!garde) c.removeAttribute(a.name);
      }
      // (21 nov., fluidité) `referrerpolicy` n'est pas dans la liste blanche : la copie redemandait la photo de Vinted AVEC
      // l'adresse de VRM en référent, et le CDN de Vinted la refuse — sur l'iPhone de Julien, toutes les vignettes de la
      // copie (Annonces, Achats, Ventes) restaient des boîtes vides. Toute image de la copie part sans référent (comme
      // `Vignette` et `PhotoVinted` dans l'app) ; une image donnée (`data:`) n'en a pas besoin.
      if (tag === 'img') { c.setAttribute('loading', 'lazy'); c.setAttribute('decoding', 'async'); c.setAttribute('referrerpolicy', 'no-referrer'); if (c.hasAttribute('data-n-photo')) c.setAttribute('data-n-photo', 'deja'); }
      if (tag === 'button' || tag === 'input' || tag === 'select' || tag === 'textarea') c.setAttribute('tabindex', '-1');
      pile.push(c);
      yield;
    }
  }
  return retires;
}

// ── CAPTURE : l'écran PRÊT, relu dans le document ────────────────────────────
// Une valeur encore en lecture n'est jamais rangée (elle se figerait en « lecture… »).
const enLecture = (s) => /\blecture\b…?|chargement…/i.test(String(s || ''));
const texteHors = (el, sel) => { try { const c = el.cloneNode(true); for (const x of c.querySelectorAll(sel)) x.remove(); return c.textContent || ''; } catch (_) { return el.textContent || ''; } };
const txt = (el, max = 90) => (el ? String(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, max) : '');

// L'index des rangées (la projection « données ») : ce qui a été DESSINÉ, rien de recalculé.
export function indexRangees(racine) {
  const out = [];
  if (!racine || !racine.querySelectorAll) return out;
  for (const r of racine.querySelectorAll('.n-rangee, [data-fiche-ligne], [data-eg-article], [data-tt-ligne]')) {
    if (out.length >= MAX_RANGEES) break;
    if (r.parentElement && r.parentElement.closest('.n-rangee, [data-fiche-ligne], [data-eg-article], [data-tt-ligne]')) continue;
    const img = r.querySelector('img');
    const plaque = r.querySelector('.n-plaque, [data-fiche-num], .vrm-num');
    out.push({
      id: String(r.getAttribute('data-fiche-ligne') || r.getAttribute('data-eg-article') || r.getAttribute('data-tt-ligne') || r.getAttribute('data-copie-id') || '').slice(0, 80),
      titre: txt(r.querySelector('.n-rangee-titre, [data-titre]') || r, 90),
      photo: img ? (srcSur(img.getAttribute('src')) || '') : '',
      num: txt(plaque, 12).replace(/^N°\s*/, ''),
      prix: txt(r.querySelector('.n-rangee-valeur, [data-prix]'), 20),
      statut: txt(r.querySelector('.n-pastille, .n-rangee-sous'), 60),
    });
  }
  return out;
}

// Copie à deux pistes d'un sous-arbre : on ne descend pas dans ce que `coupe(el)` écarte (sous la coupe, caché, hors
// de la fenêtre) ; les briques de squelette et ce qui est marqué `data-copie-exclure` ne sont jamais copiés.
// (21 nov., fluidité — captures de Julien sur iPhone : Annonces, Achats, Ventes aux vignettes TOUTES vides) Au téléphone,
// une photo de Vinted s'affiche par le relais (src/App.jsx `PhotoVinted`, état « secours ») : son `src` est un `blob:`,
// que la liste blanche retire (il ne survit pas à la page). La copie gardait la boîte, sans image. Une photo DÉJÀ
// dessinée est donc recopiée en petite image `data:` (la taille affichée ×2, JPEG), sous `MAX_DATA_IMAGE` ; une photo
// d'un autre domaine sans CORS (le canevas refuse de la relire) garde son adresse `https:` comme avant.
export const COTE_MAX_PHOTO_COPIE = 112;
export function photoEnDonnee(img) {
  try {
    if (!img || !img.complete || !(img.naturalWidth > 0) || typeof document === 'undefined') return null;
    const src = String(img.currentSrc || img.src || '');
    if (/^data:/i.test(src)) return null;
    const r = img.getBoundingClientRect();
    const cote = Math.max(8, Math.min(COTE_MAX_PHOTO_COPIE, Math.round(Math.max(r.width, r.height) * 2) || 56));
    const ratio = img.naturalWidth / img.naturalHeight || 1;
    const L = ratio >= 1 ? cote : Math.max(1, Math.round(cote * ratio)), H = ratio >= 1 ? Math.max(1, Math.round(cote / ratio)) : cote;
    const cv = document.createElement('canvas'); cv.width = L; cv.height = H;
    const cx = cv.getContext('2d'); if (!cx) return null;
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, L, H);   // une photo à transparence (PNG) ne devient pas noire en JPEG
    cx.drawImage(img, 0, 0, L, H);
    const d = cv.toDataURL('image/jpeg', 0.72);   // lève sur un canevas « sali » (autre domaine sans CORS)
    return d && d.length <= MAX_DATA_IMAGE && /^data:image\/jpeg;base64,/.test(d) ? d : null;
  } catch (_) { return null; }
}
// (1er janv. 2027) LA PRISE SE FAIT PAR PETITS PAS (src/calculMorceaux.js) : elle cède à chaque élément. D'un bloc, elle prenait jusqu'à 0,4 s (processeur ×4) et
// un toucher posé pendant attendait tout ; `tout()` la déroule d'un trait quand la page s'en va.
const tout = (g) => { for (;;) { const x = g.next(); if (x.done) return x.value; } };
function* copierElague(src, coupe, marquer = null) {
  const dst = src.cloneNode(false);
  if (src.localName === 'img') { const d = /^blob:/i.test(src.getAttribute('src') || '') || src.complete ? photoEnDonnee(src) : null; if (d) { dst.setAttribute('src', d); dst.removeAttribute('srcset'); } }
  // (30 nov., bugs-iphone) Une case cochée l'est par sa PROPRIÉTÉ (React ne pose pas l'attribut) : la copie la montrait
  // décochée, puis l'écran vrai la cochait en prenant la place — 14 cases qui changeaient d'un coup (banc ecran-immobile).
  if (src.localName === 'input' && (src.type === 'checkbox' || src.type === 'radio')) { if (src.checked) dst.setAttribute('checked', ''); else dst.removeAttribute('checked'); }
  // (30 nov., bugs-iphone — planche Achats) Un rang qui DÉFILE de côté (la carte d'un colis, posée par l'écran au milieu de
  // ses gestes) : le HTML ne garde pas sa position, la copie la montrait au début — carte coupée, gestes à découvert, 10 s.
  // La position est notée ; la copie la remet en place (`remettreDefilements`).
  try { if (src.scrollLeft > 0) dst.setAttribute('data-defile-x', String(Math.round(src.scrollLeft))); } catch (_) {}
  // (26 déc., capture iPhone de Julien : « En ligne » et « Brouillons » écrits deux fois l'un sur l'autre) Une partie FIXE (`data-attente-tot`,
  // `.n-fsc-colle`) de l'écran vrai est montrée PAR-DESSUS l'attente (src/styles-attente.css). La copie la dessinait aussi, dessous, avec
  // un autre site choisi : les deux rangées se croisaient. Elle est marquée ici, et se tait quand la vraie est là.
  try { if (src.hasAttribute('data-attente-tot') || src.classList.contains('n-fsc-colle')) dst.setAttribute('data-tot-double', ''); } catch (_) {}
  if (marquer) marquer(src, dst);
  for (const c of src.childNodes) {
    if (c.nodeType === 3) { dst.appendChild(c.cloneNode(false)); continue; }
    if (c.nodeType !== 1) continue;
    // (25 nov., régressions — captures iPhone de Julien) `vrm-skeleton` : l'attente d'un morceau (src/Chargement.jsx, trois rangées
    // grises) n'est pas une brique `.n-os` : la copie la gardait, et la rouvrait ensuite sous « Personnaliser » à chaque ouverture.
    if (c.hasAttribute('data-copie-exclure') || c.hasAttribute('data-copie-ecran') || c.classList.contains('vrm-sq-barre') || c.classList.contains('n-os') || c.classList.contains('vrm-skeleton')) continue;
    if (coupe(c)) {
      // (31 déc., v19) Un bloc CACHÉ (`display: none`) laisse son ombre, vide : des règles visent son frère (`.vrm-achats-pr ~ .av3-v4`,
      // 12 px au lieu de 28) — retiré, la copie d'Achats était 16 px plus basse que l'écran, qui remontait en prenant sa place.
      if (c.localName !== 'img' && estCache(c)) { const o = c.cloneNode(false); o.removeAttribute('src'); o.setAttribute('style', 'display:none !important');   /* (1er janv.) une règle d'écran en `!important` la rallumait : Messages, 8 px de trop */ dst.appendChild(o); }
      continue;
    }
    // `data-copie-vide` : la BOÎTE est gardée (rien ne bouge), pas son texte — une heure relative (« Mis à jour à l'instant »)
    // copiée il y a 5 h se contredisait avec la mention de la copie (« Mis à jour il y a 5 h »), capture de Julien, Annonces.
    if (c.hasAttribute('data-copie-vide')) { dst.appendChild(c.cloneNode(false)); continue; }
    yield;
    dst.appendChild(yield* copierElague(c, coupe, marquer));
  }
  return dst;
}
export function remettreDefilements(racine) {
  try { for (const e of racine.querySelectorAll('[data-defile-x]')) { const x = Number(e.getAttribute('data-defile-x')); if (x > 0) e.scrollLeft = x; } } catch (_) {}
}
const estCache = (el) => { try { return getComputedStyle(el).display === 'none'; } catch (_) { return false; } };
const cacheParStyle = (el, r) => r.width === 0 && r.height === 0 && getComputedStyle(el).display === 'none';
// La page est-elle tout en haut ? (la copie de la COQUE n'est prise qu'ainsi : peinte avant l'app, elle l'est en haut)
export function pageEnHaut(racine) {
  try {
    if ((window.scrollY || 0) > 1) return false;
    for (let e = racine; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 1) return false;
    return true;
  } catch (_) { return false; }
}

// `racine` : l'écran VRAI prêt (le conteneur visible de l'attente). Rend la copie, ou null (rien à ranger).
//   · coupée à `hauteur` px sous son haut (deux écrans par défaut) : une rangée plus bas n'est pas copiée ;
//   · `coque` (facultatif) : la racine de l'app (`.vrm-app-shell`) — sa copie VISIBLE (la fenêtre seulement : barre
//     du haut, grand titre, l'écran, barre d'onglets) sert à peindre l'écran AVANT que l'app soit chargée
//     (src/OuvertureInstantanee.jsx). Prise seulement page en haut ; sinon `coque` est null.
export function capturerCopie(racine, o) { return tout(capturerParPas(racine, o)); }
export function* capturerParPas(racine, { owner, ecran, ctx = '', maintenant = Date.now(), hauteur = 0, largeur = 0, theme = '', cadre = null, coque = null } = {}) {
  if (!racine || !owner || !ecranCopiable(ecran) || typeof document === 'undefined') return null;
  if (racine.closest && racine.closest('[data-apercu], .vrm-attente-cache, [data-copie-ecran]')) return null;
  // (27 déc., vers-ebay — capture de Julien : « Vendre sur eBay » figé, « Relecture en cours, un instant » à chaque toucher) Un formulaire
  // en cours n'est pas un écran à photographier : sa copie, inerte, aurait l'air de marcher et ne répondrait à rien.
  if (racine.querySelector('[data-saisie-en-cours]')) return null;
  // Un squelette encore là (une partie de l'écran attend) : rien n'est rangé.
  if (racine.querySelector('.n-os, .vrm-squelette, .vrm-sq-barre')) return null;
  const vh = (typeof window !== 'undefined' ? window.innerHeight : 800) || 800;
  // (31 déc., v19) Un graphique encore en attente DANS le premier écran (Argent, ses cartes) : pareil. Plus bas, il ne se lit qu'en défilant.
  for (const q of racine.querySelectorAll('.argan-sq, .n-dg-attente')) { const r = q.getBoundingClientRect(); if (r.height > 0 && r.top < vh && r.bottom > 0) return null; }
  const vw = (typeof window !== 'undefined' ? window.innerWidth : 390) || 390;
  const H = hauteur || Math.max(600, vh * 2);
  const haut0 = racine.getBoundingClientRect().top;
  let clone;
  try { clone = yield* copierElague(racine, (el) => { const r = el.getBoundingClientRect(); return r.top - haut0 > H || cacheParStyle(el, r); }); } catch (_) { return null; }
  // (8 déc., cases-fixes-2) La ligne d'ÉTAT d'une lecture (src/EtatLecture.jsx, « Favoris en cours de lecture · Ouvre Vinted… »)
  // n'est pas une valeur en lecture : c'est un constat, qui reste. Il ne bloque plus la copie — sinon la copie de Messages
  // restait celle d'AVANT la ligne, et l'écran vrai la poussait de 71 px en prenant la place (banc cases-fixes, chaud).
  if (enLecture(texteHors(clone, '[data-etat-lecture]'))) return null;
  yield; yield* nettoyerParPas(clone); yield;
  // Le CONTENU du conteneur de l'écran (la copie se peint dans un conteneur de la même classe).
  const html = clone.innerHTML;
  if (!html || html.length > MAX_HTML) return null;
  let copieCoque = null;
  if (coque && coque.contains(racine) && pageEnHaut(racine)) {
    try {
      // Dans la zone des écrans, seuls la barre du haut, le grand titre et l'écran lui-même : les bandeaux PASSAGERS
      // posés entre eux (fraîcheur, photos, statut, nouveautés) ne sont pas copiés — ils décaleraient la copie.
      // ⚠️ (31 déc., v19) `vrm-esp-bandeau` n'est PAS un bandeau passager : c'est la barre du site (« ‹ Achats »). Écartée par le mot
      // « bandeau », elle manquait à la copie peinte avant l'app : le titre 60 px plus bas, puis tout remontait.
      const passager = (el) => { const p = el.parentElement; return !!p && !el.classList.contains('vrm-esp-bandeau') && p.classList.contains('vrm-main') && !el.contains(racine) && /(fraicheur|sous-ile|bandeau|neuf-hote|compte-bloque|liaison)/.test(String(el.className || '')); };
      yield; const cc = yield* copierElague(coque, (el) => { if (passager(el)) return true; const r = el.getBoundingClientRect(); if (cacheParStyle(el, r)) return true; if (r.width === 0 && r.height === 0) return false; return r.top >= vh || r.bottom <= 0 || r.left >= vw || r.right <= 0; },
        (src, dst) => { if (src === racine) dst.classList.add('vrm-ce-zone'); });
      yield* nettoyerParPas(cc); yield;
      const h = cc.outerHTML;
      if (h && h.length <= MAX_HTML && h.includes('vrm-ce-zone')) copieCoque = { html: h, vw: Math.round(vw), vh: Math.round(vh) };
    } catch (_) { copieCoque = null; }
  }
  return {
    v: SCHEMA_COPIE, owner: String(owner), ecran, ctx: String(ctx || ''), t: maintenant, jour: jourIso(maintenant), build: BUILD_COPIE,
    largeur: Math.round(largeur || 0), theme: String(theme || ''), hauteur: Math.round(Math.min(H, racine.getBoundingClientRect().height || 0)),
    html, rangees: indexRangees(racine), cadre: cadre || null, coque: copieCoque, feuilles: feuillesDocument(), drapeaux: drapeauxRacineDe(), dt: SIG_DRAPEAUX,
  };
}

// ── CE QUI SE MONTRE ────────────────────────────────────────────────────────
// La copie brute de CET écran pour CET owner, montrable MAINTENANT (même jour, même largeur à 2 px près), ou null.
export function copieMontrable(c, { owner, ecran, ctx = '', maintenant = Date.now(), largeur = 0 } = {}) {
  if (!c || typeof c !== 'object' || c.v !== SCHEMA_COPIE) return null;
  if (!owner || (!MUT_COMPTE && String(c.owner || '') !== String(owner))) return null;
  if (c.ecran !== ecran) return null;
  if (String(c.ctx || '') !== String(ctx || '')) return null;   // pas la copie EXACTE : aucune
  const t = Number(c.t);
  if (!Number.isFinite(t) || t > maintenant + 60000) return null;
  if (c.jour !== jourIso(maintenant)) return null;
  // (10 déc., chargement-rapide — vidéo de Julien : la copie d'Argent prise le matin par la version d'avant montrait encore
  // « ≥ 102 € » et une autre mise en page, puis l'écran vrai se reformait dessous) Une copie prise par un AUTRE build n'a pas
  // la mise en page de l'écran qui va la remplacer : elle n'est plus montrée (l'attente à la forme de l'écran tient la place).
  // Même règle que la copie peinte avant l'app (src/OuvertureInstantanee.jsx).
  if (!feuillesIci(c)) return null;   // (17 déc.) une autre version : montrée seulement si rien de sa mise en page n'a changé de nom
  if (largeur && c.largeur && Math.abs(c.largeur - largeur) > 2) return null;
  if (typeof c.html !== 'string' || !c.html || c.html.length > MAX_HTML) return null;
  return c;
}
export const ageCopieMin = (c, maintenant = Date.now()) => Math.max(0, Math.floor((maintenant - Number(c && c.t)) / 60000));

// ── LE STOCKAGE (IndexedDB ; une mémoire pour les tests) ────────────────────
export function stockageMemoireCopies() {
  const m = new Map();
  return {
    m,
    async lire(owner, ecran, ctx = '') { const e = m.get(cleCopie(owner, ecran, ctx)); return e && (MUT_COMPTE || e.owner === String(owner)) ? JSON.parse(JSON.stringify(e)) : null; },
    async ecrire(c) { for (const [k, e] of [...m]) if (!MUT_COMPTE && e.owner !== c.owner) m.delete(k); m.set(cleCopie(c.owner, c.ecran, c.ctx), JSON.parse(JSON.stringify(c))); return true; },
    async retirer(owner, ecran, ctx = '') { m.delete(cleCopie(owner, ecran, ctx)); },
    async effacer() { m.clear(); },
  };
}
export function stockageIdbCopies(idb = (typeof indexedDB !== 'undefined' ? indexedDB : null)) {
  let ouverte = null;
  const ouvrir = () => {
    if (!idb) return Promise.resolve(null);
    if (ouverte) return ouverte;
    ouverte = new Promise((ok) => {
      try {
        const rq = idb.open(NOM_BASE, 1);
        rq.onupgradeneeded = () => { try { rq.result.createObjectStore(MAGASIN, { keyPath: 'k' }); } catch (_) {} };
        rq.onsuccess = () => { const db = rq.result; try { db.onversionchange = () => { try { db.close(); } catch (_) {} ouverte = null; }; } catch (_) {} ok(db); };
        rq.onerror = () => ok(null);
        rq.onblocked = () => ok(null);
      } catch (_) { ok(null); }
    }).then((db) => { if (!db) ouverte = null; return db; });
    return ouverte;
  };
  const tx = async (mode, f) => {
    const db = await ouvrir();
    if (!db) return null;
    return new Promise((ok) => {
      try {
        const t = db.transaction(MAGASIN, mode);
        const res = f(t.objectStore(MAGASIN));
        t.oncomplete = () => ok(res);
        t.onerror = () => ok(null);
        t.onabort = () => ok(null);
      } catch (_) { ok(null); }
    });
  };
  return {
    async lire(owner, ecran, ctx = '') {
      const box = { v: null };
      await tx('readonly', (s) => { const rq = s.get(cleCopie(owner, ecran, ctx)); rq.onsuccess = () => { const e = rq.result; box.v = e && (MUT_COMPTE || e.owner === String(owner)) ? e : null; }; return box; });
      return box.v;
    },
    async ecrire(c) {
      const r = await tx('readwrite', (s) => {
        // Un seul compte VRM sur l'appareil : les copies d'un autre owner partent.
        const cur = s.openCursor();
        cur.onsuccess = () => { const x = cur.result; if (!x) return; if (!MUT_COMPTE && (!x.value || x.value.owner !== c.owner)) x.delete(); x.continue(); };
        s.put({ ...c, k: cleCopie(c.owner, c.ecran, c.ctx) });
        return true;
      });
      return !!r;
    },
    async retirer(owner, ecran, ctx = '') { await tx('readwrite', (s) => { s.delete(cleCopie(owner, ecran, ctx)); return true; }); },
    async effacer() {
      try { const db = await ouverte; if (db) db.close(); } catch (_) {}
      ouverte = null;
      if (!idb) return;
      await new Promise((ok) => { try { const rq = idb.deleteDatabase(NOM_BASE); rq.onsuccess = rq.onerror = rq.onblocked = () => ok(); } catch (_) { ok(); } });
    },
  };
}
let _stock = null;
export function stockageCopies() {
  if (_stock) return _stock;
  try { _stock = (typeof indexedDB !== 'undefined' && indexedDB) ? stockageIdbCopies() : stockageMemoireCopies(); } catch (_) { _stock = stockageMemoireCopies(); }
  return _stock;
}
export function poserStockageCopies(s) { _stock = s; }

// ── L'INDEX SYNCHRONE (localStorage) : quels écrans ont une copie, et leur cadre ──
const lsDe = () => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (_) { return null; } };
export function lireIndexCopies(owner, ls = lsDe()) {
  if (!ls || !owner || vueSansCopie()) return {};
  try { const j = JSON.parse(ls.getItem(PREFIXE_INDEX + (MUT_COMPTE ? '' : propreOwner(owner))) || 'null'); return j && typeof j === 'object' && (MUT_COMPTE || j.owner === String(owner)) ? (j.ecrans || {}) : {}; } catch (_) { return {}; }
}
// Ce que l'index sait de la copie de CE contexte (`ctxs` : une entrée par contexte, la plus récente d'abord).
export const copieIndexee = (e, ctx = '') => (e && Array.isArray(e.ctxs) ? e.ctxs.find((x) => String(x.ctx || '') === String(ctx || '')) : null) || null;
// (30 nov., bugs-iphone) L'index dit-il qu'une copie MONTRABLE de cet écran existe (même jour, même largeur à 2 px) ? Sert
// à ne pas montrer un ancien instantané (autre mise en page) le temps que la copie soit relue d'IndexedDB.
export function copieAnnoncee(owner, ecran, { ctx = '', maintenant = Date.now(), largeur = 0, ls = lsDe() } = {}) {
  const e = copieIndexee(lireIndexCopies(owner, ls)[ecran], ctx);
  return !!(e && e.jour === jourIso(maintenant) && (!largeur || Math.abs(Number(e.largeur || 0) - largeur) <= 2));
}
function noterIndex(c, ls = lsDe()) {
  if (!ls) return;
  try {
    for (let i = ls.length - 1; i >= 0; i--) { const k = ls.key(i); if (k && k.startsWith(PREFIXE_INDEX) && k !== PREFIXE_INDEX + (MUT_COMPTE ? '' : propreOwner(c.owner))) ls.removeItem(k); }
    const ecrans = { ...lireIndexCopies(c.owner, ls) };
    if (!String(c.ecran).startsWith('fiche:')) { const moi = { ctx: String(c.ctx || ''), t: c.t, jour: c.jour, largeur: c.largeur, theme: c.theme, coque: !!(c.coque && c.coque.html), build: String(c.build || ''), dt: !!c.dt };
      const autres = ((ecrans[c.ecran] || {}).ctxs || []).filter((x) => x && String(x.ctx || '') !== moi.ctx); const ctxs = [moi, ...autres];
      for (const x of ctxs.slice(MAX_CONTEXTES)) { _memoire.delete(cleCopie(c.owner, c.ecran, x.ctx)); try { Promise.resolve(stockageCopies().retirer(c.owner, c.ecran, x.ctx)).catch(() => {}); } catch (_) {} }
      ecrans[c.ecran] = { ...moi, ctxs: ctxs.slice(0, MAX_CONTEXTES) }; }
    ls.setItem(PREFIXE_INDEX + (MUT_COMPTE ? '' : propreOwner(c.owner)), JSON.stringify({ owner: c.owner, ecrans }));
  } catch (_) {}
}

// Écrire une copie (après capture). Les écritures se suivent ; une copie identique n'est pas réécrite.
// (30 nov., copie fraîche) « Identique » se juge sur TOUT le contenu (une empreinte du texte entier) : avant, la longueur et
// les deux bouts — « À envoyer 2 » devenu « 5 » au milieu de l'écran (même longueur) n'était jamais réécrit, et l'ouverture
// suivante montrait le 2, puis le 5.
export function empreinteTexte(t) {
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  const s = String(t || '');
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 + c, 2246822519) ^ (h2 >>> 13); }
  return s.length + ':' + (h1 >>> 0).toString(36) + ':' + (h2 >>> 0).toString(36);
}
// (30 nov., copie fraîche) La coque rangée (prise la page en haut) porte l'écran TEL QU'IL ÉTAIT alors (`.vrm-ce-zone`) : une
// copie prise plus tard plus bas dans la page (sans coque) y remet son écran, pour que la copie d'avant l'app (la coque) et
// celle de l'app (le html) disent la même chose — sinon la première peinture montrait l'ancien écran, puis l'app le nouveau.
export function coqueAvecEcran(coqueHtml, html) {
  try {
    if (typeof document === 'undefined' || !coqueHtml || !html) return null;
    const tpl = document.createElement('template');   // contenu inerte : aucune image demandée, aucun script
    tpl.innerHTML = coqueHtml;
    const z = tpl.content.querySelector('.vrm-ce-zone');
    if (!z) return null;
    z.innerHTML = html;
    const h = tpl.innerHTML;
    return h && h.length <= MAX_HTML && h.includes('vrm-ce-zone') ? h : null;
  } catch (_) { return null; }
}
const _derniere = new Map();
export async function ecrireCopie(c, stock = stockageCopies()) {
  if (!c || !c.owner || !ecranCopiable(c.ecran) || c.v !== SCHEMA_COPIE || vueSansCopie()) return false;
  const cle = cleCopie(c.owner, c.ecran, c.ctx);
  const empreinte = empreinteTexte(c.html) + '|' + (c.coque ? empreinteTexte(c.coque.html) : '-') + '|' + String(c.build || '');
  if (_derniere.get(cle) === empreinte + c.jour) return true;
  // Prise plus bas dans la page, la copie n'a pas de COQUE : celle du jour, déjà rangée, reste (rien ne la perd), avec l'écran
  // d'aujourd'hui remis dedans.
  if (!c.coque) { try { const old = await stock.lire(c.owner, c.ecran, c.ctx); if (old && old.coque && old.jour === c.jour && old.owner === c.owner) { const h = coqueAvecEcran(old.coque.html, c.html); c = { ...c, coque: h ? { ...old.coque, html: h } : old.coque }; } } catch (_) {} }
  const ok = await stock.ecrire(c).catch(() => false);
  if (ok) { _derniere.set(cle, empreinte + c.jour); noterIndex(c); _memoire.set(cle, c); }   // (31 déc., v19-vitesse) la page garde la plus récente : l'aperçu du prochain toucher
  return !!ok;
}
// Lire la copie montrable (null si aucune, d'un autre owner, d'un autre jour, d'une autre largeur).
export async function lireCopie(owner, ecran, { ctx = '', maintenant = Date.now(), largeur = 0, stock = stockageCopies() } = {}) {
  if (!owner || !ecranCopiable(ecran) || vueSansCopie()) return null;
  const c = await stock.lire(owner, ecran, ctx).catch(() => null);
  return copieMontrable(c, { owner, ecran, ctx, maintenant, largeur });
}
// Tout effacer (déconnexion, changement de compte, aperçu sans abonnement).
export function effacerCopiesEcrans({ ls = lsDe(), stock = null } = {}) {
  if (MUT_COMPTE) return Promise.resolve();
  _derniere.clear();
  _memoire.clear();
  try { if (ls) for (let i = ls.length - 1; i >= 0; i--) { const k = ls.key(i); if (k && k.startsWith(PREFIXE_INDEX)) ls.removeItem(k); } } catch (_) {}
  try { return (stock || stockageCopies()).effacer().catch(() => {}); } catch (_) { return Promise.resolve(); }
}

// (8 déc., cases-fixes-2) PÉRIMER la copie d'UN écran : ce qu'elle montre n'est plus ce que l'écran montrera à la prochaine
// ouverture (une ligne d'état de lecture gardée pour elle, src/EtatLecture.jsx) — sinon la copie peinte, l'écran vrai arrivait
// 71 px plus bas. Elle est réécrite d'un autre jour (`copieMontrable` la refuse) et sortie de l'index ; la prochaine capture la refait.
export async function perimerCopie(owner, ecran, { ls = lsDe(), stock = stockageCopies() } = {}) {
  if (!owner || !ecranCopiable(ecran)) return;
  const ctxs = new Set(['', ...((lireIndexCopies(owner, ls)[ecran] || {}).ctxs || []).map((x) => String(x.ctx || ''))]);   // toutes ses copies, tous contextes
  for (const k of [..._memoire.keys()]) if (k === cleCopie(owner, ecran) || k.startsWith(cleCopie(owner, ecran) + '~')) { _memoire.delete(k); _derniere.delete(k); }
  try { const k = PREFIXE_INDEX + (MUT_COMPTE ? '' : propreOwner(owner)); const j = JSON.parse((ls && ls.getItem(k)) || 'null'); if (j && j.ecrans && j.ecrans[ecran]) { delete j.ecrans[ecran]; ls.setItem(k, JSON.stringify(j)); } } catch (_) {}
  for (const ctx of ctxs) { _derniere.delete(cleCopie(owner, ecran, ctx)); try { const old = await stock.lire(owner, ecran, ctx); if (old) await stock.ecrire({ ...old, jour: 'perimee' }); } catch (_) {} }
}

// ── La mémoire de la page : la copie lue une fois, rendue tout de suite au rendu suivant ──
const _memoire = new Map();
export function copieEnMemoire(owner, ecran, ctx = '') { return _memoire.get(cleCopie(owner, ecran, ctx)) || null; }
export const copiesEnMemoire = (owner) => [..._memoire.values()].filter((c) => c && String(c.owner) === String(owner));
export async function prechargerCopie(owner, ecran, opts = {}) {
  const c = await lireCopie(owner, ecran, opts);
  const cle = cleCopie(owner, ecran, opts.ctx); if (c) _memoire.set(cle, c); else _memoire.delete(cle);
  return c;
}
// Les copies de tous les onglets (au démarrage de la coque : chaque onglet a la sienne prête avant le toucher).
// (31 déc.) Une par contexte rangé (l'index les nomme) : au plus MAX_CONTEXTES par écran.
export async function prechargerCopies(owner, opts = {}) {
  const idx = lireIndexCopies(owner);
  await Promise.all(ECRANS_COPIE.flatMap((e) => ((idx[e] || {}).ctxs || []).map((x) => prechargerCopie(owner, e, { ...opts, ctx: x.ctx }))));
}
