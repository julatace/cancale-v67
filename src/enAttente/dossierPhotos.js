// ── LES PHOTOS D'UN ARTICLE EN ATTENTE, MODIFIABLES (2 déc., lot attente-photos) ──────────────────────────────────────
// Julien (2 déc., sur la feuille « Article en attente ») : « Ici je veux pouvoir modifier et ajouter des photos. »
// Les RÈGLES, pures (exécutées par scripts/audit-attente-photos.cjs) ; l'écran est src/enAttente/PhotosArticle.jsx.
//   · Un geste = UNE opération sur la liste RELUE du dossier (src/studioPhoto.js `reecrireDossier`) : ajouter, déplacer, couverture,
//     retirer, revenir à l'original. Une opération désigne une photo par SON identifiant, jamais par sa place à l'écran.
//   · `gardeOp` refuse toute liste où une autre photo que celle du geste aurait disparu, changé, ou serait en double : un geste
//     ne peut JAMAIS faire perdre une photo qu'il ne vise pas. Refus ⇒ rien n'est écrit.
//   · La MARQUE : une photo ajoutée (et son original préparé) à un dossier dont les photos sont marquées reçoit la même marque que les autres
//     (la marque à clé du vendeur et l'identifiant du dossier, src/enAttente/filigraneCle.js ; l'ancienne marque N° pour un dossier
//     marqué avant elle). Pas de clé lisible, ou une marque qui rate ⇒ la photo n'entre PAS (dit) : jamais un dossier « marqué »
//     avec une photo qui ne l'est pas.
//   · Le N° du dossier ne change jamais (rien ici ne l'écrit).
import { PHOTOS_DEPOT_MAX } from '../depot/regles.js';
// (3 déc., Julien : « plus de 6 photos, jusqu'à 20 ») Un article garde au plus les 20 photos que Vinted accepte (le plafond du dépôt,
// un seul chiffre) : un ajout qui ferait dépasser est refusé ENTIER sur la liste RELUE (une photo ajoutée ailleurs compte), rien n'est écrit.
export const PHOTOS_ARTICLE_MAX = PHOTOS_DEPOT_MAX;
export const placeLibre = (n) => Math.max(0, PHOTOS_ARTICLE_MAX - (Number(n) || 0));
export const idPhoto = (p) => (p && p.id != null ? String(p.id) : '');

// Applique l'opération ; rend la nouvelle liste ou null (rien à faire / opération illisible).
export function appliquerOp(liste, op) {
  const l = Array.isArray(liste) ? liste.slice() : [];
  const type = op && op.type;
  const i = op && op.id != null ? l.findIndex((p) => idPhoto(p) === String(op.id)) : -1;
  if (type === 'ajouter') {
    const n = (Array.isArray(op.nouvelles) ? op.nouvelles : []).filter((p) => idPhoto(p) && typeof p.img === 'string' && /^data:image\//.test(p.img));
    return n.length && l.length + n.length <= PHOTOS_ARTICLE_MAX ? [...l, ...n] : null;
  }
  if (i < 0) return null;
  if (type === 'deplacer') {
    const vers = Number(op.vers);
    if (!Number.isInteger(vers) || vers < 0 || vers >= l.length || vers === i) return null;
    const [x] = l.splice(i, 1); l.splice(vers, 0, x); return l;
  }
  if (type === 'couverture') { if (i === 0) return null; const [x] = l.splice(i, 1); l.unshift(x); return l; }
  if (type === 'retirer') { l.splice(i, 1); return l; }
  if (type === 'original') {
    const p = l[i]; if (!p.original) return null;
    const { original, auto, ...reste } = p; // eslint-disable-line no-unused-vars
    l[i] = { ...reste, img: original }; return l;
  }
  return null;
}

// La garde : `apres` ne diffère de `avant` QUE par ce que le geste vise. Rend true / false.
export function gardeOp(avant, apres, op) {
  if (!Array.isArray(avant) || !Array.isArray(apres)) return false;
  const ids = apres.map(idPhoto);
  if (ids.some((x) => !x) || new Set(ids).size !== ids.length) return false;
  const av = new Map(avant.map((p) => [idPhoto(p), p]));
  const ap = new Map(apres.map((p) => [idPhoto(p), p]));
  const vise = op && op.id != null ? String(op.id) : '';
  const ajouts = ids.filter((x) => !av.has(x));
  const retraits = [...av.keys()].filter((x) => x && !ap.has(x));
  // Chaque photo gardée garde SON image, sauf celle dont on remet l'original.
  for (const [id, p] of ap) if (av.has(id) && !((op && op.type) === 'original' && id === vise) && av.get(id).img !== p.img) return false;
  const type = op && op.type;
  if (type === 'ajouter') {
    const voulus = (op.nouvelles || []).map(idPhoto);
    return !retraits.length && ajouts.length === voulus.length && ajouts.every((x, k) => x === voulus[k])
      && ids.slice(0, avant.length).every((x, k) => x === idPhoto(avant[k]));   // les anciennes, dans leur ordre, puis les nouvelles
  }
  if (ajouts.length) return false;
  if (type === 'retirer') return retraits.length === 1 && retraits[0] === vise;
  if (retraits.length) return false;
  if (type === 'original') return ids.every((x, k) => x === idPhoto(avant[k]));
  return type === 'deplacer' || type === 'couverture';
}

// L'opération sûre, à passer à `reecrireDossier` : appliquée à la liste RELUE, gardée.
export const changerPar = (op) => (lues) => { const a = appliquerOp(lues, op); return a && gardeOp(lues, a, op) ? a : null; };

// LA MARQUE à poser sur une photo neuve de CE dossier. `cleVendeur` : la clé lue (`vrm_cle_marque`), jamais tirée ici.
// { type: 'aucune' } (dossier pas marqué) · { type: 'cle', cle, id } · { type: 'numero', numero } (dossier marqué avant la clé)
// · { type: 'impossible' } (dossier marqué, mais la clé n'est pas lisible ici : la photo n'entre pas).
export function marqueAPoser(fiche, cleVendeur) {
  if (!fiche || !fiche.marquees) return { type: 'aucune' };
  if (fiche.marqueId != null) {
    const id = Number(fiche.marqueId);
    return /^[0-9a-f]{64}$/.test(String(cleVendeur || '')) && Number.isInteger(id) && id > 0 ? { type: 'cle', cle: String(cleVendeur), id } : { type: 'impossible' };
  }
  return fiche.numero != null && String(fiche.numero).trim() ? { type: 'numero', numero: String(fiche.numero) } : { type: 'impossible' };
}
// Pose la marque sur `imgs` par les fonctions de src/enAttente/photos.js (`marquerPhotosCle`, `marquerPhotos`, passées par
// l'écran ou le banc). Rend { ok: true, imgs } (toutes marquées, ou aucune marque à poser) · { ok: false, raison }.
export async function marquerNouvelles(imgs, marque, { cle: marquerCle, numero: marquerNumero } = {}) {
  const l = Array.isArray(imgs) ? imgs : [];
  if (!marque || marque.type === 'aucune') return { ok: true, imgs: l, marquees: false };
  if (marque.type === 'impossible') return { ok: false, raison: 'cle' };
  let m = null;
  try { m = marque.type === 'cle' ? await marquerCle(l, { cle: marque.cle, id: marque.id }) : await marquerNumero(l, { numero: marque.numero }); } catch (_) { m = null; }
  return Array.isArray(m) && m.length === l.length && m.every((x) => x) ? { ok: true, imgs: m, marquees: true } : { ok: false, raison: 'marque' };
}

// Ce que la fiche retient après un geste ÉCRIT : l'ordre du dépôt (lu par l'extension, src/depot/regles.js `photosDepot`) = l'ordre
// du dossier, la couverture = la 1re ; les empreintes (6 au plus) complétées par celles des photos ajoutées.
export function ficheApres(fiche, photos, empreintesNeuves = []) {
  const ids = (Array.isArray(photos) ? photos : []).map(idPhoto).filter(Boolean);
  const out = { depot: { ...((fiche && fiche.depot) || {}), photos: ids, couverture: ids[0] || '' } };
  const e0 = Array.isArray(fiche && fiche.empreintes) ? fiche.empreintes : [];
  const neuves = (empreintesNeuves || []).filter((h) => /^[0-9a-f]{96}$/.test(String(h)) && !e0.includes(h));
  if (neuves.length && e0.length < 6) out.empreintes = [...e0, ...neuves].slice(0, 6);
  return out;
}
