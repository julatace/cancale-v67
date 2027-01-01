// BANC « ARGENT EN FENÊTRE ÉTROITE » (1er janv. 2027) : 800 et 1024 px. Aucun montant ne sort de son carré, aucun onglet n'est sous le choix du mois.
//   node scripts/bancs/argent-tablette.cjs     (BANC_DIST=<dist> ; SHOTS=<dossier>)
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut'; require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), { monde } = require('./_monde-comptes-2027.cjs');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c ? '' : ' — ' + JSON.stringify(d).slice(0, 300))); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
  for (const sombre of [false, true]) {
    const { b } = monde(); b.garderEcritures = true;
    const { pg } = await P.ouvrir(nav, { W: 1512, sombre, dsf: 1, b, url: '/manifest.webmanifest', ls: J.ls({ vrm_design_v2: '1' }), vignette: J.vignette });
    for (const W of [800, 1024]) {
      await pg.setViewportSize({ width: W, height: 900 }); await pg.goto(`http://localhost:${P.PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' }); await P.pret(pg);
      await pg.waitForFunction(() => [...document.querySelectorAll('[data-q4-cle="attente"][data-q4-c]')].some((e) => e.getAttribute('data-q4-c')), null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1500);
      const r = await pg.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0, B = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
        const carres = [...document.querySelectorAll('.q4 .q4-c')].filter(vis), sortis = carres.filter((c) => { const k = c.getBoundingClientRect(), n = c.querySelector('.q4-n'); return n && B(n).right > k.right + 0.5; }).map((c) => c.innerText.replace(/\n+/g, ' '));
        const ong = [...document.querySelectorAll('.n-v4a-barre [data-section]')].filter(vis), autres = [...document.querySelectorAll('.n-v4a-barre button, .n-v4a-choix .n-v3-pilule')].filter((e) => vis(e) && !e.closest('[data-arg-pilules]'));
        const mord = []; for (const o of ong) for (const x of autres) { const a = B(o), q = x.getBoundingClientRect(); if (a.left < q.right - 1 && a.right > q.left + 1 && a.top < q.bottom - 1 && a.bottom > q.top + 1) mord.push(o.innerText + ' × ' + (x.innerText || x.className).slice(0, 20)); }
        return { n: carres.length, o: ong.length, sortis, mord, deb: document.documentElement.scrollWidth - innerWidth };
      });
      const q = `${W} ${sombre ? 'sombre' : 'clair'}`;
      dit(r.n === 4 && !r.sortis.length, `${q} : les quatre montants tiennent dans leur carré`, r); dit(r.o >= 5 && !r.mord.length, `${q} : aucun onglet sous le choix du mois`, r.mord); dit(r.deb <= 0, `${q} : aucun débordement`, r.deb);
      if (process.env.SHOTS) await pg.screenshot({ path: `${process.env.SHOTS}/tablette-${W}-${sombre ? 's' : 'c'}.png` });
    }
    await pg.context().close();
  }
  console.log(ko ? `❌ ${ko} rouge(s)` : '✅ argent-tablette : tout est vert'); process.exit(ko ? 1 : 0);
})();
