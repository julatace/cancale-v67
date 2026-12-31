// ── src/natif/frappeNumero.js — LE N° « FRAPPÉ » QUAND VRM LE DONNE TOUT SEUL (29 déc., Julien : « une vraie animation ») ──────
// Quand la numérotation automatique pose un N° NEUF (bloc <numerotation-passage>, `nouveauxNum`), `annoncerFrappe` range ce N°
// « à frapper ». La plaque (src/natif/Plaque.jsx) et l'étiquette (src/natif/Jeu.jsx) qui l'affichent jouent UNE fois l'animation
// « gravée » (`.n-frappe`, src/natif/frappe.css) : une fois dans la rangée, une fois dans la fiche — puis plus jamais, rechargement
// compris (mémoire de CET appareil, `vrm_numeros_frappes`, un confort : rien de synchronisé, rien ne change dans les N°).
// Aucune règle métier ici : ce module ne donne, ne lit ni ne change aucun N° ; il retient seulement lesquels ont été annoncés.
import React from 'react';

export const CLE_FRAPPE = 'vrm_numeros_frappes';
export const FRAPPE_MS = 600;
const GARDE_MS = 48 * 3600e3;          // un N° jamais affiché depuis 48 h ne se frappe plus (il n'est plus « nouveau »)
const MAX = 400;

// L'identité d'un N° (la même que `cleNum` d'App.jsx : majuscules, sans espace, « 007 » = « 7 », « B007 » = « B7 »).
export const cleFrappe = (n) => {
  const s = String(n == null ? '' : n).toUpperCase().replace(/\s+/g, '').replace(/^N°?/, '');
  const m = /^([A-Z]*)0*(\d+)$/.exec(s);
  return m ? m[1] + m[2] : s;
};

const lire = () => {
  try { const o = JSON.parse(localStorage.getItem(CLE_FRAPPE) || 'null'); return o && typeof o === 'object' ? { a: o.a || {}, v: o.v || {} } : { a: {}, v: {} }; } catch (_) { return { a: {}, v: {} }; }
};
const ecrire = (o) => {
  const tailler = (x) => Object.fromEntries(Object.entries(x).sort((p, q) => q[1] - p[1]).slice(0, MAX));
  try { localStorage.setItem(CLE_FRAPPE, JSON.stringify({ a: tailler(o.a), v: tailler(o.v) })); } catch (_) { /* stockage plein : l'animation se perd, rien d'autre */ }
};

// Les N° que VRM vient de donner tout seul : [{ numero }] ou ['128'].
export function annoncerFrappe(liste, maintenant = Date.now()) {
  const o = lire(); let n = 0;
  for (const x of Array.isArray(liste) ? liste : []) {
    const k = cleFrappe(x && typeof x === 'object' ? x.numero : x);
    if (!k || o.a[k]) continue;
    o.a[k] = maintenant; n++;
  }
  if (!n) return 0;
  ecrire(o);
  try { window.dispatchEvent(new CustomEvent('vrm:frappe', { detail: { n } })); } catch (_) {}
  return n;
}

// À frapper ICI (`lieu` : 'r' la rangée, 'f' la fiche) ? — annoncé depuis moins de 48 h, jamais joué à cet endroit.
export function aFrapper(numero, lieu = 'r', maintenant = Date.now()) {
  const k = cleFrappe(numero); if (!k) return false;
  const o = lire(); const t = o.a[k];
  return !!t && maintenant - t <= GARDE_MS && !o.v[k + ':' + lieu];
}
export function marquerFrappe(numero, lieu = 'r', maintenant = Date.now()) {
  const k = cleFrappe(numero); if (!k) return;
  const o = lire(); if (o.v[k + ':' + lieu]) return;
  o.v[k + ':' + lieu] = maintenant; ecrire(o);
}

// Le crochet des plaques : rend true le temps de l'animation, une fois. Marqué « joué » dès qu'il est montré (un rechargement
// pendant l'animation ne la rejoue pas).
export function useFrappe(numero, lieu = 'r') {
  const [frappe, setFrappe] = React.useState(() => aFrapper(numero, lieu));
  React.useEffect(() => {
    const voir = () => { if (aFrapper(numero, lieu)) setFrappe(true); };
    voir();
    window.addEventListener('vrm:frappe', voir);
    return () => window.removeEventListener('vrm:frappe', voir);
  }, [numero, lieu]);
  React.useEffect(() => {
    if (!frappe) return undefined;
    marquerFrappe(numero, lieu);
    const t = setTimeout(() => setFrappe(false), FRAPPE_MS + 400);
    return () => clearTimeout(t);
  }, [frappe, numero, lieu]);
  return frappe;
}
