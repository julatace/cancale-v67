// ════════════════════════════════════════════════════════════════════════════
//  UN SEUL MOTEUR POUR TOUS LES ÉCRANS (31 déc. 2026, v19-vitesse — Julien : « un énorme problème, c'est la rapidité, l'ouverture des onglets »)
//
//  Chaque écran monte SA `Comptabilite` ; Achats en monte trois. Chacune refaisait à neuf les mêmes calculs sur les mêmes données (les ventes
//  et les achats sont déjà partagés, src/magasinPartage.js) : 3,6 s de `useMemo` à la 1re visite d'Achats, processeur non ralenti.
//
//  `useMemoMoteur(f, deps, nom, lus)` : le `useMemo` du moteur, dont le résultat est aussi gardé AU NIVEAU DU MODULE sous `nom`. Un autre
//  moteur qui se monte le reprend au lieu de le refaire, si et seulement si :
//    · TOUT ce que `f` lit dans le composant est identique (`Object.is`) : ses `deps`, et `lus` (ce qu'elle lit en plus, écrit par
//      scripts/_moteur-partage.cjs au build, d'après le code lui-même ; garde : scripts/audit-moteur-partage.cjs) ;
//    · aucune clé du stockage de l'appareil lue par `f` n'a été écrite, ni les tables de module (`versionMemoire`), le jour est le même ;
//    · il a moins de 60 s (la même borne que `useCalculParVersion` : un calcul qui lit l'heure ne vieillit pas plus).
//  Un calcul dont une dépendance n'est PAS lue par `f` (un « tic ») lit un état caché : l'analyse refuse qu'il soit partagé. Celui-là passe
//  par `useMemoIdentite(f, deps, nom)` : TOUJOURS refait, et quand son contenu est celui du dernier (`garderSiEgal`), il en prend l'identité
//  — les calculs qui le lisent se reconnaissent alors d'un moteur à l'autre. Rien n'est jamais deviné ; aucun chiffre ne change.
//  Vidé au changement de vendeur (`oublierMoteur`, `wipeLocalData` de src/App.jsx) : rien d'un compte ne passe à un autre.
// ════════════════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import { paresseux } from './calculParesseux.js';
import { garderSiEgal, useMemoStable } from './poseEgale.js';
import { suivreStockage, stockageInchange, versionMemoire, noterCles } from './versionDonnees.js';

const PLACES = 3, DUREE_MS = 60000;
const gardes = new Map();       // nom → [{ k, v, lu, mem, jour, at }]
const identites = new Map();    // nom → [v]
const jour = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const memes = (a, b) => a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
const compter = (nom, quoi) => { try { const C = globalThis.__vrmMoteurPartage; if (!C) return; const c = C[nom] || (C[nom] = { faits: 0, repris: 0 }); c[quoi] += 1; } catch (_) { /* un compteur ne casse rien */ } };
export function oublierMoteur() { gardes.clear(); identites.clear(); }

export function calculPartage(nom, k, f) {
  const l = gardes.get(nom), j = jour(), t = Date.now(), m = versionMemoire();
  if (l) for (const g of l) if (g.jour === j && g.mem === m && t >= g.at && t - g.at < DUREE_MS && memes(g.k, k) && stockageInchange(g.lu)) { noterCles(g.lu); compter(nom, 'repris'); return g.v; }
  const { r, lu } = suivreStockage(f);
  // Le même contenu que le dernier (une entrée relue à l'identique) : SON identité, pour que la suite se reconnaisse aussi.
  const v = l && l.length ? garderSiEgal(l[0].v, r) : r;
  gardes.set(nom, [{ k, v, lu, mem: m, jour: j, at: t }, ...(l || []).filter((g) => t - g.at < DUREE_MS)].slice(0, PLACES));
  compter(nom, 'faits');
  return v;
}
export function useMemoMoteur(f, deps, nom, lus = null) {
  return useMemoStable(() => calculPartage(nom, lus ? [...deps, ...lus] : deps.slice(), f), deps, nom);
}
// Toujours calculé ; seule l'identité est reprise.
export function identitePartagee(nom, v) {
  const l = identites.get(nom) || [];
  for (const x of l) if (Object.is(x, v)) return v;
  for (const x of l) { const g = garderSiEgal(x, v); if (g !== v) { compter(nom, 'repris'); return g; } }
  if (v !== null && typeof v === 'object') identites.set(nom, [v, ...l].slice(0, PLACES));
  return v;
}
export function useMemoIdentite(f, deps, nom) { return useMemoStable(() => identitePartagee(nom, f()), deps, 'i' + nom); }


// Le calcul PARESSEUX (src/calculParesseux.js) : le même mandataire pour tous les moteurs, donc fait une fois, au premier accès de l'un d'eux.
export function paresseuxPartage(nom, k, f, ecran) {
  const l = gardes.get(nom) || [], j = jour(), t = Date.now();
  for (const g of l) if (g.jour === j && t >= g.at && t - g.at < DUREE_MS && memes(g.k, k) && (!g.lu || (g.mem === versionMemoire() && stockageInchange(g.lu)))) { compter(nom, 'repris'); return g.v; }
  const g = { k, v: null, lu: null, mem: 0, jour: j, at: t };
  g.v = paresseux(() => { const { r, lu } = suivreStockage(f); g.lu = lu; g.mem = versionMemoire(); g.at = Date.now(); g.jour = jour(); compter(nom, 'faits'); return r; }, nom, ecran);
  gardes.set(nom, [g, ...l.filter((x) => t - x.at < DUREE_MS)].slice(0, PLACES));
  return g.v;
}
export function useMemoParesseuxMoteur(f, deps, nom, ecran, lus = null) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => paresseuxPartage('p:' + nom, lus ? [...deps, ...lus] : deps.slice(), f, ecran), deps);
}
