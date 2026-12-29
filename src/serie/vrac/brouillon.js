// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » — LE BROUILLON DE L'APPAREIL (23 déc. 2026). Rien n'est perdu : fermer la feuille, recharger, quitter
//  Safari… la série reprend où elle était. Tout reste SUR CET APPAREIL (IndexedDB) : les photos (écrites une fois), leur
//  lecture (heure, empreinte, marque), les groupes, ses gestes, ses prix. Rien n'est écrit dans la base ni envoyé.
//  Effacé quand tout est publié, ou sur SON toucher (« Effacer »).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const BASE = 'vrm-photos-vrac', V = 1;
let _db;
function db() {
  if (_db) return _db;
  _db = new Promise((ok) => {
    try {
      if (typeof indexedDB === 'undefined') { ok(null); return; }
      const r = indexedDB.open(BASE, V);
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos'); if (!d.objectStoreNames.contains('etat')) d.createObjectStore('etat'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
    } catch (_) { ok(null); }
  });
  return _db;
}
const tx = async (store, mode, f) => { const d = await db(); if (!d) return null; return new Promise((ok) => { try { const t = d.transaction(store, mode); const s = t.objectStore(store); const r = f(s); t.oncomplete = () => ok(r && 'result' in r ? r.result : true); t.onerror = () => ok(null); t.onabort = () => ok(null); } catch (_) { ok(null); } }); };

// Une photo (le fichier, sa miniature, sa lecture) : écrite une fois, relue à la reprise.
// ⚠️ (27 déc., vers-ebay) Les OCTETS, jamais le fichier : sur iPhone, un `File` rangé n'est qu'un renvoi vers une copie temporaire — l'app
// fermée, il ne se relit plus (cadre vide). Rend true quand la photo est VRAIMENT rangée.
export async function garderPhoto(cle, p) {
  let octets = null; try { octets = p && p.fichier ? await p.fichier.arrayBuffer() : null; } catch (_) { octets = null; }
  if (!octets || !octets.byteLength) return false;
  const { fichier, ...reste } = p;
  return (await tx('photos', 'readwrite', (s) => s.put({ ...reste, octets, type: fichier.type || 'image/jpeg' }, cle))) != null;
}
export async function lirePhoto(cle) {
  const p = await tx('photos', 'readonly', (s) => s.get(cle)); if (!p) return null;
  let octets = p.octets || null; if (!octets && p.fichier) { try { octets = await p.fichier.arrayBuffer(); } catch (_) { octets = null; } }   // la forme d'avant
  if (!octets || !octets.byteLength) return null;   // perdue : comptée (`manque`), jamais un cadre vide
  const type = p.type || (p.fichier && p.fichier.type) || 'image/jpeg';
  return { ...p, octets: undefined, fichier: new File([octets], p.nom || cle + '.jpg', { type }) };
}
// L'état (petit, réécrit à chaque geste) : { v, at, phase, cles: [ordre d'import], groupes, articles, ... }.
export const garderEtat = (e) => tx('etat', 'readwrite', (s) => s.put({ ...e, v: 1, at: Date.now() }, 'courant'));
export const lireEtat = () => tx('etat', 'readonly', (s) => s.get('courant'));
export async function effacerBrouillon() { await tx('etat', 'readwrite', (s) => s.clear()); await tx('photos', 'readwrite', (s) => s.clear()); }
// La reprise : l'état et ses photos (dans l'ordre), ou null. Une photo manquante est dite (jamais inventée).
export async function reprendre() {
  const e = await lireEtat(); if (!e || !Array.isArray(e.cles) || !e.cles.length) return null;
  const photos = []; let manque = 0;
  for (const c of e.cles) { const p = await lirePhoto(c); if (p && p.fichier) photos.push({ ...p, cle: c }); else manque++; }
  return { etat: e, photos, manque };
}
