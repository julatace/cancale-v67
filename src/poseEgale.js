import React from 'react';
// ════════════════════════════════════════════════════════════════════════════
//  UNE POSE D'ÉTAT QUI NE CHANGE RIEN NE RE-REND RIEN (30 nov., lot S2b de docs/passation/2026-11-30-structure-donnees.md)
// ════════════════════════════════════════════════════════════════════════════
//  Mesuré (banc iphone-rapide `RENDUS=1 RAISONS=AppCoeur,Comptabilite`, 390 ×4, ouverture au chaud) : à chaque arrivée de
//  donnée, `Comptabilite` et `AppCoeur` reposaient des dizaines d'états à une valeur ÉGALE mais NEUVE (`{}` → `{}`,
//  `[]` → `[]`, `{"leboncoin":false,…}` → le même) : une identité neuve relance chaque calcul mémorisé qui la lit, chaque
//  effet qui la suit, et rend de nouveau les enfants qui la reçoivent — pour un résultat identique.
//
//  `egalBorne(a, b)` : même contenu, comparé SANS sérialiser, borné. Ne dit « égal » que dans les cas sûrs :
//    · valeurs simples : `Object.is` ;
//    · listes (`Array` simples) : même longueur, éléments égaux ;
//    · objets SIMPLES (prototype `Object.prototype` ou `null`) : mêmes clés énumérables, valeurs égales, et AUCUNE propriété
//      cachée (non énumérable ou symbole : `__vrmSources` d'une carte de dates, par ex.) — sinon « différent » ;
//    · tout le reste (`Map`, `Set`, `Date`, élément React, instance de classe, fonction) : seulement la même identité ;
//    · au-delà de `BUDGET` valeurs visitées : « différent » (la pose passe, comme avant ; jamais une comparaison longue).
//  « Différent » est toujours le choix sûr : la pose part comme avant. « Égal » garde la valeur D'AVANT (même contenu).
//
//  `poseEgale(set)` : le poseur d'état, qui garde la valeur d'avant quand la nouvelle a le même contenu. Une fonction
//  (`set(p => …)`) est appelée par React avec la valeur du moment, comme avant ; son résultat est comparé de même.
// ════════════════════════════════════════════════════════════════════════════

const BUDGET = 20000;

function cachees(o, cles) {
  // Une propriété non énumérable ou un symbole : on ne sait pas la comparer ⇒ « différent ».
  const toutes = Reflect.ownKeys(o);
  return toutes.length !== cles.length + (Array.isArray(o) ? 1 : 0);   // `length` d'une liste est la seule permise
}

export function egalBorne(a, b) {
  let reste = BUDGET;
  const egal = (x, y) => {
    if (Object.is(x, y)) return true;
    if (--reste < 0) return false;
    if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') return false;
    const lx = Array.isArray(x), ly = Array.isArray(y);
    if (lx !== ly) return false;
    if (lx) {
      if (Object.getPrototypeOf(x) !== Array.prototype || Object.getPrototypeOf(y) !== Array.prototype) return false;
      if (x.length !== y.length) return false;
      const kx = Object.keys(x), ky = Object.keys(y);
      if (kx.length !== x.length || ky.length !== y.length) return false;   // liste à trous ou à clés en plus
      if (cachees(x, kx) || cachees(y, ky)) return false;
      for (let i = 0; i < x.length; i++) if (!egal(x[i], y[i])) return false;
      return true;
    }
    const px = Object.getPrototypeOf(x), py = Object.getPrototypeOf(y);
    // Un ensemble ou une table SIMPLES (sans propriété propre) : même taille, mêmes éléments (`Object.is`) / mêmes clés et
    // valeurs égales. Un ordre d'insertion différent compte comme « différent » (un lecteur peut le parcourir dans l'ordre).
    if ((px === Set.prototype || px === Map.prototype) && px === py) {
      if (Reflect.ownKeys(x).length || Reflect.ownKeys(y).length || x.size !== y.size) return false;
      const ix = x.entries(), iy = y.entries();
      for (let e = ix.next(), f = iy.next(); !e.done; e = ix.next(), f = iy.next()) {
        if (--reste < 0 || f.done || !Object.is(e.value[0], f.value[0])) return false;
        if (px === Map.prototype && !egal(e.value[1], f.value[1])) return false;
      }
      return true;
    }
    if ((px !== Object.prototype && px !== null) || px !== py) return false;
    if (x.$$typeof || y.$$typeof) return false;   // un élément React : son identité seulement
    const kx = Object.keys(x), ky = Object.keys(y);
    if (kx.length !== ky.length) return false;
    if (cachees(x, kx) || cachees(y, ky)) return false;
    for (const k of kx) {
      if (!Object.prototype.hasOwnProperty.call(y, k)) return false;
      if (!egal(x[k], y[k])) return false;
    }
    return true;
  };
  try { return egal(a, b); } catch (_) { return false; }
}

// Le banc (`MUTATION=sans-egal`) : la comparaison dit toujours « différent », comme avant ce lot.
const sansEgal = () => { try { return !!globalThis.__vrmSansPoseEgale; } catch (_) { return false; } };

// La valeur à poser : celle d'avant quand le contenu est le même.
export function garderSiEgal(avant, apres) {
  if (Object.is(avant, apres) || sansEgal()) return apres;
  if (egalBorne(avant, apres)) { const c = globalThis.__vrmCalculsMoteur; if (c) c.poses++; return avant; }
  return apres;
}

// Le poseur enveloppé. `set` est celui de React (stable) ; le résultat l'est aussi tant que `set` l'est.
const _enveloppes = new WeakMap();
export function poseEgale(set) {
  let f = _enveloppes.get(set);
  if (!f) {
    f = (x) => set((p) => garderSiEgal(p, typeof x === 'function' ? x(p) : x));
    _enveloppes.set(set, f);
  }
  return f;
}

// ── (27 déc., fluidité) UNE POSE ÉGALE NE COÛTE MÊME PLUS UN RENDU ─────────────────────────────────────────────────────
// `poseEgale` donnait à React une FONCTION : il ne sait ce qu'elle rend qu'en rendant le composant — une pose sans effet refaisait donc tout
// le corps de `Comptabilite` (30 000 lignes) pour s'apercevoir à la fin que rien n'avait changé. Mesuré à l'ouverture (vraies données) : 67
// rendus d'Aujourd'hui, dont une trentaine n'apportaient rien. `useEtatEgal(init)` tient la dernière valeur POSÉE : une fonction est calculée
// tout de suite, dans l'ordre des poses, sur cette valeur ; même contenu ⇒ React n'est pas appelé. Même valeur finale que React (un seul
// poseur par état, les poses dans l'ordre) ; hors d'un rendu seulement, comme tout poseur.
// (1er janv. 2027) « Égal » se juge sur la valeur AFFICHÉE, pas seulement sur la dernière demandée. Un onglet demandé en transition peut attendre
// derrière les lectures de l'ouverture ; le filet qui le redemande d'un bloc au bout de 1,5 s (src/App.jsx `allerA`) posait la MÊME valeur et
// n'était donc jamais transmis à React : l'écran restait jusqu'à 14 s (390, ×4) sur Ma journée, l'onglet « Argent » déjà allumé.
const AUCUNE = {};
export function useEtatEgal(init) {
  const [v, set] = React.useState(init);
  const der = React.useRef(AUCUNE);
  if (der.current === AUCUNE) der.current = { v, vu: v };
  React.useLayoutEffect(() => { der.current.vu = v; }, [v]);
  const poser = React.useCallback((x) => {
    const p = der.current.v;
    const n = garderSiEgal(p, typeof x === 'function' ? x(p) : x);
    if (Object.is(n, p) && Object.is(der.current.vu, p)) return;
    der.current.v = n;
    set(() => n);
  }, []);
  return [v, poser];
}

// ── Un calcul mémorisé qui retombe sur le même contenu garde l'identité d'avant ───────────────────────────────────────────
// Mesuré (sonde jetable sur chaque `useMemo` / `useEffect` de `Comptabilite`, banc iphone-rapide, chaud) : la moitié des
// recalculs et des effets repartaient parce qu'une dépendance avait changé d'IDENTITÉ sans changer de CONTENU (un filtre
// refait sur les mêmes achats, `vendus.lignes` recalculé à l'identique…), et chacun en relançait d'autres en cascade.
// `useMemoStable(f, deps)` : `React.useMemo`, et quand le nouveau résultat a le même contenu que le précédent (`egalBorne`),
// le précédent est rendu. Le calcul lui-même est fait comme avant (ses effets de bord aussi) ; seule l'identité est gardée.
const PAS_ENCORE = {};
export function useMemoStable(f, deps) {
  const prec = React.useRef(PAS_ENCORE);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const v = React.useMemo(() => {
    const n = f(); const p = prec.current;
    const r = p === PAS_ENCORE ? n : garderSiEgal(p, n);
    // Le banc `rendus-moteur` compte les recalculs (posé par lui seulement : rien n'est compté chez le vendeur).
    const c = globalThis.__vrmCalculsMoteur; if (c) { c.faits++; if (r === p && n !== p) c.gardes++; }
    return r;
  }, deps);
  prec.current = v;
  return v;
}

// ── Garder l'IDENTITÉ d'une valeur DÉRIVÉE hors `useMemo` ─────────────────────────────────────────────────────────────────
// Une liste refaite à CHAQUE rendu par `map`/`filter` (ex. `useBrouillonsVinted().liste`, recalculée exprès à chaque rendu
// car `jugerBrouillon` lit l'heure et le compte ouvert dans Chrome) prend une identité NEUVE même quand son contenu ne
// change pas : chaque `useMemo` qui la lit en dépendance repart alors pour rien, en cascade. `useIdentiteStable(v)` rend la
// valeur D'AVANT quand le contenu est le même (`egalBorne`, borné et sûr) ; le calcul reste fait à chaque rendu, seule
// l'identité est gardée. Les compteurs du banc (`__vrmCalculsMoteur`) ne sont PAS touchés : ce n'est pas un `useMemo`.
export function useIdentiteStable(valeur) {
  const prec = React.useRef(PAS_ENCORE);
  const r = prec.current === PAS_ENCORE ? valeur : (egalBorne(prec.current, valeur) ? prec.current : valeur);
  prec.current = r;
  return r;
}
