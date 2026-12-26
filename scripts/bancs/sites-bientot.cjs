require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « sites-bientot » (23 déc.) — Julien : « il vaut mieux les garder fermés… On laisse le bouton, mais on met Arrive bientôt. »
//  Base INVENTÉE (`design-passe.cjs`), garde réseau, vue d'un CLIENT (sans BANC_PROPRIETAIRE : Leboncoin et Vestiaire fermés).
//    B1  390 sombre : le Menu porte le groupe « Arrive bientôt » avec Leboncoin ET Vestiaire, chaque bouton ≥ 44 px, visible ;
//    B2  1512 sombre : (26 déc., Julien : « enlever Le Bon Coin et Vestiaire Collectif, sur l'ordi pour l'instant ») la colonne ne les
//        porte PLUS ; leur chemin : « Mes sites » du menu du compte, et le lien de l'écran ⇒ « Arrive bientôt » ;
//    B3  toucher Vestiaire ⇒ l'écran « Arrive bientôt » (data-plateforme-bientot="vestiaire"), aucun geste du site monté ;
//    B4  la barre du bas : aucun site ; B5 aucune erreur de page.
//  `SHOTS=dossier` garde les captures ; `BANC_DIST=` juge un autre build ; `LARGEURS=390,1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-sites-bientot');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } return c; };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3200); };
const aller = async (pg, tab) => { await pg.evaluate((t) => { try { history.pushState({ vrmTab: t }, '', '/?tab=' + t); window.dispatchEvent(new PopStateEvent('popstate', { state: { vrmTab: t } })); } catch (_) {} }, tab); await pg.waitForTimeout(2500); };
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const lireBoutons = (pg, portee) => pg.evaluate((sel) => [...document.querySelectorAll(sel + ' [data-menu-bientot]')].filter((x) => x.getClientRects().length).map((x) => {
  const r = x.getBoundingClientRect(); const g = x.closest('[aria-labelledby], .n-grille-menu, .n-laterale-groupe'); const t = g ? g.querySelector('.n-grille-menu-titre, .n-laterale-titre') : null;
  return { site: x.getAttribute('data-menu-bientot'), h: Math.round(r.height), w: Math.round(r.width), nom: x.getAttribute('aria-label'), groupe: t ? t.textContent.trim() : null }; }), portee);

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage'] });
  // Un CLIENT : le serveur dit « pas propriétaire » et ne lui ouvre que Vinted (la forme de /api/compte?mode=abonnement).
  const b = base(); b.abonnement = { ok: true, proprietaire: false, acces: true, ouvertes: ['vinted'] };
  try {
    for (const W of LARGEURS) {
      const t = `[${W} sombre]`;
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=journee', dsf: W < 600 ? 2 : 1 });
      await pret(pg);
      let boutons;
      if (W < 600) {
        const ids = await pg.evaluate(() => { const bar = document.querySelector('[data-n-onglets]'); return bar ? [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')) : null; });
        dit(ids && !ids.some((x) => /leboncoin|vestiaire/.test(String(x))), `B4 ${t} la barre du bas ne porte aucun site`, ids);
        await aller(pg, 'menu');
        await pg.locator('[data-menu-bientot]').first().scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(500);
        boutons = await lireBoutons(pg, 'body');
        await pg.screenshot({ path: path.join(SHOTS, `menu-${W}-sombre.png`) });
      } else {
        boutons = await lireBoutons(pg, '[data-n-laterale]');
        await pg.screenshot({ path: path.join(SHOTS, `colonne-${W}-sombre.png`) });
      }
      if (W >= 600) {
        dit(!boutons.some((x) => /leboncoin|vestiaire/.test(x.site)), `B2 ${t} ni Leboncoin ni Vestiaire dans la colonne`, boutons);
        await pg.click('[data-nav-compte]').catch(() => {}); await pg.waitForTimeout(700);
        dit(await pg.evaluate(() => [...document.querySelectorAll('[data-ms-menu]')].some((x) => x.getClientRects().length)), `B2 ${t} « Mes sites » est au menu du compte`);
        await pg.goto((process.env.BANC_URL || `http://localhost:${PORT}`) + '/?tab=espace_vestiaire', { waitUntil: 'domcontentloaded' }).catch(() => {}); await pret(pg);
      } else {
      const sites = boutons.map((x) => x.site).sort().join(',');
      dit(sites === 'leboncoin,vestiaire', `B${W < 600 ? 1 : 2} ${t} Leboncoin ET Vestiaire ont leur bouton visible`, boutons);
      dit(boutons.every((x) => x.h >= 44 && /Arrive bientôt$/.test(x.nom || '')), `B${W < 600 ? 1 : 2} ${t} chaque bouton ≥ 44 px, nommé « … · Arrive bientôt »`, boutons);
      dit(boutons.length && boutons.every((x) => x.groupe === 'Arrive bientôt'), `B${W < 600 ? 1 : 2} ${t} sous le titre « Arrive bientôt »`, boutons.map((x) => x.groupe));
      await pg.locator('[data-menu-bientot="vestiaire"]').first().tap({ timeout: 8000 }).catch(() => {});
      }
      await pg.waitForSelector('[data-plateforme-bientot="vestiaire"].n-plateforme-bientot', { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(800);
      const ecran = await pg.evaluate(() => { const s = document.querySelector('section.n-plateforme-bientot'); if (!s) return null;
        return { site: s.getAttribute('data-plateforme-bientot'), mot: (s.querySelector('.n-plateforme-bientot-mot') || {}).textContent || '', titre: (s.querySelector('h2') || {}).textContent || '', boutons: s.querySelectorAll('button, a[href]').length }; });
      dit(ecran && ecran.site === 'vestiaire' && ecran.mot === 'Arrive bientôt' && ecran.boutons === 0, `B3 ${t} toucher Vestiaire ⇒ l’écran « Arrive bientôt », aucun geste`, ecran);
      dit(ecran && !/Arrive bientôt/.test(ecran.titre), `B3 ${t} l’étiquette n’est pas répétée dans le titre`, ecran && ecran.titre);
      await pg.screenshot({ path: path.join(SHOTS, `ecran-vestiaire-${W}-sombre.png`) });
      dit(!erreurs.length, `B5 ${t} aucune erreur de page`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc s’est déroulé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges. Captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
