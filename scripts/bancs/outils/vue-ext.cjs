// REFONTE DE L'ORDINATEUR (26 déc.) — captures de toutes les pages du grand panneau de l'extension, données INVENTÉES (celles des bancs
// grand-panneau et ext-onglet-achats). node scripts/bancs/outils/vue-ext.cjs <dossier> [accueil,favoris,…]   W=1440 · CLAIR=1 · ARBRE=1
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const B = path.join(__dirname, '..'), EXT = process.env.BANC_EXT || path.join(B, '..', '..', 'vinted-sync-extension');
const { fondAchats, ...DA } = require('../_onglet-achats-donnees.cjs');
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8');
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(B, 'x.cjs')), lire('vrm-badge.js'), lire('vrm-ui.js'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
(async () => {
  const [, , dos, quoi] = process.argv; fs.mkdirSync(dos, { recursive: true });
  let rep = null; try { const f = await fondAchats({ plan: 'pro' }); rep = f.rep || (f.carteAchats ? await f.carteAchats() : f); } catch (e) { console.log('achats', e.message); }
  const W = Number(process.env.W) || 1440, mobile = W < 600;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const t = await ouvrir(nav, { scheme: process.env.CLAIR ? 'light' : 'dark', largeur: W, hauteur: 900, mobile, L: LISTES });
  const err = []; t.pg.on('pageerror', (e) => err.push(e.message));
  if (rep) await t.pg.evaluate((rep) => { const a = window.chrome.runtime.sendMessage; window.chrome.runtime.sendMessage = (m, cb) => (m && m.action === 'carteAchats' ? setTimeout(() => cb && cb(JSON.parse(JSON.stringify(rep))), 0) : a(m, cb)); }, JSON.parse(JSON.stringify(rep)));
  const R = (f, a) => t.pg.evaluate(f, a);
  const b = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
  await t.pg.mouse.move(...b); await t.pg.mouse.click(...b); await t.pg.waitForTimeout(900);
  for (const p of (quoi || 'accueil,favoris,annonces,ventes,achats,messages,parametres').split(',')) {
    const [page, js] = p.split('~');
    if (mobile && page !== "accueil") { await R(() => { const e = document.getElementById("vrm-badge").shadowRoot.querySelector("[data-vx-plus]"); if (e) e.click(); }); await t.pg.waitForTimeout(300); }
    await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(`[data-onglet-b="${s}"]`); if (e) e.click(); }, page); await t.pg.waitForTimeout(700);
    if (js) { await R((s) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (e) e.click(); else console.log('absent', s); }, js); await t.pg.waitForTimeout(600); }
    const nom = page + (js ? '-' + js.replace(/\W+/g, '').slice(0, 20) : ''); await t.pg.screenshot({ path: path.join(dos, nom + '.png') });
    if (process.env.ARBRE) fs.writeFileSync(path.join(dos, nom + '.txt'), await R(() => { const o = []; const f = (e, n) => { const r = e.getBoundingClientRect(); if ((r.width < 2 || r.height < 2) && !e.children.length) return; o.push(' '.repeat(n) + e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').trim().replace(/\s+/g, '.') + ' ' + [r.left, r.top, r.width, r.height].map(Math.round) + (e.children.length ? '' : ' « ' + (e.textContent || '').trim().slice(0, 40) + ' »')); let k = {}; for (const x of e.children) { if (/svg|STYLE/i.test(x.tagName)) continue; const s = x.tagName + x.className; k[s] = (k[s] || 0) + 1; if (k[s] < 4) f(x, n + 1); } }; f(document.getElementById('vrm-badge').shadowRoot.querySelector('.main6'), 0); return o.join('\n'); }));
  }
  console.log(err.length ? err : 'aucune erreur'); await nav.close();
})().catch((e) => { console.log(e.stack); process.exit(1); });
