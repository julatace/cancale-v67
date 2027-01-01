// Captures de la zone Argent (1er janv. 2027), données INVENTÉES. MONDE=demo|vide|un|mille|panne|ferme · W=390|1512 · THEME=sombre|clair · ECRANS=…
//   FAUSSE_HEURE=2027-01-01T09:00:00Z node -r ./scripts/bancs/_horloge-fausse.cjs scripts/bancs/_v20-argent-captures.cjs
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs'); const J = require('./_comme-julien.cjs');
const { mondeArgent } = require('./_monde-argent-v20.cjs');
const S = process.env.SHOTS; fs.mkdirSync(S, { recursive: true });
const W = Number(process.env.W || 390), sombre = process.env.THEME !== 'clair', MONDE = process.env.MONDE || 'demo';
const VOULUS = (process.env.ECRANS || 'mois,annee,debut,stats,factures,compta').split(',');
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
  const b = mondeArgent(MONDE); b.garderEcritures = true;   // sinon la base du banc rend la ligne d'avant et l'écran redit « Pas encore calculé »
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, dsf: 1, b, url: '/manifest.webmanifest', ls: J.ls({ vrm_design_v2: '1' }), vignette: J.vignette, contexte: W < 600 ? { ...J.contexte(390), deviceScaleFactor: 1 } : null });
  if (MONDE === 'panne') await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 503, body: '{}' }));
  const texte = () => pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText);
  // Prêt = le texte a cessé de changer (2 s) et n'est plus un squelette ; 25 s au plus (une attente sans fin se voit sur la capture).
  const pret = async () => { let t0 = Date.now(), av = '', n = 0; while (Date.now() - t0 < 25000) { await pg.waitForTimeout(500); const t = await texte().catch(() => ''); n = t === av && t.length > 60 && !/Chargement…|Vérification de tes données/.test(t) ? n + 1 : 0; av = t; if (n >= 4) return; } console.log('  pas prêt après 25 s'); };
  for (const e of VOULUS) {
    await pg.setViewportSize({ width: W, height: W < 600 ? 844 : 950 });
    const tab = { mois: 'argent', annee: 'argent', debut: 'argent', stats: 'stats', factures: 'invoices', compta: 'compta' }[e] || e;
    await pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); await pret();
    const clic = { annee: /^\s*(Année|Cette année|20\d\d)\s*$/, debut: /^\s*(Tout|Depuis le début|Toujours)\s*$/ }[e];
    if (clic) { const x = pg.locator('button:visible, [role=tab]:visible, [role=radio]:visible').filter({ hasText: clic }).first(); if (await x.count()) { await x.click().catch(() => {}); await pret(); } else console.log(e, 'bouton introuvable', await pg.evaluate(() => [...document.querySelectorAll('.vrm-main button')].map((x) => x.textContent).join('|').slice(0, 500))); }
    const n = `${MONDE}-${e}-${W}-${sombre ? 's' : 'c'}`;
    const h = await pg.evaluate(() => Math.max(document.documentElement.scrollHeight, ...[...document.querySelectorAll('.vrm-main, .vrm-main *')].filter((x) => /auto|scroll/.test(getComputedStyle(x).overflowY)).map((x) => x.scrollHeight + 80)));
    await pg.setViewportSize({ width: W, height: Math.min(4200, Math.max(844, h)) }); await pg.waitForTimeout(900);
    await pg.screenshot({ path: path.join(S, n + '.png') });
    fs.writeFileSync(path.join(S, n + '.txt'), await texte());
  }
  if (erreurs.length) console.log(MONDE, W, 'ERREURS', [...new Set(erreurs)].slice(0, 4));
  await nav.close(); P.srv.close(); process.exit(0);
})();
