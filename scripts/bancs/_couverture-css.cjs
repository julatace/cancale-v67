// Mesure jetable (chargement-rapide, 10 déc.) : la part de la feuille de style de l'app réellement UTILISÉE à l'ouverture de
// chaque onglet (CDP CSS.startRuleUsageTracking), et celle du JavaScript (Profiler couverture précise). Rien n'est jugé.
//   node scripts/bancs/_couverture-css.cjs   (BANC_DIST · ONGLETS)
'use strict';
const path = require('path');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const ONGLETS = String(process.env.ONGLETS || 'journee,ventes,achats,annonces,compta').split(',');
const ko = (n) => Math.round(n / 1024);
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
  const unionCss = new Map();   // feuille -> Set de plages utilisées "début-fin"
  const tailles = new Map();
  for (const onglet of ONGLETS) {
    const o = await P.ouvrir(nav, { W: 390, sombre: true, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1, ls: { vrm_design_v2: '1' } });
    const s = await o.ctx.newCDPSession(o.pg);
    await s.send('DOM.enable'); await s.send('CSS.enable');
    const feuilles = new Map();
    s.on('CSS.styleSheetAdded', (e) => { feuilles.set(e.header.styleSheetId, e.header); });
    await s.send('CSS.startRuleUsageTracking');
    await s.send('Profiler.enable'); await s.send('Profiler.startPreciseCoverage', { callCount: false, detailed: true });
    await o.pg.goto(`http://localhost:${P.PORT}/?tab=${onglet}`, { waitUntil: 'domcontentloaded' });
    await o.pg.waitForTimeout(9000);
    const { ruleUsage } = await s.send('CSS.stopRuleUsageTracking');
    const parFeuille = new Map();
    // Les plages utilisées, par feuille (la même feuille peut être ajoutée deux fois — la copie d'écran —, et des règles s'emboîtent) : leur UNION.
    const plages = new Map();
    for (const u of ruleUsage) { if (!u.used) continue; const h = feuilles.get(u.styleSheetId); if (!h || !/\/assets\//.test(h.sourceURL || '')) continue; const k = h.sourceURL.replace(/^.*\/assets\//, ''); (plages.get(k) || plages.set(k, []).get(k)).push([u.startOffset, u.endOffset]); }
    for (const [k, l] of plages) { l.sort((a, b) => a[0] - b[0]); let tot = 0, fin = -1; for (const [d, f] of l) { if (f <= fin) continue; tot += f - Math.max(d, fin); fin = f; } parFeuille.set(k, tot); }
    const lignes = [];
    for (const [id, h] of feuilles) { if (!/\/assets\//.test(h.sourceURL || '')) continue; const k = h.sourceURL.replace(/^.*\/assets\//, ''); tailles.set(k, h.length); lignes.push(`${k} ${ko(h.length)} Ko, utilisé ${ko(parFeuille.get(k) || 0)} Ko (${Math.round(100 * (parFeuille.get(k) || 0) / h.length)} %)`); }
    const { result } = await s.send('Profiler.takePreciseCoverage');
    let jsTot = 0, jsUtil = 0;
    for (const sc of result) { if (!/\/assets\/.*\.js/.test(sc.url)) continue; const f = sc.functions; const tot = Math.max(0, ...f.flatMap((x) => x.ranges.map((r) => r.endOffset))); let nonUtil = 0; for (const fn of f) for (const r of fn.ranges) if (r.count === 0) nonUtil += r.endOffset - r.startOffset; jsTot += tot; jsUtil += Math.max(0, tot - nonUtil); }
    console.log(`== ${onglet}\n  CSS : ${lignes.join('\n        ')}\n  JS : ${ko(jsTot)} Ko chargés, ~${ko(jsUtil)} Ko exécutés (${Math.round(100 * jsUtil / Math.max(1, jsTot))} %)`);
    await o.ctx.close();
  }
  await nav.close(); P.srv.close(); process.exit(0);
})();
