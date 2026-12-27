// LE DÉTAIL DES TRANSACTIONS GARDÉ SUR L'APPAREIL (Julien, 27 déc. : « beaucoup trop longue à charger »)
//  `lireDetailsTxn` (la VRAIE fonction, tirée d'App.jsx) sur la vraie règle des copies (src/copieLignes.js), une base inventée :
//   D1. 1re ouverture : tout lu, par lots de 100 ; D2. 2e : AUCUNE lecture, mêmes lignes ; D3. une ligne écrite ⇒ elle seule relue ;
//   D4. version pas sue ⇒ relu comme avant (jamais la copie) ; D5. un lot raté ⇒ null, jamais une liste partielle ;
//   D6. un autre vendeur ne reçoit jamais la copie ; D7. une ligne supprimée n'est pas rendue. `--prouve` : mutations ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'); const { pathToFileURL } = require('url'); const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUT = {
  copieAveugle: ["return Array.isArray(l) ? l.filter((r) => r && voulus.has(String(r.id)) && !r.sup) : null;", "return ids.map((id) => ({ id }));"],
  partielle: ['return rate ? null : out.flat();', 'return out.flat();'],
  sansCopie: ["if (!uid) { const r = await parLots(ids);", "if (true) { const r = await parLots(ids);"],
  autreVendeur: ['lireAvecCopie({ uid,', "lireAvecCopie({ uid: 'x',"],
  supprimee: [' && !r.sup) : null', ') : null'],
};
const a = process.argv.slice(2), mut = (a.find((x) => x.startsWith('--mutation=')) || '').slice(11);
if (a.includes('--prouve')) { let n = 0; for (const m of Object.keys(MUT)) { let rouge = false; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'pipe' }); } catch (e) { rouge = e.status === 1; } console.log((rouge ? '✅' : '❌') + ' mutation ' + m); if (!rouge) n++; } process.exit(n ? 1 : 0); }
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300))); };
(async () => {
  const C = await import(pathToFileURL(path.join(R, 'src', 'copieLignes.js')).href);
  const s = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8'), i = s.indexOf('const DETAILS_LOT = 100'), j = s.indexOf('\n};\n', i);
  if (i < 0) { console.log('❌ `lireDetailsTxn` absente : chaque ouverture relit tout'); process.exit(1); }
  let code = s.slice(i, j + 4); if (mut) { const [x, y] = MUT[mut]; if (!code.includes(x)) { console.log('mutation introuvable'); process.exit(2); } code = code.replace(x, y); }
  const base = new Map(Array.from({ length: 250 }, (_, k) => [`harvest_11_txn_${5000 + k}`, { id: `harvest_11_txn_${5000 + k}`, cap: '2026-12-01T10:00:00Z', photo: 'p' + k }]));
  const j1 = { lus: [], rate: false, versionsKO: false }, stock = C.stockageMemoire(), AUTH = { user: { id: 'vendeur-a' } }, local = { getItem: () => null, setItem() {} };
  const lireTout = async (q) => { const ids = /id=in\.\(([^)]*)\)/.exec(q)[1].split(','); j1.lus.push(ids.length); if (j1.rate && j1.lus.length === 2) return null; return ids.filter((x) => base.has(x)).map((x) => ({ ...base.get(x), de: AUTH.user.id })); };
  const lireTxnMeta = async () => (j1.versionsKO ? null : [...base.values()].map((r) => ({ id: r.id, updated_at: null, cap: r.cap, rev: null, sup: r.sup || null, pg: null })));
  const f = new Function('AUTH', 'lireTout', 'lireTxnMeta', 'lireAvecCopie', 'stockageApp', 'localStorage', 'horsLigneMaintenant', 'sansComptesSupprimes', code + '\nreturn lireDetailsTxn;')(AUTH, lireTout, lireTxnMeta, C.lireAvecCopie, () => stock, local, () => false, (r) => r);
  const ids = [...base.keys()];
  let r = await f('t', ids, 'id,photo'); dit(r && r.length === 250 && j1.lus.length === 3 && j1.lus.every((n) => n <= 100), 'D1 · 1re ouverture : tout, par lots de 100', j1.lus);
  j1.lus = []; r = await f('t', ids, 'id,photo'); dit(r && r.length === 250 && j1.lus.length === 0 && r[7].photo === 'p7', 'D2 · 2e ouverture : aucune lecture, les mêmes lignes', j1.lus);
  Object.assign(base.get(ids[3]), { cap: '2026-12-27T10:00:00Z', photo: 'neuve' }); r = await f('t', ids, 'id,photo'); dit(j1.lus.join() === '1' && r.find((x) => x.id === ids[3]).photo === 'neuve', 'D3 · une ligne écrite : elle seule relue', j1.lus);
  j1.lus = []; j1.versionsKO = true; base.get(ids[4]).photo = 'chez-le-serveur'; r = await f('t', ids, 'id,photo'); dit(j1.lus.length === 3 && r.find((x) => x.id === ids[4]).photo === 'chez-le-serveur', 'D4 · version pas sue : jamais la copie', j1.lus); j1.versionsKO = false;
  j1.lus = []; j1.rate = true; for (const x of base.values()) x.cap = '2026-12-28T10:00:00Z'; r = await f('t', ids, 'id,photo'); dit(r === null, 'D5 · un lot raté : « pas su », jamais une liste partielle', r && r.length); j1.rate = false;
  j1.lus = []; r = await f('t', ids, 'id,photo'); AUTH.user.id = 'vendeur-b'; j1.lus = []; r = await f('t', ids, 'id,photo'); dit(r && r.every((x) => x.de === 'vendeur-b') && j1.lus.length === 3, 'D6 · un autre vendeur : jamais la copie du premier', j1.lus);
  base.get(ids[0]).sup = true; r = await f('t', ids, 'id,photo'); dit(r && !r.some((x) => x.id === ids[0]), 'D7 · une ligne supprimée n’est pas rendue');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
