// (9 déc.) Le titre d'une paire au format « Modèle · taille » — AFFICHAGE SEULEMENT (le titre rangé ne change jamais).
// Copie de `titreTaille` de la branche design-v4 (src/natif/v4.jsx, pas encore fusionnée sur main) : quand elle l'est,
// remplacer cet import par celui de src/natif/index.js (la même règle, le même texte).
const TAILLE_ECRITE = /(?:taille|pointure|size|t\.|t(?=\s*\d)|eu)/.source;
const majuscule = (x) => (x && x === x.toLowerCase() ? x.charAt(0).toLocaleUpperCase() + x.slice(1) : x);
export function titreTaille(titre, taille) {
  const ti = String(titre || '').trim(); const t = taille != null ? String(taille).trim() : '';
  if (!t) {
    const m = new RegExp('^(.*?)\\s*[-,·]?\\s*' + TAILLE_ECRITE + '\\s*:?\\s*(\\d{2}(?:[.,]5)?(?:\\s*[23]\\/3|\\s*1\\/2)?)(?![0-9])\\s*$', 'i').exec(ti);
    return majuscule(m && m[1].trim() ? m[1].trim() + ' · ' + m[2].replace(/\s+/g, ' ') : ti);
  }
  const e = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const base = ti.replace(new RegExp('\\s*[-,·]?\\s*' + TAILLE_ECRITE + '\\s*:?\\s*' + e + '(?![0-9a-z])', 'ig'), '').trim();
  return majuscule(base ? base + ' · ' + t : (ti ? ti + ' · ' + t : t));
}
export { NUM_RETRAIT_LIEN } from './lien.js';
