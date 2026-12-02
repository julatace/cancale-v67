// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE COFFRE HORS LIGNE » (1er déc., lot retraits-hors-ligne) — src/coffreHorsLigne.js
//
//  Exécute le VRAI module (importé, pas recopié) avec la VRAIE WebCrypto (celle de Node) et une IndexedDB simulée, et
//  juge ce qu'il REND :
//   C1 la copie gardée n'est JAMAIS en clair : aucun code, aucun titre, aucun lieu dans le stockage de l'appareil ;
//   C2 rouverte (nouvelle page, même appareil, même compte) elle se relit À L'IDENTIQUE (les codes, les QR) ;
//   C3 un autre compte ne la lit jamais (ni par la clé, ni en déchiffrant la valeur de l'autre) ;
//   C4 la déconnexion efface les clés : la valeur restée (si elle restait) ne se relit plus — « pas su » (null), jamais [] ;
//   C5 une copie d'avant le coffre, EN CLAIR, est reprise une fois et réécrite chiffrée ; celle d'un autre compte part ;
//   C6 sans chiffrement possible, rien n'est gardé (jamais un repli en clair) ;
//   C7 les écrans passent par le coffre : aucune lecture/écriture en clair de `vrm_codes_hors_ligne` ni de la photo, et
//      `wipeLocalData` appelle `effacerCoffre`.
//  `--prouve` : réaffaiblit chaque règle tour à tour (copie du module) et exige le rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'coffreHorsLigne.js');
const { webcrypto } = require('crypto');

const MUTATIONS = {
  'en-clair': ["try { if (c) S.setItem(k, c); else S.removeItem(k); } catch (_) { /* stockage plein ou refusé : la mémoire reste */ }", "try { S.setItem(k, c || texte); } catch (_) {}"],
  // (Le contrôle `o.u !== uid` n'a pas de mutation : sans lui, la clé de l'autre compte refuse déjà de déchiffrer — C3 reste
  // vert ; c'est une deuxième barrière, pas la seule.)
  'clair-garde': ["if (aLui) { const c = await chiffrer(uid, brut); try { if (c) S.setItem(k, c); else S.removeItem(k); } catch (_) { /* rien */ } }", "if (aLui) { /* gardée telle quelle */ }"],
  'efface-rien': ["try { const E = env(); if (E.idb) E.idb.deleteDatabase(BASE_COFFRE); } catch (_) { /* rien */ }", "/* rien */"],
};

// ── Une IndexedDB minimale (open / upgrade / transaction / get / put / delete / getAllKeys / deleteDatabase) ──
function fausseIdb() {
  const bases = new Map();
  const later = (f) => setTimeout(f, 0);
  const requete = (fn) => { const r = {}; later(() => { try { r.result = fn(); r.onsuccess && r.onsuccess(); } catch (e) { r.error = e; r.onerror && r.onerror(); } }); return r; };
  return {
    bases,
    open(nom) {
      const r = {};
      later(() => {
        const neuve = !bases.has(nom); if (neuve) bases.set(nom, new Map());
        const magasins = bases.get(nom);
        const db = {
          createObjectStore: (s) => { magasins.set(s, new Map()); },
          close: () => {},
          transaction: () => {
            const tx = {};
            tx.objectStore = (s) => { const m = magasins.get(s);
              return { get: (k) => requete(() => m.get(k)), put: (v, k) => { m.set(k, v); return requete(() => k); }, delete: (k) => { m.delete(k); return requete(() => undefined); }, getAllKeys: () => requete(() => [...m.keys()]) }; };
            later(() => later(() => tx.oncomplete && tx.oncomplete()));
            return tx;
          },
        };
        r.result = db;
        if (neuve && r.onupgradeneeded) r.onupgradeneeded();
        r.onsuccess && r.onsuccess();
      });
      return r;
    },
    deleteDatabase(nom) { bases.delete(nom); return {}; },
  };
}
function stockage() { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m }; }
const attendre = (ms = 30) => new Promise((ok) => setTimeout(ok, ms));

async function verifier(fichier) {
  let ko = 0; const out = [];
  const dit = (bon, quoi, d) => { if (!bon) ko++; out.push(`${bon ? 'OK  ' : 'KO  '}${quoi}${d ? ' — ' + d : ''}`); };
  const M = await import(pathToFileURL(fichier).href + '?t=' + Date.now() + Math.random());
  const A = '11111111-2222-3333-4444-555555555555', B = '99999999-8888-7777-6666-555555555555';
  const idb = fausseIdb(), S = stockage();
  let annonces = 0;
  const poser = (o = {}) => M.poserEnvironnementCoffre({ subtle: webcrypto.subtle, aleatoire: (n) => webcrypto.getRandomValues(new Uint8Array(n)), idb, stockage: S, annoncer: () => { annonces++; }, ...o });
  poser();
  const photo = { v: 2, uid: A, at: Date.now(), envoyer: [], retirer: [{ titre: 'Nike Dunk Low Panda', lieu: 'Tabac du Port', code: '978216', qr: 'data:image/png;base64,QUJD', id: 'e:MR1' }], aVerifier: [] };
  const codes = { at: 1, vu: 1, uid: A, codes: [{ code: '4471', lieu: 'Tabac du Port', titre: 'Nike Dunk Low Panda', id: 'e:MR1', qr: true }] };
  const st = M.stockageCoffre(A);
  st.setItem(M.PREFIXE_PHOTO + A, JSON.stringify(photo));
  M.ecrireCoffre(A, M.CLE_CODES, codes);
  await M.attendreCoffre(A); await attendre(60);
  const tout = [...S._m.values()].join('\n');
  dit(S._m.size === 2 && !/978216|4471|Panda|Tabac/.test(tout) && [...S._m.values()].every((v) => M.estChiffre(v)), 'C1 la copie gardée n\'est jamais en clair (ni code, ni titre, ni lieu)', tout.slice(0, 120));
  // Nouvelle page : la mémoire repart de zéro, la même IndexedDB, le même stockage.
  poser();
  dit(M.stockageCoffre(A).getItem(M.PREFIXE_PHOTO + A) === null, 'C2 avant déchiffrement : rien d\'affirmé (null, pas une copie vide)');
  await M.attendreCoffre(A);
  const relue = M.lireCoffre(A, M.PREFIXE_PHOTO + A), relus = M.lireCoffre(A, M.CLE_CODES);
  dit(!!relue && relue.retirer[0].code === '978216' && relue.retirer[0].qr === photo.retirer[0].qr && !!relus && relus.codes[0].code === '4471', 'C2 rouverte : codes et QR relus à l\'identique', JSON.stringify(relue && relue.retirer[0]));
  dit(annonces > 0 && M.coffrePret(A), 'C2 le coffre annonce qu\'il est prêt (les écrans se redessinent)');
  // Un autre compte.
  dit(M.stockageCoffre(B).getItem(M.PREFIXE_PHOTO + A) === null, 'C3 un autre compte ne lit pas la photo par sa clé');
  dit((await M.dechiffrer(B, S.getItem(M.CLE_CODES))) === null, 'C3 un autre compte ne déchiffre pas la valeur de l\'autre');
  poser(); await M.attendreCoffre(B);
  dit(M.lireCoffre(B, M.CLE_CODES) === null, 'C3 le coffre d\'un autre compte ne rend pas les codes de A');
  // Déconnexion.
  poser(); M.effacerCoffre(); await attendre(20);
  poser(); await M.attendreCoffre(A);
  dit(!idb.bases.has(M.BASE_COFFRE) || M.lireCoffre(A, M.CLE_CODES) === null, 'C4 après la déconnexion : clés effacées, plus rien ne se relit');
  dit(M.lireCoffre(A, M.CLE_CODES) === null, 'C4 « pas su » : null, jamais une liste vide');
  // Une copie d'avant le coffre, en clair.
  const S2 = stockage(); const idb2 = fausseIdb();
  S2.setItem(M.PREFIXE_PHOTO + A, JSON.stringify(photo)); S2.setItem(M.CLE_CODES, JSON.stringify({ ...codes, uid: B }));
  M.poserEnvironnementCoffre({ subtle: webcrypto.subtle, aleatoire: (n) => webcrypto.getRandomValues(new Uint8Array(n)), idb: idb2, stockage: S2, annoncer: () => {} });
  await M.attendreCoffre(A); await attendre(40);
  const lue = M.lireCoffre(A, M.PREFIXE_PHOTO + A);
  dit(!!lue && lue.retirer[0].code === '978216' && M.estChiffre(S2.getItem(M.PREFIXE_PHOTO + A)), 'C5 une copie d\'avant, en clair : reprise puis réécrite chiffrée', String(S2.getItem(M.PREFIXE_PHOTO + A)).slice(0, 60));
  dit(S2.getItem(M.CLE_CODES) === null && M.lireCoffre(A, M.CLE_CODES) === null, 'C5 la copie en clair d\'un AUTRE compte part, jamais lue');
  // Sans chiffrement.
  const S3 = stockage();
  M.poserEnvironnementCoffre({ subtle: null, aleatoire: () => new Uint8Array(12), idb: null, stockage: S3, annoncer: () => {} });
  M.ecrireCoffre(A, M.CLE_CODES, codes); await M.attendreCoffre(A); await attendre(40);
  dit(S3.getItem(M.CLE_CODES) === null, 'C6 sans chiffrement possible : rien n\'est gardé en clair', String(S3.getItem(M.CLE_CODES)).slice(0, 60));
  return { ko, out };
}

function sources() {
  let ko = 0; const out = [];
  const dit = (bon, quoi, d) => { if (!bon) ko++; out.push(`${bon ? 'OK  ' : 'KO  '}${quoi}${d ? ' — ' + d : ''}`); };
  const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const fichiers = ['src/App.jsx', 'src/ecrans/Comptabilite.jsx', 'src/ecrans/HorsLigne.jsx', 'src/LienAide.jsx', 'src/lienAideFond.js'];   // (2 déc., main-vert) + le fond léger du lien de l'aide
  const fautes = [];
  for (const f of fichiers) {
    const t = sans(fs.readFileSync(path.join(R, f), 'utf8'));
    if (/load\(\s*'vrm_codes_hors_ligne'|save\(\s*'vrm_codes_hors_ligne'|localStorage\.(get|set)Item\(\s*'vrm_codes_hors_ligne'/.test(t)) fautes.push(f + ' : vrm_codes_hors_ligne en clair');
    if (/lirePhoto\(\s*uid\s*,\s*localStorage|ecrirePhoto\([^)]*localStorage\)/.test(t)) fautes.push(f + ' : photo hors ligne en clair');
  }
  dit(!fautes.length, 'C7 les écrans lisent et écrivent par le coffre (rien en clair)', fautes.join(' ¦ '));
  const app = sans(fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8'));
  const w = app.slice(app.indexOf('const wipeLocalData = () => {'), app.indexOf('const wipeLocalData = () => {') + 4000);
  dit(/effacerCoffre\(\)/.test(w), 'C7 la déconnexion (`wipeLocalData`) efface le coffre');
  dit(/ecrirePhoto\(uid, photo, stockageCoffre\(uid\)\)/.test(sans(fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8'))), 'C7 la photo de Ma journée s\'écrit dans le coffre de CE compte');
  return { ko, out };
}

(async () => {
  if (!globalThis.btoa) globalThis.btoa = (s) => Buffer.from(s, 'binary').toString('base64');
  if (!globalThis.atob) globalThis.atob = (s) => Buffer.from(s, 'base64').toString('binary');
  const prouve = process.argv.includes('--prouve');
  const r = await verifier(SRC); const s = sources();
  for (const l of [...r.out, ...s.out]) console.log(l);
  let ko = r.ko + s.ko;
  if (prouve) {
    const t0 = fs.readFileSync(SRC, 'utf8');
    for (const [nom, [a, b]] of Object.entries(MUTATIONS)) {
      if (!t0.includes(a)) { console.log(`KO  mutation ${nom} : ancre introuvable`); ko++; continue; }
      const f = path.join(R, 'src', `.coffre-mut-${process.pid}-${nom}.js`);
      fs.writeFileSync(f, t0.replace(a, b));
      try { const m = await verifier(f); console.log(`${m.ko ? 'OK  ' : 'KO  '}mutation ${nom} ⇒ ${m.ko ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`); if (!m.ko) ko++; }
      finally { try { fs.unlinkSync(f); } catch (_) {} }
    }
  }
  console.log(ko ? `❌ audit-coffre-hors-ligne : ${ko} rouge(s)` : '✅ audit-coffre-hors-ligne : tout est vert');
  process.exit(ko ? 1 : 0);
})();
