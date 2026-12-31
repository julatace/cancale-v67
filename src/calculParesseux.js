// ════════════════════════════════════════════════════════════════════════════
//  CALCUL PARESSEUX (24 nov., `claude/vitesse-ecran-montre` — Julien : « l'app est bien trop lente »).
//  Récit : docs/passation/2026-11-24-vitesse-ecran-montre.md.
//
//  Chaque écran monte SA `Comptabilite`, qui recalculait à neuf TOUS ses gros `useMemo`, y compris ceux d'un autre écran
//  (les colis à retirer sur Annonces, les retours sur Achats). Un calcul « paresseux » rend la MÊME valeur que le `useMemo`
//  (même fonction, mêmes dépendances, même identité tant qu'elles ne changent pas) mais ne tourne qu'au PREMIER accès à
//  l'une de ses propriétés : un écran qui ne la lit pas ne la paie pas. Rien n'est deviné : quand un lecteur la lit, il lit
//  la valeur complète (jamais un `[]` ni un `0` de remplacement).
//
//  Le compteur `window.__vrmCalculs[nom][ecran]` (calculs faits, par écran) sert la garde
//  `scripts/bancs/calculs-ecran-montre.cjs` : 0 hors des écrans qui lisent le calcul.
// ════════════════════════════════════════════════════════════════════════════
import { useMemo, useRef } from 'react';

export function compterCalcul(nom, ecran) {
  try {
    const w = typeof window !== 'undefined' ? window : null; if (!w) return;
    const C = w.__vrmCalculs || (w.__vrmCalculs = {});
    const c = C[nom] || (C[nom] = {});
    const e = String(ecran || '?');
    c[e] = (c[e] || 0) + 1;
    if (w.__vrmCalculsPile) (w.__vrmPiles || (w.__vrmPiles = [])).push([nom, e, String(new Error().stack || '').split('\n').slice(2, 9).join(' < ')]);   // banc : QUI l'a lu
  } catch (_) { /* un compteur ne casse jamais l'écran */ }
}

// Un objet dont chaque lecture (propriété, `in`, clés, étalement) déclenche le calcul, une fois.
// `fn` doit rendre un OBJET (jamais `null`, un nombre ou une liste : un `Array.isArray` sur le mandataire dirait faux).
// (24 nov., vitesse-lectures-toucher) Le temps passé, par calcul et par écran (`window.__vrmCalculsMs`, lu par le banc).
export function compterDuree(nom, ecran, ms) {
  try {
    const w = typeof window !== 'undefined' ? window : null; if (!w || !w.__vrmCalculs) return;
    const C = w.__vrmCalculsMs || (w.__vrmCalculsMs = {}); const c = C[nom] || (C[nom] = {}); const e = String(ecran || '?');
    c[e] = Math.round(((c[e] || 0) + ms) * 10) / 10;
  } catch (_) { /* un compteur ne casse jamais l'écran */ }
}
const maintenantMs = () => { try { return performance.now(); } catch (_) { return Date.now(); } };
export function paresseux(fn, nom, ecran) {
  let fait = false, v;
  const val = () => {
    if (!fait) {
      const t0 = maintenantMs(); v = fn(); fait = true; compterCalcul(nom, ecran); compterDuree(nom, ecran, maintenantMs() - t0);
      if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new Error(`calculParesseux « ${nom} » : un objet était attendu`);
    }
    return v;
  };
  return new Proxy({}, {
    get: (_, k) => val()[k],
    has: (_, k) => k in val(),
    ownKeys: () => Reflect.ownKeys(val()),
    getOwnPropertyDescriptor: (_, k) => { const d = Reflect.getOwnPropertyDescriptor(val(), k); if (d) d.configurable = true; return d; },
    set: () => false,
    defineProperty: () => false,
    deleteProperty: () => false,
  });
}

// Le `useMemo` paresseux : même liste de dépendances qu'un `useMemo`, le calcul tourne au premier accès.
export function useMemoParesseux(fn, deps, nom, ecran) {
  // (24 nov., vitesse-lectures-toucher) Banc seulement (`window.__vrmCalculsDeps`, CALCULS=deps) : à chaque calcul fait, les
  // dépendances qui ont CHANGÉ depuis le calcul précédent (leur rang dans la liste) — pour savoir quelle donnée le relance.
  const avant = useRef(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => paresseux(() => { noterDeps(nom, ecran, avant, deps); const sonde = globalThis.__vrmSondeMemos; const t0 = sonde ? performance.now() : 0; const r = fn(); if (sonde) sonde(fn, deps, performance.now() - t0, false, nom); return r; }, nom, ecran), deps);
}
function noterDeps(nom, ecran, avant, deps) {
  try {
    const w = typeof window !== 'undefined' ? window : null;
    if (w && w.__vrmCalculsDeps) { const a = avant.current; (w.__vrmDeps || (w.__vrmDeps = [])).push([nom, String(ecran || '?'), a ? deps.map((d, i) => (Object.is(d, a[i]) ? -1 : i)).filter((i) => i >= 0).join(',') : 'premier']); }
    avant.current = deps;
  } catch (_) { /* un compteur ne casse jamais l'écran */ }
}

// La même chose pour une valeur qui n'est pas un objet simple (une `Map`, une liste) : rend une FONCTION de lecture,
// même identité tant que les dépendances ne changent pas ; le calcul tourne au premier appel, une fois.
export function lecteurParesseux(fn, nom, ecran) {
  let fait = false, v;
  return () => { if (!fait) { const t0 = maintenantMs(); v = fn(); fait = true; compterCalcul(nom, ecran); compterDuree(nom, ecran, maintenantMs() - t0); } return v; };
}
export function useLecteurParesseux(fn, deps, nom, ecran) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => lecteurParesseux(fn, nom, ecran), deps);
}

// ── (24 nov., vitesse-lectures-toucher) UNE DONNÉE RELUE À L'IDENTIQUE GARDE SON IDENTITÉ ──────────────────────────────
// Mesuré à la 1re visite d'Achats (banc vitesse-iphone, CALCULS=deps, volume de Julien) : `pickupUnion` était refait 5 fois
// par écran monté, et 3 de ces 5 fois ses entrées n'avaient changé que d'IDENTITÉ — un `Set` de n° relu à l'identique
// (`suivisEnvoyes`, `txSuivisColis`), une liste recalculée sur les mêmes commandes (`vintedToPickup`), une clé synchronisée
// relue telle quelle (`collected`, `pickupDone`). Ce test rend VRAI seulement quand le CONTENU est le même ; dans le doute
// (forme inconnue, contenu illisible), FAUX : la nouvelle valeur passe, comme avant. Rien n'est deviné.
// (25 nov., à froid) PENDANT L'ARRIVÉE DU PREMIER NUAGE, on ne compare pas : tout change de toute façon (l'appareil passe de
// « rien » aux données), et comparer coûtait à l'ouverture (AB, récit §8 ter). La comparaison sert APRÈS le premier
// chargement complet (`nuageCharge()`, posé par App.jsx juste après `onCloudReady`) : un écran qui se monte, une relecture.
let _nuageCharge = false;
export function nuageCharge() { _nuageCharge = true; }
// (28 déc., vitesse-ventes) `JSON.stringify(a) === JSON.stringify(b)`, sans fabriquer les textes : true / false quand la réponse est
// SÛREMENT celle des deux textes, `undefined` sinon (l'appelant les fabrique alors). Le texte d'un tableau ou d'un objet se relit d'une
// seule façon : deux textes égaux ont les mêmes éléments, les mêmes clés dans le même ordre, et des valeurs aux textes égaux. Donc :
//   · valeurs sûres : texte, booléen, null, nombre fini (−0 et 0 s'écrivent « 0 ») — égales ⇔ mêmes textes ;
//   · une paire de valeurs sûrement différente, au même rang (ou à la même clé), suffit : les textes diffèrent ;
//   · des tableaux de longueurs différentes ont des textes différents (chaque élément s'écrit, au moins « null ») ;
//   · des clés autrement nommées ou rangées : différents, si chaque valeur s'ÉCRIT (une valeur `undefined`, une fonction, un objet à
//     `toJSON` peuvent faire disparaître une clé — alors pas tranché) ;
//   · pas tranché : nombre non fini, `undefined`, fonction, symbole, grand entier, date, Map, Set, instance, `toJSON`, plus de 200 niveaux.
const PROTO_OBJET = Object.prototype;
const objetSimple = (x) => x !== null && typeof x === 'object' && !Array.isArray(x) && Object.getPrototypeOf(x) === PROTO_OBJET && !Object.prototype.hasOwnProperty.call(x, 'toJSON');
const sEcrit = (v) => v === null || typeof v === 'string' || typeof v === 'boolean' || typeof v === 'number' || Array.isArray(v) || objetSimple(v);
export function egalCommeJson(a, b, prof = 0) {
  if (prof > 200) return undefined;
  const ta = typeof a, tb = typeof b;
  if (a === null || b === null || ta !== 'object' || tb !== 'object') {
    const sur = (x, t) => x === null || t === 'string' || t === 'boolean' || (t === 'number' && Number.isFinite(x));
    if (!sur(a, ta) || !sur(b, tb)) return undefined;
    return a === b;
  }
  const aa = Array.isArray(a), ab = Array.isArray(b);
  if (aa || ab) {
    if (!(aa && ab)) return undefined;
    if (a.length !== b.length) return false;
    let doute = false;
    for (let i = 0; i < a.length; i++) { const r = egalCommeJson(a[i], b[i], prof + 1); if (r === false) return false; if (r === undefined) doute = true; }
    return doute ? undefined : true;
  }
  if (!objetSimple(a) || !objetSimple(b)) return undefined;
  const ka = Object.keys(a), kb = Object.keys(b);
  let memes = ka.length === kb.length;
  for (let i = 0; memes && i < ka.length; i++) if (ka[i] !== kb[i]) memes = false;
  if (!memes) {
    for (const k of ka) if (!sEcrit(a[k])) return undefined;
    for (const k of kb) if (!sEcrit(b[k])) return undefined;
    return false;
  }
  let doute = false;
  for (const k of ka) { const r = egalCommeJson(a[k], b[k], prof + 1); if (r === false) { if (sEcrit(a[k]) && sEcrit(b[k])) return false; doute = true; } else if (r === undefined) doute = true; }
  return doute ? undefined : true;
}
export function memeContenu(a, b) {
  if (Object.is(a, b)) return true;
  if (!_nuageCharge) return false;
  if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object') return false;
  try {
    if (a instanceof Set || b instanceof Set) {
      if (!(a instanceof Set && b instanceof Set) || a.size !== b.size) return false;
      for (const x of a) if (!b.has(x)) return false;
      return true;
    }
    if (a instanceof Map || b instanceof Map) return false;
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!(Array.isArray(a) && Array.isArray(b)) || a.length !== b.length) return false;
      for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;   // mêmes éléments, mêmes objets
      return true;
    }
    if (Object.getPrototypeOf(a) !== Object.prototype || Object.getPrototypeOf(b) !== Object.prototype) return false;
    // Pas le même nombre de clés ⇒ différent, sans rien sérialiser (à l'ouverture, `{}` puis la fiche du nuage : le texte
    // entier des fiches n'est pas fabriqué pour rien, une fois par écran qui l'écoute).
    if (Object.keys(a).length !== Object.keys(b).length) return false;
    // objet simple (une clé synchronisée) : même texte = même contenu. (28 déc., vitesse-ventes) Comparé d'abord SANS fabriquer les deux
    // textes (`egalCommeJson` : la même réponse que les deux textes, sortie au premier écart) ; un cas qu'il ne sait pas trancher
    // exactement (date, valeur non finie, `undefined`, `toJSON`…) repasse par les deux textes, comme avant.
    const r = egalCommeJson(a, b, 0);
    return r !== undefined ? r : JSON.stringify(a) === JSON.stringify(b);
  } catch (_) { return false; }
}
// La valeur d'avant tant que le contenu ne change pas (même identité ⇒ les calculs qui la lisent ne repartent pas).
export function useMemeContenu(v) {
  const r = useRef(v);
  if (!Object.is(r.current, v) && !memeContenu(r.current, v)) r.current = v;
  return r.current;
}

// ── (24 nov., vitesse-lectures-toucher) UN CALCUL DE RENDU REFAIT SEULEMENT QUAND SES DONNÉES CHANGENT ──────────────────
// `cartesColis` et `listeEnvoyes` (src/ecrans/Comptabilite.jsx) étaient refaits à CHAQUE rendu (une fois par rendu, la
// mémoire tombait à la fin de la tâche) : mesuré à la 1re visite d'Achats, 13 à 18 fois par écran. Ici la valeur est gardée
// tant que la VERSION DES DONNÉES qu'il lit ne change pas : `cle()` rend la liste de tout ce que le calcul lit dans le
// composant (états, `useMemo`, propriétés — la liste est vérifiée par `scripts/audit-calcul-par-version.cjs`, qui refait
// l'analyse des lectures : une donnée lue absente de la liste ⇒ rouge). Une seule de ces identités qui change ⇒ recalcul.
// Et au plus `dureeMs` (60 s) : le calcul lit l'heure (« dernier jour demain », jours restants) — jamais plus vieux qu'avant
// d'une minute. Rend une FONCTION de lecture (comme avant), même valeur pour tous ses appels tant que rien ne change.
export function useCalculParVersion(fn, cle, nom, ecran, { dureeMs = 60000 } = {}) {
  const r = useRef(null);
  return () => {
    const k = cle(); const e = r.current; const t = Date.now();
    if (e && t - e.at < dureeMs && e.k.length === k.length && e.k.every((x, i) => Object.is(x, k[i]))) return e.v;
    try { const w = typeof window !== 'undefined' ? window : null; if (w && w.__vrmCalculsDeps) (w.__vrmDeps || (w.__vrmDeps = [])).push([nom, String(ecran || '?'), !e ? 'premier' : e.k.length !== k.length ? 'longueur' : (k.map((x, i) => (Object.is(x, e.k[i]) ? -1 : i)).filter((i) => i >= 0).join(',') || 'temps')]); } catch (_) {}
    const t0 = maintenantMs(); const v = fn(); compterDuree(nom, ecran, maintenantMs() - t0);
    r.current = { k, v, at: t };
    return v;
  };
}
