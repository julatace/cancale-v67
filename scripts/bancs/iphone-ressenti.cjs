// ════════════════════════════════════════════════════════════════════════════
// BANC : LA SENSATION SUR IPHONE (1er janv. 2027, v20-iphone)
//        npm run build && NAVIGATEUR=webkit node scripts/bancs/iphone-ressenti.cjs
// ════════════════════════════════════════════════════════════════════════════
// 390 × 844 tactile, réglage « comme Julien », données INVENTÉES. Sur chaque écran :
//  M1 toute animation qui déplace ou fond quelque chose (entrée, feuille ouverte, feuille fermée) dure 300 ms au plus (une attente qui
//     tourne en boucle n'est pas jugée) ;   M2 « Réduire les animations » : plus aucun déplacement animé ;
//  A1 le doigt posé sur un bouton se VOIT tout de suite (≤ 100 ms : fond, échelle, opacité, ombre ou couleur changent) ;
//  S2 l'écran vrai une fois montré ne bouge plus (les données qui suivent se rangent sans le pousser) ;
//  S1 deuxième visite, lectures TENUES 1,8 s : rien de ce qui était lisible (copie de l'écran comprise) ne saute de plus de 24 px à leur arrivée.
// Jugé sur des styles calculés et des positions, jamais sur un libellé. ECRANS=… · PARTIES=mouvement,reduit,appui,saut · BANC_DIST=…
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const E = process.env, ECRANS = (E.ECRANS || 'journee,ventes,annonces,achats,messages,favoris,garage,argent,dashboard,settings,menu,plat_ebay,semaine,emails,invoices').split(','), PARTIES = (E.PARTIES || 'mouvement,reduit,appui,saut').split(',');
let ok = 0, ko = 0; const dit = (bon, quoi, det) => { if (bon) { ok++; return; } ko++; console.log(`❌ ${quoi}${det ? ' — ' + JSON.stringify(det).slice(0, 700) : ''}`); };
const LU = String(() => { const z = document.querySelector('[data-copie-ecran]') || document.querySelector('.vrm-main') || document.body, w = document.createTreeWalker(z, NodeFilter.SHOW_TEXT), m = {}; while (w.nextNode()) { const e = w.currentNode.parentElement, tx = w.currentNode.textContent.trim(); if (tx.length < 4 || !e || !e.getClientRects().length || e.closest('.n-os') || getComputedStyle(e).visibility === 'hidden') continue;   // caché sous le squelette : personne ne le voit sauter
 const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 6 || r.top < 60 || r.top > 760) continue; m[tx] = tx in m ? null : Math.round(r.top); } return m; });
const ESPION = () => {
  window.__anim = new Map(); const nom = (e) => (e ? `${e.tagName.toLowerCase()}.${String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(/\s+/).slice(0, 2).join('.')}` : '?');
  const lire = () => { try { for (const a of document.getAnimations()) { const ef = a.effect; if (!ef || !ef.target) continue; const t = ef.getComputedTiming(); if (t.iterations === Infinity || !(t.duration > 0)) continue; if (ef.target.closest('.n-os, .vrm-squelette, .vrm-sq-barre')) continue;   // une attente n'est pas un mouvement const k = ef.getKeyframes ? ef.getKeyframes() : []; const props = [...new Set(k.flatMap((x) => Object.keys(x)))].filter((x) => !/^(offset|computedOffset|easing|composite)$/.test(x));
    const bouge = props.some((x) => /transform|translate|scale|rotate|top|left|height|width|margin/i.test(x)) && !(k.length > 1 && k.every((x) => JSON.stringify([x.transform, x.translate, x.scale, x.height, x.top]) === JSON.stringify([k[0].transform, k[0].translate, k[0].scale, k[0].height, k[0].top]))); const cle = nom(ef.target) + (ef.pseudoElement || '') + '|' + (a.animationName || a.transitionProperty || 'waapi') + '|' + Math.round(t.duration);
    if (!window.__anim.has(cle)) window.__anim.set(cle, { duree: Math.round(t.duration), bouge, props: props.join(',').slice(0, 60), delai: Math.round(t.delay || 0) }); } } catch (_) {} requestAnimationFrame(lire); }; requestAnimationFrame(lire);
};
const anims = (pg) => pg.evaluate(() => { const r = [...window.__anim].map(([k, v]) => ({ k, ...v })); window.__anim.clear(); return r; });
const aller = async (pg, tab) => { await pg.evaluate((u) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: u })), '?tab=' + tab); await pg.waitForTimeout(900); };
const ouvrir = async (nav, extra = {}) => { const o = await J.ouvrir(P, nav, { W: 390, ls: { vrm_banc_vends: '1' } }); await o.pg.addInitScript(ESPION); if (extra.reduit) await o.pg.emulateMedia({ reducedMotion: 'reduce' }); if (!extra.sansAller) { await o.pg.goto(`http://localhost:${P.PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(1200); } return o; };
// Une feuille de l'écran : son aide (« ? ») ou ses actions (« … »).
const feuille = async (pg) => { const p = await pg.evaluate(() => { const b = [...document.querySelectorAll('.vrm-main button')].find((x) => { const r = x.getBoundingClientRect(); return r.width && r.top > 0 && r.top < 120 && /aide|plus|actions|more/i.test((x.getAttribute('aria-label') || '') + Object.keys(x.dataset).join(' ')); }); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); if (!p) return false; await pg.touchscreen.tap(p.x, p.y); return pg.waitForSelector('[role="dialog"]', { timeout: 2500 }).then(() => true, () => false); };
const fermer = async (pg) => { const p = await pg.evaluate(() => { const c = [...document.querySelectorAll('[data-feuille-croix], .n-feuille-croix, .vrm-fs-croix, .v2-feuille-croix')].filter((x) => x.getClientRects().length).pop(); if (!c) return false; c.click(); return true; }); if (!p) await pg.evaluate(() => history.back()); await pg.waitForTimeout(450); };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r)); const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const reduit of [false, true]) { if (!PARTIES.includes(reduit ? 'reduit' : 'mouvement')) continue; const { pg } = await ouvrir(nav, { reduit }); await anims(pg);
    for (const t of ECRANS) { await aller(pg, t); const a = await anims(pg); if (await feuille(pg)) { await pg.waitForTimeout(500); a.push(...await anims(pg)); await fermer(pg); a.push(...await anims(pg)); }
      if (reduit) { const l = a.filter((x) => x.bouge && x.duree > 20); dit(!l.length, `M2 ${t} : « Réduire les animations », et ça bouge encore`, l.slice(0, 6)); } else { const l = a.filter((x) => x.duree > 300); dit(!l.length, `M1 ${t} : plus de 300 ms`, l.slice(0, 6)); } } await pg.context().close(); }
  if (PARTIES.includes('appui')) { const { pg } = await ouvrir(nav);
    for (const t of ECRANS) { await aller(pg, t); await pg.waitForTimeout(700);
      const L = await pg.evaluate(() => { const vus = new Set(), o = []; for (const e of document.querySelectorAll('.vrm-main button, .n-barre-onglets button, .n-barre-onglets a')) { const r = e.getBoundingClientRect(); if (e.disabled || e.getAttribute('aria-disabled') === 'true' || r.width < 20 || r.height < 14 || r.top < 60 || r.bottom > 830 || r.left < 0 || r.right > 390) continue; const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!h || !(e === h || e.contains(h))) continue; const c = String(e.className).split(/\s+/).slice(0, 3).join('.') + '|' + String(e.parentElement.className).split(/\s+/)[0]; if (vus.has(c)) continue; vus.add(c); e.setAttribute('data-banc-a', o.length); o.push({ c, x: r.left + r.width / 2, y: r.top + r.height / 2 }); if (o.length >= 14) break; } return o; });
      const muets = []; for (let i = 0; i < L.length; i++) { const lu = () => pg.evaluate((k) => { const e = document.querySelector(`[data-banc-a="${k}"]`); if (!e) return null; const f = (x, p) => { const s = getComputedStyle(x, p); return [s.backgroundColor, s.backgroundImage, s.opacity, s.transform, s.scale, s.filter, s.boxShadow, s.color, s.borderColor].join('~'); }; let q = ''; for (let p = e, n = 0; p && n < 3; p = p.parentElement, n++) q += f(p); q += f(e, '::before') + f(e, '::after'); for (const x of [...e.querySelectorAll('*')].slice(0, 12)) q += f(x); return q; }, i);
        await pg.mouse.move(1, 1); const a = await lu(); if (a == null) continue; await pg.mouse.move(L[i].x, L[i].y); await pg.waitForTimeout(60); const b = await lu(); await pg.mouse.down(); await pg.waitForTimeout(100); const c = await lu(); await pg.mouse.move(1, 1); await pg.mouse.up(); if (b === c && a === c) muets.push(L[i].c); /* au doigt il n'y a pas de survol : a ≠ c suffit */ }
      dit(!muets.length, `A1 ${t} : l'appui ne se voit pas`, muets); } await pg.context().close(); }
  if (PARTIES.includes('saut')) for (const t of ECRANS) { const { pg } = await ouvrir(nav, { sansAller: true }); const url = `http://localhost:${P.PORT}/?tab=${t}`;
    // Première visite : l'app mesure ses places et garde la copie de l'écran. La deuxième est celle qu'il vit chaque jour.
    await pg.goto(url, { waitUntil: 'domcontentloaded' }); await P.pret(pg).catch(() => {}); await pg.waitForTimeout(5000);
    let lache; const porte = new Promise((k) => { lache = k; }); await pg.route('**/rest/v1/**', async (r) => { await porte; return r.fallback(); });
    // Les textes lisibles de l'écran (écrits une seule fois), et leur place : la copie montrée pendant l'attente compte aussi.
    const lu = () => pg.evaluate(`(${LU})()`);
    await pg.goto('about:blank'); await pg.goto(url, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1800); const a = await lu();
    // Et l'écran vrai, dès qu'il se montre : ce qu'on y lit ne bouge plus (relevé à chaque image, la première place de chaque texte).
    await pg.evaluate(`(() => { const lu = ${LU}; window.__vus = {}; const t0 = performance.now(); const f = () => { try { if (!document.querySelector('[data-copie-ecran]')) { const m = lu(); for (const k in m) if (m[k] != null && !(k in window.__vus)) window.__vus[k] = m[k]; } } catch (_) {} if (performance.now() - t0 < 15000) setTimeout(f, 60); }; f(); })()`);
    lache(); await pg.waitForFunction(() => !document.querySelector('[data-copie-ecran]'), null, { timeout: 15000 }).catch(() => {}); await P.pret(pg).catch(() => {}); await pg.waitForTimeout(2500); const b = await lu();
    const v = await pg.evaluate(() => window.__vus), lv = Object.keys(v).filter((x) => b[x] != null && Math.abs(v[x] - b[x]) > 24).map((x) => ({ t: x.slice(0, 26), de: v[x], a: b[x] }));
    dit(!lv.length, `S2 ${t} : l'écran déjà montré bouge encore`, lv.slice(0, 8));
    const communs = Object.keys(a).filter((x) => a[x] != null && b[x] != null), l = communs.filter((x) => Math.abs(a[x] - b[x]) > 24).map((x) => ({ t: x.slice(0, 26), de: a[x], a: b[x] }));
    dit(!l.length, `S1 ${t} : ce qui était lisible saute`, l.slice(0, 8)); console.log(`   ${t} : ${communs.length} textes comparés sur ${Object.keys(a).length} · écran vrai : ${Object.keys(v).filter((x) => b[x] != null).length} suivis`); await pg.context().close(); }
  await nav.close(); P.srv.close(); console.log(`\n${ko ? '✗' : '✅'} banc iphone-ressenti (${NAVIGATEUR}) : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
