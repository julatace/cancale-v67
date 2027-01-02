// (2 janv. 2027) RIEN DE COLLÉ NE CACHE UN ÉCRAN : à l'ordinateur, Statistiques entière vivait dans l'en-tête « collé en haut » ; on faisait
// défiler et rien ne descendait. Ici, chaque écran, base inventée : aucun élément collé (sticky, fixe hors feuille) ne prend plus de la moitié de la
// hauteur, et la molette fait vraiment MONTER le contenu.   node scripts/bancs/rien-de-colle.cjs  (BANC_DIST, LARGEURS, ONGLETS, SHOTS)
'use strict';
require('./_porte-banc.cjs');
const fs = require('fs'), path = require('path'), P = require('./design-passe.cjs'), { fabriquer } = require('./_base-volume.cjs');
const G = fs.readFileSync(path.join(__dirname, 'graphes.cjs'), 'utf8'), base = new Function('fabriquer', G.slice(G.indexOf('function base(neuf)'), G.indexOf('const lire = (pg)')) + '\nreturn base;')(fabriquer);
const ONGLETS = (process.env.ONGLETS || 'accueil,vinted_annonces,ventes,achats,messages,favoris,stock,argent,dashboard,compta,colis,ebay,settings').split(',');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${c ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const W of (process.env.LARGEURS || '1512,390').split(',').map(Number)) {
    const { ctx, pg } = await P.ouvrir(nav, { W, sombre: true, b: base(false), url: '/?tab=' + ONGLETS[0], ls: { vrm_configuration: JSON.stringify({ etat: 'fait', at: '2026-11-09T10:00:00Z', v: 1 }), vrm_design_v2: '1', vrm_banc_dom_ancien: '0' } });
    await pg.setViewportSize({ width: W, height: W > 600 ? 900 : 844 });
    for (const o of ONGLETS) {
      await pg.goto(`http://localhost:${P.PORT}/?tab=${o}`, { waitUntil: 'domcontentloaded' }); await P.pret(pg); await pg.waitForTimeout(1800);
      if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, `colle-${W}-${o}.png`) });
      const r = await pg.evaluate(async () => {
        const gros = [...document.querySelectorAll('.vrm-main *')].filter((e) => { const c = getComputedStyle(e); if (!/sticky/.test(c.position) || c.top === 'auto') return false; const b = e.getBoundingClientRect(); return b.height > innerHeight / 2 && b.width > innerWidth / 2; }).map((e) => `${e.className} ${e.offsetHeight}`);
        const defile = [document.querySelector('.vrm-main'), document.scrollingElement].find((e) => e && e.scrollHeight > e.clientHeight + 400 && /auto|scroll|visible/.test(getComputedStyle(e).overflowY)); if (!defile) return { gros, court: true };
        defile.scrollTop = 0; await new Promise((f) => setTimeout(f, 150));
        const T = [...document.querySelectorAll('.vrm-main h2, .vrm-main p, .vrm-main button, .vrm-main b')].filter((e) => { const b = e.getBoundingClientRect(); return b.top > innerHeight * .5 && b.top < innerHeight * 1.5 && b.height; }).slice(0, 60), av = T.map((e) => e.getBoundingClientRect().top);
        defile.scrollTop = 300; await new Promise((f) => setTimeout(f, 250)); const D = T.map((e, i) => av[i] - e.getBoundingClientRect().top).filter((x) => x > 200).length; defile.scrollTop = 0; return { gros, n: T.length, D };
      }).catch((e) => ({ gros: [], err: String(e.message).slice(0, 200) }));
      if (await pg.evaluate(() => /Tu vends quoi|Plus tard/.test((document.querySelector('.cfg-ecran, [data-configuration]') || {}).innerText || ''))) dit(false, `${W} ${o} : rien ne recouvre l'écran (le questionnaire de départ)`);
      dit(!r.err && !r.gros.length && (r.court || !r.n || r.D >= r.n / 2), `${W} ${o} : ${r.court ? 'tient sur un écran' : 'la page défile, rien de collé ne la cache'}`, r);
    }
    await ctx.close();
  }
  await nav.close(); console.log(ko ? `❌ rien-de-colle : ${ko} rouge(s)` : '✅ rien-de-colle'); process.exit(ko ? 1 : 0);
})();
