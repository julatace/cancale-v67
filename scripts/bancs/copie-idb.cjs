// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA COPIE DE L'APPAREIL » (30 nov., vitesse-5) — `stockageIdb` de src/copieLignes.js EXÉCUTÉ dans Chromium
//  (le vrai IndexedDB), l'arbre d'AVANT (`git show <ref>:src/copieLignes.js`) et celui-ci côte à côte.
//
//    node scripts/bancs/copie-idb.cjs [ref d'avant = origin/main]
//
//  I1 MÊMES RÉSULTATS : la même suite d'écritures, d'effacements et de lectures (deux comptes VRM, familles voisines
//     « txn » / « txn2 », ids absents, entrées d'un autre compte) rend les MÊMES lectures et laisse le MÊME magasin.
//  I2 FIL OCCUPÉ : le fil principal pris par des tâches de 60 ms (comme les rendus d'une ouverture au ×4), on range une
//     famille puis on lit 7 lignes (les boîtes de réception de 7 comptes) — temps jusqu'à la réponse, avant / après.
//     Rapporté ; ROUGE seulement si « après » n'est pas plus court qu'« avant ».
//  Rien de réel : des lignes inventées, dans une page vide.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const REF = process.argv[2] || 'origin/main';
const apres = fs.readFileSync(path.join(RACINE, 'src', 'copieLignes.js'), 'utf8');
let avant; try { avant = execFileSync('git', ['show', `${REF}:src/copieLignes.js`], { cwd: RACINE, encoding: 'utf8' }); } catch (e) { console.log('ref illisible : ' + REF); process.exit(2); }
const module_ = (src, nom) => `(function () {\n${src.replace(/^export /gm, '')}\nwindow.${nom} = { stockageIdb };\n})();\n`;

const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><meta charset="utf-8"><title>idb</title>'); }).listen(0);
(async () => {
  const port = srv.address().port;
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
  const pg = await nav.newPage();
  await pg.goto(`http://localhost:${port}/`);
  await pg.addScriptTag({ content: module_(avant, '__AVANT') });
  await pg.addScriptTag({ content: module_(apres, '__APRES') });
  let rouge = 0;
  const dire = (ok, txt) => { if (!ok) rouge++; console.log((ok ? '  ✅ ' : '  ❌ ') + txt); };

  // ── I1 : la même suite, chacune dans SA base (nom différent), puis le magasin entier relu ──
  const suite = await pg.evaluate(async () => {
    const jouer = async (impl, nomBase) => {
      // Une base à part : on remplace `indexedDB.open` le temps de la suite (le module ouvre « vrm_copies »).
      const vrai = indexedDB.open.bind(indexedDB);
      const idb = { open: (n, v) => vrai(nomBase, v), deleteDatabase: (n) => indexedDB.deleteDatabase(nomBase) };
      const st = impl.stockageIdb(idb);
      const L = (ids, n) => ids.map((id) => ({ id, v: 'v' + n + id, row: { id, payload: { n, x: 'x'.repeat(50) } } }));
      const out = [];
      await st.ecrire('u2', 'inbox', L(['h1', 'h2'], 0));                    // un autre compte VRM d'abord
      await st.ecrire('u1', 'inbox', L(['h1', 'h2', 'h3'], 1));              // ⇒ u2 part
      await st.ecrire('u1', 'txn', L(['*'], 2));
      await st.ecrire('u1', 'txn2', L(['*'], 3));                            // famille voisine (préfixe « txn »)
      await st.ecrire('u1', 'listings', L(['a|b', 'c'], 4));                 // un id qui porte « | »
      const lire = async (u, f, ids) => [...((await st.lire(u, f, ids)) || new Map()).entries()].map(([k, x]) => [k, x.v, JSON.stringify(x.row)]);
      out.push(await lire('u1', 'inbox', ['h1', 'h3', 'h9']));
      out.push(await lire('u1', 'inbox', ['h2']));
      out.push(await lire('u2', 'inbox', ['h1', 'h2']));
      out.push(await lire('u1', 'txn', ['*']));
      out.push(await lire('u1', 'txn2', ['*', 'x']));
      out.push(await lire('u1', 'listings', ['a|b', 'c', 'a']));
      out.push(await lire('u1', 'list', ['a|b', 'c']));
      await st.retirer('u1', 'inbox', ['h2']);
      out.push(await lire('u1', 'inbox', ['h1', 'h2', 'h3']));
      const magasin = () => new Promise((ok) => { const rq = vrai(nomBase); rq.onsuccess = () => { const db = rq.result; const t = db.transaction('lignes', 'readonly').objectStore('lignes').getAll(); t.onsuccess = () => { db.close(); ok(t.result.map((e) => JSON.stringify(e)).sort()); }; }; });
      out.push(await magasin());
      await st.ecrire('u3', 'inbox', L(['h1'], 5));                          // un 3e compte : u1 part en entier
      out.push(await lire('u1', 'inbox', ['h1', 'h3']));
      out.push(await lire('u3', 'inbox', ['h1', 'h2']));
      // Le magasin entier, trié.
      const tout = await magasin();
      return { out, tout };
    };
    return { avant: await jouer(window.__AVANT, 'banc_avant'), apres: await jouer(window.__APRES, 'banc_apres') };
  });
  dire(JSON.stringify(suite.avant.out) === JSON.stringify(suite.apres.out), `I1 mêmes lectures et même magasin au milieu (${suite.apres.out.length} relevés, ${suite.apres.out.reduce((a, x) => a + x.length, 0)} entrées)`);
  dire(JSON.stringify(suite.avant.tout) === JSON.stringify(suite.apres.tout), `I1 même magasin à la fin (${suite.apres.tout.length} entrées)`);
  if (JSON.stringify(suite.avant.out) !== JSON.stringify(suite.apres.out)) console.log('     avant ' + JSON.stringify(suite.avant.out).slice(0, 600) + '\n     après ' + JSON.stringify(suite.apres.out).slice(0, 600));

  // ── I2 : fil occupé ──
  const fil = await pg.evaluate(async () => {
    const mesurer = async (impl, nomBase) => {
      const vrai = indexedDB.open.bind(indexedDB);
      const st = impl.stockageIdb({ open: (n, v) => vrai(nomBase, v), deleteDatabase: () => indexedDB.deleteDatabase(nomBase) });
      const ids = ['1', '2', '3', '4', '5', '6', '7'];
      for (const f of ['commandes', 'inbox', 'listings', 'txn', 'captures', 'offresconv']) await st.ecrire('u1', f, ids.map((id) => ({ id, v: 'v', row: { id, payload: 'p'.repeat(2000) } })));
      let occupe = true;
      const tache = () => { if (!occupe) return; const t = performance.now(); while (performance.now() - t < 60) {} setTimeout(tache, 0); };
      setTimeout(tache, 0);
      const t0 = performance.now();
      const e = st.ecrire('u1', 'txn', [{ id: '*', v: 'w', row: { rows: 'r'.repeat(20000) } }]);
      const l = st.lire('u1', 'inbox', ids);
      await e; const r = await l; const ms = performance.now() - t0;
      occupe = false;
      return { ms: Math.round(ms), n: r.size };
    };
    const a = [], b = [];
    for (let i = 0; i < 3; i++) { a.push(await mesurer(window.__AVANT, 'fil_avant_' + i)); b.push(await mesurer(window.__APRES, 'fil_apres_' + i)); }
    return { a, b };
  });
  const med = (l) => l.map((x) => x.ms).sort((x, y) => x - y)[1];
  console.log(`  I2 fil occupé (tâches de 60 ms), ranger une famille puis lire 7 lignes : avant ${fil.a.map((x) => x.ms).join(' · ')} ms · après ${fil.b.map((x) => x.ms).join(' · ')} ms`);
  dire(fil.b.every((x) => x.n === 7) && fil.a.every((x) => x.n === 7), 'I2 les 7 lignes lues des deux côtés');
  dire(med(fil.b) < med(fil.a), `I2 après plus court (médianes ${med(fil.a)} → ${med(fil.b)} ms)`);
  await nav.close(); srv.close();
  console.log(rouge ? `ROUGE : ${rouge}` : 'VERT');
  process.exit(rouge ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
