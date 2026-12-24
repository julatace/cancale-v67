// ── src/accueilSites.js — « ACCUEIL PERSONNALISÉ » : L'ORDRE DES SITES (17 déc., choix de Julien) ─────────────────────────
// Julien : « Vinted n'est pas la plateforme principale des autres vendeurs » (CLAUDE.md §2.11). Aujourd'hui met d'abord le
// site où CE vendeur vend le plus, mesuré sur SES ventes des 90 derniers jours — la population de « Vendu » (`ventesFaites`,
// toutes plateformes, comptes sélectionnés : la coque la publie ici, rien n'est recompté ailleurs, §5 « un seul propriétaire »).
// Sans vente : ses sites reliés, dans l'ordre habituel. Un ordre choisi à la main (Réglages → « Ordre des sites ») gagne.
//
// RIEN NE SAUTE : l'ordre est décidé AVANT le premier rendu — le dernier ordre calculé est gardé sur l'appareil
// (`vrm_ordre_sites_cache`) et lu au montage ; les cases montrées restent à leur place jusqu'à la prochaine ouverture (le calcul
// frais, gardé, sert alors). Les cases d'Aujourd'hui ont des places fixes (une par site de l'ordre), leur valeur arrive dedans.
//
// Trois états partout (§5) : `undefined` pas encore publié · `null` pas su (une lecture ratée) · valeur. « Pas su » ne change
// JAMAIS l'ordre gardé (une lecture ratée n'est pas « aucune vente »).
import React from 'react';

// Les outils de l'app (load/save : `save` synchronise un réglage de SYNC_KEYS) posés par la coque (`brancherOutilsAccueil`) ;
// avant, et pour la mémoire de l'appareil, le stockage du navigateur directement (lu au premier rendu, sans attendre).
const brut = {
  load: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
  save: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* rien */ } },
};
let outils = brut;
export function brancherOutilsAccueil(o) { if (o && typeof o.load === 'function' && typeof o.save === 'function') outils = o; }

export const SITES_ACCUEIL = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
export const CLE_ORDRE_SITES = 'vrm_ordre_sites';            // le choix À LA MAIN : { v:1, ordre:[…] } — un réglage du compte (SYNC_KEYS)
export const CLE_ORDRE_CACHE = 'vrm_ordre_sites_cache';      // le dernier ordre calculé, sur cet appareil : { ordre:[…], source, at }
export const JOURS_ORDRE = 90;
const PLATEFORME = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };

const propre = (l) => {
  const out = [];
  for (const x of Array.isArray(l) ? l : []) { const s = String(x || ''); if (SITES_ACCUEIL.includes(s) && !out.includes(s)) out.push(s); }
  return out;
};

// Les ventes des N derniers jours, par site (lignes de `ventesFaites` : { plateforme, ts }). `null` = pas su.
export function ventesParSite(lignes, maintenant = Date.now(), jours = JOURS_ORDRE) {
  if (!Array.isArray(lignes)) return null;
  const de = maintenant - jours * 86400000;
  const n = { vinted: 0, leboncoin: 0, ebay: 0, vestiaire: 0 };
  for (const l of lignes) {
    const s = l && PLATEFORME[l.plateforme];
    const t = l && Number(l.ts);
    if (s && Number.isFinite(t) && t >= de && t <= maintenant + 86400000) n[s]++;
  }
  return n;
}

// L'ordre calculé : { ordre, source } — 'ventes' (au moins une vente sur 90 j : les sites qui vendent, du plus au moins, puis
// les autres sites reliés), 'relies' (aucune vente : les sites reliés, dans l'ordre habituel), ou null (rien de su).
// `relies` : la liste des sites où un compte est relié, ou undefined (pas su).
// Ventes « pas su » ⇒ null, même si les sites reliés sont connus : une lecture ratée n'est pas « aucune vente ».
export function ordreCalcule({ compte = null, relies } = {}) {
  const rel = Array.isArray(relies) ? propre(relies) : null;
  if (!compte || typeof compte !== 'object') return null;
  const vendent = SITES_ACCUEIL.filter((s) => compte[s] > 0).sort((a, b) => (compte[b] - compte[a]) || (SITES_ACCUEIL.indexOf(a) - SITES_ACCUEIL.indexOf(b)));
  if (vendent.length) return { ordre: [...vendent, ...(rel || []).filter((s) => !vendent.includes(s))], source: 'ventes' };
  if (rel && rel.length) return { ordre: SITES_ACCUEIL.filter((s) => rel.includes(s)), source: 'relies' };
  return null;
}

// Le choix à la main, lu : la liste propre, ou null (automatique).
export function choixManuel(brut) {
  const l = brut && typeof brut === 'object' ? propre(brut.ordre) : [];
  return l.length ? l : null;
}

// L'ordre MONTRÉ : le choix gagne ; sinon le calcul frais ; sinon l'ordre gardé ; sinon l'ordre habituel.
export function ordreMontre({ choix = null, calcule = null, cache = null } = {}) {
  const c = choixManuel(choix);
  if (c) return { ordre: c, source: 'choix' };
  if (calcule && calcule.ordre && calcule.ordre.length) return { ordre: calcule.ordre, source: calcule.source };
  const g = cache && typeof cache === 'object' ? propre(cache.ordre) : [];
  if (g.length) return { ordre: g, source: 'cache' };
  return { ordre: [...SITES_ACCUEIL], source: 'defaut' };
}

// ── LE MAGASIN (la coque publie, Aujourd'hui et Réglages lisent) ─────────────────────────────────────────────────────────
let lignesPubliees;     // undefined · null · tableau (lignes de ventesFaites)
let reliesPublies;      // undefined · null · liste de sites
let instant = null;
const abonnes = new Set();
let version = 0;
const prevenir = () => { version++; for (const f of [...abonnes]) { try { f(); } catch (_) { /* un abonné qui casse n'arrête pas les autres */ } } };
const lireCache = () => { try { return brut.load(CLE_ORDRE_CACHE, null); } catch (_) { return null; } };
const lireChoix = () => { try { return outils.load(CLE_ORDRE_SITES, null); } catch (_) { return null; } };

function etatCourant() {
  const compte = Array.isArray(lignesPubliees) ? ventesParSite(lignesPubliees, instant || Date.now()) : null;
  const calcule = ordreCalcule({ compte, relies: reliesPublies });
  const cache = lireCache();
  const m = ordreMontre({ choix: lireChoix(), calcule, cache });
  // Les CASES d'Aujourd'hui : les sites de l'ordre où il vend ou a un compte (le calcul, sinon l'ordre gardé) ; un choix à la
  // main garde SON ordre mais ne fait pas paraître un site sans compte ni vente.
  const pertinents = calcule ? calcule.ordre : cache && Array.isArray(cache.ordre) ? propre(cache.ordre) : null;
  // Un choix à la main avant de savoir où il a un compte ou vend : aucune case encore (jamais un site qui disparaîtrait ensuite).
  const cases = m.source === 'choix' ? (pertinents && pertinents.length ? m.ordre.filter((x) => pertinents.includes(x)) : []) : m.ordre;
  return { compte, calcule, ...m, cases };
}
// RIEN NE SAUTE pendant la vie de la page : les premières cases montrées (l'ordre gardé, ou le premier calcul) restent à leur
// place jusqu'à la prochaine ouverture — le calcul frais est gardé sur l'appareil (`garder`) et sert à la prochaine ouverture.
// Seul un nouveau choix à la main (son geste) les range tout de suite.
let casesFigees = null, choixFige = null;
function affiche() {
  const e = etatCourant();
  const cleChoix = JSON.stringify(choixManuel(lireChoix()));
  if (e.source === 'defaut' || !e.cases.length) return e;
  if (!casesFigees || cleChoix !== choixFige) { casesFigees = e.cases; choixFige = cleChoix; }
  return { ...e, cases: casesFigees, casesFraiches: e.cases };
}
// Garder le calcul frais sur l'appareil (jamais « pas su » : il ne remplace pas l'ordre gardé).
function garder() {
  const { calcule } = etatCourant();
  if (!calcule) return;
  const avant = lireCache();
  if (avant && Array.isArray(avant.ordre) && avant.ordre.join(',') === calcule.ordre.join(',') && avant.source === calcule.source) return;
  try { brut.save(CLE_ORDRE_CACHE, { ordre: calcule.ordre, source: calcule.source, at: Date.now() }); } catch (_) { /* rien */ }
}
export function publierVentesAccueil(lignes, maintenant = Date.now()) {
  const n = Array.isArray(lignes) ? lignes : lignes === null ? null : undefined;
  if (n === lignesPubliees) return;
  lignesPubliees = n; instant = maintenant; garder(); prevenir();
}
export function publierSitesRelies(sites) {
  const n = Array.isArray(sites) ? propre(sites) : sites === null ? null : undefined;
  if (Array.isArray(n) && Array.isArray(reliesPublies) && n.join(',') === reliesPublies.join(',')) return;
  if (n === reliesPublies) return;
  reliesPublies = n; garder(); prevenir();
}
// Un choix à la main (ou « Automatique » : null).
export function poserOrdreSites(ordre) {
  const l = propre(ordre);
  try { outils.save(CLE_ORDRE_SITES, l.length ? { v: 1, ordre: l, at: Date.now() } : null); } catch (_) { /* rien */ }
  choixVu = JSON.stringify(lireChoix() || null);
  prevenir();
}
export const ordreSitesCourant = () => affiche();
// (24 déc., nouveau-client) Les sites où un compte est relié, pour choisir LE geste d'un état vide (src/rienLu.js) : `undefined`
// pas su · `null` lecture ratée · la liste des sites. Rien n'est recompté — c'est la même source que l'ordre (reliesPublies).
export const sitesReliesCourant = () => (Array.isArray(reliesPublies) ? [...reliesPublies] : reliesPublies);
export function useSitesRelies() {
  const v = React.useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => version, () => version);
  return React.useMemo(() => (Array.isArray(reliesPublies) ? [...reliesPublies] : reliesPublies), [v]); // eslint-disable-line react-hooks/exhaustive-deps
}
// Un choix posé sur un autre appareil (reçu du nuage) ou un autre onglet : relu à chaque écriture de l'app (`vrm:save`) et du
// navigateur (`storage`) ; on ne prévient que si le choix a vraiment changé.
let choixVu = null, ecoute = false;
function ecouterChoix() {
  if (ecoute || typeof window === 'undefined') return;
  ecoute = true;
  choixVu = JSON.stringify(lireChoix() || null);
  const relire = () => { const c = JSON.stringify(lireChoix() || null); if (c !== choixVu) { choixVu = c; prevenir(); } };
  try { window.addEventListener('vrm:save', relire); window.addEventListener('storage', relire); } catch (_) { /* rien */ }
}
export function useOrdreSites() {
  ecouterChoix();
  const v = React.useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f); }, () => version, () => version);
  return React.useMemo(() => affiche(), [v]); // eslint-disable-line react-hooks/exhaustive-deps
}
// Bancs : instance froide.
export const __oublierAccueil = () => { lignesPubliees = undefined; reliesPublies = undefined; instant = null; casesFigees = null; choixFige = null; version++; };
