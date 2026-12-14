// LA REPRISE DU STUDIO (11 déc., lot studio-photo-11dec) — Julien : « je vais bientôt m'en servir, je veux que ce soit
// parfait ». L'app se ferme (appel, iOS qui la décharge, batterie) : les photos prises dans le studio ne sont pas perdues.
// Elles vivent sur CET appareil seulement (IndexedDB, base `vrm-studio`), jamais dans le nuage, jamais sur un site, et sont
// effacées dès que le dossier est enregistré ou qu'il les retire. Une base absente (navigation privée) ⇒ rien (pas su : on ne
// promet rien).
const BASE = 'vrm-studio', TABLE = 'prises', CLE = 'courante';
function ouvrir() {
  return new Promise((ok) => {
    try {
      if (typeof indexedDB === 'undefined') { ok(null); return; }
      const r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = () => { try { r.result.createObjectStore(TABLE); } catch (_) {} };
      r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); r.onblocked = () => ok(null);
    } catch (_) { ok(null); }
  });
}
async function faire(mode, f) {
  const db = await ouvrir(); if (!db) return null;
  return new Promise((ok) => {
    try {
      const t = db.transaction(TABLE, mode); const s = t.objectStore(TABLE); const r = f(s);
      t.oncomplete = () => { ok(r && 'result' in r ? r.result : true); db.close(); };
      t.onerror = () => { ok(null); db.close(); }; t.onabort = () => { ok(null); db.close(); };
    } catch (_) { ok(null); try { db.close(); } catch (__) {} }
  });
}
// `photos` : [{ cle, blob, vue }] dans l'ordre de la bande. Rend true · null (pas gardé).
export const garderPrises = (photos) => faire('readwrite', (s) => s.put({ at: Date.now(), photos: (photos || []).filter((p) => p && p.blob).map((p) => ({ cle: String(p.cle), blob: p.blob, vue: p.vue || '' })) }, CLE));
// Rend [{ cle, blob, vue }] (peut être vide) ou null (pas su). Au-delà de 14 jours, rien n'est repris (et c'est effacé).
export async function lirePrises() {
  const x = await faire('readonly', (s) => s.get(CLE));
  if (x === null) return null;
  if (!x || !Array.isArray(x.photos)) return [];
  if (Date.now() - Number(x.at || 0) > 14 * 86400e3) { await effacerPrises(); return []; }
  return x.photos.filter((p) => p && p.blob instanceof Blob);
}
export const effacerPrises = () => faire('readwrite', (s) => s.delete(CLE));
