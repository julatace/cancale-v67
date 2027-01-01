// ════════════════════════════════════════════════════════════════════════════
//  L'HEURE DES DONNÉES (31 déc., v19-vrai — Julien : « regarde chaque donnée, si ce qu'elle affiche est vrai »)
//  « Mis à jour à l'instant », « À jour 21:00 » disaient l'heure où L'APP avait interrogé la base, à côté de ventes lues sur Vinted trois
//  jours plus tôt. L'heure écrite à côté d'une donnée est celle de SA capture (`data.capturedAt`, la carte `_harvestSeen` de l'app).
//  Un flux = la lecture la PLUS RÉCENTE d'un compte ; les comptes en retard sont nommés ailleurs (« N comptes pas à jour »).
//  Trois états : `undefined` pas encore lu · `null` pas su (jamais lu sur Vinted) · ms.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLangue } from './i18n/index.js';
import { jourParis } from './dateParis.js';

export const TYPES_FLUX = Object.freeze({ ventes: ['orders_sold'], achats: ['orders_purchased', 'orders_bought'], annonces: ['listings'], messages: ['inbox'] });
// Pure : `carte` = { `{uid}_{type}`: ms } ; une date à venir (horloge fausse) n'est pas crue.
export function heureFlux(carte, flux, maintenant = Date.now()) {
  const types = TYPES_FLUX[flux]; if (!types || !carte) return undefined;
  let m = null;
  for (const [k, v] of Object.entries(carte)) { const i = k.indexOf('_'); if (i > 0 && types.includes(k.slice(i + 1)) && Number.isFinite(v) && v > 0 && v <= maintenant + 60000 && (m == null || v > m)) m = v; }
  return m == null ? undefined : m;
}
let _carte = () => null; const _ecoutes = new Set();
export function brancherCaptures(lire) { _carte = lire; }
export function captureNotee() { for (const f of _ecoutes) { try { f(); } catch (_) { /* un écran parti */ } } }
export const heureDonnees = (flux) => heureFlux(_carte(), flux);
export function useHeureDonnees(flux) {
  const [t, setT] = React.useState(() => heureDonnees(flux));
  React.useEffect(() => { const f = () => setT(heureDonnees(flux)); f(); _ecoutes.add(f); return () => { _ecoutes.delete(f); }; }, [flux]);
  return t;
}
// (1er janv.) LES CAPTURES DE CES FLUX, PAR COMPTE, en une signature : un calcul qui compare deux captures d'un même compte se refait quand
// l'une ARRIVE. Au rechargement, comptes et listes sortent de la copie de l'appareil AVANT leurs dates de capture : le calcul fait sans elles
// n'était jamais refait (« ventes pas à jour » disparaissait). Regroupé (un rendu, pas un par compte).
export const signatureCaptures = (carte, flux) => { const types = flux.flatMap((f) => TYPES_FLUX[f] || []); return Object.entries(carte || {}).filter(([k, v]) => { const i = k.indexOf('_'); return i > 0 && types.includes(k.slice(i + 1)) && Number.isFinite(v); }).map(([k, v]) => k + ':' + v).sort().join('|'); };
export function useCaptures(...flux) {
  const cle = flux.join(',');
  const [s, setS] = React.useState(() => signatureCaptures(_carte(), flux));
  React.useEffect(() => {
    let m = null; const lire = () => { m = null; setS(signatureCaptures(_carte(), cle.split(','))); };
    const f = () => { if (m == null) m = setTimeout(lire, 120); };
    lire(); _ecoutes.add(f); return () => { _ecoutes.delete(f); clearTimeout(m); };
  }, [cle]);
  return s;
}
// « à 19:41 » aujourd'hui, sinon « le 24 déc. » (heure de Paris) : la suite de « Vinted lu … ».
export function quandLu(at, maintenant = Date.now()) {
  if (!Number.isFinite(at)) return '';
  const auj = jourParis(at) === jourParis(maintenant);
  return auj ? tr('hd.a', { heure: dateLangue(at, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) }) : tr('hd.le', { jour: dateLangue(at, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }) });
}
// Un compte Vinted relié, lu sur l'appareil (Aujourd'hui, Achats) : sans lui, « Vinted lu … » n'a rien à dire.
const comptesVintedIci = () => { try { const a = JSON.parse(localStorage.getItem('vinted_accounts') || 'null'); return Array.isArray(a) ? a.length : null; } catch (_) { return 0; } };
export const vendSurVinted = () => comptesVintedIci() > 0;
// (1er janv.) Achats : la place de l'heure. Jamais lu ici (appareil neuf) ⇒ « pas su », la place est tenue ; une liste lue VIDE ⇒ aucune place.
export const vintedPeutDireLu = () => comptesVintedIci() !== 0;
