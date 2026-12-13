// Mesure jetable (chargement-rapide, 10 déc.) : QUI insère chaque feuille de style au démarrage. La page note la pile de chaque
// <link rel=stylesheet> ajouté (et sa seconde depuis le début) ; la pile est ramenée au source par les cartes d'un build
// `VRM_CARTES=1`. Base inventée (_base-volume), 390 tactile, sans geste.
//   BANC_DIST=<dist-cartes> ONGLETS=journee,ventes ATTENTE=12000 node scripts/bancs/_feuilles-demarrage.cjs
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const { SourceMapConsumer } = require(path.join(__dirname, '..', '..', 'node_modules', 'source-map-js'));
const ONGLETS = String(process.env.ONGLETS || 'journee').split(',');
const cartes = {};
const carte = (f) => { if (f in cartes) return cartes[f]; const p = path.join(B.DIST, 'assets', f + '.map'); cartes[f] = fs.existsSync(p) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(p, 'utf8'))) : null; return cartes[f]; };
const resoudre = (pile) => pile.split('\n').map((l) => { const m = l.match(/assets\/([\w.-]+\.js):(\d+):(\d+)/); if (!m) return null; const c = carte(m[1]); if (!c) return m[1]; const o = c.originalPositionFor({ line: +m[2], column: +m[3] - 1 }); return o.source ? `${o.source.replace(/^.*\/src\//, 'src/')}:${o.line}${o.name ? ' ' + o.name : ''}` : m[1]; }).filter(Boolean).filter((x) => !/node_modules|chargementSur|preload-helper/.test(x)).slice(0, 5);
(async () => {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  const base = B.fabriquer({ volumeReel: true, qr: true, ventes: 260, achats: 160, annonces: 200 });
  for (const o of ONGLETS) {
    const { pg, ctx } = await B.ouvrir(nav, 'tel-sombre', base, { erreursIgnorees: /./ });
    await pg.addInitScript(() => {
      window.__feuilles = []; const t0 = performance.now();
      const a0 = Node.prototype.appendChild, i0 = Node.prototype.insertBefore;
      const note = (n) => { if (n && n.tagName === 'LINK' && /stylesheet/.test(n.rel)) window.__feuilles.push({ href: n.getAttribute('href'), t: Math.round(performance.now() - t0), pile: new Error().stack }); };
      Node.prototype.appendChild = function (n) { note(n); return a0.call(this, n); };
      Node.prototype.insertBefore = function (n, r) { note(n); return i0.call(this, n, r); };
    });
    await pg.goto(`${ICI}/?tab=${o}`, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(Number(process.env.ATTENTE || 12000));
    const l = await pg.evaluate(() => window.__feuilles);
    console.log(`\n== ${o} : ${l.length} feuilles insérées`);
    for (const f of l) console.log(`${String(f.t).padStart(6)} ms  ${f.href}\n            ← ${resoudre(f.pile).join(' ← ')}`);
    await ctx.close();
  }
  await nav.close(); srv.close(); process.exit(0);
})();
