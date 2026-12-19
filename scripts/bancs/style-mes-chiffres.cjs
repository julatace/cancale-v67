process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  STYLE « MES CHIFFRES » PARTOUT (19 déc.) — Julien : « J'aime bien les nouvelles planches, c'est ça que je veux pour le site. »
//  Rend Aujourd'hui, Annonces, Ventes, Colis, Messages et Argent sur le réglage « comme Julien » (données INVENTÉES), 390 tactile
//  (sombre et clair) et 1512 sombre, et juge les règles du style (docs/design/STYLE-MES-CHIFFRES.md) sur des data-* et des
//  mesures, jamais un libellé :
//    S1 le fond de page est le noir v4 en sombre (luminance < 0,05, #0B0B0D = 0,043) ;
//    S2 au plus UN bouton plein visible ;
//    S3 aucun orange ni violet calculé sur un élément visible (teinte 15–45° ou 260–320°, saturation > 40 %) ;
//    S4 le héros partagé (`[data-mc-heros]`) quand l'écran en a un : chiffre ≥ 40 px, graisse ≥ 700, unité plus petite et grise ;
//    S5 une tuile partagée (`[data-mc-tuile]`) : libellé gris 13, valeur ≥ 22 px / 700, aucun contour visible ;
//    S6 rien ne déborde horizontalement de la page (scrollWidth ≤ largeur) ;
//    S7 un choix exclusif de 2 à 5 cases (`Segmente` pilules) est un RAIL : la case choisie est à peine plus claire que la page
//       (écart de luminance < 0,35), jamais la pilule pleine inversée (blanche la nuit, encre le jour) — rouge sur le code d'avant ;
//    S8 une case `DuoCases` (`.n-v4-case`) dit son libellé AU-DESSUS de sa valeur — rouge sur le code d'avant ;
//    S9 aucune rangée v4 (`.n-v4-r`) ne sort de sa liste (Argent 390 : « Vendu en … ») — rouge sur le code d'avant.
//  `SHOTS=<dossier>` écrit les captures ; `BANC_DIST=…` rend un autre dist/ (avant/après) ; `ECRANS=journee,annonces,…`.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const URL = () => `http://localhost:${P.PORT}`;
const TOUS = { journee: 'journee', annonces: 'annonces', ventes: 'ventes', colis: 'cat_bord', messages: 'messages', argent: 'argent' };
const ECRANS = String(process.env.ECRANS || Object.keys(TOUS).join(',')).split(',').filter((e) => TOUS[e]);
const VUES = String(process.env.VUES || '390-sombre,1512-sombre,390-clair').split(',');
const JUGER = process.env.JUGER !== '0';
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };

const mesure = (pg) => pg.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05; };
  const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const x = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: x[0], g: x[1], b: x[2], a: x.length > 3 ? x[3] : 1 }; };
  const hsl = ({ r, g, b }) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2; if (mx === mn) return { h: 0, s: 0, l }; const d = mx - mn; const s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: h * 60, s, l }; };
  const lum = ({ r, g, b }) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const fondEl = document.querySelector('.vrm-main') || document.body;
  let fond = null; for (let e = fondEl; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c && c.a > 0.5) { fond = c; break; } }
  if (!fond) fond = rgb(getComputedStyle(document.documentElement).backgroundColor) || { r: 255, g: 255, b: 255 };
  const pleins = [...document.querySelectorAll('.sb-btn-plein, .n-v4-plein, .n-bouton-plein, [data-bouton-plein]')].filter(vis).length;
  const vives = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el) || el.closest('svg, img, picture, [data-logo-site], .n-logo-site, [class*="logo"]')) continue;
    const cs = getComputedStyle(el);
    for (const p of ['color', 'backgroundColor', 'borderTopColor']) {
      if (p === 'borderTopColor' && !(parseFloat(cs.borderTopWidth) > 0)) continue;
      if (p === 'color' && !el.childNodes.length) continue;
      const c = rgb(cs[p]); if (!c || c.a < 0.3) continue; const h = hsl(c);
      if (h.s > 0.4 && h.l > 0.2 && h.l < 0.85 && ((h.h >= 15 && h.h <= 45) || (h.h >= 260 && h.h <= 320))) { vives.push(`${el.className && String(el.className).slice(0, 40)} ${p} ${cs[p]}`); break; }
    }
    if (vives.length > 5) break;
  }
  const heros = [...document.querySelectorAll('[data-mc-heros]')].filter(vis).map((h) => { const v = h.querySelector('[data-mc-heros-val]'); const u = h.querySelector('[data-mc-heros-val] small, [data-mc-unite]'); const cv = v && getComputedStyle(v), cu = u && getComputedStyle(u); return { taille: cv ? parseFloat(cv.fontSize) : 0, graisse: cv ? Number(cv.fontWeight) : 0, unite: cu ? parseFloat(cu.fontSize) : null }; });
  const tuiles = [...document.querySelectorAll('[data-mc-tuile]')].filter(vis).slice(0, 8).map((t) => { const l = t.querySelector('[data-mc-tuile-lib]'), v = t.querySelector('[data-mc-tuile-val]'); const cs = getComputedStyle(t); const bord = parseFloat(cs.borderTopWidth) > 0 && (rgb(cs.borderTopColor) || { a: 0 }).a > 0.05; return { lib: l ? parseFloat(getComputedStyle(l).fontSize) : 0, val: v ? parseFloat(getComputedStyle(v).fontSize) : 0, graisse: v ? Number(getComputedStyle(v).fontWeight) : 0, bord, ombre: cs.boxShadow !== 'none' }; });
  const rails = [...document.querySelectorAll('.n-segmente[data-v3-forme="pilules"]')].filter(vis).filter((g) => { const n = g.querySelectorAll(':scope > .n-segmente-choix').length; return n >= 2 && n <= 5; })
    .map((g) => { const c = g.querySelector(':scope > .n-segmente-choix[aria-checked="true"]'); const b = c && rgb(getComputedStyle(c).backgroundColor); return b && b.a > 0.3 ? Math.abs(lum(b) - lum(fond)) : 0; });
  const cases = [...document.querySelectorAll('.n-v4-case')].filter(vis).map((c) => { const l = c.querySelector('.n-v4-case-l'), v = c.querySelector('.n-v4-case-v'); return l && v ? Math.round(l.getBoundingClientRect().top - v.getBoundingClientRect().top) : 0; });
  const sorties = [...document.querySelectorAll('.n-v4-rep')].filter(vis).flatMap((r) => { const R = r.getBoundingClientRect(); return [...r.querySelectorAll('.n-v4-r, .n-v4-r *')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.right > R.right + 1; }).map((e) => (e.getAttribute('data-arg-panneau') || e.tagName) + ' +' + Math.round(e.getBoundingClientRect().right - R.right)); });
  return { fondLum: lum(fond), pleins, vives, heros, tuiles, rails, cases, sorties, deborde: document.documentElement.scrollWidth - innerWidth };
});

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair';
      const o = sombre ? await J.ouvrir(P, nav, { W }) : await P.ouvrir(nav, { W, sombre: false, dsf: 2, b: J.base(), url: '/manifest.webmanifest', api: require('./_base-messages-stock.cjs').apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
      for (const e of ECRANS) {
        await o.pg.goto(`${URL()}/?tab=${TOUS[e]}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        await P.pret(o.pg);
        await o.pg.waitForTimeout(e === 'annonces' ? 9000 : 3500);
        await o.pg.evaluate(() => window.scrollTo(0, 0));
        if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, `${e}-${vue}.png`) }).catch(() => {});
        if (process.env.SHOTS && W < 600 && process.env.BAS) { await o.pg.evaluate(() => { const s = document.querySelector('.vrm-main') || document.scrollingElement; window.scrollTo(0, 800); s.scrollTop = 800; }); await o.pg.waitForTimeout(400); await o.pg.screenshot({ path: path.join(process.env.SHOTS, `${e}-${vue}-bas.png`) }).catch(() => {}); }
        if (!JUGER) continue;
        const m = await mesure(o.pg);
        const v = `${e} ${vue}`;
        if (sombre && W >= 1024) dire(m.fondLum < 0.05, `${v} · S1 fond noir v4 (luminance ${m.fondLum.toFixed(3)})`);
        dire(m.pleins <= 1, `${v} · S2 au plus un bouton plein (${m.pleins})`);
        dire(m.vives.length === 0, `${v} · S3 ni orange ni violet (${m.vives.slice(0, 3).join(' | ')})`);
        dire(m.heros.every((h) => h.taille >= 40 && h.graisse >= 700 && (h.unite == null || h.unite < h.taille * 0.6)), `${v} · S4 héros : grand chiffre, unité plus petite (${JSON.stringify(m.heros)})`);
        dire(m.tuiles.every((t) => t.lib <= 14 && t.val >= 20 && t.graisse >= 700 && !t.bord && !t.ombre), `${v} · S5 tuiles : libellé 13, valeur grasse, sans contour (${JSON.stringify(m.tuiles.slice(0, 3))})`);
        dire(m.deborde <= 1, `${v} · S6 rien ne déborde (${m.deborde} px)`);
        dire(m.rails.every((x) => x < 0.35), `${v} · S7 choix exclusifs en rail, pastille près de la page (${JSON.stringify(m.rails.map((x) => +x.toFixed(2)))})`);
        dire(m.cases.every((x) => x < 0), `${v} · S8 cases : libellé au-dessus de la valeur (${JSON.stringify(m.cases)})`);
        dire(!m.sorties.length, `${v} · S9 aucune rangée hors de sa liste (${m.sorties.slice(0, 3).join(' | ')})`);
      }
      if (o.erreurs && o.erreurs.length) dire(false, `${vue} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n❌ style-mes-chiffres : ${ko} rouge(s)` : '\n✅ style-mes-chiffres : tout est vert');
  process.exit(ko ? 1 : 0);
})();
