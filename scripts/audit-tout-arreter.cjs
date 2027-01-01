#!/usr/bin/env node
// « TOUT ARRÊTER » : une règle, un état (1er janv. 2027). Exécute src/arretTout.js, le passage eBay du serveur et l'extension.
//   node scripts/audit-tout-arreter.cjs
const fs = require('fs'), path = require('path'), { buildSync } = require('esbuild');
const R = path.join(__dirname, '..'), lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const mod = (f, ext = []) => { const js = buildSync({ entryPoints: [path.join(R, f)], bundle: true, write: false, format: 'cjs', platform: 'node', external: ext, logLevel: 'error' }).outputFiles[0].text; const M = { exports: {} }; new Function('module', 'exports', 'require', js)(M, M.exports, require); return M.exports; };
let ko = 0, ok = 0; const dit = (v, t, d) => { if (v) ok++; else ko++; console.log(`  ${v ? '✅' : '❌'} ${t}${v ? '' : ' — ' + JSON.stringify(d)}`); };
const nav = (on, at) => [{ id: 'actions_compte_111_0123456789abcdef', ta: { on, at } }];
(async () => {
  const A = mod('src/arretTout.js'), T = Date.UTC(2027, 0, 1, 10);
  // E — l'état : d'où que vienne l'arrêt, toutes les portes disent la même chose.
  dit(A.etatArret({ rows: nav(true, T) }).on === true, 'E1 posé depuis l’extension : arrêté partout');
  dit(A.etatArret({ discretion: { tout: { on: false, at: T - 5 } }, rows: nav(true, T) }).on === true, 'E2 plus récent que la reprise de l’app : arrêté');
  dit(A.etatArret({ discretion: { tout: { on: false, at: T + 5 } }, rows: nav(true, T) }).on === false, 'E3 repris après : en marche');
  dit(A.etatArret({ securite: { evts: [{ s: 'arret', at: T }] } }).on === true, 'E4 posé dans Rythme des comptes : arrêté partout');
  dit(A.etatArret({}).on === false && A.etatArret({}).at === 0, 'E5 jamais posé : en marche');
  // W — l'écriture : les deux clés, la même heure ; une reprise n'est jamais perdue.
  const w = A.arretEcrit({ discretion: { parJour: 120 } }, true, { maintenant: T });
  dit(w.discretion.parJour === 120 && w.discretion.tout.at === T && w.securite.evts.at(-1).at === T && !w.discretion.vacances, 'W1 les deux clés à la même heure, rien d’autre ne change', w);
  const avance = nav(true, T + 90000), r = A.arretEcrit({ rows: avance }, false, { maintenant: T });
  dit(A.etatArret({ discretion: r.discretion, securite: r.securite, rows: avance }).on === false, 'W2 « Reprendre » gagne contre une horloge en avance', r);
  const v = A.arretEcrit({}, true, { maintenant: T, vacances: true }), ev = A.etatArret({ discretion: v.discretion, securite: v.securite });
  dit(ev.on && ev.vacances, 'W3 mode vacances : arrêté, avec son motif', ev);
  const v2 = A.arretEcrit({ discretion: v.discretion, securite: v.securite }, false, { maintenant: T + 1000 }), e2 = A.etatArret({ discretion: v2.discretion, securite: v2.securite });
  dit(!e2.on && !e2.vacances && v2.discretion.vacances.on === false, 'W4 repris par n’importe quelle porte : les vacances finissent aussi', v2);
  // S — le serveur (automatisations eBay) : le même état ; pas su ⇒ rien ne part.
  const AU = mod('api/_lib/ebay-automatismes.js');
  const passer = async (o) => { let n = 0; const b = await AU.passageAutomatismesEbay({ maintenant: T, budgetMs: 60000, lire: async (q) => (/actif=eq\.true/.test(q) ? [{ owner: 'v1' }] : o.navs), lireReglageVendeur: async (k) => (k === 'vinted_discretion' ? o.d : k === 'vrm_securite_comptes' ? o.s : null), lireComptes: async () => { n++; return undefined; }, comptesActifs: () => [] }); return { n, enPause: b.enPause }; };
  let b = await passer({ d: null, s: null, navs: [] }); dit(b.n === 1, 'S1 jamais arrêté : le passage agit', b);
  b = await passer({ d: null, s: null, navs: nav(true, T) }); dit(b.n === 0 && b.enPause === 1, 'S2 arrêté depuis l’extension : eBay ne part pas', b);
  b = await passer({ d: null, s: JSON.stringify({ evts: [{ s: 'arret', at: T }] }), navs: [] }); dit(b.n === 0 && b.enPause === 1, 'S3 arrêté dans Rythme des comptes : eBay ne part pas', b);
  b = await passer({ d: JSON.stringify({ tout: { on: false, at: T + 5 } }), s: null, navs: nav(true, T) }); dit(b.n === 1, 'S4 repris depuis l’app : eBay repart', b);
  b = await passer({ d: null, s: null, navs: null }); dit(b.n === 0 && b.enPause === 0, 'S5 lecture ratée : rien ne part, et ce n’est pas dit « en pause »', b);
  // P — un seul écrivain dans l'app, une seule porte à l'écran, les mêmes mots.
  const tous = []; (function va(d) { for (const f of fs.readdirSync(path.join(R, d))) { const p = d + '/' + f; if (fs.statSync(path.join(R, p)).isDirectory()) va(p); else if (/\.jsx?$/.test(f) && !/i18n/.test(p)) tous.push(p); } })('src');
  const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const ecr = tous.filter((f) => /cmd:\s*'(toutArreter|secuArret)'/.test(sans(lire(f))));
  dit(ecr.join() === 'src/useArretTout.jsx', 'P1 un seul endroit pose ou lève l’arrêt', ecr);
  for (const f of ['src/Discretion.jsx', 'src/vacances/PauseVacances.jsx', 'src/SecuriteComptes.jsx']) dit(/<PorteArret /.test(lire(f)), `P2 ${path.basename(f)} montre la porte commune`);
  // X — l'extension : aucun second jugement d'un arrêt local levé ailleurs.
  const bg = lire('vinted-sync-extension/background.js');
  dit(!/secuLire\(\); if \(s[a]? && secuArretEffectif\(s[a]?\.evts\)\.arrete\) return/.test(bg), 'X1 un arrêt levé depuis le téléphone ne bloque plus un message');
  console.log(ko ? `\n❌ audit-tout-arreter : ${ko} rouge(s)` : `\n✅ audit-tout-arreter : ${ok} verts`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
