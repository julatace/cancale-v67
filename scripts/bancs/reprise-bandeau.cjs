// ════════════════════════════════════════════════════════════════════════════
//  BANC « AFFICHÉ AVEC … · EFFACER » (1er janv. 2027) — le bandeau d'un filtre retenu, sur Achats, Ventes et Annonces, à 390 tactile
//  et 1512, clair et sombre (base INVENTÉE de finition-ecrans). Défaut d'avant : à l'ordinateur, sur Achats, il se posait SUR
//  « Comptes » et poussait le titre ; et un lien vers Achats le faisait dire « Filtre : Tout », qui ne cache rien.
//   B1 il est là quand un vrai filtre est revenu, il le nomme ; B2 il ne recouvre AUCUN bouton ni champ ; B3 à l'ordinateur il suit
//   les bords du contenu et vient SOUS la ligne du titre ; B4 « Effacer » l'enlève ; B5 Achats ouvert par un lien : pas de bandeau.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./design-passe.cjs'), B = require('./_base-messages-stock.cjs'), F = require('./finition-ecrans.cjs');
const OUT = process.env.SHOTS || '';
let v = 0, r = 0; const dit = (ok, quoi, d) => { if (ok) v++; else r++; console.log(ok ? '✅' : '❌', quoi, ok ? '' : '— ' + JSON.stringify(d)); };
const lire = (pg) => pg.evaluate(() => {
  const e = [...document.querySelectorAll('[data-reprise-retenue]')].find((x) => x.getClientRects().length); if (!e) return null;
  const q = e.getBoundingClientRect(), sous = [];
  for (const b of document.querySelectorAll('button, a, input')) {
    if (e.contains(b) || b.contains(e) || !b.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const k = b.getBoundingClientRect(), w = Math.min(q.right, k.right) - Math.max(q.left, k.left), h = Math.min(q.bottom, k.bottom) - Math.max(q.top, k.top);
    if (w > 1 && h > 1) sous.push((b.getAttribute('aria-label') || b.textContent).trim().slice(0, 40));
  }
  const m = document.querySelector('.vrm-main'), c = getComputedStyle(m), b = m.getBoundingClientRect();
  return { vues: e.getAttribute('data-reprise-retenue'), texte: e.innerText.replace(/\s+/g, ' ').trim(), g: Math.round(q.left - b.left - parseFloat(c.paddingLeft)), d: Math.round(b.right - parseFloat(c.paddingRight) - q.right), haut: Math.round(q.top), sous };
});
(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const t = Date.now();
  const CAS = [
    ['achats', '/?tab=achats', 'commandes-periode', { from: new Date(t - 2e9).toISOString(), to: new Date(t).toISOString(), label: '30 jours' }, '30 jours'],
    ['ventes', '/?tab=ventes', 'ventes-filtre', 'transit', 'En transit'],
    ['annonces', '/?tab=annonces', 'annonces-tri', 'price_desc', 'Prix décroissant'],
    ['achats-lien', '/?tab=cat_achats&vue=achats', null, null, null],
  ];
  try {
    for (const W of [1512, 390]) for (const sombre of [false, true]) for (const [nom, url, vue, valeur, mot] of CAS) {
      const qui = `${nom} ${W} ${sombre ? 'sombre' : 'clair'}`; let o;
      try {
        const b = F.base(); if (vue) b.main[0].data.vrm_reprise_ecrans = { owner: P.UID, vues: { [vue]: { valeur, at: t - 6e5 } }, comptes: {}, sites: {}, ecran: null };
        o = await P.ouvrir(nav, { W, sombre, b, url, api: B.apiVolume }); await P.pret(o.pg);
        if (vue) await o.pg.locator('[data-reprise-retenue]').first().waitFor({ timeout: 15000 }).catch(() => {});
        // Sans filtre : le lien pose sa vue APRÈS le premier rendu d'Achats ; on lui laisse le temps de faire paraître un bandeau.
        await o.pg.waitForTimeout(vue ? 1500 : 5000);
        if (OUT) await o.pg.screenshot({ path: path.join(OUT, qui.replace(/ /g, '-') + '.png') });
        const m = await lire(o.pg);
        if (!vue) { dit(!m, `B5 ${qui} : rien n'est caché, aucun bandeau`, m); continue; }
        dit(!!m && m.vues === vue && m.texte.includes(mot), `B1 ${qui} : le filtre revenu est dit`, m);
        dit(!!m && !m.sous.length, `B2 ${qui} : il ne recouvre aucun bouton`, m && m.sous);
        if (W > 1000) dit(!!m && Math.abs(m.g) <= 1 && Math.abs(m.d) <= 1 && m.haut >= 60, `B3 ${qui} : aux bords du contenu, sous la ligne du titre`, m && { g: m.g, d: m.d, haut: m.haut });
        await o.pg.locator('[data-effacer-vue]:visible').first().click({ timeout: 5000 }).catch(() => {}); await o.pg.waitForFunction(() => ![...document.querySelectorAll('[data-reprise-retenue]')].some((x) => x.getClientRects().length), null, { timeout: 5000 }).catch(() => {});
        dit(!(await lire(o.pg)), `B4 ${qui} : « Effacer » l'enlève`);
      } catch (e) { dit(false, `${qui} : l'écran s'ouvre`, String(e.message || e).slice(0, 200)); } finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${v} ✅ · ${r} ❌`); process.exitCode = r ? 1 : 0;
})();
