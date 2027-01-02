// ════════════════════════════════════════════════════════════════════════════
//  UN CALCUL GARDÉ ENTRE DEUX VISITES D'UN ÉCRAN (28 déc., lot fluidite — Julien : « l'app fluide »)
//
//  Un `useMemo` vit dans SON écran : on quitte Messages ou le Stock, il est perdu ; on y revient, tout est refait, même
//  quand rien n'a changé. `memoPartage(nom, deps, f)` garde le résultat AU NIVEAU DU MODULE (sous son nom) et le rend
//  tel quel, au même écran revenu ou à une autre instance du même écran, tant que :
//    · chaque entrée de `deps` est la MÊME (Object.is) — le contrat d'un `useMemo` : l'appelant liste TOUT ce que `f` lit ;
//    · aucune clé du stockage de l'appareil LUE par `f` n'a été écrite depuis (src/versionDonnees.js, comme src/memoLu.js) ;
//    · les tables gardées en mémoire de module n'ont pas bougé (`versionMemoire`) ;
//    · le jour n'a pas changé et le calcul a moins de 10 min (un calcul qui dit « aujourd'hui » ou « depuis 12 h » ne
//      survit ni à minuit ni à l'heure qui passe).
//  Sinon `f` est refait — le calcul lui-même ne change pas d'une ligne : seul le moment où il tourne change.
//  `stableParContenu(nom, v)` : la valeur d'avant tant que le CONTENU est le même (une lecture relue à l'identique garde
//  l'identité d'avant, et les calculs qui la lisent ne repartent pas). Contenu différent ⇒ la valeur neuve, comme avant.
//  Une valeur gardée par utilisateur : le nom porte l'identité du vendeur (l'appelant la met dedans).
//  Compteurs de banc (`window.__vrmPartage[nom]` : { faits, repris }) — rien n'est compté chez le vendeur sans eux.
//  Prouvé par scripts/audit-memo-partage.cjs (il EXÉCUTE ce module).
// ════════════════════════════════════════════════════════════════════════════
import { suivreStockage, stockageInchange, versionMemoire, noterCles } from './versionDonnees.js';

const PLACES = 4;                       // les entrées gardées par nom (plusieurs instances aux entrées différentes)
const DUREE_MS = 10 * 60 * 1000;        // au-delà, refait (un calcul qui lit l'heure — « depuis 12 h » — ne vieillit pas plus)
const gardes = new Map();               // nom → [{ deps, val, lu, jour }] (la plus récente d'abord)
const contenus = new Map();             // nom → [{ v, txt, egales }] (la plus récente d'abord)

const jourLocal = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
const memes = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
function compter(nom, quoi) {
  try { const w = typeof window !== 'undefined' ? window : null; const C = w && w.__vrmPartage; if (!C) return; const c = C[nom] || (C[nom] = { faits: 0, repris: 0 }); c[quoi] += 1; } catch (_) { /* un compteur ne casse rien */ }
}

export function memoPartage(nom, deps, f) {
  const l = gardes.get(nom) || [];
  const j = jourLocal();
  for (let i = 0; i < l.length; i++) {
    const g = l[i];
    if (g.jour === j && g.mem === versionMemoire() && Date.now() - g.at < DUREE_MS && memes(g.deps, deps) && stockageInchange(g.lu)) {
      if (i) { l.splice(i, 1); l.unshift(g); }
      noterCles(g.lu);
      compter(nom, 'repris');
      return g.val;
    }
  }
  const { r, lu } = suivreStockage(f);
  gardes.set(nom, [{ deps: deps.slice(), val: r, lu, jour: j, mem: versionMemoire(), at: Date.now() }, ...l].slice(0, PLACES));
  compter(nom, 'faits');
  return r;
}

// Le `useMemo` gardé entre les visites : mêmes `deps` qu'un `useMemo`.
export function useMemoPartage(nom, f, deps) {
  // Le nom et les dépendances suffisent : `memoPartage` rend la même identité tant qu'elles ne changent pas.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return memoPartage(nom, deps, f);
}

// Le texte EXACT d'une donnée simple : deux textes égaux ⇔ deux contenus égaux (et le même ordre de parcours). JSON seul
// confondrait `undefined` et l'absence, `NaN` et `null`, `-0` et `0`, une Map et `{}` : ils sont écrits à part. Une Map ou un
// Set n'est accepté qu'avec des clés et des valeurs SIMPLES (texte, nombre…) : un `has(objet)` dépend de l'identité de
// l'objet, pas de son contenu. Tout le reste (Date, fonction, classe, Map d'objets) refuse ⇒ pas de comparaison.
const MARQUE = '\u0000vrm:';
const simple = (x) => x === null || ['string', 'number', 'boolean', 'undefined'].includes(typeof x);
function texteExact(v) {
  return JSON.stringify(v, function (k, x) {
    const brut = this[k];   // la valeur AVANT `toJSON` (une Date se voit ici)
    if (brut === undefined) return MARQUE + 'u';
    if (typeof brut === 'number') return Number.isFinite(brut) && !Object.is(brut, -0) ? brut : MARQUE + String(Object.is(brut, -0) ? '-0' : brut);
    if (typeof brut === 'function' || typeof brut === 'symbol' || typeof brut === 'bigint') throw new Error('pas simple');
    if (typeof brut === 'string') return brut.startsWith(MARQUE) ? MARQUE + 's' + brut : brut;
    if (brut instanceof Set) { const l = [...brut]; if (!l.every(simple)) throw new Error('pas simple'); return { [MARQUE + 'Set']: l }; }
    if (brut instanceof Map) { const l = [...brut.entries()]; if (!l.every(([c]) => simple(c))) throw new Error('pas simple'); return { [MARQUE + 'Map']: l }; }
    if (brut && typeof brut === 'object' && !Array.isArray(brut)) {
      const p = Object.getPrototypeOf(brut);
      if (p !== Object.prototype && p !== null) throw new Error('pas simple');
    }
    return x;
  });
}

// La valeur d'avant (même identité) quand `v` a le même contenu exact — pour une lecture relue (objets et listes simples).
// `undefined` et `null` passent tels quels (trois états : on attend, pas su, lu) ; une donnée qui n'est pas simple aussi.
// `sauf` : des clés du PREMIER niveau qui ne comptent pas (l'heure de la lecture, `at`) — l'objet gardé garde LES SIENNES :
// l'appelant qui a besoin de la valeur fraîche de ces clés la lit sur la valeur neuve, pas sur celle rendue ici.
export function stableParContenu(nom, v, { sauf = null } = {}) {
  if (v === undefined || v === null || typeof v !== 'object') return v;
  const l = contenus.get(nom) || [];
  for (const a of l) if (a.v === v || a.egales.has(v)) return a.v;   // déjà vue (un écran qui la repasse à chaque rendu)
  let txt;
  try {
    const sans = Array.isArray(sauf) && sauf.length && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype
      ? Object.fromEntries(Object.entries(v).filter(([c]) => !sauf.includes(c))) : v;
    txt = texteExact(sans);
  } catch (_) { return v; }
  for (const a of l) if (a.txt === txt) { a.egales.add(v); compter(nom, 'repris'); return a.v; }
  contenus.set(nom, [{ v, txt, egales: new WeakSet() }, ...l].slice(0, PLACES));   // plusieurs écrans montés à la fois
  return v;
}

// Une LISTE refaite à chaque rendu par son écran (ex. les conversations que Messages passe à ses fils) : la liste d'avant
// quand chaque élément a les mêmes clés et, pour chaque clé, la même valeur (même objet, ou même contenu exact pour une
// petite valeur refaite : la paire, l'offre). Le moindre écart ⇒ la liste neuve, comme avant. Hors d'une liste : tel quel.
const listes = new Map();   // nom → liste gardée
// (1er janv. 2027) Comparées DIRECTEMENT, plus par deux textes : ~400 conversations à chaque rendu de Messages coûtaient 77 ms (×4) rien
// qu'à les écrire. Les mêmes règles que `texteExact` : ce qui n'est pas simple (Date, fonction, classe, Set d'objets) n'est jamais égal ;
// l'ordre des clés compte ; `undefined` ≠ absent ; NaN = NaN ; -0 ≠ 0.
function memeContenu(x, y, fond) {
  if (Object.is(x, y)) return typeof x !== 'function' && typeof x !== 'symbol' && typeof x !== 'bigint';
  if (!x || !y || typeof x !== 'object' || typeof y !== 'object' || fond > 40) return false;
  const p = Object.getPrototypeOf(x);
  if (p !== Object.getPrototypeOf(y)) return false;
  if (Array.isArray(x)) { if (!Array.isArray(y) || x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (!memeContenu(x[i], y[i], fond + 1)) return false; return true; }
  if (x instanceof Set || x instanceof Map) {
    if (x.size !== y.size) return false;
    const a = [...x], b = [...y];
    if (x instanceof Set) return a.every((v, i) => simple(v) && Object.is(v, b[i]));
    return a.every(([c, v], i) => simple(c) && Object.is(c, b[i][0]) && memeContenu(v, b[i][1], fond + 1));
  }
  if (p !== Object.prototype && p !== null) return false;
  const kx = Object.keys(x), ky = Object.keys(y);
  if (kx.length !== ky.length) return false;
  for (let i = 0; i < kx.length; i++) if (kx[i] !== ky[i] || !memeContenu(x[kx[i]], y[kx[i]], fond + 1)) return false;
  return true;
}
function egalValeur(x, y) { return Object.is(x, y) || memeContenu(x, y, 0); }
function egalElement(x, y) {
  if (Object.is(x, y)) return true;
  if (!x || !y || typeof x !== 'object' || typeof y !== 'object' || Object.getPrototypeOf(x) !== Object.prototype || Object.getPrototypeOf(y) !== Object.prototype) return false;
  const kx = Object.keys(x), ky = Object.keys(y);
  if (kx.length !== ky.length) return false;
  for (let i = 0; i < kx.length; i++) if (kx[i] !== ky[i] || !egalValeur(x[kx[i]], y[kx[i]])) return false;
  return true;
}
export function stableListe(nom, l) {
  if (!Array.isArray(l)) return l;
  const a = listes.get(nom);
  if (a === l) return l;
  if (Array.isArray(a) && a.length === l.length && l.every((x, i) => egalElement(a[i], x))) { compter(nom, 'repris'); return a; }
  listes.set(nom, l);
  return l;
}

export const __texteExact = texteExact;   // audit seulement

// Banc / audit : tout oublier.
export function oublierMemoPartage() { gardes.clear(); contenus.clear(); listes.clear(); }
