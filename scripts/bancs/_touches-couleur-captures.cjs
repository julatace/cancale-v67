process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  TOUCHES DE COULEUR — AVANT / APRÈS (23 déc. soir, Julien : « garder ce style… avec des petites touches de couleur, pas
//  forcément autant prononcées, sur certains boutons »). Réglage « comme Julien » (_comme-julien.cjs : sombre, sa barre du
//  bas, données INVENTÉES), vrai `dist/`, 390 tactile, échelle 2. Chaque écran est pris deux fois : tel quel (AVANT), puis
//  avec la feuille `src/natif/touches-couleur.css` injectée (APRÈS) — même page, même données, même instant.
//  Mesure aussi le contraste de chaque élément teinté sur son fond réel (AA : 4,5 pour un texte, 3 pour une icône).
//  `SHOTS=<dossier>` (obligatoire). `ECRANS=journee,paires,vente`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS; fs.mkdirSync(SHOTS, { recursive: true });
const CSS = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'natif', 'touches-couleur.css'), 'utf8');
const ECRANS = String(process.env.ECRANS || 'journee,annonces,vente').split(',');
const URL = () => `http://localhost:${P.PORT}`;

async function aller(o, ecran) {
  const tab = ecran === 'vente' ? 'ventes' : ecran;   // journee · annonces · vente
  await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(o.pg);
  await o.pg.waitForTimeout(2500);
  if (ecran === 'vente') {
    const r = o.pg.locator('[data-vente-id], [data-n-rangee-article], .n-rangee-article, [data-rangee-vente]').first();
    if (await r.count()) { await r.click().catch(() => {}); await o.pg.waitForTimeout(1500); }
  }
}
const TOUCHES = ['.n-v4-case-l', '.n-v4-bon', '[data-saisie-serie-ouvrir] .n-rangee-icone', '[data-vn-echeance]', '.n-vn-il .n-bouton-icone', '[data-touche]'];
const contrastes = (o) => o.pg.evaluate((TOUCHES) => {
  const lum = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); if (!m) return null; const [r, g, b] = m[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const alpha = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c); const x = m ? m[1].split(/[ ,/]+/).filter(Boolean) : []; return x.length > 3 ? Number(x[3]) : 1; };
  const mix = (a, b, t) => { const p = (c) => /rgba?\(([^)]+)\)/.exec(c)[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).map(Number); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v * t + B[i] * (1 - t))).join(',')})`; };
  const fond = (el) => { let c = 'rgb(11,11,13)'; const pile = []; for (let e = el; e; e = e.parentElement) pile.push(getComputedStyle(e).backgroundColor); for (const bg of pile.reverse()) { const a = alpha(bg); if (a > 0) c = a >= 1 ? bg : mix(bg, c, a); } return c; };
  return [...document.querySelectorAll(TOUCHES.join(','))].filter((e) => e.getClientRects().length).slice(0, 40).map((e) => { const pse = e.matches('.n-v4-case-l') ? getComputedStyle(e, '::before').backgroundColor : null; const c = pse || getComputedStyle(e).color, f = fond(e); const L1 = lum(c), L2 = lum(f); const r = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); return { t: e.className && e.className.baseVal == null ? String(e.className).slice(0, 30) : e.tagName, txt: e.textContent.trim().slice(0, 24), c, f, r: Math.round(r * 100) / 100 }; });
}, TOUCHES);
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const e of ECRANS) {
      const o = await J.ouvrir(P, nav, { W: 390 });
      await aller(o, e);
      await o.pg.screenshot({ path: path.join(SHOTS, `${e}-avant.png`) });
      await o.pg.addStyleTag({ content: CSS });
      await o.pg.evaluate(() => { if (window.__poserTouches) window.__poserTouches(); });
      await o.pg.waitForTimeout(400);
      await o.pg.screenshot({ path: path.join(SHOTS, `${e}-apres.png`) });
      const c = await contrastes(o);
      fs.writeFileSync(path.join(SHOTS, `${e}-contrastes.json`), JSON.stringify(c, null, 1));
      console.log(e, 'éléments teintés', c.length, 'min', c.length ? Math.min(...c.map((x) => x.r)) : '—');
      if (process.env.DOM) fs.writeFileSync(path.join(SHOTS, `${e}.html`), await o.pg.evaluate(() => document.querySelector('.vrm-main, main, #root').outerHTML));
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
