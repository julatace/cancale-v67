// Planches de revue (directions, 30 nov.) : pour chaque écran et chaque largeur, l'actuel et les trois directions côte à
// côte. Lit les captures du banc directions-choix (`SHOTS`), écrit `planche-<ecran>-<largeur>.png` dans `SORTIE`.
// Rien dans le dépôt (les captures restent hors du dépôt public).
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const SHOTS = process.env.SHOTS, SORTIE = process.env.SORTIE || SHOTS;
const COLS = [['actuel', 'Actuel'], ['A', 'A · Velours'], ['B', 'B · Vitrine'], ['C', 'C · Coffre']];
const ECRANS = [['aujourdhui', 'Aujourd’hui'], ['ventes', 'Ventes'], ['fiche', 'Fiche de la paire']];
const img = (f) => { const p = path.join(SHOTS, f); return fs.existsSync(p) ? 'data:image/png;base64,' + fs.readFileSync(p).toString('base64') : ''; };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const pg = await nav.newPage({ viewport: { width: 1400, height: 900 } });
  for (const W of (process.env.LARGEURS || '390,1512').split(',').map(Number)) for (const [e, nom] of ECRANS) {
    const larg = W < 600 ? 320 : 700, haut = W < 600 ? Math.round(320 * 844 / 390) : Math.round(700 * 950 / 1512);
    const cases = COLS.map(([d, l]) => { const s = img(`${d}-${e}-${W}.png`); return `<figure><div class="cad">${s ? `<img src="${s}">` : '<div class="manque">pas de capture</div>'}</div><figcaption>${l}</figcaption></figure>`; }).join('');
    const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:28px;background:#E9EAEC;font:14px/1.4 -apple-system,system-ui,sans-serif;color:#1D1D1F}
h1{font-size:22px;margin:0 0 16px}.g{display:grid;grid-template-columns:repeat(${W < 600 ? 4 : 2},${larg}px);gap:20px}figure{margin:0}
.cad{width:${larg}px;height:${haut}px;border-radius:${W < 600 ? 28 : 12}px;overflow:hidden;background:#111;box-shadow:0 10px 30px -12px rgb(0 0 0/.45)}
.cad img{width:${larg}px;display:block}figcaption{margin-top:8px;font-weight:700;font-size:15px}.manque{padding:40px;color:#888}</style>
<h1>${nom} · ${W < 600 ? 'iPhone 390' : 'ordinateur 1512'} · sombre</h1><div class="g">${cases}</div>`;
    const f = path.join(SORTIE, `planche-${e}-${W}.html`); fs.writeFileSync(f, html);
    await pg.goto('file://' + f); await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(SORTIE, `planche-${e}-${W}.png`), fullPage: true }); fs.unlinkSync(f);
  }
  await nav.close();
  console.log('planches écrites dans ' + SORTIE);
})();
