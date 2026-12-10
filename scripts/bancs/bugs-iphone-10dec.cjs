require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  LA CHASSE AUX BUGS DU TÉLÉPHONE (10 déc.) — un contrôle par bug corrigé, à 390 px tactile, sombre puis clair.
//  Récit : docs/passation/2026-12-10-bugs-iphone.md. Base de démonstration INVENTÉE (`_base-demo-v4.cjs`), garde réseau.
//    B1 Messages : un pseudo SEUL (sans « · paire ») n'est pas coupé (il était borné à 60 % de la ligne) ;
//    B2 Ventes · En cours : aucune rangée sous « En route · N » ne redit « En route · » (la date était coupée) ;
//    B3 Achats · En cours : le squelette est peint à la gouttière de 22, là où la liste arrive (il était à 44) ;
//    B4 Argent : « À régler · N » n'est plus posé au-dessus de l'écran (il le poussait de 72 px) ; il est dans le « ⋯ » ;
//    B5 Feuilles : le bouton plein est le blanc de la v4 la nuit, l'encre le jour (pas l'ardoise #C9D6E3) ;
//    B6 Fiche d'un achat : aucun bloc « Actions » vide à l'écran.
//  `BANC_DIST=…` pour juger un autre build (avant/après) ; `THEMES=sombre` ; `SHOTS=…` les captures.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',').filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const att = (pg, ms) => pg.waitForTimeout(ms);
const cap = async (o, theme, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, `390-${theme}-${nom}.png`) }).catch(() => {}); };

async function ouvrir(nav, sombre) {
  const o = await P.ouvrir(nav, { W: 390, sombre, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2, contexte: { userAgent: IPHONE.userAgent, deviceScaleFactor: 2 },
    ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
  return o;
}
async function aller(o, tab) { await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg); }

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      const o = await ouvrir(nav, sombre);
      const v = `390 ${theme}`;
      // Ventes d'abord : il publie ce que lisent Aujourd'hui et Argent (comme chez un vendeur).
      await aller(o, 'ventes');
      await o.pg.waitForSelector('[data-vn-route]', { timeout: 20000 }).catch(() => {});
      // B2
      const route = await o.pg.evaluate(() => [...document.querySelectorAll('[data-vn-route] .n-v3-sous-texte')].map((e) => e.textContent));
      dire(route.length > 0 && !route.some((t) => /^En route · /.test(t)), `${v} · B2 Ventes · rangées en route sans « En route · » répété (${route.length} rangées${route.length ? ', ex. « ' + route[0] + ' »' : ''})`);
      await o.pg.locator('[data-vn-route]').first().scrollIntoViewIfNeeded().catch(() => {}); await cap(o, theme, 'ventes-route');
      // B1
      await aller(o, 'messages');
      await o.pg.waitForSelector('.vg-ms-liste .vg-fil b.vrm-sensible', { timeout: 20000 }).catch(() => {});
      const noms = await o.pg.evaluate(() => [...document.querySelectorAll('.vg-ms-liste .vg-fil-1 > b')].filter((b) => !(b.nextElementSibling && b.nextElementSibling.matches('.vg-fil-v4-ti')))
        .map((b) => ({ t: b.textContent, coupe: b.scrollWidth > b.clientWidth + 1 })));
      dire(noms.length > 0 && !noms.some((n) => n.coupe), `${v} · B1 Messages · pseudo seul entier (${noms.length} fils, ${noms.filter((n) => n.coupe).length} coupés)`);
      await cap(o, theme, 'messages');
      // B4 — Aujourd'hui publie « À régler », puis Argent
      await aller(o, 'journee'); await att(o.pg, 1500);
      await aller(o, 'compta');
      await o.pg.waitForSelector('[data-arg-v4-barre]', { timeout: 20000 }).catch(() => {});
      await att(o.pg, 2500);
      const arg = await o.pg.evaluate(() => { const r = document.querySelector('[data-v2-regler]'); const b = document.querySelector('[data-arg-v4-barre]');
        return { regler: !!(r && !r.closest('.n-feuille')), barreY: b ? Math.round(b.getBoundingClientRect().y) : null }; });
      dire(!arg.regler, `${v} · B4 Argent · « À régler » pas au-dessus de l'écran (barre Mois · Année à y=${arg.barreY})`);
      await cap(o, theme, 'argent');
      await o.pg.locator('[data-v4-rond="menu"]').first().click({ timeout: 5000 }).catch(() => {});
      await att(o.pg, 1200);
      await o.pg.waitForSelector('.n-feuille [data-v2-regler]', { timeout: 8000 }).catch(() => {});
      await cap(o, theme, 'argent-feuille');
      const dansFeuille = await o.pg.evaluate(() => !!document.querySelector('[data-arg-v4-feuille] [data-v2-regler], .n-feuille [data-v2-regler]'));
      dire(dansFeuille, `${v} · B4 Argent · « À régler » dans la feuille « ⋯ »`);
      // B3 — les lectures de la base TENUES : le squelette d'Achats, puis la liste
      // Chaque réponse de la base tenue 6 s (`BANC_LENT`, relu à chaque requête par design-passe) : on regarde l'attente.
      process.env.BANC_LENT = '6000';
      await o.pg.goto(`${URL()}/?tab=achats`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForSelector('[data-av-attente] .n-groupe-carte', { timeout: 20000 }).catch(() => {});
      const sq = await o.pg.evaluate(() => { const e = document.querySelector('[data-av-attente] .n-groupe-carte'); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
      await cap(o, theme, 'achats-attente');
      delete process.env.BANC_LENT;
      dire(!!sq && sq[0] === 22 && sq[1] === 368, `${v} · B3 Achats · squelette à la gouttière de 22 (${sq ? sq.join('..') : 'pas vu'})`);
      // B6 — la fiche d'un achat finalisé
      await aller(o, 'achats');
      await o.pg.getByText('Finalisés', { exact: true }).first().click({ timeout: 8000 }).catch(() => {});
      await att(o.pg, 1200);
      await o.pg.locator('[data-av-rangee], .av3 .n-v3-liste button, .av3 .n-liste-groupee button').first().click({ timeout: 8000 }).catch(() => {});
      await o.pg.waitForSelector('.n-poussee.n-fiche', { timeout: 15000 }).catch(() => {});
      await att(o.pg, 2500);
      const fiche = await o.pg.evaluate(() => { const f = document.querySelector('.n-poussee.n-fiche'); if (!f) return null; const h = f.querySelector('.n-herite[data-fiche-actions]');
        if (!h) return { vide: false, vu: false }; const r = h.getBoundingClientRect(); const ligne = h.querySelector('[data-fiche-actions-ligne]'); return { vide: !!ligne && !ligne.childElementCount, vu: r.height > 0 }; });
      dire(!!fiche && !(fiche.vide && fiche.vu), `${v} · B6 Fiche d'un achat · aucun bloc « Actions » vide à l'écran (${fiche ? JSON.stringify(fiche) : 'fiche pas ouverte'})`);
      await cap(o, theme, 'fiche-achat');
      // B5 — une feuille : Préparer mes photos (Menu → Photos)
      await aller(o, 'menu');
      await o.pg.getByText('Photos', { exact: true }).first().click({ timeout: 8000 }).catch(() => {});
      await o.pg.waitForSelector('.n-feuille [data-ea-reserver]', { timeout: 15000 }).catch(() => {});
      await att(o.pg, 800);
      const plein = await o.pg.evaluate(() => { const b = document.querySelector('.n-feuille [data-ea-reserver]'); return b ? getComputedStyle(b).backgroundColor : null; });
      const attendu = sombre ? 'rgb(245, 245, 247)' : 'rgb(22, 24, 29)';
      dire(plein === attendu, `${v} · B5 Feuille · bouton plein ${plein || 'pas vu'} (attendu ${attendu})`);
      await cap(o, theme, 'feuille-photos');
      if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
