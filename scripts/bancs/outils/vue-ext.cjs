// REFONTE DE L'ORDINATEUR (26 déc.) — captures de toutes les pages du grand panneau de l'extension, données INVENTÉES (celles des bancs
// grand-panneau et ext-onglet-achats). node scripts/bancs/outils/vue-ext.cjs <dossier> [accueil,favoris,…]   W=1440 · CLAIR=1 · ARBRE=1
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright');
const B = path.join(__dirname, '..'), EXT = process.env.BANC_EXT || path.join(B, '..', '..', 'vinted-sync-extension');
const { fondAchats, ...DA } = require('../_onglet-achats-donnees.cjs');
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8');
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(require('module').createRequire(path.join(B, 'x.cjs')), lire('vrm-badge.js'), ['vrm-ui.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js'].map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));
(async () => {
  const [, , dos, quoi] = process.argv; fs.mkdirSync(dos, { recursive: true });
  let rep = null; try { const f = await fondAchats({ plan: 'pro' }); rep = f.rep || (f.carteAchats ? await f.carteAchats() : f); } catch (e) { console.log('achats', e.message); }
  const W = Number(process.env.W) || 1440, mobile = W < 600;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const t = await ouvrir(nav, { scheme: process.env.CLAIR ? 'light' : 'dark', largeur: W, hauteur: 900, mobile, L: LISTES });
  const err = []; t.pg.on('pageerror', (e) => err.push(e.message));
  if (rep) await t.pg.evaluate((rep) => { const a = window.chrome.runtime.sendMessage; window.chrome.runtime.sendMessage = (m, cb) => (m && m.action === 'carteAchats' ? setTimeout(() => cb && cb(JSON.parse(JSON.stringify(rep))), 0) : a(m, cb)); }, JSON.parse(JSON.stringify(rep)));
  await t.pg.evaluate(() => { const a = window.chrome.runtime.sendMessage; const pose = (o, n) => { if (o && typeof o === 'object') for (const c of Object.keys(o)) if (o[c] === 'Zorglub inconnu') o[c] = 'Commande en préparation'; if (!o || typeof o !== 'object' || n > 6) return; if (o.site === 'vinted' && /^\d+$/.test(String(o.id)) && o.nom && !o.photo) o.photo = 'https://images1.vinted.net/profil/' + o.id + '/thumb150.jpeg'; if (o.itemId && o.pseudo && !o.photo) o.photo = 'https://images1.vinted.net/t/f' + o.itemId + '/f800/x.jpeg'; for (const x of Object.values(o)) pose(x, n + 1); };
    window.chrome.runtime.sendMessage = (m, cb) => a(m, cb ? (r) => { try { pose(r, 0); } catch (_) {} cb(r); } : undefined); });
  // Des photos INVENTÉES (un dessin par adresse), jamais une vraie.
  await t.pg.route(/vinted\.net\//, (r) => { const pf = /profil\/(\d+)/.exec(r.request().url()); if (pf) { const k = Number(pf[1]) % 4; return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="150" height="150"><rect width="100" height="100" fill="${['#8fa7a0', '#b7a88c', '#8c9db7', '#a58fa0'][k]}"/><circle cx="50" cy="40" r="18" fill="#f0ddcc"/><path d="M14 100c2-26 18-36 36-36s34 10 36 36z" fill="${['#2b3a37', '#3b3324', '#243046', '#3a2b36'][k]}"/><path d="M31 40c-2-18 9-26 20-26s21 9 18 26c-5-9-12-12-19-12s-14 3-19 12z" fill="#2a211c"/></svg>` }); } let h = 0; for (const c of r.request().url()) h = (h * 31 + c.charCodeAt(0)) >>> 0; const f = ['#c9c4ba', '#b9bfc4', '#d3cec6', '#a9aeb0'][h % 4], s = ['#e4e1da', '#2c3f63', '#2f6b4f', '#26262a', '#7d8287', '#8b5530'][(h >> 3) % 6];
    return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400"><rect width="100" height="100" fill="${f}"/><path d="M14 66c0-12 2-22 8-26 6 5 14 5 19-1l20 17c8 5 21 5 25 13v5H14z" fill="${s}"/><path d="M12 74h75c1 6-2 8-6 8H17c-4 0-6-3-5-8z" fill="#f3f1ec"/><path d="M40 47l10-5M46 52l10-5M52 57l10-5" stroke="#f3f1ec" stroke-width="2.4"/></svg>` }); });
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
  // TOUT=1 : chaque rangée de Paramètres (et chaque automatisation dedans), une capture par page, entière.
  if (process.env.TOUT) { const q = (f, a) => R(new Function('a', `const r = document.getElementById('vrm-badge').shadowRoot; return (${f})(r, a);`), a);
    const aller = async () => { await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const e = r.querySelector('.nav6[data-onglet-b="accueil"]'); if (e) e.click(); }); await t.pg.waitForTimeout(200); await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const e = [...r.querySelectorAll('[data-onglet-b="parametres"]')].pop(); if (e) e.click(); }); await t.pg.waitForTimeout(400); };
    await aller(); const noms = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.par6-r')].map((b) => b.querySelector('b').innerText));
    for (let i = 0; i < noms.length; i++) { await aller(); await R((i) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.par6-r')[i]; if (b) b.click(); }, i); await t.pg.waitForTimeout(700);
      const H = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('.corps6'); return c ? c.scrollHeight - c.clientHeight : 0; });
      if (H > 40) { await t.pg.setViewportSize({ width: W, height: Math.min(2600, 900 + H) }); await t.pg.waitForTimeout(250); }
      await t.pg.screenshot({ path: path.join(dos, 'reglage-' + String(i).padStart(2, '0') + '.png') }); await t.pg.setViewportSize({ width: W, height: mobile ? 844 : 900 }); }
    fs.writeFileSync(path.join(dos, 'reglages.json'), JSON.stringify(noms)); console.log(noms.join(' | ')); }
  console.log(err.length ? err : 'aucune erreur'); await nav.close();
})().catch((e) => { console.log(e.stack); process.exit(1); });
