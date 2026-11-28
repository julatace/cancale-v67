// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE TABLEAU DE VENTES TIENT DANS LA LARGEUR » (28 nov., lot boutons-donnees).
//  Julien, 28 nov. (capture de la prod, 1512 sombre) : « la dernière colonne ⋯ est coupée à droite, il faut faire glisser ».
//  Le vrai `dist/`, base de volume inventée, garde réseau. Ventes → À envoyer et En route, à 1280, 1440 et 1512 (clair et
//  sombre), volet fermé PUIS volet d'une vente ouvert :
//   L1 aucun défilement horizontal du cadre du tableau (scrollWidth ≤ clientWidth + 1) ni de la page ;
//   L2 le « ⋯ » de chaque ligne visible est DANS la fenêtre et touchable (le point au centre est le bouton lui-même).
//  `BANC_DIST`, `BANC_PORT`, `SORTIE` (captures), `LARGEURS=1280,1440,1512`, `THEMES=clair,sombre`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-ventes-largeur');
fs.mkdirSync(SORTIE, { recursive: true });
const LARGEURS = liste('LARGEURS', '1280,1440,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');

const mesurer = () => {
  const cadre = document.querySelector('[data-vn="ventes"] .n-tt-cadre') || document.querySelector('.n-tt-cadre');
  if (!cadre) return { absent: true };
  const deborde = cadre.scrollWidth - cadre.clientWidth;
  const page = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  const menus = [...cadre.querySelectorAll('.n-tt-td-menu button, [data-tt-menu] , .n-tt-td-menu [role="button"]')].filter((b) => b.getClientRects().length);
  const caches = [];
  const cr = cadre.getBoundingClientRect();
  for (const b of menus.slice(0, 12)) {
    const r = b.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) continue;   // une ligne à moitié hors de la fenêtre n'est pas jugée
    const dedans = r.right <= Math.min(innerWidth, cr.right) + 0.5 && r.left >= cr.left - 0.5;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const el = document.elementFromPoint(x, y);
    // Le volet de détail posé PAR-DESSUS le tableau (écran étroit) cache la ligne exprès : ce n'est pas un débordement.
    if (el && el.closest('aside[data-vn-detail], .n-vt-volet')) continue;
    const touchable = !!el && (el === b || b.contains(el));
    if (!dedans || !touchable) caches.push({ right: Math.round(r.right), cadre: Math.round(cr.right), touchable });
  }
  const largeurs = [...cadre.querySelectorAll('thead th')].map((th) => (th.getAttribute('data-tt-th') || th.className.split(' ').pop()) + ':' + Math.round(th.getBoundingClientRect().width));
  return { deborde, page, menus: menus.length, caches, largeurs };
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  let rouges = 0;
  try {
    for (const W of LARGEURS) for (const th of THEMES) for (const onglet of ['envoyer', 'route']) {
      const o = await P.ouvrir(nav, { W: 1512, sombre: th === 'sombre', b: E.baseFiches(), url: '/?tab=ventes', api: B.apiVolume });
      await o.pg.setViewportSize({ width: W, height: 900 });
      await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
      await o.pg.reload({ waitUntil: 'domcontentloaded' });
      await P.pret(o.pg);
      if (onglet === 'route') { const s = o.pg.locator('[role="radio"]').filter({ hasText: /En route/ }).first(); if (await s.count()) { await s.click().catch(() => {}); await o.pg.waitForTimeout(1200); } }
      for (const volet of [false, true]) {
        if (volet) { const l = o.pg.locator('[data-vn="ventes"] .n-tt-tr').first(); if (await l.count()) { await l.click({ position: { x: 300, y: 30 } }).catch(() => {}); await o.pg.waitForTimeout(900); } }
        // Les mots de la PROD (Julien, 28 nov.) : une date limite lue « avant le 3 déc. · dans 5 j » et un titre long sur chaque
        // ligne (la base inventée n'a que des dates estimées, courtes) — posés dans les cellules telles que le build les dessine.
        if (process.env.MOTS_LONGS !== '0') await o.pg.evaluate(() => {
          for (const c of document.querySelectorAll('[data-vn="ventes"] td[data-tt-col="limite"]')) {
            const s = c.querySelector('.n-vt-limite'); const l = s && s.querySelectorAll('.n-vt-limite-l');
            if (l && l.length === 2) { l[0].textContent = 'avant le 3 déc.'; l[1].textContent = 'dans 5 j'; }
            else if (s) s.textContent = 'avant le 3 déc. · dans 5 j'; else c.textContent = 'avant le 3 déc. · dans 5 j';
          }
          for (const t of document.querySelectorAll('[data-vn="ventes"] .n-tt-article-titre')) t.textContent = 'Nike Air Max Plus TN Triple Black taille 42,5 · neuves avec boîte';
        });
        await o.pg.waitForTimeout(150);
        const m = await o.pg.evaluate(mesurer);
        const bon = !m.absent && m.deborde <= 1 && m.page <= 1 && m.caches.length === 0 && m.menus > 0;
        if (!bon) rouges++;
        const nom = `${onglet}-${W}-${th}${volet ? '-volet' : ''}`;
        await o.pg.screenshot({ path: path.join(SORTIE, nom + '.png') }).catch(() => {});
        console.log(`${bon ? '✅' : '❌'} ${nom} : débordement du tableau ${m.deborde} px · page ${m.page} px · ⋯ ${m.menus} (${(m.caches || []).length} coupés/non touchables) · colonnes ${JSON.stringify(m.largeurs || [])}`);
      }
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(rouges ? `❌ ${rouges} rendu(s) qui débordent` : '✅ le tableau tient dans la largeur partout');
  process.exitCode = rouges ? 1 : 0;
})();
