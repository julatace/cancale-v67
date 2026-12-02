// ── scripts/bancs/_coffre.cjs — lire le COFFRE hors ligne DANS la page (1er déc., lot retraits-hors-ligne) ─────────────
// La photo de Ma journée hors ligne (`vrm_hl_photo_{uid}`) et les codes gardés (`vrm_codes_hors_ligne`) sont CHIFFRÉS sur
// l'appareil (src/coffreHorsLigne.js : AES-GCM, clé non extractible du compte dans IndexedDB `vrm-coffre`). Un banc qui
// jugeait la copie en lisant `localStorage` la relit ici comme l'app : la clé de CE compte, la WebCrypto de la page.
// `k` = 'photo' : la photo de CE compte. Une valeur encore en clair (copie d'avant, injectée par un banc) est rendue telle quelle ; illisible ⇒ null.
const DANS_LA_PAGE = async ([uid, k]) => {
  // uid absent ⇒ celui de la session de la page (le compte connecté).
  if (!uid) { try { uid = JSON.parse(localStorage.getItem('vrm_session') || 'null').user.id; } catch (_) { uid = ''; } }
  if (k === 'photo') k = 'vrm_hl_photo_' + uid;
  const brut = localStorage.getItem(k); if (!brut) return null;
  let o = null; try { o = JSON.parse(brut); } catch (_) { return null; }
  if (!o || o.c !== 'c1') return o;
  if (o.u !== uid) return null;
  const cle = await new Promise((ok) => { const r = indexedDB.open('vrm-coffre', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('cles'); } catch (_) {} };
    r.onsuccess = () => { try { const g = r.result.transaction('cles', 'readonly').objectStore('cles').get(uid); g.onsuccess = () => ok(g.result || null); g.onerror = () => ok(null); } catch (_) { ok(null); } }; r.onerror = () => ok(null); });
  if (!cle) return null;
  const de = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  try { const t = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: de(o.iv) }, cle, de(o.d)); return JSON.parse(new TextDecoder().decode(t)); } catch (_) { return null; }
};
const lireCoffrePage = (pg, uid, k) => pg.evaluate(DANS_LA_PAGE, [uid, k]).catch(() => null);
// Attendre que la copie (déchiffrée) remplisse `test` — l'état, jamais un délai fixe.
async function attendreCoffrePage(pg, uid, k, test = (v) => !!v, ms = 20000) {
  const t0 = Date.now(); let v = null;
  while (Date.now() - t0 < ms) { v = await lireCoffrePage(pg, uid, k); try { if (test(v)) return v; } catch (_) { /* pas encore */ } await pg.waitForTimeout(250); }
  return v;
}
// Réécrire une valeur du coffre (chiffrée avec la clé de CE compte) — pour un banc qui vieillit une photo, par exemple. La page
// relit le coffre à son prochain chargement.
const ECRIRE_DANS_LA_PAGE = async ([uid, k, v]) => {
  const cle = await new Promise((ok) => { const r = indexedDB.open('vrm-coffre', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('cles'); } catch (_) {} };
    r.onsuccess = () => { try { const g = r.result.transaction('cles', 'readonly').objectStore('cles').get(uid); g.onsuccess = () => ok(g.result || null); g.onerror = () => ok(null); } catch (_) { ok(null); } }; r.onerror = () => ok(null); });
  if (!cle) return false;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(JSON.stringify(v))));
  const b64 = (u8) => btoa(String.fromCharCode(...u8));
  localStorage.setItem(k, JSON.stringify({ c: 'c1', u: uid, iv: b64(iv), d: b64(ct) })); return true;
};
const ecrireCoffrePage = (pg, uid, k, v) => pg.evaluate(ECRIRE_DANS_LA_PAGE, [uid, k, v]).catch(() => false);
const clePhotoHl = (uid) => 'vrm_hl_photo_' + uid;
module.exports = { lireCoffrePage, attendreCoffrePage, ecrireCoffrePage, clePhotoHl, CLE_CODES_HL: 'vrm_codes_hors_ligne' };
