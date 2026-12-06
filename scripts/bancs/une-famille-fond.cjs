require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  UNE SEULE FAMILLE DE FOND (4 déc. 2026) — Julien : « tous les onglets de l'app, absolument tout, soit noir soit gris,
//  mais pas les deux » ; puis, capture à l'appui : le style qu'il aime est celui d'AUJOURD'HUI (sombre gris : page
//  anthracite #22262B, cartes un cran plus claires #2E3339 cerclées d'un filet) — « remets-le dans toute l'app ».
//  Or Ventes, Achats, Argent et Messages étaient en NOIR PUR (#000, cartes #0E0E10 : src/natif/premium-ecrans.css).
//
//  Base INVENTÉE (design-passe : 3 comptes), sombre (l'apparence par défaut), 390 tactile ET 1512. Pour CHAQUE écran monté
//  (`?tab=…`, la liste ci-dessous) on lit les fonds RENDUS opaques des surfaces de page — body, la coque, l'écran (.vrm-main),
//  la latérale, la barre d'onglets, le volet de détail — et de tout bloc visible qui couvre ≥ 6 % de la fenêtre :
//    F1  aucun fond de page/panneau n'est NOIR (luminance d'un noir : chaque canal ≤ 20) — la famille est le gris ;
//    F2  le fond de l'écran (.vrm-main, sinon la coque) est LE MÊME sur tous les écrans (celui d'Aujourd'hui) ;
//    F3  aucune grande surface « presque noire » (#0E0E10, #16181B : canaux ≤ 26) posée sur le gris.
//  Messages à l'ordinateur (Julien : « les cases sont mal séparées et fondues avec le fond ») :
//    M1  la liste et la conversation sont deux cartes d'un fond DIFFÉRENT de la page ; M2 la conversation ouverte est cerclée.
//  `ECRANS=ventes,messages` `LARGEURS=390` pour un sous-ensemble ; `BANC_DIST=…` un autre build ; `SHOTS=…` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design que voit Julien (pas le DOM d'avant le 17 nov.)
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TABS = liste('ECRANS', 'journee,annonces,ventes,achats,compta,messages,garage,cat_bord,emails,settings,communaute,litiges,automatisations,vintedaccounts');
const LARGEURS = liste('LARGEURS', '1512,390').map(Number);
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-une-famille');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } return c; };

function lire() {
  const rgba = (s) => { const m = String(s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const fondDe = (e) => { const c = rgba(getComputedStyle(e).backgroundColor); return c && c.a >= 0.9 ? c : null; };
  const nom = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const surfaces = [];
  for (const s of ['body', '.n-coque', '.vrm-main', '.n-laterale', '.n-onglets', '.n-coque-detail']) {
    const e = document.querySelector(s); if (!e || (s !== 'body' && !vis(e))) continue; const c = fondDe(e); if (c) surfaces.push({ quoi: s, c: hex(c), noir: Math.max(c.r, c.g, c.b) <= 20, presque: Math.max(c.r, c.g, c.b) <= 26 });
  }
  const aire = innerWidth * innerHeight;
  for (const e of document.querySelectorAll('.vrm-app-shell *, [role="dialog"] *')) {
    if (e.closest('svg, img, picture, .n-vignette, [data-site-logo], .n-logo-site, video, canvas')) continue;
    const r = e.getBoundingClientRect(); const vu = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    if (vu < aire * 0.06 || !vis(e)) continue;
    const c = fondDe(e); if (!c) continue;
    if (Math.max(c.r, c.g, c.b) <= 26) surfaces.push({ quoi: nom(e), c: hex(c), noir: Math.max(c.r, c.g, c.b) <= 20, presque: true, bloc: true });
  }
  const main = document.querySelector('.vrm-main'); const coque = document.querySelector('.n-coque');
  const cEcran = (main && fondDe(main)) || (coque && fondDe(coque)) || fondDe(document.body);
  return { surfaces, ecran: cEcran ? hex(cEcran) : '', ecranNom: main ? main.getAttribute('data-ecran') : '' };
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) {
    const fonds = new Map();
    for (const tab of TABS) {
      let o;
      try {
        o = await ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=' + tab });
        await pret(o.pg);
        const m = await o.pg.evaluate(lire);
        await o.pg.screenshot({ path: path.join(SHOTS, `${tab}-${W}.png`) });
        const noirs = m.surfaces.filter((s) => s.noir), presque = m.surfaces.filter((s) => s.presque && !s.noir);
        console.log(`— ${tab} · ${W} (écran « ${m.ecranNom} », fond ${m.ecran})`);
        dit(noirs.length === 0, `F1 ${tab}@${W} : aucun fond noir`, noirs.slice(0, 5));
        dit(presque.length === 0, `F3 ${tab}@${W} : aucune grande surface presque noire`, presque.slice(0, 5));
        if (tab === 'messages' && W > 600) {
          const r = await o.pg.evaluate(async () => {
            const b = document.querySelector('.vg-fil'); if (b) b.click(); await new Promise((ok) => setTimeout(ok, 1500));
            const f = (e) => (e ? getComputedStyle(e).backgroundColor : '');
            const page = f(document.querySelector('.vrm-main'));
            const cols = ['.vrm-inbox-column', '.vrm-chat-column'].map((q) => f(document.querySelector(q)));
            const cur = document.querySelector('.vg-fil.is-current'); const cc = cur ? getComputedStyle(cur) : null;
            const sh = cc ? `${cc.borderTopWidth} ${cc.borderTopStyle} ${cc.borderTopColor}` : '';
            const coul = cc ? (cc.borderTopColor.match(/\d+/g) || []).map(Number) : [];
            // (Chrome arrondit 1,5 px à 1 px en densité 1 : on juge la COULEUR — claire pour l'ouverte, sombre pour les autres)
            const autre = document.querySelector('.vg-fil:not(.is-current)'); const ca = autre ? (getComputedStyle(autre).borderTopColor.match(/\d+/g) || []).map(Number) : [];
            const anneau = !!cc && parseFloat(cc.borderTopWidth) >= 1 && cc.borderTopStyle === 'solid' && coul.length >= 3 && Math.min(coul[0], coul[1], coul[2]) > 200
              && !(ca.length >= 3 && Math.min(ca[0], ca[1], ca[2]) > 200);
            return { page, cols, anneau, sh: sh.slice(0, 80) };
          });
          dit(r.cols.every((c) => c && c !== r.page && !/rgba\(0, 0, 0, 0\)/.test(c)), 'M1 messages : liste et conversation = deux cartes détachées du fond', r);
          dit(r.anneau, 'M2 messages : la conversation ouverte est cerclée', r.sh);
          await o.pg.screenshot({ path: path.join(SHOTS, `messages-ouvert-${W}.png`) });
        }
        if (m.ecran) { if (!fonds.has(m.ecran)) fonds.set(m.ecran, []); fonds.get(m.ecran).push(tab); }
      } catch (e) { dit(false, `${tab}@${W} rendu`, String(e && e.message || e)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
    dit(fonds.size === 1, `F2 @${W} : le même fond d'écran partout`, Object.fromEntries(fonds));
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exitCode = ko ? 1 : 0;
})();
