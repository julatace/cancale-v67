process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  CE QUI MANQUAIT FACE AUX CONCURRENTS (22 déc., concurrents-vinted) — rendu RÉEL de `dist/`, base de démonstration v4
//  (données inventées, `_comme-julien.cjs`), 390 tactile et 1512, clair ET sombre :
//    C1 Statistiques : « Des vues à la vente » rendu (données ou « — » dit), aucune page qui déborde en largeur ;
//    C2 Argent : la comparaison avec la période d'avant posée sur « Vendu » (une valeur, ou la raison quand on ne sait pas) ;
//    C3 Réglages : « Ouvrir dans Google Sheets » ouvre son panneau (une touche par feuille + le lien sheets.new), cibles ≥ 44 px ;
//    C4 aucune erreur de page.
//  `SHOTS=<dossier>` écrit les captures ; `LARGEURS=390,1512`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (o, nom, full = false) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png'), fullPage: full }).catch(() => {}); };
const aller = async (o, tab) => { await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await P.pret(o.pg); await o.pg.waitForTimeout(2500); };
const deborde = (o) => o.pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth > 1);

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) for (const sombre of [false, true]) {
      const v = `${W} ${sombre ? 'sombre' : 'clair'}`;
      const o = await P.ouvrir(nav, { W, sombre, dsf: W < 600 ? 2 : 1, b: J.base(), url: '/manifest.webmanifest', ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
      const erreurs = [];
      o.pg.on('pageerror', (e) => erreurs.push(String(e && e.message || e).slice(0, 160)));
      // C1
      await aller(o, 'stats');
      await o.pg.waitForSelector('[data-conv]', { timeout: 20000 }).catch(() => {});
      const c1 = await o.pg.evaluate(() => { const c = document.querySelector('[data-conv]'); return c ? { vue: c.getAttribute('data-conv-vue') || '', vide: !!c.querySelector('[data-conv-vide]'), lignes: c.querySelectorAll('[data-conv-ligne]').length, phrase: !!c.querySelector('[data-conv-phrase]') } : null; });
      dire(!!c1 && (c1.lignes > 0 || c1.vide), `${v} · C1 « Des vues à la vente » rendu (${JSON.stringify(c1)})`);
      dire(!(await deborde(o)), `${v} · C1 Statistiques ne déborde pas en largeur`);
      await o.pg.evaluate(() => { const c = document.querySelector('[data-conv]'); if (c) c.scrollIntoView({ block: 'start' }); });
      await o.pg.waitForTimeout(400);
      await cap(o, `stats-conversion-${W}-${sombre ? 'sombre' : 'clair'}`);
      // C2
      await aller(o, 'argent');
      await o.pg.waitForSelector('[data-arg-vendu-vs], [data-arg-vendu-vs-raison]', { timeout: 15000 }).catch(() => {});
      const c2 = await o.pg.evaluate(() => { const e = document.querySelector('[data-arg-vendu-vs]'); const r = document.querySelector('[data-arg-vendu-vs-raison]'); return { vs: e ? e.textContent.trim() : null, raison: r ? r.getAttribute('data-arg-vendu-vs-raison') : null }; });
      dire(!!(c2.vs || c2.raison), `${v} · C2 Argent : l’écart avec la période d’avant ou sa raison (${JSON.stringify(c2)})`);
      dire(!(await deborde(o)), `${v} · C2 Argent ne déborde pas en largeur`);
      await cap(o, `argent-vs-${W}-${sombre ? 'sombre' : 'clair'}`);
      // C3
      await aller(o, 'settings');
      // Paramètres en catégories : la rangée vit dans « Sécurité des données », derrière « Réglages avancés » (comme export-donnees).
      await o.pg.waitForSelector('.vrm-set[data-parametres]', { timeout: 20000 }).catch(() => {});
      const toucher = async (loc) => { if (W < 600) await loc.tap().catch(() => {}); else await loc.click().catch(() => {}); };
      const rl = o.pg.locator('[data-reglage-sheets]').filter({ visible: true }).first();
      if (!(await rl.count())) {
        const cat = o.pg.locator('[data-categorie-contient~="sheets"]').first();
        if (await cat.count()) await toucher(cat);
        const av = o.pg.locator('details[data-reglages-avances]:not([open]):has([data-reglage-sheets]) > summary').first();
        await av.waitFor({ timeout: 5000 }).catch(() => {});
        if (await av.count()) await toucher(av);
      }
      const r = await o.pg.locator('[data-reglage-sheets]').filter({ visible: true }).first().elementHandle({ timeout: 8000 }).catch(() => null);
      if (r) { await r.scrollIntoViewIfNeeded().catch(() => {}); if (W < 600) await r.tap().catch(() => {}); else await r.click().catch(() => {}); await o.pg.waitForTimeout(1200); }
      const c3 = await o.pg.evaluate(() => {
        const bs = [...document.querySelectorAll('[data-export-sheets-feuille], [data-export-sheets-ouvrir]')].filter((b) => b.getClientRects().length);
        return { n: bs.length, petits: bs.map((b) => b.getBoundingClientRect()).filter((x) => x.height < 43.5).length, lien: !!document.querySelector('a[href="https://sheets.new"]') };
      });
      dire(!!r && c3.n >= 1 && c3.petits === 0, `${v} · C3 Google Sheets : ses touches (≥ 44 px) (${JSON.stringify(c3)})`);
      await cap(o, `reglages-sheets-${W}-${sombre ? 'sombre' : 'clair'}`);
      dire(!erreurs.length, `${v} · C4 aucune erreur de page ${erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `${ko} rouge(s)` : 'tout vert');
  process.exit(ko ? 1 : 0);
})();
