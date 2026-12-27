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
let memoire = null, photosMemoire = new Map();   // sans stockage (navigation privée) : la session seulement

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
  memoire = null; photosMemoire = new Map(); ecrites = new Map();
  try { localStorage.removeItem(CLE_BROUILLON_NA); } catch (_) {}
  ouvrir().then((db) => { if (!db) return; try { const t = db.transaction(MAGASIN, 'readwrite'); t.objectStore(MAGASIN).clear(); t.oncomplete = () => db.close(); } catch (_) {} }).catch(() => {});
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
// ⚠️ (27 déc. 2026, vers-ebay — Julien, sur son iPhone : « Photo principale, j'ai pas de photo ») CAUSE : on rangeait le FICHIER
// choisi (`File`). Sur iPhone, ce fichier n'est qu'un renvoi vers une copie temporaire de Photos : l'app fermée, le système
// l'efface, IndexedDB rend encore un objet (`Blob`) mais plus un seul octet — le cadre restait vide, et rien ne le disait.
// Désormais : les OCTETS eux-mêmes, lus tout de suite, UNE entrée par photo (jamais 14 originaux réécrits d'un bloc), et la photo
// PRÉPARÉE (1200 px) dès qu'elle est prête : rouvrir ne redécode plus rien. Ce qui ne se relit pas est PERDU, compté et dit.
let ecrites = new Map();   // cle → 'octets' | 'prete' : ce qui est déjà rangé (jamais réécrit)
const CLE_P = (cle) => 'p:' + cle;
const attendre = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const fin = (t) => new Promise((ok) => { t.oncomplete = () => ok(true); t.onerror = () => ok(false); t.onabort = () => ok(false); });
let demandePersistance = false;
let file = Promise.resolve(true);
// `photos` : [{ cle, source: Blob, img?, empreinte? }] dans l'ordre (la principale d'abord). Une écriture à la fois. Rend true (tout
// est rangé) · false (une photo n'a pas pu l'être : place, navigation privée, fichier illisible).
export function garderPhotos(photos) { const l = (Array.isArray(photos) ? photos : []).filter((p) => p && p.cle); file = file.then(() => garder0(l), () => garder0(l)); return file; }
async function garder0(l) {
  // Le navigateur garde ce qui est rangé même quand la place manque (sinon l'iPhone peut vider IndexedDB) : demandé une fois.
  if (!demandePersistance) { demandePersistance = true; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (_) {} }
  let tout = true; const db = await ouvrir();
  try {
    for (const p of l) {
      const etat = p.img ? 'prete' : 'octets'; const deja = ecrites.get(p.cle);
      if (deja === 'prete' || deja === etat) continue;
      const avant = photosMemoire.get(p.cle) || {};
      let octets = avant.octets || null;
      if (!octets && p.source instanceof Blob) { try { octets = await p.source.arrayBuffer(); } catch (_) { octets = null; } }
      if (!(octets && octets.byteLength) && !p.img) { tout = false; continue; }
      const x = { cle: p.cle, type: (p.source && p.source.type) || avant.type || 'image/jpeg', octets, ...(p.img ? { img: p.img, empreinte: p.empreinte || '' } : {}) };
      if (!db) { photosMemoire.set(p.cle, x); tout = false; continue; }
      let ok = false; try { const t = db.transaction(MAGASIN, 'readwrite'); t.objectStore(MAGASIN).put(x, CLE_P(p.cle)); ok = await fin(t); } catch (_) { ok = false; }
      // Plus de place pour l'original : la photo préparée seule (cent fois plus petite) suffit à la retrouver.
      if (!ok && x.img && x.octets) { try { const t = db.transaction(MAGASIN, 'readwrite'); t.objectStore(MAGASIN).put({ ...x, octets: null }, CLE_P(p.cle)); ok = await fin(t); } catch (_) { ok = false; } }
      if (ok) { ecrites.set(p.cle, etat); photosMemoire.delete(p.cle); } else { photosMemoire.set(p.cle, x); tout = false; }
    }
    if (db) { try {
      const vivantes = new Set(l.map((p) => CLE_P(p.cle))); const t = db.transaction(MAGASIN, 'readwrite'), m = t.objectStore(MAGASIN);
      for (const k of await attendre(m.getAllKeys())) if (!vivantes.has(k)) { m.delete(k); ecrites.delete(String(k).slice(2)); }
      await fin(t);
    } catch (_) {} }
  } finally { try { if (db) db.close(); } catch (_) {} }
  return tout;
}
export async function lirePhotos(ordre = null) {
  const out = new Map(photosMemoire); const db = await ouvrir();
  if (db) {
    try {
      const m = db.transaction(MAGASIN, 'readonly').objectStore(MAGASIN);
      const cles = (await attendre(m.getAllKeys())).map(String);
      for (const k of cles) {
        if (k === 'photos') { const v = await attendre(m.get(k)); for (const x of Array.isArray(v) ? v : []) if (x && x.cle && !out.has(x.cle)) out.set(x.cle, x); continue; }   // la forme d'avant
        if (ordre && !ordre.includes(k.slice(2))) continue;
        const x = await attendre(m.get(k)); if (x && x.cle) out.set(x.cle, x);
      }
    } catch (_) { /* ce qui est lu est lu ; le reste est compté perdu */ }
    try { db.close(); } catch (_) {}
  }
  return [...out.values()];
}
// Ce qui revient VRAIMENT, dans l'ordre : chaque photo a des octets (ou sa version préparée) ; sinon elle est PERDUE, comptée —
// jamais un cadre vide. Rend { photos: [{ cle, blob, img, empreinte }], perdues }.
export async function trierPhotosBrouillon(ordre, lues) {
  const par = new Map((Array.isArray(lues) ? lues : []).filter((x) => x && x.cle).map((x) => [x.cle, x]));
  const photos = []; let perdues = 0;
  for (const cle of Array.isArray(ordre) ? ordre : []) {
    const x = par.get(cle) || {}; const img = typeof x.img === 'string' && /^data:image\//.test(x.img) ? x.img : '';
    let octets = x.octets || null;
    if (!octets && x.blob && x.blob.size) { try { octets = await x.blob.arrayBuffer(); } catch (_) { octets = null; } }
    if (!octets || !octets.byteLength) { octets = null; if (!img) { perdues++; continue; } }
    photos.push({ cle, blob: octets ? new Blob([octets], { type: x.type || (x.blob && x.blob.type) || 'image/jpeg' }) : null, img, empreinte: x.empreinte || '' });
  }
  return { photos, perdues };
}
// L'étape où reprendre : sans photo, ou s'il en manque, à l'étape 1 (il les remet) ; sinon là où il était.
export function etapeDeReprise(etape, { photos = 0, perdues = 0 } = {}) {
  if (!photos || perdues) return 'photos';
  return ['photos', 'details', 'prix', 'ou'].includes(etape) ? etape : 'photos';
}
