// ════════════════════════════════════════════════════════════════════════════
//  LE TRAVAIL LOURD DES PHOTOS, EN PARALLÈLE (16 déc. 2026, filigrane-irregulier)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « l'outil doit être pratique, pas chiant » — 20 photos marquées ne doivent pas faire attendre. Plusieurs Web
// Workers (src/republierMainTravail.js, ses gestes 'marquer', 'net', 'verifier', inchangés) travaillent en même temps :
// autant que de cœurs moins un (celui de l'écran), 4 au plus ; 2 au plus sur iPhone / iPad.
// La MÉMOIRE est tenue par un budget de pixels en cours (`reserverPixels`) : une photo de 12 Mpx prend ~0,45 Go le temps de
// son travail (toile, copie, bornes) ; sur iPhone une seule photo de cette taille à la fois (les autres attendent leur tour),
// plusieurs petites ensemble. Sans Worker : `demanderTravail` rend null et l'appelant fait le même geste ici.
// Aucun réseau, aucune donnée gardée : un message, une réponse.

const PLAFOND = 4;
export function estIOS() {
  try {
    const n = globalThis.navigator || {};
    return /iP(hone|ad|od)/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
  } catch (_) { return false; }
}
// Le nombre de Workers (et de photos préparées ensemble).
export function taillePool() {
  let hc = 2;
  try { hc = Number(globalThis.navigator && globalThis.navigator.hardwareConcurrency) || 2; } catch (_) {}
  return Math.max(1, Math.min(estIOS() ? 2 : PLAFOND, hc - 1));
}
// Les pixels en cours de travail au plus (une photo plus grande passe quand même, seule).
export function budgetPixels() { return estIOS() ? 13e6 : 40e6; }

let _pool = null; let _n = 0; let _echecs = 0;
const _file = [];
function creer() {
  try {
    if (typeof Worker !== 'function' || typeof OffscreenCanvas === 'undefined') return null;
    const w = new Worker(new URL('./republierMainTravail.js', import.meta.url), { type: 'module' });
    const t = { w, tache: null };
    w.onmessage = (e) => { const r = e.data || {}; const j = t.tache; if (j && j.n === r.n) { t.tache = null; j.ok(r); } servir(); };
    w.onerror = () => {
      // Un Worker tombé : SA tâche est rendue « worker » (l'appelant la refait ici), il est retiré ; deux chutes ⇒ plus de Worker.
      const j = t.tache; t.tache = null; if (j) j.ok({ ok: false, erreur: 'worker' });
      try { w.terminate(); } catch (_) {}
      if (_pool) _pool = _pool.filter((x) => x !== t);
      if (++_echecs >= 2) { _pool = false; while (_file.length) _file.shift().ok({ ok: false, erreur: 'worker' }); }
      else servir();
    };
    return t;
  } catch (_) { return null; }
}
function servir() {
  if (!_pool) return;
  while (_file.length) {
    let t = _pool.find((x) => !x.tache);
    if (!t && _pool.length < taillePool()) { t = creer(); if (t) _pool.push(t); }
    if (!t) { if (!_pool.length) { _pool = false; while (_file.length) _file.shift().ok(null); } return; }
    const j = _file.shift(); t.tache = j;
    try { t.w.postMessage({ ...j.msg, n: j.n }, j.transfert); } catch (_) { t.tache = null; j.ok(null); }
  }
}
// Un geste au premier Worker libre. Rend sa réponse, ou null (pas de Worker : à faire ici).
export function demanderTravail(msg, transfert = []) {
  if (_pool === false) return Promise.resolve(null);
  if (_pool === null) {
    const t = creer();
    if (!t) { _pool = false; return Promise.resolve(null); }
    _pool = [t];
  }
  return new Promise((ok) => { _file.push({ msg, transfert, n: ++_n, ok }); servir(); });
}

// Le budget de pixels : `await reserverPixels(w * h)` rend la fonction qui les libère.
let _enCours = 0; const _attente = [];
export function reserverPixels(px) {
  const p = Math.max(0, Number(px) || 0);
  const prendre = () => { _enCours += p; let libre = false; return () => { if (libre) return; libre = true; _enCours -= p; reveiller(); }; };
  if (_enCours === 0 || _enCours + p <= budgetPixels()) return Promise.resolve(prendre());
  return new Promise((ok) => _attente.push({ p, ok: () => ok(prendre()) }));
}
function reveiller() {
  while (_attente.length && (_enCours === 0 || _enCours + _attente[0].p <= budgetPixels())) _attente.shift().ok();
}

// `fn(i)` pour i = 0 … n − 1, `limite` à la fois ; rend les résultats DANS L'ORDRE des i.
export async function enParallele(n, fn, limite = taillePool()) {
  const out = new Array(n); let k = 0;
  const fil = async () => { while (k < n) { const i = k++; out[i] = await fn(i); } };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(n, limite)) }, fil));
  return out;
}
