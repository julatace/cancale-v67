// ════════════════════════════════════════════════════════════════════════════
//  MOINS DE RENDUS POUR LE MÊME ÉCRAN (31 déc., v19-vitesse) — les règles EXÉCUTÉES. node scripts/audit-moins-de-rendus.cjs [--prouve]
//   A  une relecture identique garde la liste d'avant (src/identites.js) ; UNE ligne changée, ajoutée, retirée, déplacée se voit toujours,
//      et une lecture PARTIELLE (`failed`, `incomplet`…) n'est jamais confondue avec la complète ;
//   B  le 3e moteur d'Achats attend que CET écran soit prêt (src/lecturesEcran.js `ecran`), pas l'onglet quitté ;
//   C  la vague d'un écran caché attend les lectures en vol, au plus son plafond, jamais après un doigt ; rien perdu, l'ordre gardé.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), vm = require('vm');
const R = path.join(__dirname, '..'); const lu = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const TMP = fs.mkdtempSync(path.join(R, 'node_modules', '.cache-rendus-')); process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
let n = 0;
async function juger(S) {
  const rouges = [], t = (c, m) => { if (!c) rouges.push(m); };
  const d = path.join(TMP, String(n++)); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}'); fs.writeFileSync(path.join(d, 'poseEgale.js'), lu('src/poseEgale.js')); fs.writeFileSync(path.join(d, 'identites.js'), S.id); fs.writeFileSync(path.join(d, 'le.js'), S.le);
  const { garderIdentites: g } = await import(pathToFileURL(path.join(d, 'identites.js')).href);
  const L = (n0, f = () => ({})) => Array.from({ length: n0 }, (_, i) => ({ transaction_id: 1000 + i, title: 'même titre', price: { amount: '10.0' }, _acc: { vinted_user_id: 1 }, ...f(i) }));
  const E = (items, x = {}) => ({ loading: false, items, error: false, failed: [], failedUids: [], comptes: '1', ...x });
  const a = E(L(3000));
  t(g(a, E(L(3000))) === a, 'A1 relecture identique (3 000 lignes) ⇒ l’état d’avant');
  const b = g(a, E(L(3000, (i) => (i === 7 ? { status: 'expédiée' } : {}))));
  t(b !== a && b.items !== a.items && b.items[7].status === 'expédiée' && b.items[8] === a.items[8], 'A2 une ligne changée se voit, les autres gardent leur objet');
  const c = g(a, E(L(3000), { failed: ['x'], failedUids: ['1'] })); t(c !== a && c.failedUids[0] === '1' && c.items === a.items, 'A3 mêmes lignes mais un compte raté : l’échec se voit');
  t(g(a, E(L(2999))).items.length === 2999 && g(a, E(L(3001))).items.length === 3001, 'A4 une ligne en moins, en plus');
  const inv = L(50).reverse(), a5 = E(L(50)), e = g(a5, E(inv)); t(e.items.map((x) => x.transaction_id).join() === inv.map((x) => x.transaction_id).join() && e.items[0] === a5.items[49], 'A5 un autre ordre : le neuf, par transaction');
  t(g(a, E(null, { error: true })).items === null && g(a, E([])).items.length === 0 && g(E([]), a) === a, 'A6 « pas su » et vide passent tels quels');
  t(g(a, null) === null && g(undefined, a) === a && g({ x: 1 }, { x: 1 }).x === 1, 'A7 autre chose qu’une liste : intact');
  const prix = g(a, E(L(3000, (i) => (i === 2999 ? { price: { amount: '11.0' } } : {})))); t(prix.items[2999].price.amount === '11.0', 'A8 un montant changé au fond de la dernière ligne');
  global.window = { requestIdleCallback: (f) => setTimeout(f, 0) };
  const M = await import(pathToFileURL(path.join(d, 'le.js')).href); const att = (ms) => new Promise((r) => setTimeout(r, ms)); const fait = (p) => { let v = false; p.then(() => { v = true; }); return () => v; };
  M._reinitialiser(); M.noterEcran('journee'); M.noterEcranPret('journee'); await att(5);
  const f = fait(M.apresEcran('moteurCache:achats', { ecran: 'achats', plafondMs: 5000 })); M.noterEcran('achats'); await att(15); t(!f(), 'B1 l’onglet quitté était prêt : le moteur des outils attend quand même Achats');
  M.noterEcranPret('achats'); await att(15); t(f(), 'B2 Achats prêt ⇒ il part');
  t(/apresEcran\('moteurCache:' \+ ecran, \{[^}]*\becran\b[^}]*\}/.test(S.app), 'B3 la coque nomme son écran');
  // C : le vrai texte de `viderVague`, joué avec une horloge et des minuteries à la main
  const deb = S.cpt.indexOf('const VAGUE_MS = '), fin = S.cpt.indexOf('function useStateVague('); const jouer = () => {
    const x = { t: 0, vol: 1, doigt: -1e9, min: [], poses: [] }; const ctx = { globalThis: {}, Math, Number, setTimeout: (h, ms) => { x.min.push({ h, a: x.t + ms }); return x.min.length; }, instantMono: () => x.t, dernierDoigt: () => x.doigt, React: { startTransition: (h) => h() }, window: { __vrmLecturesPartagees: { enVol: () => x.vol } } };
    vm.createContext(ctx); vm.runInContext(S.cpt.slice(deb, fin) + '\n;globalThis.__o = { vague: _vague, vider: viderVague, caches: (k) => { _moteursCaches = k; } };', ctx); x.o = ctx.globalThis.__o;
    x.pose = (v) => { x.o.vague.push([null, () => x.poses.push(v)]); }; x.avance = (ms) => { const but = x.t + ms; for (;;) { x.min.sort((p, q) => p.a - q.a); if (!x.min.length || x.min[0].a > but) break; const m = x.min.shift(); x.t = m.a; m.h(); } x.t = but; }; return x; };
  let x = jouer(); x.o.caches(1); x.pose(1); x.o.vider(); x.avance(300); t(!x.poses.length, 'C1 caché, une lecture en vol : la vague attend'); x.pose(2); x.vol = 0; x.avance(60); t(x.poses.join() === '1,2', 'C2 lectures revenues ⇒ d’un bloc, dans l’ordre');
  x = jouer(); x.o.caches(1); x.pose(1); x.o.vider(); x.avance(1000); t(x.poses.join() === '1', 'C3 une lecture qui traîne : au plus le plafond');
  x = jouer(); x.o.caches(1); x.pose(1); x.o.vider(); x.avance(50); x.doigt = x.t; x.avance(60); t(x.poses.join() === '1', 'C4 un doigt posé : tout de suite');
  x = jouer(); x.pose(1); x.o.vider(); t(x.poses.join() === '1', 'C5 écran montré : la vague ne retient rien de plus');
  return rouges;
}
(async () => {
  const S = { id: lu('src/identites.js'), le: lu('src/lecturesEcran.js'), app: lu('src/App.jsx'), cpt: lu('src/ecrans/Comptabilite.jsx') };
  const r = await juger(S); for (const m of r) console.log('  ❌ ' + m);
  if (!process.argv.includes('--prouve')) { console.log(r.length ? `❌ moins-de-rendus : ${r.length} rouge(s)` : '✅ moins-de-rendus : 16 règles vertes'); process.exit(r.length ? 1 : 0); }
  const MUT = [['A1', 'id', 'gardees++; return y;', 'return x;'], ['A2', 'id', 'egalBorne(y, x)', 'true'], ['A3', 'id', "k.every((c) => Object.prototype.hasOwnProperty.call(avant, c) && egalBorne(avant[c], v[c]))", 'true'], ['A4', 'id', 'gardees === apres.length && avant.length === apres.length', 'gardees === apres.length'],
    ['B1', 'le', '(!opts.ecran || String(opts.ecran) === etat.courant)', 'true'], ['B3', 'app', "plafondMs: 12000, ecran }", 'plafondMs: 12000 }'], ['C1', 'cpt', 'lecturesEnVol() > 0)', 'false)'], ['C3', 'cpt', 't - _vagueDepuis < VAGUE_CACHEE_MS && ', ''], ['C4', 'cpt', 'dernierDoigt() <= _vagueDepuis && ', ''], ['C5', 'cpt', 'if (_moteursCaches > 0 && t - _vagueDepuis', 'if (t - _vagueDepuis']];
  let ko = r.length; for (const [quoi, ou, a, b] of MUT) { if (!S[ou].includes(a)) { ko++; console.log(`❌ mutation introuvable ${quoi}`); continue; } const m = await juger({ ...S, [ou]: S[ou].replace(a, b) }).catch((e) => ['jeté ' + e.message]); const vu = m.some((x) => x.startsWith(quoi)); if (!vu) ko++; console.log(`${vu ? '✅' : '❌'} mutation ${quoi} ⇒ ${vu ? 'rouge' : 'PAS VUE ' + m.join(' | ')}`); }
  process.exit(ko ? 1 : 0);
})();
