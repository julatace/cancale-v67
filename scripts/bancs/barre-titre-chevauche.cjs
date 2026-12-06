// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE PETIT TITRE NE PASSE PAS SOUS LES BOUTONS » (4 déc., R9)
//  Capture 390 px, Aujourd'hui défilé : « Aujourd'h[scanner]i » — le petit titre centré de la barre (`.n-barre-centre`,
//  visible dès qu'on défile) était recouvert par les quatre boutons de droite (scanner, loupe, bulle, profil), la colonne
//  de droite valant la moitié de la place qui reste. Vrai `dist/`, base de la passe de design, 320 / 390 / 430 tactile et
//  1512 : sur chaque écran des 5 onglets, page défilée, le cadre du titre ne croise AUCUN bouton de la barre, et le titre
//  reste lisible (≥ 40 px de large, sinon « … »). Rapporte, ne meurt pas : une ligne par défaut, code de sortie 1.
//    node scripts/bancs/barre-titre-chevauche.cjs   (BANC_DIST=…, SHOTS=dossier)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const SHOTS = process.env.SHOTS || '';
const ONGLETS = ['journee', 'annonces', 'ventes', 'achats', 'argent'];
const LARGEURS = (process.env.LARGEURS || '320,390,430,1512').split(',').map(Number);

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const defauts = []; let vus = 0;
  try {
    for (const W of LARGEURS) {
      const o = await P.ouvrir(nav, { W: W < 600 ? 390 : 1512, sombre: true, b: P.base(), url: '/manifest.webmanifest', api: B.apiVolume });
      if (W < 600 && W !== 390) await o.pg.setViewportSize({ width: W, height: 844 });
      for (const tab of ONGLETS) {
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg); await o.pg.waitForTimeout(1200);
        // défiler le premier défileur qui défile, jusqu'à ce que la barre se dise réduite
        await o.pg.evaluate(() => {
          const els = [document.scrollingElement, ...document.querySelectorAll('main, .vrm-main, .n-page, .n-page-contenu, [data-n-defile]')].filter(Boolean);
          for (const e of els) { if (e.scrollHeight > e.clientHeight + 300) { e.scrollTop = 600; e.dispatchEvent(new Event('scroll')); } }
          window.scrollTo(0, 600); window.dispatchEvent(new Event('scroll'));
        });
        await o.pg.waitForFunction(() => [...document.querySelectorAll('.n-barre-titre[data-n-reduit]')].some((e) => e.getClientRects().length), null, { timeout: 4000 }).catch(() => {});
        await o.pg.waitForTimeout(400);
        const r = await o.pg.evaluate(() => {
          const out = [];
          for (const barre of document.querySelectorAll('.n-barre-titre[data-n-reduit]')) {
            if (!barre.getClientRects().length) continue;
            const c = barre.querySelector('.n-barre-centre'); if (!c || !c.textContent.trim()) continue;
            const t = c.getBoundingClientRect();
            const boutons = [...barre.querySelectorAll('button, a, [role="button"]')].filter((b) => b.getClientRects().length && !c.contains(b));
            const croise = boutons.filter((b) => { const x = b.getBoundingClientRect(); return x.width && x.left < t.right - 1 && x.right > t.left + 1 && x.top < t.bottom && x.bottom > t.top; })
              .map((b) => (b.getAttribute('aria-label') || b.textContent || b.className).trim().slice(0, 30));
            out.push({ titre: c.textContent.trim(), larg: Math.round(t.width), croise });
          }
          return out;
        });
        for (const x of r) {
          vus++;
          const ko = x.croise.length ? `croise ${x.croise.join(', ')}` : x.larg < 40 ? `titre écrasé (${x.larg} px)` : '';
          console.log(`${ko ? '❌' : '✅'} ${tab} · ${W} — « ${x.titre} » ${x.larg} px${ko ? ' — ' + ko : ''}`);
          if (ko) defauts.push({ tab, W, ...x });
        }
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${tab}-${W}.png`), clip: { x: 0, y: 0, width: W, height: 120 } }).catch(() => {}); }
      }
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${defauts.length ? '❌' : '✅'} barre de titre : ${vus} barres réduites mesurées, ${defauts.length} chevauchement(s)`);
  process.exit(defauts.length || !vus ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
