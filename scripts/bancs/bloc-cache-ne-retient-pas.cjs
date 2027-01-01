// ════════════════════════════════════════════════════════════════════════════
//  UN BLOC INVISIBLE NE RETIENT PAS L'ÉCRAN (1er janv. 2027, src/AttenteEcran.jsx `LectureMuette`)
//  Ventes gardait ses lignes prêtes derrière son gris jusqu'à l'arrivée du code d'un ancien bloc en `display:none`.
//  Ce code (`VentesToutes`) est TENU par le banc ; l'onglet Ventes de Vinted est touché :
//   1. les lignes sont lues, l'écran les MONTRE, le code étant toujours retenu ;
//   2. ce n'est pas le plafond de 2,5 s qui a levé l'attente (`data-attente` = « pret »), ni un code jamais demandé (le banc le vérifie) ;
//   3. le code rendu ensuite, l'écran reste montré.
//  Lancer : node scripts/bancs/bloc-cache-ne-retient-pas.cjs   (BANC_DIST=… pour une autre construction)
// ════════════════════════════════════════════════════════════════════════════
process.env.BANC_DESIGN_V2 = 'defaut'; if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), B = require('./_base-messages-stock.cjs'), { fabriquerDemo } = require('./_base-demo-v4.cjs'); const pw = require('playwright');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null ? ' — ' + d : '')); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
  try {
    const base = fabriquerDemo(); base.garderEcritures = true;
    let demande = 0, lacher; const tenu = new Promise((r) => { lacher = r; });
    // Retenu dès la naissance de la page : le préchauffage le demande avant le premier toucher.
    const neuf = nav.newContext.bind(nav);
    nav.newContext = async (x) => { const c = await neuf({ ...x, serviceWorkers: 'block' }), np = c.newPage.bind(c); c.newPage = async () => { const g = await np(); await g.route(/\/assets\/VentesToutes-[^/]*\.js/, async (r) => { demande++; await tenu; await r.continue().catch(() => {}); }); return g; }; return c; };
    const o = await P.ouvrir(nav, { W: 390, sombre: true, b: base, url: '/?tab=journee', api: B.apiVolume, dsf: 2, ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
    const pg = o.pg;
    await pg.waitForTimeout(4000);
    const aller = async (x) => { const l = pg.locator(`.n-onglet[data-n-onglet="${x}"]`).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); await l.tap(); };
    await aller('vinted'); await pg.waitForTimeout(3000);
    // Le temps entre « les lignes sont prêtes derrière le gris » et « les lignes se voient », image par image, dans la page.
    await pg.evaluate(() => { const T = window.__T = {}; const f = () => { const a = document.querySelector('[data-attente-ecran="ventes"]'); if (a) { const l = a.querySelectorAll('[data-vn-rang]').length, montre = a.dataset.attente === 'pret' || a.dataset.attente === 'plafond';
      if (l && !T.prets) T.prets = performance.now(); if (l && montre && !T.vus) T.vus = performance.now(); } if (!T.vus) requestAnimationFrame(f); }; f(); });
    await aller('ventes');
    const vue = () => pg.evaluate(() => { const a = document.querySelector('[data-attente-ecran="ventes"]'); return { etat: a ? a.dataset.attente : '', lignes: [...document.querySelectorAll('[data-vn-rang]')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).length }; });
    let v = await vue(); for (let i = 0; i < 40 && !(v.lignes > 0); i++) { await pg.waitForTimeout(100); v = await vue(); }
    dit(demande > 0, 'le code du bloc caché est demandé et retenu', demande);
    dit(v.lignes > 0 && v.etat === 'pret', 'Ventes montre ses lignes sans attendre ce code', JSON.stringify(v));
    const T = await pg.evaluate(() => window.__T), ecart = Math.round(T.vus - T.prets);
    dit(ecart <= 250, 'lignes prêtes ⇒ lignes vues, sans attendre (250 ms au plus)', ecart + ' ms');
    lacher(); await pg.waitForTimeout(800); v = await vue();
    dit(v.lignes > 0 && v.etat === 'pret', 'le code arrivé, les lignes restent', JSON.stringify(v));
  } catch (e) { dit(false, 'le banc est tombé', String((e && e.message) || e).slice(0, 200)); }
  await nav.close();
  console.log(ko ? `❌ bloc-cache-ne-retient-pas : ${ko} défaut(s)` : '✅ bloc-cache-ne-retient-pas'); process.exit(ko ? 1 : 0);
})();
