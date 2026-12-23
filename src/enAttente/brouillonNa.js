// ════════════════════════════════════════════════════════════════════════════
//  LE BROUILLON DE « NOUVEL ARTICLE » (23 déc. 2026, lot nouvel-article-anime)
//  Julien (23 déc.) : « qu'on puisse interrompre et qu'après il puisse reprendre ». L'écran qui se ferme ne perd rien : les
//  champs, ce que VRM a rempli, ce qu'IL a touché, la file du robot et l'étape sont rangés SUR CET APPAREIL (localStorage) ;
//  les photos (les fichiers d'origine) dans IndexedDB. Rien ne part en base : un brouillon n'est pas un article (aucun N°
//  réservé). Effacé à la création de l'article, à « Recommencer », à l'arrivée de nouvelles photos. Plus vieux que 7 jours :
//  ignoré (et effacé).
// ════════════════════════════════════════════════════════════════════════════
export const CLE_BROUILLON_NA = 'vrm_na_brouillon';
const BASE = 'vrm-na-brouillon', MAGASIN = 'photos', DUREE = 7 * 24 * 3600 * 1000;
let memoire = null, photosMemoire = null;   // sans stockage (navigation privée) : la session seulement

export function lireBrouillon(maintenant = Date.now()) {
  let b = null;
  try { const t = localStorage.getItem(CLE_BROUILLON_NA); b = t ? JSON.parse(t) : null; } catch (_) { b = memoire; }
  if (!b || typeof b !== 'object' || b.version !== 1) return null;
  if (!(maintenant - Number(b.at) < DUREE)) { effacerBrouillon(); return null; }
  return b;
}
export function ecrireBrouillon(b) {
  const x = { ...b, version: 1, at: Date.now() };
  memoire = x;
  try { localStorage.setItem(CLE_BROUILLON_NA, JSON.stringify(x)); } catch (_) {}
  return x;
}
export function effacerBrouillon() {
  memoire = null; photosMemoire = null;
  try { localStorage.removeItem(CLE_BROUILLON_NA); } catch (_) {}
  ouvrir().then((db) => { if (!db) return; try { db.transaction(MAGASIN, 'readwrite').objectStore(MAGASIN).delete('photos'); } catch (_) {} }).catch(() => {});
}
// Un brouillon vaut d'être repris : au moins une photo ou un champ écrit.
export const brouillonUtile = (b) => !!(b && ((Array.isArray(b.ordre) && b.ordre.length) || Object.values(b.v || {}).some((x) => typeof x === 'string' && x.trim())));

function ouvrir() {
  return new Promise((ok) => {
    try {
      if (typeof indexedDB === 'undefined') { ok(null); return; }
      const r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore(MAGASIN); } catch (_) {} };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
    } catch (_) { ok(null); }
  });
}
// `photos` : [{ cle, source: Blob }] dans l'ordre (la principale d'abord).
export async function garderPhotos(photos) {
  const l = (Array.isArray(photos) ? photos : []).filter((p) => p && p.cle && p.source instanceof Blob).map((p) => ({ cle: p.cle, blob: p.source }));
  photosMemoire = l;
  const db = await ouvrir(); if (!db) return false;
  return new Promise((ok) => { try { const t = db.transaction(MAGASIN, 'readwrite'); t.objectStore(MAGASIN).put(l, 'photos'); t.oncomplete = () => ok(true); t.onerror = () => ok(false); } catch (_) { ok(false); } });
}
export async function lirePhotos() {
  const db = await ouvrir(); if (!db) return photosMemoire || [];
  return new Promise((ok) => { try { const r = db.transaction(MAGASIN, 'readonly').objectStore(MAGASIN).get('photos'); r.onsuccess = () => ok(Array.isArray(r.result) ? r.result : photosMemoire || []); r.onerror = () => ok(photosMemoire || []); } catch (_) { ok(photosMemoire || []); } });
}
