// ══════════════════════════════════════════════════════════════════════════
//  BANC — LES TAILLES, PAR FAMILLE (31 déc. 2026) · trois vendeurs inventés (_base-trois-vendeurs.cjs), 390 tactile sombre
//  Julien : « pour les stats de taille, adapte s'il y a des livres ou des vêtements ».
//    D  Détail d'Annonces : une section par famille présente, les nombres = la base ; une seule famille ⇒ aucun titre de famille ;
//    O  chaque section dans SON ordre ; livres : des catégories et l'état, aucune taille, aucun « sans taille » en masse ;
//    F  Filtrer : les mêmes sections ; le 38 des vêtements n'est pas celui des chaussures ;
//    G  Regrouper par taille : la somme des groupes = la liste ;  S  Statistiques et  K  Stock : la même règle.
//  `VENDEURS=baskets,vetements,livres` · `ECRANS=annonces,stats,stock` · `SORTIE=` captures. Rouge avant : D, O, F, S (build d'avant).
// ══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), B = require('./_base-trois-vendeurs.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-familles-taille'); fs.mkdirSync(SORTIE, { recursive: true });
const QUI = String(process.env.VENDEURS || 'baskets,vetements,livres').split(','), ECRANS = String(process.env.ECRANS || 'annonces,stats,stock').split(',');
let verts = 0, rouges = 0;
const dit = (ok, q, d) => { ok ? verts++ : rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + q + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); };
const O = `http://localhost:${P.PORT}`;
const toucher = async (pg, sel, ms = 600) => { const l = pg.locator(sel).filter({ visible: true }).first(); if (!(await l.count())) return false; await l.tap({ timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(ms); return true; };
// Ce qu'on attend, compté ICI sur la base (sans les règles de l'app).
const FAM = { 1242: 'chaussures', 2632: 'chaussures', 10: 'vetements', 12: 'vetements', 15: 'vetements', 257: 'vetements', 1247: 'enfants', 20: 'accessoires', 21: 'accessoires', 2319: 'livres', 2320: 'livres', 2321: 'livres', 3026: 'jeux', 1935: 'maison' };
const attendu = (qui) => { const t = {}; for (const [, , c, , n] of B.VENDEURS[qui]) { const f = c ? FAM[c] : qui === 'baskets' ? 'chaussures' : 'autres'; t[f] = (t[f] || 0) + n; } return t; };
const ORDRE = { baskets: { chaussures: ['38,5', '41', '42', '42,5', '43', '44'] },
  vetements: { chaussures: ['38'], vetements: ['XS / 34 / 6', 'S / 36 / 8', 'M', 'XL', '38', 'W30 / L32', 'W32 / L34'], enfants: ['3 mois / 62 cm', '2 ans / 92 cm', '10 ans / 140 cm'], accessoires: ['Taille unique', 'Foulards'], autres: ['38'] },
  livres: { livres: ['Romans', 'Bandes dessinées', 'Cuisine'], jeux: ['Jeux Switch'], maison: ['Vases'] } };
const virg = (t) => String(t).replace(/^(\d+)\.(\d)$/, '$1,$2');

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const qui of QUI) { const A = attendu(qui), nT = Object.values(A).reduce((x, y) => x + y, 0), fams = Object.keys(ORDRE[qui]); console.log('\n── ' + qui);
    for (const ecran of ECRANS) { let o = null; try {
      o = await J.ouvrir(P, nav, { W: 390, b: B.base(qui), ls: { vrm_design_v2: '1' } }); const pg = o.pg, cap = (n) => pg.screenshot({ path: path.join(SORTIE, `${qui}-${n}.png`) }).catch(() => {});
      if (ecran === 'annonces') {
        await pg.goto(O + '/?tab=annonces', { waitUntil: 'domcontentloaded', timeout: 120000 }); await P.pret(pg);
        await pg.locator('[data-ad-v4] [data-eg-article]').filter({ visible: true }).first().waitFor({ timeout: 90000 }).catch(() => {}); await pg.waitForTimeout(4000);
        await toucher(pg, '[data-ens-detail]', 1500); await pg.locator('[data-ens-rep="taille"]').waitFor({ timeout: 10000 }).catch(() => {});
        await pg.waitForFunction((n) => document.querySelectorAll('[data-ens-fam]').length === n, fams.length, { timeout: 10000 }).catch(() => {});
        await pg.evaluate(() => { const s = document.querySelector('[data-ens-rep="taille"]'); if (s) s.scrollIntoView({ block: 'start' }); }); await pg.waitForTimeout(400); await cap('1-detail');
        const d = await pg.evaluate(() => ({ s: [...document.querySelectorAll('[data-ens-fam]')].map((x) => [x.getAttribute('data-ens-fam'), Number(x.getAttribute('data-ens-fam-n')), !!x.querySelector('.ens-fam-t'), [...x.querySelectorAll('[data-ens-rep-cle]')].map((y) => (y.getAttribute('aria-label') || (y.querySelector('.ens-barre-t') || {}).textContent || '').split(' · ')[0])]), titre: ((document.querySelector('[data-ens-rep="taille"] .flt-titre') || {}).textContent || ''), non: !!document.querySelector('[data-ens-rep="taille"] [data-ens-non]'), etat: !!document.querySelector('[data-ens-rep="etat"]'), lues: (document.querySelector('[data-ens-non-lues]') || { getAttribute: () => null }).getAttribute('data-ens-non-lues') }));
        dit(JSON.stringify(d.s.map((x) => [x[0], x[1]])) === JSON.stringify(fams.map((f) => [f, A[f]])), `D ${qui} : une section par famille, comme la base (${d.s.map((x) => x[0] + ' ' + x[1]).join(', ')})`, { lu: d.s, A });
        dit(d.s.length && d.s.every((x) => x[2] === fams.length > 1), `D ${qui} : ${fams.length > 1 ? 'chaque section nommée' : 'une seule famille, aucun titre de famille'}`);
        dit(d.s.length === fams.length && d.s.every((x) => JSON.stringify(x[3].map(virg)) === JSON.stringify(ORDRE[qui][x[0]])), `O ${qui} : chaque section dans son ordre`, d.s.map((x) => x[3]));
        dit(!d.non, `O ${qui} : aucun « sans taille » en masse`); dit(d.etat === (qui === 'livres') && d.titre === (qui === 'livres' ? 'Catégories' : 'Taille'), `O ${qui} : titre « ${d.titre} », état ${d.etat ? 'montré' : 'absent'}`);
        if (qui === 'baskets') dit(d.lues === '5', 'D baskets : combien sans catégorie lue, dit', d.lues);
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(700);
        for (let k = 0; k < 3 && !(await pg.locator('[data-af-section="taille"]').count()); k++) { await toucher(pg, '[data-af-filtrer]', 1500); await pg.locator('[data-af-section="taille"]').waitFor({ timeout: 10000 }).catch(() => {}); } await pg.evaluate(() => { const s = document.querySelector('[data-af-section="taille"]'); if (s) s.scrollIntoView({ block: 'start' }); }); await pg.waitForTimeout(400); await cap('2-filtres');
        const f = await pg.evaluate(() => ({ s: [...document.querySelectorAll('[data-af-tailles]')].length, n: [...document.querySelectorAll('[data-af-section="taille"] [data-af-valeur]')].reduce((t, x) => t + Number(x.getAttribute('data-af-n')), 0), large: [...document.querySelectorAll('[data-af-section="taille"] .flt-case')].filter((x) => x.scrollWidth > x.clientWidth + 1).length }));
        dit(f.s === fams.length && f.n === nT && !f.large, `F ${qui} : ${f.s} section(s), ${f.n} articles, rien ne déborde`, f);
        if (qui === 'vetements') { await toucher(pg, '[data-af-valeur="vetements:38"]'); const v = await pg.evaluate(() => (document.querySelector('[data-ad-v4-voir]') || { getAttribute: () => '' }).getAttribute('data-ad-v4-voir')); dit(v === '3', 'F le 38 des vêtements : 3 pantalons, pas les chaussures', v); await toucher(pg, '[data-ad-v4-effacer]'); }
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(700);
        await toucher(pg, '[data-ens-ranger]', 900); await toucher(pg, '[data-ens-regrouper="taille"]', 1200); await cap('3-regrouper');
        const g = await pg.evaluate(() => [...document.querySelectorAll('[data-ens-groupe]')].map((x) => Number(x.getAttribute('data-ens-groupe-n')))); dit(g.length === Object.values(ORDRE[qui]).flat().length && g.reduce((x, y) => x + y, 0) === nT, `G ${qui} : ${g.length} groupes, ${nT} articles`, g);
      } else if (ecran === 'stats') {
        await pg.goto(O + '/?tab=dashboard', { waitUntil: 'domcontentloaded', timeout: 120000 }); await P.pret(pg); await pg.waitForTimeout(6000);
        await toucher(pg, '[data-gx-choix="taille"]', 1500); await cap('4-stats');
        const s = await pg.evaluate(() => { const c = document.querySelector('[data-gx-tailles]'); return { c: c ? c.getAttribute('data-gx-tailles') : null, f: [...document.querySelectorAll('[data-gx-famille]')].map((x) => x.getAttribute('data-gx-famille')) }; });
        dit(!!s.c && (fams.length > 1 ? s.f.length === fams.length : !s.f.length) && fams.includes(s.c), `S ${qui} : Statistiques, une famille à la fois (${s.c} ; ${s.f.join(', ') || 'aucun choix'})`, s);
      } else {
        await pg.goto(O + '/?tab=garage', { waitUntil: 'domcontentloaded', timeout: 120000 }); await P.pret(pg); await pg.waitForTimeout(6500); await pg.evaluate(() => { const s = document.querySelector('.ro-ts-tai'); if (s) s.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(300); await cap('5-stock');
        const k = await pg.evaluate(() => [...document.querySelectorAll('[data-ro-fam]')].map((x) => x.getAttribute('data-ro-fam'))); dit(fams.every((x) => k.includes(x)), `K ${qui} : Stock, une rangée par famille (${k.join(', ')})`, k);
      }
      dit(!o.erreurs.length, `${qui} ${ecran} : aucune erreur de page`, o.erreurs.slice(0, 2));
    } catch (e) { dit(false, `${qui} ${ecran} : le banc a cassé`, String(e && e.message).slice(0, 300)); } finally { if (o) await o.ctx.close().catch(() => {}); } } }
  await nav.close(); console.log(`\n${rouges ? '❌' : '✅'} familles-taille : ${verts} vert(s), ${rouges} rouge(s) — ${SORTIE}`); process.exit(rouges ? 1 : 0);
})();
