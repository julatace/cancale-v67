// Sonde jetable (chargement-rapide, 10 déc.) : les blocs du premier écran de chaque onglet (classe, rectangle), écran vrai et
// squelette, pour aligner les squelettes sur la forme v4. node scripts/bancs/_sonde-blocs.cjs  (BANC_DIST, ONGLETS)
'use strict';
const path = require('path');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const ONGLETS = String(process.env.ONGLETS || 'compta,journee,ventes,achats').split(',');
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
  for (const onglet of ONGLETS) {
    const o = await P.ouvrir(nav, { W: 390, sombre: true, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1, ls: { vrm_design_v2: '1' } });
    await o.pg.goto(`http://localhost:${P.PORT}/?tab=${onglet}`, { waitUntil: 'domcontentloaded' });
    await o.pg.waitForTimeout(Number(process.env.ATTENTE || 9000));
    const r = await o.pg.evaluate((PROF) => {
      const out = [];
      const sq = [...document.querySelectorAll('[data-squelette]')].find((e) => e.getClientRects().length && !e.closest('.vrm-attente-cache'));
      const hote = sq || document.querySelector('.vrm-main .vrm-attente-pret') || document.querySelector('.vrm-main');
      if (sq) out.push('SQUELETTE');
      const visiter = (e, prof) => {
        for (const c of e.children) {
          const b = c.getBoundingClientRect();
          if (b.height < 4 || b.top > innerHeight) continue;
          out.push(`${'  '.repeat(prof)}${Math.round(b.top)}+${Math.round(b.height)} x${Math.round(b.left)} w${Math.round(b.width)} ${c.tagName.toLowerCase()}.${String(c.className || '').split(' ').slice(0, 3).join('.')} ${[...c.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => a.name).join(' ')}`);
          if (prof < Number(PROF)) visiter(c, prof + 1);
        }
      };
      const h1 = document.querySelector('.vrm-main h1, h1'); if (h1) { const b = h1.getBoundingClientRect(); out.unshift(`h1 ${Math.round(b.top)}+${Math.round(b.height)}`); }
      if (hote) visiter(hote, 0);
      return out.slice(0, 120);
    }, process.env.PROF || '3');
    console.log(`== ${onglet}\n` + r.join('\n'));
    await o.ctx.close();
  }
  await nav.close(); P.srv.close(); process.exit(0);
})();
