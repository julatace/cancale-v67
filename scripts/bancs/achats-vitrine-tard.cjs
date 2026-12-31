// ════════════════════════════════════════════════════════════════════════════
//  BANC — ACHATS À L'ORDINATEUR : LE MORCEAU DE LA VITRINE ARRIVE APRÈS LES ACHATS (31 déc.)
//    node scripts/bancs/achats-vitrine-tard.cjs     (BANC_DIST=<dist> · SHOTS=<dossier>)
//
//  Julien : « rien ne bouge au chargement ». Mesuré par onglets-v3 (V1, 1512, CI chargée) : la carte du mois descendait de 68 à 131 px et la
//  barre « Relier achats et ventes » arrivait à 10–12 s : les achats étaient lus, le code de la liste (AchatsVitrine) pas encore arrivé.
//  Ici, la requête de ce morceau est TENUE (§6.5) jusqu'à ce que l'écran se soit peint, puis relâchée. Base INVENTÉE (_base-demo-v4).
//    T1 morceau tenu : la forme d'attente seule — ni la carte du mois, ni la barre des gestes ;
//    T2 morceau relâché : les étapes, la barre et la carte sont là, l'attente est partie ;
//    T3 aucun décalage de l'écran (layout-shift 0) du début à la fin ;
//    T4 on quitte Achats, on y revient : plus aucune attente (le morceau est là).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const { lancer } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
let rouges = 0, verts = 0;
const dire = (ok, l, d) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${l}${ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 500)}`); };
const LIRE = () => { const vu = (s) => [...document.querySelectorAll(s)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).length;
  return { attente: vu('.vrm-achats > .vrm-squelette'), carte: vu('.vrm-achats .vrm-fu-carte'), barre: vu('.vrm-achats-scan'), etapes: vu('.av3-ordi [data-av3-tuile]'), cls: window.__clsTard, src: window.__srcTard }; };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  const base = process.env.BANC_URL || `http://localhost:${P.PORT}`;
  try {
    const o = await P.ouvrir(nav, { W: 1512, sombre: true, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
    let tenues = 0, relacher; const libre = new Promise((r) => { relacher = r; });
    await o.pg.route(/\/assets\/AchatsVitrine-[^/]*\.js/, async (r) => { tenues++; await libre; await r.continue().catch(() => {}); });
    await o.pg.addInitScript(() => { window.__clsTard = 0; window.__srcTard = [];
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (e.hadRecentInput) continue; const s = e.sources || []; if (s.length && s.every((x) => x.node && x.node.closest && x.node.closest('.n-ile-zone'))) continue; window.__clsTard += e.value; for (const x of s.slice(0, 3)) window.__srcTard.push(`${x.node && x.node.className ? String(x.node.className).split(' ')[0] : '?'} ${Math.round(x.previousRect.y)}→${Math.round(x.currentRect.y)}`); } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) { window.__clsTard = NaN; } });
    await o.pg.goto(`${base}/?tab=achats`, { waitUntil: 'domcontentloaded' });
    await o.pg.waitForFunction(() => document.querySelector('.vrm-achats'), null, { timeout: 60000 });
    for (let i = 0; i < 200 && !tenues; i++) await o.pg.waitForTimeout(100);
    await o.pg.waitForTimeout(4000);
    const t1 = await o.pg.evaluate(LIRE);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, 'vitrine-tard-1-tenue.png') }); }
    dire(tenues > 0, 'le morceau AchatsVitrine a bien été demandé et tenu', tenues);
    dire(t1.attente === 1 && t1.carte === 0 && t1.barre === 0 && t1.etapes === 0, 'T1 morceau tenu : la forme d’attente seule (ni carte du mois, ni barre des gestes)', t1);
    relacher();
    await o.pg.waitForFunction(() => document.querySelectorAll('.av3-ordi [data-av3-tuile]').length > 0, null, { timeout: 30000 }).catch(() => {});
    await o.pg.waitForTimeout(3000);
    const t2 = await o.pg.evaluate(LIRE);
    if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, 'vitrine-tard-2-posee.png') });
    dire(t2.attente === 0 && t2.carte >= 1 && t2.barre === 1 && t2.etapes >= 6, 'T2 morceau arrivé : les six étapes, la barre et la carte, l’attente partie', t2);
    dire(t2.cls === 0, 'T3 rien n’a bougé du début à la fin (layout-shift 0)', { cls: t2.cls, src: t2.src });
    await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=ventes' })));
    await o.pg.waitForFunction(() => document.querySelector('.vrm-main').getAttribute('data-ecran') === 'ventes', null, { timeout: 30000 }); await o.pg.waitForTimeout(1500);
    await o.pg.evaluate(() => { window.__attenteVue = 0; const f = () => { if ([...document.querySelectorAll('.vrm-achats > .vrm-squelette')].some((e) => e.getClientRects().length)) window.__attenteVue++; window.__raf = requestAnimationFrame(f); }; f(); window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=achats' })); });
    await o.pg.waitForFunction(() => document.querySelector('.vrm-main').getAttribute('data-ecran') === 'achats' && document.querySelectorAll('.av3-ordi [data-av3-tuile]').length > 0, null, { timeout: 30000 }); await o.pg.waitForTimeout(800);
    dire(await o.pg.evaluate(() => window.__attenteVue) === 0, 'T4 au retour sur Achats, aucune attente (pas une image)');
    dire(!(o.erreurs || []).filter((e) => !/favicon|net::ERR|Failed to load resource/i.test(String(e))).length, 'aucune erreur de page', o.erreurs);
    await o.ctx.close().catch(() => {});
  } catch (e) { dire(false, 'le banc a rencontré : ' + (e && e.stack || e)); }
  finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} achats-vitrine-tard : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})();
