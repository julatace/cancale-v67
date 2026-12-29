// BANC — L'ENTRÉE DE « PUBLICATIONS EN ATTENTE » DANS L'APP CONSTRUITE (27 déc., lot publications) : le nombre au Menu (téléphone) et dans la
// colonne (ordinateur), la rangée en tête d'Annonces, la liste qui s'ouvre sur la file LUE dans la base (inventée). 390 et 1512.
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'); const { chromium } = require('playwright');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs');
let v = 0, r = 0; const dit = (ok, q, d) => { if (ok) { v++; console.log('  ✅ ' + q); } else { r++; console.log('  ❌ ' + q + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  for (const W of [390, 1512]) {
    const b = J.base(), m = b.main[0].data, t = Date.now(); const C = J.COMPTES ? J.COMPTES.map((c) => c.uid) : ['3150000000', '3150000011'];
    m.vrm_fiches_neuves = { ...(m.vrm_fiches_neuves || {}) }; const jobs = {};
    [['901', 'Veste en jean bleue', 42, C[0]], ['902', 'Robe midi à fleurs', 25, C[1]], ['903', 'Sac à main en cuir', 60, C[1]]].forEach(([n, titre, prix, compte], i) => { const id = `ea${n}aaaaa`;
      m.vrm_fiches_neuves[id] = { id, numero: n, origine: 'en-attente', titre, description: 'Très bon état.', categorie: 'Femmes > Divers', marque: 'Sans marque', taille: 'M', etat: 'Très bon état', couleurs: ['Bleu'], colis: 'petit', prix, compte, creeAt: new Date(t - i * 60000).toISOString(), depot: { photos: ['p1'], couverture: 'p1' } };
      jobs['vinted:' + n] = { site: 'vinted', brouillon: id, numero: n, compte, reponses: {}, pct: 0, etat: 'attente', attendre: true, at: t - 6e5 + i, maj: t - 6e5 }; });
    b.rows.push({ id: 'vrm_aussi_file', data: { v: 1, rev: 1, jobs } });
    const o = await J.ouvrir(P, nav, { W, b }); const pg = o.pg; const cap = async (n) => { if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, `${W}-${n}.png`) }); };
    try {
      const URL = `http://localhost:${P.PORT}`;
      await pg.goto(`${URL}/?tab=journee`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await P.pret(pg);
      if (W === 390) { await pg.waitForSelector('[data-menu-profil], [data-nav-menu-ouvrir], [data-n-menu-ouvrir]', { timeout: 25000 }).catch(() => {}); await pg.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => /^(Menu|Ouvrir le menu)/i.test(b.getAttribute('aria-label') || '') && b.getClientRects().length); if (x) x.click(); }); }
      await pg.waitForSelector('[data-pub-menu]', { timeout: 40000 }).catch(() => {});
      await pg.waitForFunction(() => { const e = document.querySelector('[data-pub-menu]'); return e && e.getAttribute('data-pub-menu') === '3'; }, null, { timeout: 40000 }).catch(() => {});
      const n = await pg.evaluate(() => { const e = document.querySelector('[data-pub-menu]'); return e ? [e.getAttribute('data-pub-menu'), e.innerText] : null; });
      dit(n && n[0] === '3' && /3/.test(n[1]), `${W} : l’entrée du menu porte le nombre (3)`, n); await cap('menu');
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=annonces' }))); await pg.waitForSelector('[data-pub-ouvrir]', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(1200); await cap('annonces');
      const a = await pg.$('[data-pub-ouvrir]'); dit(!!a, `${W} : la rangée en tête d’Annonces`);
      if (a) await a.click(); else await pg.evaluate(() => window.dispatchEvent(new Event('vrm:publications')));
      await pg.waitForSelector('[data-pub-l="vinted:902"]', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(700); await cap('liste');
      const l = await pg.evaluate(() => ({ g: document.querySelectorAll('[data-pub-groupe]').length, t: [...document.querySelectorAll('[data-pub-l]')].map((x) => x.innerText.replace(/\s+/g, ' ')) }));
      dit(l.g === 2 && l.t.length === 3 && l.t.some((x) => /boutique_runner/.test(x)), `${W} : la liste lit la vraie ligne, un cadre par compte`, l);
      dit(!o.erreurs.length, `${W} : aucune erreur de page`, o.erreurs);
    } catch (e) { dit(false, `${W} : le parcours va au bout`, String(e).slice(0, 300)); } finally { await o.ctx.close(); }
  }
  await nav.close(); P.srv.close(); console.log(`\n${r ? '❌' : '✅'} banc publications-entree : ${v} verts, ${r} rouge(s)`); process.exit(r ? 1 : 0);
})();
