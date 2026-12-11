// Mesure jetable (chargement-rapide, 10 déc.) : DE QUOI EST FAITE la feuille de style chargée au démarrage (`App-*.css`, et les
// autres feuilles déjà là), fichier source par fichier source, et ce qui en SERT au premier écran de chaque onglet (union).
// Exige un build de mesure `VRM_CARTES=1` (chaque règle y porte `--vrm-src`, vite.config.js). Une règle « sert » si son sélecteur
// (sans :hover/:focus…, sans pseudo-élément) trouve au moins un élément ; une règle sous un @media inactif ne sert pas ; une règle
// sans sélecteur (@font-face, @keyframes…) est comptée « sert ». Estimation, rien n'est jugé.
//   VRM_CARTES=1 vite build --outDir <d> && BANC_DIST=<d> node scripts/bancs/_css-par-fichier.cjs   (ONGLETS · TOP · JSON)
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const ONGLETS = String(process.env.ONGLETS || 'journee,ventes,achats,annonces,compta').split(',');
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server'] });
  const parFichier = {};   // f -> { feuille, total, util:{onglet:n} }
  for (const onglet of ONGLETS) {
    const o = await P.ouvrir(nav, { W: 390, sombre: true, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1, ls: { vrm_design_v2: '1' } });
    await o.pg.goto(`http://localhost:${P.PORT}/?tab=${onglet}`, { waitUntil: 'domcontentloaded' });
    await o.pg.waitForTimeout(9000);
    const r = await o.pg.evaluate(() => {
      const out = {};
      const nettoie = (sel) => sel.replace(/:(hover|focus-visible|focus-within|focus|active|visited|checked|disabled|placeholder-shown|-webkit-[a-z-]+|-moz-[a-z-]+)(\([^)]*\))?/g, '').replace(/::?(before|after|placeholder|selection|marker|backdrop|-webkit-[a-z-]+)(\([^)]*\))?/g, '');
      for (const sh of document.styleSheets) {
        const href = sh.href || ''; if (!/\/assets\//.test(href)) continue;
        const feuille = href.replace(/^.*\/assets\//, '').replace(/-[\w-]{8}\.css$/, '.css');
        let regles; try { regles = sh.cssRules; } catch (_) { continue; }
        const voir = (rs, actif) => { for (const x of rs) {
          if (x instanceof CSSStyleRule) {
            const f = (x.style.getPropertyValue('--vrm-src') || '').trim().replace(/^"|"$/g, '') || '(sans source)';
            const n = x.cssText.length; const e = out[f + '|' + feuille] || (out[f + '|' + feuille] = [0, 0]); e[0] += n;
            if (actif) { let ok = false; try { ok = !!document.querySelector(nettoie(x.selectorText) || '*'); } catch (_) { ok = true; } if (ok) e[1] += n; }
            if (x.cssRules && x.cssRules.length) voir(x.cssRules, actif);
          } else if (x.cssRules) voir(x.cssRules, actif && (!x.media || matchMedia(x.media.mediaText).matches));
          else { const e = out['(@règles)|' + feuille] || (out['(@règles)|' + feuille] = [0, 0]); e[0] += x.cssText.length; e[1] += x.cssText.length; }
        } };
        voir(regles, true);
      }
      return out;
    });
    for (const [k, [t, u]] of Object.entries(r)) { const [f, feuille] = k.split('|'); const e = parFichier[k] || (parFichier[k] = { f, feuille, total: t, util: {} }); e.total = t; e.util[onglet] = u; }
    await o.ctx.close();
  }
  const lignes = Object.values(parFichier).map((e) => { const u = Math.max(0, ...Object.values(e.util)); return { ...e, utilMax: u, inutil: e.total - u }; });
  const tot = (feuille) => lignes.filter((l) => l.feuille === feuille);
  for (const feuille of [...new Set(lignes.map((l) => l.feuille))]) {
    const l = tot(feuille); const T = l.reduce((a, x) => a + x.total, 0), U = l.reduce((a, x) => a + x.utilMax, 0);
    if (T > 20000) console.log(`${feuille} : ${Math.round(T / 1024)} Ko de règles (texte CSSOM), ${Math.round(U / 1024)} Ko servent sur au moins un onglet`);
  }
  lignes.sort((a, b) => b.inutil - a.inutil);
  for (const l of lignes.slice(0, Number(process.env.TOP || 40))) console.log(`${String(Math.round(l.inutil / 1024)).padStart(5)} Ko inutiles / ${String(Math.round(l.total / 1024)).padStart(5)} Ko  ${l.f}  (${l.feuille})`);
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(lignes, null, 1));
  await nav.close(); P.srv.close(); process.exit(0);
})();
