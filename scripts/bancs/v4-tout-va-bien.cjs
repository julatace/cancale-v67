// ═══════════════════════════════════════════════════════════════════════════
// BANC · « TOUT VA BIEN ? » SANS « POURQUOI ? » SUR CHAQUE LIGNE (10 déc. 2026, lot v4-suite-tvb)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « trop d'écriture ». Chaque souci de « Ce qui tourne » portait sa ligne « Pourquoi ? » (3 à 4 fois à l'écran).
// Vrai `dist/`, base INVENTÉE (design-passe : E-mails, favoris, serveur non lus), 390 tactile et 1512, sombre et clair.
//   P1 aucune rangée SANS geste ne porte « Pourquoi ? » (details visible) ;
//   P2 toucher une telle rangée montre SA raison (`[data-tvb-sonde-pourquoi]`), un second toucher la replie ;
//   P3 aucune erreur de page.
// Rouge sur claude/train-10dec-b d'avant le lot (P1, P2). `VUES=`, `SHOTS=`.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';

const mesurer = () => {
  const vis = (el) => { if (!el || !el.isConnected) return false; if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2; };
  const rangs = [...document.querySelectorAll('[data-tvb-sondes] [data-tvb-sonde]')].filter(vis);
  const sansGeste = rangs.filter((r) => !r.hasAttribute('data-tvb-sonde-geste'));
  return { n: rangs.length, sansGeste: sansGeste.map((r) => r.getAttribute('data-tvb-sonde')),
    pourquoi: sansGeste.filter((r) => [...r.querySelectorAll('details')].some(vis)).map((r) => r.getAttribute('data-tvb-sonde')),
    deplie: sansGeste.filter((r) => r.getAttribute('aria-expanded') === 'true').map((r) => r.getAttribute('data-tvb-sonde')) };
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  let rouges = 0, juges = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) rouges++; };
  try {
    for (const vue of VUES) {
      const [Ws, th] = vue.split('-'); const W = Number(Ws); const sombre = th !== 'clair';
      const o = await P.ouvrir(nav, { W, sombre, b: P.base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: W < 760 ? 2 : 1,
        contexte: { viewport: { width: W, height: W >= 1400 ? 945 : 844 } },
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=settings&section=toutvabien`, { waitUntil: 'domcontentloaded' });
      await P.pret(o.pg);
      await o.pg.waitForSelector('[data-tvb-sondes] [data-tvb-sonde]', { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const m = await o.pg.evaluate(mesurer);
      juges++;
      if (!m.sansGeste.length) { dire(false, `${vue} · aucune rangée sans geste à juger (${m.n} rangées) — le banc ne mesure rien`); await o.ctx.close().catch(() => {}); continue; }
      dire(!m.pourquoi.length, `${vue} · P1 aucune rangée sans geste ne porte « Pourquoi ? »${m.pourquoi.length ? ' — ' + m.pourquoi.join(', ') : ''}`);
      const cle = m.sansGeste[0];
      const loc = o.pg.locator(`[data-tvb-sondes] [data-tvb-sonde="${cle}"]`).first();
      await loc.locator('button, [role="button"]').first().click({ timeout: 5000 }).catch(async () => { await loc.click({ timeout: 5000 }).catch(() => {}); });
      await o.pg.waitForTimeout(400);
      const raison = await o.pg.evaluate((k) => { const r = document.querySelector(`[data-tvb-sondes] [data-tvb-sonde="${k}"]`); const t = r && r.querySelector(`[data-tvb-sonde-pourquoi]:not(details)`);
        return t && t.getClientRects().length ? t.textContent.trim() : ''; }, cle);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${vue}-tvb-deplie.png`) }).catch(() => {}); }
      await loc.locator('button, [role="button"]').first().click({ timeout: 5000 }).catch(async () => { await loc.click({ timeout: 5000 }).catch(() => {}); });
      await o.pg.waitForTimeout(400);
      const replie = (await o.pg.evaluate(mesurer)).deplie.includes(cle);
      dire(!!raison && !replie, `${vue} · P2 un toucher sur « ${cle} » montre sa raison, un second la replie${raison ? '' : ' — aucune raison montrée'}${replie ? ' — reste dépliée' : ''}`);
      dire(!o.erreurs.length, `${vue} · P3 aucune erreur de page${o.erreurs.length ? ' — ' + o.erreurs[0] : ''}`);
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges || !juges ? '❌' : '✅'} v4-tout-va-bien : ${juges} vues jugées, ${rouges} rouge(s)`);
  process.exit(rouges || !juges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
