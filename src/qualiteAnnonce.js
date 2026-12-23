// ── src/qualiteAnnonce.js — LA NOTE D'UNE ANNONCE, depuis SES données seulement (22 déc., concurrents-vinted) ─────────────────
// Six points, chacun jugé sur ce que VRM a LU de l'annonce (même lecture que « À compléter », src/annoncesACompleter.js) :
//   photos (5 ou plus), titre (de 20 à 100 caractères), description (80 caractères ou plus), marque, taille, état.
// « Pas su » ne vaut pas « manque » (§5) : un point jamais lu n'entre PAS dans la note (ni gagné, ni perdu) ; la note dit sur combien
// de points elle porte (« 4/5 sur 5 points lus »). Moins de 3 points lus ⇒ pas de note (null) : une note sur 1 point ment.
// Chaque point a UNE phrase (sa clé, le texte par tr() à l'écran) qui dit quoi faire quand il n'est pas tenu.
// JAMAIS de comparaison avec d'autres vendeurs, JAMAIS de prix conseillé : la note ne lit ni le prix ni personne d'autre.

export const QUALITE_POINTS = ['photos', 'titre', 'description', 'marque', 'taille', 'etat'];
export const QUALITE_MIN_PHOTOS = 5;
export const QUALITE_TITRE_MIN = 20;
export const QUALITE_TITRE_MAX = 100;
export const QUALITE_DESC_MIN = 80;
export const QUALITE_MIN_LUS = 3;

const vide = (v) => v == null || String(v).trim() === '';

// `a` : { nPhotos (nombre LU, sinon absent), titre, desc (texte lu) ou descLen (longueur lue), marque, taille, etat,
//         champsLus: { marque, taille, etat } } — la forme de « À compléter ».
// Rend null (rien lu) ou { note (0–5, une décimale), tenus, lus, points: [{ cle, ok }] (lus seulement), pasSu: [cle] }.
export function qualiteAnnonce(a) {
  if (!a || typeof a !== 'object') return null;
  const points = [], pasSu = [];
  const poser = (cle, ok) => (ok == null ? pasSu.push(cle) : points.push({ cle, ok: !!ok }));
  const n = a.nPhotos;
  poser('photos', typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n >= QUALITE_MIN_PHOTOS : null);
  if (a.titre === undefined) poser('titre', null);
  else { const l = String(a.titre == null ? '' : a.titre).replace(/\s+/g, ' ').trim().length; poser('titre', l >= QUALITE_TITRE_MIN && l <= QUALITE_TITRE_MAX); }
  const lDesc = typeof a.desc === 'string' ? a.desc.trim().length : (typeof a.descLen === 'number' && Number.isFinite(a.descLen) ? a.descLen : null);
  poser('description', lDesc == null ? null : lDesc >= QUALITE_DESC_MIN);
  const lus = a.champsLus && typeof a.champsLus === 'object' ? a.champsLus : {};
  for (const [cle, val] of [['marque', a.marque], ['taille', a.taille], ['etat', a.etat]]) poser(cle, lus[cle] === true ? !vide(val) : null);
  const tenus = points.filter((p) => p.ok).length;
  if (points.length < QUALITE_MIN_LUS) return { note: null, tenus, lus: points.length, points, pasSu };
  return { note: Math.round((tenus / points.length) * 50) / 10, tenus, lus: points.length, points, pasSu };
}

// La moyenne des notes d'une liste (les annonces SANS note n'y entrent pas) : { moyenne, n } ; aucune ⇒ moyenne null.
export function moyenneQualite(liste) {
  let s = 0, n = 0;
  for (const a of Array.isArray(liste) ? liste : []) { const q = qualiteAnnonce(a); if (q && q.note != null) { s += q.note; n++; } }
  return { moyenne: n ? Math.round((s / n) * 10) / 10 : null, n };
}
