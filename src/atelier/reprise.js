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
// (31 déc., appareil dans la page) UNE LIGNE PAR PHOTO : réécrire toute la séance à chaque prise recopiait les précédentes (15 photos de
// 4 Mo ⇒ 60 Mo réécrits à la quinzième). L'index (`<cle>`) dit l'ordre, chaque photo vit sous `<cle>/<sa clé>` et n'est écrite
// qu'une fois. L'ancienne forme (les photos DANS l'index) se lit toujours. `cle` : 'courante' (le studio) · 'annonce' (une annonce).
// Les écritures passent l'une après l'autre : une prise rapide n'est jamais écrasée par l'état d'avant.
let suite = Promise.resolve();
const enOrdre = (f) => { const p = suite.then(f, f); suite = p.catch(() => {}); return p; };
const ecrites = new Map();      // cle -> Set des photos déjà rangées par cette page
const bornes = (cle) => IDBKeyRange.bound(cle + '/', cle + '/\uffff');
// `photos` : [{ cle, blob, vue }] dans l'ordre de la bande. Rend true · null (pas gardé).
// ⚠️ Les OCTETS, jamais le Blob : WebKit refuse un Blob dans cette base en navigation privée (toute l'écriture est annulée, sans erreur).
export const garderPrises = (photos, cle = CLE) => enOrdre(async () => {
  const l = (photos || []).filter((p) => p && p.blob).map((p) => ({ cle: String(p.cle), blob: p.blob, vue: p.vue || '' }));
  const deja = ecrites.get(cle) || new Set(), voulues = new Set(l.map((p) => p.cle));
  const neuves = [];
  for (const p of l) if (!deja.has(p.cle)) { try { neuves.push([p.cle, { type: p.blob.type || 'image/jpeg', octets: await p.blob.arrayBuffer() }]); } catch (_) { voulues.delete(p.cle); } }
  const r = await faire('readwrite', (s) => {
    if (!deja.size) s.delete(bornes(cle));
    for (const k of deja) if (!voulues.has(k)) s.delete(cle + '/' + k);
    for (const [k, v] of neuves) s.put(v, cle + '/' + k);
    return s.put({ at: Date.now(), v: 2, ordre: l.map((p) => ({ cle: p.cle, vue: p.vue })) }, cle);
  });
  if (r === null) { ecrites.delete(cle); return null; }
  ecrites.set(cle, voulues); return true;
});
// Rend [{ cle, blob, vue }] (peut être vide) ou null (pas su). Au-delà de 14 jours, rien n'est repris (et c'est effacé).
export async function lirePrises(cle = CLE) {
  await suite.catch(() => {});
  const x = await faire('readonly', (s) => s.get(cle));
  if (x === null) return null;
  if (!x || typeof x !== 'object') return [];
  if (Date.now() - Number(x.at || 0) > 14 * 86400e3) { await effacerPrises(cle); return []; }
  if (Array.isArray(x.photos)) return x.photos.filter((p) => p && p.blob instanceof Blob);
  if (!Array.isArray(x.ordre)) return [];
  const out = [];
  for (const p of x.ordre) { const b = await faire('readonly', (s) => s.get(cle + '/' + p.cle)); if (b === null) return null; const photo = b instanceof Blob ? b : b && b.octets ? new Blob([b.octets], { type: b.type }) : null; if (photo) out.push({ cle: p.cle, blob: photo, vue: p.vue || '' }); }
  return out;
}
export const effacerPrises = (cle = CLE) => enOrdre(() => { ecrites.delete(cle); return faire('readwrite', (s) => { s.delete(bornes(cle)); return s.delete(cle); }); });
