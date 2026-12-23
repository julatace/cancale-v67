// ════════════════════════════════════════════════════════════════════════════
//  LE COFFRE HORS LIGNE (1er déc. 2026, lot retraits-hors-ligne — validé par Julien : « tout doit être parfait »)
//  Les CODES et QR des colis à retirer restent lisibles SANS réseau (iPhone au point relais, mode avion) — et la copie
//  gardée sur l'appareil n'est plus en clair : elle est CHIFFRÉE, par compte VRM, et part à la déconnexion.
//
//  Ce qui est gardé : la photo de Ma journée hors ligne (`vrm_hl_photo_{uid}`, src/journeeHorsLigne.js : colis à
//  envoyer, à retirer avec leurs codes et QR) et la liste des codes (`vrm_codes_hors_ligne`, l'écran Colis). Mêmes
//  règles que les listes gardées (src/copieLignes.js) :
//    · une copie appartient à UN compte : la clé de chiffrement est celle de CE compte (`uid`), la valeur chiffrée le
//      répète (`u`) et elle est vérifiée à la lecture ; ouvrir le coffre d'un compte efface les clés de tout autre ;
//    · la déconnexion (et le changement de vendeur) efface TOUT : les valeurs (`wipeLocalData` retire les `vrm_*`) et
//      les clés (`effacerCoffre` : la base IndexedDB `vrm-coffre` entière) ;
//    · « pas su » ≠ « rien » : une copie illisible (autre compte, clé effacée, navigateur sans chiffrement) ne rend
//      JAMAIS une liste vide — elle rend `null` et l'écran dit qu'il n'a rien de gardé ici.
//  Le chiffrement : AES-GCM 256 (WebCrypto), une clé par compte, NON EXTRACTIBLE (le navigateur l'utilise, personne ne
//  peut la lire ni l'exporter), rangée dans IndexedDB ; un IV neuf de 12 octets à chaque écriture. Aucun service, aucune
//  clé de Julien (§2.9) : tout se passe sur l'appareil. Sans WebCrypto ou sans IndexedDB : RIEN n'est gardé (jamais en
//  clair) — en ligne tout marche, hors ligne l'écran le dit.
//
//  Forme : les écrans gardent leur lecture synchrone. `stockageCoffre(uid)` rend { getItem, setItem } (la forme de
//  `localStorage`) servi par la MÉMOIRE déchiffrée ; la première lecture lance le déchiffrement (quelques ms) et
//  annonce `vrm:coffre` quand il est prêt — les écrans se redessinent. Une écriture met la mémoire à jour tout de suite
//  et chiffre en arrière-plan (dans l'ordre). Une copie d'avant ce lot, en clair, est reprise une fois puis réécrite
//  chiffrée (plus jamais en clair).
//  Exécuté par scripts/audit-coffre-hors-ligne.cjs (WebCrypto de Node, IndexedDB simulée) ; banc codes-hors-ligne.
// ════════════════════════════════════════════════════════════════════════════

export const BASE_COFFRE = 'vrm-coffre';
export const EVT_COFFRE = 'vrm:coffre';
export const CLE_CODES = 'vrm_codes_hors_ligne';
export const PREFIXE_PHOTO = 'vrm_hl_photo_';
const MARQUE = 'c1';
const uidValide = (u) => typeof u === 'string' && u.length > 0 && u.length <= 80 && !/\s/.test(u);
// Les seules clés que le coffre garde : celles de CE compte.
export const cleDuCoffre = (uid, k) => k === CLE_CODES || k === PREFIXE_PHOTO + uid;

// ── L'environnement (le navigateur ; un audit le remplace) ─────────────────────
let ENV = null;
const env = () => ENV || {
  subtle: (typeof crypto !== 'undefined' && crypto.subtle) || null,
  aleatoire: (n) => crypto.getRandomValues(new Uint8Array(n)),
  idb: typeof indexedDB !== 'undefined' ? indexedDB : null,
  stockage: typeof localStorage !== 'undefined' ? localStorage : null,
  annoncer: () => { try { window.dispatchEvent(new Event(EVT_COFFRE)); } catch (_) { /* rien */ } },
};
export function poserEnvironnementCoffre(e) { ENV = e; oublierMemoire(); }

const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); };
const deB64 = (s) => { const t = atob(s); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };

// ── Les clés, une par compte, dans IndexedDB ───────────────────────────────────
function ouvrirBase(idb) {
  return new Promise((ok, ko) => {
    let r; try { r = idb.open(BASE_COFFRE, 1); } catch (e) { ko(e); return; }
    r.onupgradeneeded = () => { try { r.result.createObjectStore('cles'); } catch (_) { /* déjà là */ } };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
}
const req = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const _cles = new Map();   // uid → Promise<CryptoKey|null>
async function cleDe(uid, creer) {
  const E = env();
  if (!E.subtle || !E.idb || !uidValide(uid)) return null;
  const db = await ouvrirBase(E.idb);
  try {
    const st = db.transaction('cles', 'readonly').objectStore('cles');
    let cle = await req(st.get(uid));
    if (cle || !creer) return cle || null;
    cle = await E.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const tx = db.transaction('cles', 'readwrite'); const s2 = tx.objectStore('cles');
    // Un compte à la fois : les clés de tout autre compte partent (leurs copies deviennent illisibles).
    const toutes = await req(s2.getAllKeys());
    for (const k of toutes) if (k !== uid) s2.delete(k);
    s2.put(cle, uid);
    await new Promise((ok, ko) => { tx.oncomplete = ok; tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error); });
    return cle;
  } finally { try { db.close(); } catch (_) { /* rien */ } }
}
function cle(uid, creer = false) {
  const k = uid + (creer ? ':c' : '');
  if (!_cles.has(k)) _cles.set(k, cleDe(uid, creer).catch(() => null).then((c) => { if (!c) _cles.delete(k); return c; }));
  return _cles.get(k);
}

// ── Chiffrer, déchiffrer UNE valeur (texte JSON) ───────────────────────────────
export async function chiffrer(uid, texte) {
  const E = env(); const c = await cle(uid, true); if (!c) return null;
  const iv = E.aleatoire(12);
  const ct = new Uint8Array(await E.subtle.encrypt({ name: 'AES-GCM', iv }, c, new TextEncoder().encode(String(texte))));
  return JSON.stringify({ c: MARQUE, u: uid, iv: b64(iv), d: b64(ct) });
}
export const estChiffre = (brut) => typeof brut === 'string' && brut.startsWith('{"c":"' + MARQUE + '"');
export async function dechiffrer(uid, brut) {
  try {
    const o = JSON.parse(brut);
    if (!o || o.c !== MARQUE || o.u !== uid) return null;   // la copie d'un autre compte ne se lit jamais
    const c = await cle(uid, false); if (!c) return null;
    const t = await env().subtle.decrypt({ name: 'AES-GCM', iv: deB64(o.iv) }, c, deB64(o.d));
    return new TextDecoder().decode(t);
  } catch (_) { return null; }
}

// ── La mémoire déchiffrée, par compte ──────────────────────────────────────────
// uid → { etat: 'charge'|'pret', v: Map(k → texte|null), file: Promise }
const _mem = new Map();
function oublierMemoire() { _mem.clear(); _cles.clear(); }
function charger(uid) {
  let m = _mem.get(uid);
  if (m) return m;
  m = { etat: 'charge', v: new Map(), file: Promise.resolve() };
  _mem.set(uid, m);
  // Un seul compte en mémoire : celle d'un autre part.
  for (const k of [..._mem.keys()]) if (k !== uid) _mem.delete(k);
  m.file = (async () => {
    const S = env().stockage;
    for (const k of [CLE_CODES, PREFIXE_PHOTO + uid]) {
      let brut = null; try { brut = S ? S.getItem(k) : null; } catch (_) { brut = null; }
      if (!brut) { if (!m.v.has(k)) m.v.set(k, null); continue; }
      if (estChiffre(brut)) { const t = await dechiffrer(uid, brut); if (!m.v.has(k)) m.v.set(k, t); continue; }
      // Une copie d'avant le coffre, en clair : reprise (si elle est de CE compte), puis réécrite chiffrée — ou retirée.
      let p = null; try { p = JSON.parse(brut); } catch (_) { p = null; }
      // (la liste des codes d'avant le 10 nov. ne portait pas d'`uid` : elle est celle de ce compte — `vrm_*` part à chaque changement)
      const aLui = p && typeof p === 'object' && (p.uid === uid || (k === CLE_CODES && p.uid == null));
      if (!m.v.has(k)) m.v.set(k, aLui ? brut : null);
      if (aLui) { const c = await chiffrer(uid, brut); try { if (c) S.setItem(k, c); else S.removeItem(k); } catch (_) { /* rien */ } }
      else { try { S.removeItem(k); } catch (_) { /* rien */ } }
    }
    m.etat = 'pret'; env().annoncer();
  })().catch(() => { m.etat = 'pret'; env().annoncer(); });
  return m;
}
export const coffrePret = (uid) => { const m = _mem.get(uid); return !!m && m.etat === 'pret'; };
export const attendreCoffre = (uid) => (uidValide(uid) ? charger(uid).file : Promise.resolve());

// LE STOCKAGE D'UN COMPTE : la forme de `localStorage`, pour les deux clés du coffre seulement.
export function stockageCoffre(uid) {
  return {
    getItem(k) {
      if (!uidValide(uid) || !cleDuCoffre(uid, k)) return null;
      const m = charger(uid);
      return m.v.has(k) ? m.v.get(k) : null;
    },
    setItem(k, texte) {
      if (!uidValide(uid) || !cleDuCoffre(uid, k)) return;
      const m = charger(uid);
      m.v.set(k, String(texte));
      // Chiffré dans l'ordre des écritures ; sans chiffrement possible, RIEN n'est gardé (jamais en clair).
      m.file = m.file.then(async () => {
        const c = await chiffrer(uid, texte); const S = env().stockage;
        try { if (c) S.setItem(k, c); else S.removeItem(k); } catch (_) { /* stockage plein ou refusé : la mémoire reste */ }
      }).catch(() => {});
    },
    removeItem(k) { if (!uidValide(uid) || !cleDuCoffre(uid, k)) return; const m = charger(uid); m.v.set(k, null); try { env().stockage.removeItem(k); } catch (_) { /* rien */ } },
  };
}

// La lecture d'une valeur JSON du coffre (null si absente, illisible, pas encore déchiffrée).
export function lireCoffre(uid, k) { try { const t = stockageCoffre(uid).getItem(k); return t ? JSON.parse(t) : null; } catch (_) { return null; } }
export function ecrireCoffre(uid, k, v) { try { stockageCoffre(uid).setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } }

// LA DÉCONNEXION : la mémoire et TOUTES les clés partent (les valeurs `vrm_*` sont retirées par l'appelant).
export function effacerCoffre() {
  oublierMemoire();
  try { const E = env(); if (E.idb) E.idb.deleteDatabase(BASE_COFFRE); } catch (_) { /* rien */ }
}
