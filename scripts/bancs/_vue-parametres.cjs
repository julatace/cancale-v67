// Outil de regard (pas un banc) : captures de Paramètres. VUE_URLS="/?tab=settings,..." LARGEURS THEMES SHOTS
process.env.BANC_REGLAGES_SANS_AIDE = '1';
require('./_porte-banc.cjs');
const path = require('path');
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS;
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const urls = String(process.env.VUE_URLS || '/?tab=settings').split(',');
  for (const W of P.LARGEURS) for (const t of P.THEMES) for (const [i, u] of urls.entries()) {
    const api = (url, req) => {
      if (!/\/api\/ebay/.test(url)) return null;
      if (req.method() === 'GET') return { ready: true, canConsent: true };
      let corps = {}; try { corps = JSON.parse(req.postData() || '{}'); } catch (_) {}
      if (corps.action === 'status') return { ok: true, connected: true, comptes: [{ principal: true, pseudo: 'boutique_exemple', relie: true, type: 'pro', site: 'EBAY_FR', jeton: { ok: true } }, { cle: 'k2', pseudo: 'second_exemple', relie: true, type: 'particulier', site: 'EBAY_FR' }] };
      if (corps.action === 'finances') return { ok: true, dispo: 412.5, enAttente: 80, retenu: 0, devise: 'EUR' };
      return { ok: true };
    };
    const o = await P.ouvrir(nav, { W, sombre: t === 'sombre', b: P.base(), url: u, dsf: Number(process.env.DSF || 1), api });
    await P.pret(o.pg); await o.pg.waitForTimeout(800);
    if (process.env.CLIC) { for (const s of process.env.CLIC.split('|')) { await o.pg.locator(s).first().click({ timeout: 8000 }).catch((e) => console.log('clic', s, String(e.message).split('\n')[0])); await o.pg.waitForTimeout(700); } }
    await o.pg.screenshot({ path: path.join(SHOTS, `v${i}-${W}-${t}.png`), fullPage: process.env.FULL === '1' });
    if (process.env.SCROLL) { await o.pg.evaluate((y) => { window.scrollBy(0, y); document.querySelectorAll('*').forEach((x) => { if (x.scrollHeight > x.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(x).overflowY)) x.scrollTop += y; }); }, Number(process.env.SCROLL)); await o.pg.waitForTimeout(400); await o.pg.screenshot({ path: path.join(SHOTS, `v${i}-${W}-${t}-defile.png`) }); }
    if (o.erreurs.length) console.log('erreurs', o.erreurs);
    await o.ctx.close();
  }
  await nav.close(); P.srv.close(); console.log('ok');
})();
