// BANC « JAMAIS PLUS DE 2 s D'ATTENTE » (1er janv. 2027) : Argent et Statistiques, appareil neuf, un compte dont les ventes ne se lisent pas (et tous
// lus). Passé 2 s (marge du banc : 3,5 s), ni barre grise dans « Reçu », ni « VRM calcule » : la valeur, ou « — » avec sa raison ; le compte
// pas lu est nommé, avec « Ouvrir Vinted » (44 px).     node scripts/bancs/attente-courte.cjs   (BANC_DIST=<dist> ; SHOTS=<dossier>)
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut'; require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), { monde } = require('./_monde-comptes-2027.cjs');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
  for (const [W, sombre] of [[390, false], [1512, true]]) for (const muet of [true, false]) for (const tab of ['compta', 'dashboard']) {
    const { b } = monde({ muet }); b.garderEcritures = true;
    const { pg } = await P.ouvrir(nav, { W, sombre, dsf: 1, b, url: '/manifest.webmanifest', ls: J.ls({ vrm_design_v2: '1' }), vignette: J.vignette });
    await pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); await P.pret(pg);
    await pg.waitForSelector(tab === 'compta' ? '[data-q4-cle="recu"]' : '[data-cg-tuile]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(3500);
    const r = await pg.evaluate(() => {
      const vis = (e) => e.getClientRects().length > 0, L = (s) => [...document.querySelectorAll(s)].filter(vis), t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
      const recu = L('[data-q4-cle="recu"]')[0], g = L('[data-cpl-geste]')[0], c = L('[data-comptes-pas-lus]')[0];
      return { recu: recu && { t: t(recu), barre: !!recu.querySelector('.n-v4-os'), c: recu.getAttribute('data-q4-c'), sous: t(recu.querySelector('.q4-s')) }, tuiles: L('[data-cg-tuile]').map(t),
        calcule: (document.body.innerText.match(/[^\n]*VRM calcule[^\n]*/g) || []), noms: c && c.getAttribute('data-comptes-pas-lus'), h: g ? Math.round(g.getBoundingClientRect().height) : 0 };
    });
    const q = `${W} ${muet ? 'compte pas lu' : 'tous lus'} ${tab === 'compta' ? 'Argent' : 'Statistiques'}`;
    if (tab === 'compta') dit(r.recu && !r.recu.barre && (r.recu.c ? true : /—/.test(r.recu.t) && r.recu.sous.length > 3), `${q} : « Reçu » dit sa valeur, ou « — » et la raison`, r.recu);
    else dit(r.tuiles.length >= 6, `${q} : les cases sont là`, r.tuiles);
    dit(!r.calcule.length, `${q} : plus de « VRM calcule »`, r.calcule);
    if (muet) dit(r.noms === 'compte_muet' && r.h >= (W < 700 ? 44 : 32), `${q} : le compte est nommé, « Ouvrir Vinted » à côté`, { noms: r.noms, h: r.h }); else dit(!r.noms, `${q} : aucun compte accusé à tort`, r.noms);
    if (process.env.SHOTS) await pg.screenshot({ path: `${process.env.SHOTS}/attente-${W}-${muet ? 1 : 0}-${tab}.png` });
    await pg.context().close();
  }
  console.log(ko ? `❌ ${ko} rouge(s)` : '✅ attente-courte : tout est vert'); process.exit(ko ? 1 : 0);
})();
