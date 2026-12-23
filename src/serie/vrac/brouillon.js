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
export const garderPhoto = (cle, p) => tx('photos', 'readwrite', (s) => s.put(p, cle));
export const lirePhoto = (cle) => tx('photos', 'readonly', (s) => s.get(cle));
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
