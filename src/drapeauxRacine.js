// ════════════════════════════════════════════════════════════════════════════
//  LES DRAPEAUX DE RACINE (19 nov., « ça charge beaucoup trop lentement entre les onglets »).
//
//  Une règle « .vrm-main:has(.vrm-fu-colis) .x » fait de `.vrm-main` une ancre que le navigateur restyle EN ENTIER
//  (tous ses descendants) à la moindre modification du DOM qui touche un mot d'un argument de `:has()` — mesuré : tout
//  le document, 13 000 éléments sur Achats, 0,8 à 2,3 s au ×4 (scripts/alleger-has.cjs, banc onglets-trace).
//  `scripts/alleger-has.cjs --ecrire` remplace dans les feuilles chaque `:has(ARG)` porté par html, body, #root,
//  `.vrm-app-shell` ou `.vrm-main` par un ATTRIBUT `data-vrm-<mot>` de cette ancre, et écrit la table
//  (src/drapeauxRacine.table.js). Ce module pose les attributs : pour chaque drapeau, l'ancre porte `data-vrm-<mot>` si et
//  seulement si elle correspond à `:has(ARG)` — la question est posée au navigateur lui-même (`element.matches`), donc la même
//  réponse que la règle d'avant. Un attribut qui change n'invalide que les descendants nommés par SES règles.
//
//  QUAND : à l'import (avant le premier rendu), puis à chaque modification du DOM qui PEUT changer une réponse — un
//  élément ajouté ou retiré qui porte (ou contient) une classe, un attribut ou un identifiant nommé par un argument,
//  ou un de ces attributs qui change. Les autres modifications ne coûtent qu'un filtre. L'observateur répond avant
//  l'image suivante (micro-tâche) ; un écran qui se MESURE dans son effet de mise en page appelle d'abord
//  `rafraichirDrapeaux()` (src/AttenteEcran.jsx le fait pour chaque écran) : les mots sont justes avant la mesure.
//  Table vide (aucune feuille réécrite) : ce module ne fait rien, n'observe rien.
// ════════════════════════════════════════════════════════════════════════════
import { DRAPEAUX } from './drapeauxRacine.table.js';

export const ATTR_DRAPEAUX = 'data-vrm';   // l'attribut d'un drapeau : data-vrm-<mot> (« data-vrm-d5 »)
const elementsDe = (a) => {
  try {
    if (a === 'html') return [document.documentElement];
    if (a === 'body') return document.body ? [document.body] : [];
    return [...document.querySelectorAll(a)];
  } catch (_) { return []; }
};
// Ce qu'un argument nomme : classes, attributs, identifiants. (Aucun argument de racine ne repose sur une balise seule
// ou un état — :checked, :hover — ; `alleger-has --prouve` le vérifie sur la table.)
export function motsDe(s) {
  const nu = String(s || '').replace(/"[^"]*"|'[^']*'/g, '""');
  return { classes: [...nu.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]), attributs: [...nu.matchAll(/\[\s*([a-zA-Z_][\w-]*)/g)].map((m) => m[1]), ids: [...nu.matchAll(/#(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]) };
}
const CLASSES = new Set(), ATTRIBUTS = new Set(), IDS = new Set();
for (const d of DRAPEAUX) { const m = motsDe(d.s); m.classes.forEach((x) => CLASSES.add(x)); m.attributs.forEach((x) => ATTRIBUTS.add(x)); m.ids.forEach((x) => IDS.add(x)); const a = motsDe(d.a); a.classes.forEach((x) => CLASSES.add(x)); a.ids.forEach((x) => IDS.add(x)); }
const echapper = (x) => { try { return CSS.escape(x); } catch (_) { return x; } };
const UNION = [...[...CLASSES].map((c) => '.' + echapper(c)), ...[...ATTRIBUTS].map((a) => '[' + a + ']'), ...[...IDS].map((i) => '#' + echapper(i))].join(',');
const PAR_ANCRE = new Map();
for (const d of DRAPEAUX) { if (!PAR_ANCRE.has(d.a)) PAR_ANCRE.set(d.a, []); PAR_ANCRE.get(d.a).push(d); }

let evaluations = 0;
// Pose les mots, maintenant. Rend le nombre d'ancres dont l'attribut a changé.
export function evaluerDrapeaux() {
  if (!DRAPEAUX.length || typeof document === 'undefined') return 0;
  let change = 0; evaluations++;
  for (const [a, liste] of PAR_ANCRE) {
    for (const el of elementsDe(a)) {
      for (const d of liste) {
        let oui = false;
        try { oui = el.matches(':has(' + d.s + ')'); } catch (_) { /* `:has` inconnu ici : la règle d'avant ne s'appliquait pas non plus */ }
        const nom = ATTR_DRAPEAUX + '-' + d.m;
        if (oui !== el.hasAttribute(nom)) { change++; if (oui) el.setAttribute(nom, ''); else el.removeAttribute(nom); }
      }
    }
  }
  return change;
}
// (31 déc., vitesse ressentie — Julien : « l'application est encore beaucoup trop lente ») UNE MODIFICATION NE REPOSE QUE CE
// QU'ELLE PEUT CHANGER. Avant, la moindre modification concernée (une rangée de plus au défilement, une photo arrivée) reposait
// les 137 drapeaux sur TOUTES leurs ancres — dont chaque rangée de liste (`.n-rangee`, `.vrm-sale-row`…) : mesuré 390 ms de
// `matches(':has(…)')` en 3 s de défilement de Ventes à 1512 (CPU ×1), des tâches de 180 à 360 ms toutes les 150 ms.
// Maintenant, pour les modifications observées :
//   · seuls les drapeaux dont un MOT (classe, attribut, identifiant de l'argument OU de l'ancre) est touché sont reposés — un
//     drapeau dont aucun mot n'a bougé garde sa réponse (`:has()` ne dépend que de ces mots : aucun argument ne repose sur une
//     balise seule ni sur un état, `alleger-has --prouve`) ;
//   · pour une ancre « locale » (un composé de classes/attributs, argument sans `+`/`~` : ce qu'il demande est DANS l'ancre), seules
//     les ancres où la modification a eu lieu (la cible et ses ancêtres) ou qui viennent d'arriver sont reposées — `:has()` ne
//     regarde que les descendants ; les ancres de racine, à structure (`>`, `:nth-child`) ou à argument frère, partout, comme avant.
// La passe complète (`evaluerDrapeaux`) reste : à l'import, au DOMContentLoaded. `window.__VRM_DRAPEAUX_VERIF = true` refait la
// passe complète après chaque passe ciblée et compte ce qu'elle aurait changé (`__vrmDrapeaux().ecarts`, doit rester 0).
const RACINES = new Set(['html', 'body', '#root', '.vrm-app-shell', '.vrm-main']);
const FLAGS = DRAPEAUX.map((d) => {
  const m = motsDe(d.s), a = motsDe(d.a);
  const classes = new Set([...m.classes, ...a.classes]), attributs = new Set([...m.attributs, ...a.attributs]), ids = new Set([...m.ids, ...a.ids]);
  const locale = !RACINES.has(d.a) && !/[\s>+~:()]/.test(d.a.replace(/\[[^\]]*\]/g, '')) && !/^\s*[+~]/.test(d.s);
  return { d, classes, attributs, ids, locale };
});
let ecarts = 0;
// (2 janv. 2027, vitesse) UN SEUL PARCOURS PAR MORCEAU ARRIVÉ OU RETIRÉ. Un écran gardé qui revient est un seul nœud de plusieurs milliers
// d'éléments : chaque drapeau y cherchait ses mots à son tour (137 `querySelector`, 0,25 à 0,3 s à chaque toucher d'onglet, 390 ×4). Ses mots
// sont relevés UNE fois (`UNION` : exactement les mots de tous les drapeaux), puis rendus à leurs drapeaux par `PAR_MOT`. Même réponse.
const PAR_MOT = new Map();
FLAGS.forEach((f, i) => { const poser = (k) => { if (!PAR_MOT.has(k)) PAR_MOT.set(k, []); PAR_MOT.get(k).push(i); }; f.classes.forEach((c) => poser('.' + c)); f.attributs.forEach((x) => poser('[' + x.toLowerCase())); f.ids.forEach((x) => poser('#' + x)); });
const relever = (e, mots) => {
  for (const c of e.classList) if (PAR_MOT.has('.' + c)) mots.add('.' + c);
  for (const x of e.getAttributeNames()) if (PAR_MOT.has('[' + x)) mots.add('[' + x);
  if (e.id && PAR_MOT.has('#' + e.id)) mots.add('#' + e.id);
};
// null = pas su (un sélecteur refusé) : tous les drapeaux sont reposés, comme avant.
function motsPortes(n) {
  const mots = new Set();
  try { relever(n, mots); for (const e of n.querySelectorAll(UNION)) relever(e, mots); } catch (_) { return null; }
  return mots;
}
function evaluerSelon(records) {
  if (!DRAPEAUX.length || typeof document === 'undefined') return 0;
  const touches = new Array(FLAGS.length).fill(false); let nTouches = 0;
  const toucher = (i) => { if (!touches[i]) { touches[i] = true; nTouches++; } };
  const cibles = new Set(), arrives = [];
  for (const r of records) {
    if (r.target && r.target.nodeType === 1) cibles.add(r.target);
    if (r.type === 'attributes') {
      const nom = r.attributeName;
      if (nom === 'class') {
        const av = new Set(String(r.oldValue || '').split(/\s+/)), ap = new Set(String(r.target.getAttribute('class') || '').split(/\s+/));
        for (let i = 0; i < FLAGS.length; i++) if (!touches[i]) for (const c of FLAGS[i].classes) if (av.has(c) !== ap.has(c)) { toucher(i); break; }
      } else if (nom === 'id') {
        const av = r.oldValue || '', ap = r.target.getAttribute('id') || '';
        for (let i = 0; i < FLAGS.length; i++) if (!touches[i] && (FLAGS[i].ids.has(av) || FLAGS[i].ids.has(ap))) toucher(i);
      } else for (let i = 0; i < FLAGS.length; i++) if (!touches[i] && FLAGS[i].attributs.has(nom)) toucher(i);
      continue;
    }
    const noeuds = [];
    for (const n of r.addedNodes) if (n.nodeType === 1) { noeuds.push(n); arrives.push(n); }
    for (const n of r.removedNodes) if (n.nodeType === 1) noeuds.push(n);
    for (const n of noeuds) { if (nTouches === FLAGS.length) break; const mots = motsPortes(n); if (mots === null) { for (let i = 0; i < FLAGS.length; i++) toucher(i); break; } if (!mots.size) continue; for (const k of mots) for (const i of PAR_MOT.get(k) || []) toucher(i); }
  }
  if (!nTouches) return 0;
  evaluations++;
  // Les ancres locales à reposer, par sélecteur d'ancre : la cible et ses ancêtres, et ce qui vient d'arriver.
  const locales = new Map();
  const ancresLocales = (a) => {
    if (locales.has(a)) return locales.get(a);
    const L = new Set();
    try {
      for (const t of cibles) for (let e = t.closest(a); e; e = e.parentElement ? e.parentElement.closest(a) : null) L.add(e);
      for (const n of arrives) { if (n.matches(a)) L.add(n); for (const e of n.querySelectorAll(a)) L.add(e); }
    } catch (_) { for (const e of elementsDe(a)) L.add(e); }
    locales.set(a, L); return L;
  };
  let change = 0;
  for (let i = 0; i < FLAGS.length; i++) {
    if (!touches[i]) continue;
    const { d, locale } = FLAGS[i]; const nom = ATTR_DRAPEAUX + '-' + d.m;
    for (const el of (locale ? ancresLocales(d.a) : elementsDe(d.a))) {
      let oui = false;
      try { oui = el.matches(':has(' + d.s + ')'); } catch (_) { /* `:has` inconnu ici : la règle d'avant ne s'appliquait pas non plus */ }
      if (oui !== el.hasAttribute(nom)) { change++; if (oui) el.setAttribute(nom, ''); else el.removeAttribute(nom); }
    }
  }
  try { if (window.__VRM_DRAPEAUX_VERIF) { const e = evaluerDrapeaux(); evaluations--; ecarts += e; if (e) console.warn('[drapeaux] passe ciblée incomplète :', e); } } catch (_) {}
  return change;
}
let observateur = null;
// À appeler avant une MESURE faite dans le même rendu validé qu'un changement du DOM (l'observateur, lui, ne répond
// qu'à la micro-tâche suivante). Ne coûte rien quand rien de concerné n'a changé.
export function rafraichirDrapeaux() {
  if (!observateur) return 0;
  let r = []; try { r = observateur.takeRecords(); } catch (_) {}
  return r.length ? evaluerSelon(r) : 0;
}
export function demarrerDrapeaux() {
  if (!DRAPEAUX.length || observateur || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  evaluerDrapeaux();
  observateur = new MutationObserver((records) => { evaluerSelon(records); });
  observateur.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'id', ...ATTRIBUTS] });
  // `<body>` peut ne pas exister encore à l'import (script en tête) : une passe quand le document est là.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => evaluerDrapeaux(), { once: true });
  try { window.__vrmDrapeaux = () => ({ n: DRAPEAUX.length, evaluations, ecarts }); } catch (_) {}
}
demarrerDrapeaux();
