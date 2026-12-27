// « Tâches » (26 déc.) — captures du bloc de l'extension sur une fausse page Vinted (données INVENTÉES), et mesure de ce qui déborde.
//   node scripts/bancs/outils/vue-taches.cjs <dossier>     W=1440 · CLAIR=1 · LANGUE=de · PANNEAU=1 (le grand panneau ouvert dessous)
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const B = path.join(__dirname, '..'), EXT = path.join(B, '..', '..', 'vinted-sync-extension'), lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const { TACHES, FINIES } = require('./_taches-exemple.cjs');
const GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8'), L0 = process.env.LANGUE;
const { ouvrir, montrer } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const LISTES_VIDE')) + '\nreturn { ouvrir, montrer };')(require('module').createRequire(path.join(B, 'x.cjs')), lire('vrm-badge.js'), (L0 ? `Object.defineProperty(navigator, 'language', { get: () => '${L0}' }); Object.defineProperty(navigator, 'languages', { get: () => ['${L0}'] });\n` : '') + lire('vrm-ui.js'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
(async () => {
  const dos = process.argv[2]; fs.mkdirSync(dos, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const t = await ouvrir(nav, { scheme: process.env.CLAIR ? 'light' : 'dark', largeur: Number(process.env.W) || 1440, hauteur: 900, apparence: process.env.CLAIR ? 'clair' : 'sombre' }), pg = t.pg; let ko = t.erreurs.length;
  if (process.env.PANNEAU) await montrer(pg, false);
  await pg.evaluate(({ v, src }) => { window.__v = v; window.__t = []; const a = chrome.runtime.sendMessage; chrome.runtime.sendMessage = (m, cb) => { if (m.from !== 'vrm-taches') return a(m, cb); window.__t.push(m); setTimeout(() => cb({ ok: true, taches: JSON.parse(JSON.stringify(window.__v)) }), 0); }; (0, eval)(src); }, { v: TACHES, src: lire('vrm-taches.js') });
  await pg.waitForTimeout(500);
  const q = (s) => pg.evaluate((s) => document.getElementById('vrm-taches').shadowRoot.querySelector(s).click(), s);
  const prendre = async (nom) => {
    await pg.waitForTimeout(350); await pg.screenshot({ path: path.join(dos, nom + '.png') });
    const m = await pg.evaluate(() => { const r = document.getElementById('vrm-taches').shadowRoot, b = r.querySelector('.bloc'); if (!b) return null; const B = b.getBoundingClientRect(), out = [];
      for (const e of b.querySelectorAll('button, b, small, p, span, img, svg, em')) { const x = e.getBoundingClientRect(); if (x.width && (x.right > B.right + 1 || x.left < B.left - 1)) out.push(e.className + ':' + e.textContent.slice(0, 40)); if (/^(BUTTON|SPAN|P)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !e.matches('.mini')) out.push('coupé ' + e.textContent.slice(0, 40)); }
      const g = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(), col = [...new Set([...b.querySelectorAll('.txt')].map((e) => Math.round(e.getBoundingClientRect().left)))];
      return { out, bas: Math.round(innerHeight - B.bottom), surLogo: g.width > 0 && !(B.bottom <= g.top || B.right <= g.left || B.top >= g.bottom), colonnes: col.length }; });
    const bon = m && !m.out.length && !m.surLogo && m.colonnes <= 1; if (!bon) ko++; console.log((bon ? '✅ ' : '❌ ') + nom, JSON.stringify(m)); };
  if (process.env.PANNEAU) { await prendre('panneau-replie'); await pg.evaluate(() => document.getElementById('vrm-badge').shadowRoot.querySelector('.nav6[data-onglet-b="messages"]').click()); await pg.waitForTimeout(400); await pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-conv]'); (r.querySelector('button') || r).click(); }); await pg.waitForTimeout(2600); await prendre('panneau-messages'); await q('[data-plier]'); }
  await prendre('ext-ouvert'); await q('[data-menu="filtre"]'); await prendre('ext-filtre'); await q('[data-filtre="echec"]'); await prendre('ext-echecs'); await q('[data-menu="plus"]'); await prendre('ext-menu');
  await q('[data-geste="annuler"]'); await pg.waitForTimeout(200);
  const e = await pg.evaluate(() => window.__t.find((m) => m.action === 'geste')); const juste = e && e.quoi === 'annuler' && e.ids.join() === '4,5,6'; if (!juste) ko++; console.log((juste ? '✅ ' : '❌ ') + '« Annuler » n’envoie que les 3 qui attendent', JSON.stringify(e));
  await pg.evaluate((v) => { window.__v = v; }, FINIES); await q('[data-geste="annuler"]'); await prendre('ext-finies');
  await pg.evaluate((v) => { window.__v = v; }, TACHES); await q('[data-geste="effacer"]'); await pg.waitForTimeout(200); await q('[data-plier]'); await prendre('ext-replie');
  if (t.erreurs.length) console.log(t.erreurs); await nav.close(); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log(e.stack); process.exit(1); });
