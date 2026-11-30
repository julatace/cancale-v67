require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
// Sonde (outil, pas un banc) : l'arbre des classes d'un écran rendu, pour écrire les surcouches de direction.
'use strict';
const P = require('./design-passe.cjs');
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const b = P.base(); const W = Number(process.env.W || 390); const e = process.env.ECRAN || 'journee';
  const o = await P.ouvrir(nav, { W, sombre: true, b, url: '/?tab=' + (e === 'fiche' ? 'annonces' : e) });
  await o.pg.waitForSelector('.vrm-main', { timeout: 45000 }).catch(() => {}); if (e === 'journee') await o.pg.waitForFunction(() => (document.querySelector('.vrm-main') || {}).innerText?.length > 200, null, { timeout: 60000 }).catch(() => {}); else await o.pg.waitForFunction(() => document.querySelectorAll('.vrm-main .n-plaque').length >= 3, null, { timeout: 60000 }).catch(() => {}); await o.pg.waitForTimeout(3000);
  if (e === 'fiche') { const c = await o.pg.evaluate(() => { for (const e of document.querySelectorAll('[data-fiche-ligne][data-fl-num], [data-eg-article]:not([data-eg-numero=""])')) { const r = e.getBoundingClientRect(); if (r.width < 40 || r.top < 110 || r.bottom > innerHeight - 110) continue; return { x: r.left + Math.min(r.width / 2, 190), y: r.top + r.height / 2 }; } return null; }); if (c) { await o.pg.mouse.click(c.x, c.y); await o.pg.waitForTimeout(2000); } }
  const t = await o.pg.evaluate(([sel, prof]) => { const out = []; const rec = (el, d) => { if (d > prof) return; const r = el.getBoundingClientRect(); if (r.height < 2 && getComputedStyle(el).display !== 'contents' && !el.children.length) return; const cl = String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').trim(); const da = [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name + (a.value && a.value.length < 20 ? '=' + a.value : '')).join(' '); const tx = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent.trim()).join(' ').slice(0, 30);
    if (el.tagName !== 'path') out.push('  '.repeat(d) + el.tagName.toLowerCase() + (cl ? '.' + cl.split(/\s+/).join('.') : '') + (da ? ' [' + da + ']' : '') + ` ${Math.round(r.top)}/${Math.round(r.height)}` + (tx ? ' «' + tx + '»' : '')); for (const c of el.children) rec(c, d + 1); };
    const root = document.querySelector(sel); if (root) rec(root, 0); return out.join('\n'); }, [process.env.SEL || (e === 'fiche' ? '[data-fiche-paire]' : '.vrm-main'), Number(process.env.PROF || 14)]);
  console.log(t);
  await o.ctx.close(); await nav.close(); P.srv.close();
})();
