// ════════════════════════════════════════════════════════════════════════════
//  BANC « CIBLES AU DOIGT TROUVÉES EN CLIQUANT PARTOUT » (19 déc., clic-partout)
//
//    node scripts/bancs/cibles-clic-partout.cjs        (BANC_DIST=<dist> pour juger un autre build · BANC_PORT=…)
//
//  Trouvées par scripts/bancs/clic-partout.cjs (C6, cible < 44 px au doigt, §7) à 390 tactile, sombre, vrai design :
//    T1 · Studio photo (Menu → Studio) : « Terminer » mesurait 92 × 34 (la règle de base `button { min-height: 34px }`,
//         hors couche, passait devant celle du studio) ⇒ au moins 44 px de haut ;
//    T2 · Annonces → « Baisser » (feuille des actions groupées) : le choix « € » / « % » mesurait 40 × 44 (la règle des
//         pilules de v3.css, `min-width: 0 !important`, gagnait sur un !important hors couche) ⇒ au moins 44 px de large.
//  Jugé par la géométrie (getBoundingClientRect), jamais par un libellé ; base INVENTÉE (clic-partout.cjs → design-passe).
//  Un banc ne meurt pas, il rapporte : un élément introuvable est un rouge qui le dit.
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const CP = require('./clic-partout.cjs');
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const ko = []; let n = 0;
  const dit = (ok, m, d) => { n++; console.log((ok ? '✅ ' : '❌ ') + m + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d))); if (!ok) ko.push(m); };
  const taille = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }, sel);
  try {
    for (const sombre of [true, false]) {
      const cfg = { W: 390, sombre, langue: 'fr' }, nom = sombre ? '390 sombre' : '390 clair';
      let o = await CP.ouvrir(nav, cfg, '/?tab=menu');
      const st = o.pg.locator('[data-menu-studio]').first();
      if (await st.count()) { await st.tap().catch(() => {}); await o.pg.waitForTimeout(2500); }
      const t = await taille(o.pg, '.stu-terminer');
      dit(!!t && t.h >= 44 && t.w >= 44, `T1 ${nom} : Studio « Terminer » se touche au doigt (${t ? t.w + ' × ' + t.h : 'introuvable'})`, t);
      await o.ctx.close().catch(() => {});
      o = await CP.ouvrir(nav, cfg, '/?tab=annonces&site=vinted');
      await o.pg.waitForSelector('[data-ad-rapide=baisser]', { state: 'attached', timeout: 20000 }).catch(() => {});
      await o.pg.evaluate(() => { const b = document.querySelector('[data-ad-rapide=baisser]'); if (b) b.click(); });
      await o.pg.waitForTimeout(2000);
      for (const m of ['pct', 'eur']) {
        const s = await taille(o.pg, `[data-ag-reglage] [data-ag-mode="${m}"]`);
        dit(!!s && s.w >= 44 && s.h >= 44, `T2 ${nom} : Baisser, choix « ${m === 'pct' ? '%' : '€'} » au doigt (${s ? s.w + ' × ' + s.h : 'introuvable'})`, s);
      }
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko.length ? `\n❌ cibles-clic-partout : ${ko.length} défaut(s) sur ${n}` : `\n✅ cibles-clic-partout : ${n} contrôles verts`);
  process.exit(ko.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
