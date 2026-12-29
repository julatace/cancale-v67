// ── src/stockV2/casesV4.js — L'ADRESSE D'UNE CASE DANS LE STOCK VISUEL (9 déc., maquettes v4 17a–18 validées par Julien) ──────
// Une case se dit « A8 », un crochet « P4 » : la LETTRE du meuble, puis le rang de la case (1 = en haut à gauche, ligne par ligne).
// ⚠️⚠️ CE N'EST PAS UN N° DE RANGEMENT (§5). L'adresse est la place déjà notée dans `vrm_slots` ({ [cleNum]: { m, i } }) — l'identité
// du meuble (`m`) et l'index de la case (`i`) —, lue et DITE autrement ; rien n'est écrit ici, aucun N° n'est lu, créé ni changé.
// La lettre vient du NOM du meuble quand il finit par une lettre seule (« Étagère A », « Portant P ») ; sinon la première lettre
// libre, dans l'ordre des meubles (A, B, C…, une lettre jamais deux fois). Renommer un meuble change sa lettre : c'est SON réglage.
import { caseUtilisable } from '../stockPlaces.js';
import { placesCase } from '../caseCapacite.js';

const LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const lettreDuNom = (m) => { const x = /(?:^|\s)([A-Za-z])$/.exec(String((m && m.name) || '').trim()); return x ? x[1].toUpperCase() : ''; };

// Map id du meuble → lettre (stable : seul l'ordre des meubles et leurs noms la décident).
export function lettresMeubles(meubles) {
  const L = Array.isArray(meubles) ? meubles.filter((m) => m && m.id != null) : [];
  const out = new Map(); const prises = new Set();
  for (const m of L) { const l = lettreDuNom(m); if (l && !prises.has(l)) { out.set(String(m.id), l); prises.add(l); } }
  let k = 0;
  for (const m of L) {
    if (out.has(String(m.id))) continue;
    while (k < LETTRES.length && prises.has(LETTRES[k])) k++;
    const l = k < LETTRES.length ? LETTRES[k] : String(out.size + 1);
    out.set(String(m.id), l); prises.add(l);
  }
  return out;
}
export const libelleCase = (lettre, i) => String(lettre || '') + String(Number(i) + 1);
export const dimsMeuble = (m) => ({ cols: Math.max(1, Math.floor(Number(m && m.cols)) || 1), rows: Math.max(1, Math.floor(Number(m && m.rows)) || 1) });
export const estPortant = (m) => !!m && m.type === 'portant';

// Combien d'articles la case peut encore recevoir (0 = pleine ou hors service). `nArticles(i)` : ceux qu'elle porte déjà
// (toute entrée de `vrm_slots`, montrée ou non — §5 « pas su » : une case notée n'est jamais libre).
export function placesLibres(m, i, nArticles) {
  if (!m || !caseUtilisable(m, i)) return 0;
  return Math.max(0, placesCase(m, i) - Math.max(0, Number(nArticles) || 0));
}
// Les cases d'un meuble qui ont encore de la place.
export function casesLibres(m, nArticlesDe) {
  const { cols, rows } = dimsMeuble(m); let n = 0;
  for (let i = 0; i < cols * rows; i++) if (placesLibres(m, i, nArticlesDe(i)) > 0) n++;
  return n;
}
// La case libre qui SUIT (m, i) dans l'ordre des meubles puis des cases (le tour revient au début) ; null s'il n'y en a aucune autre.
export function caseLibreSuivante(meubles, depuis, nArticlesDe) {
  const L = (Array.isArray(meubles) ? meubles : []).filter((m) => m && m.id != null);
  const toutes = [];
  for (const m of L) { const { cols, rows } = dimsMeuble(m); for (let i = 0; i < cols * rows; i++) toutes.push({ m, i }); }
  if (!toutes.length) return null;
  const k0 = depuis ? toutes.findIndex((x) => String(x.m.id) === String(depuis.meubleId) && x.i === Number(depuis.i)) : -1;
  for (let d = 1; d <= toutes.length; d++) {
    const x = toutes[(k0 + d + toutes.length) % toutes.length];
    if (depuis && String(x.m.id) === String(depuis.meubleId) && x.i === Number(depuis.i)) continue;
    if (placesLibres(x.m, x.i, nArticlesDe(x.m.id, x.i)) > 0) return { meubleId: String(x.m.id), i: x.i };
  }
  return null;
}

// (12 déc., lot stock-suite) « B7 » ET « 7 » SONT DEUX ARTICLES (§5, migration 013 : « B » est l'archive d'avant le 9 oct.). Une
// recherche d'un N° qui ne trouve rien propose L'AUTRE, s'il est dans le stock : « 7 » ⇒ « B7 », « B7 » (ou « C7 ») ⇒ « 7 ». Rien
// n'est relié ni deviné : c'est SON toucher qui cherche l'autre N°. `existe(cleNum)` dit si un article du stock porte ce N°.
// Rend le N° voisin à montrer (« B7 », « 7 ») ou null.
export function numeroVoisin(q, existe) {
  const t0 = String(q == null ? '' : q).trim().toUpperCase();
  // (29 déc., revue stock) « N12 » peut être une vraie série : tel quel s'il existe ; « N », « NO », « NUM » ne s'ôtent que devant un chiffre.
  const t = (typeof existe === 'function' && existe(t0.replace(/[\s\-_.]/g, '')) ? t0 : t0.replace(/^(?:NUMERO|N°|#)\.?\s*(?=[A-Z]*\d)/, '').replace(/^(?:NUM|NO|N)\.?\s*(?=\d)/, '')).replace(/[\s\-_.]/g, '');
  const m = /^([A-Z]*)(\d+)$/.exec(t); if (!m || typeof existe !== 'function') return null;
  const chiffres = String(parseInt(m[2], 10));
  const autre = m[1] ? chiffres : 'B' + chiffres;
  return existe(autre) ? autre : null;
}
