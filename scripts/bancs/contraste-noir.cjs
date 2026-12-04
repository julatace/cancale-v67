// Le design de l'app (data-design="v2").
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  CARTE ET PAGE, LA NUIT (4 déc. 2026, chantier R1 « noir partout ») — base INVENTÉE de design-passe (rien de réel),
//  sombre, 390 tactile et 1512, chaque onglet. Couleurs RENDUES (calculées), jamais un nom de classe jugé pour sa couleur :
//    C1 la page est noire (#000000) ;
//    C2 chaque CARTE (surface opaque ≥ 6 000 px², arrondie, devant, qui n'est ni une touche ni une photo) se détache de la
//       page : sa couleur est plus claire (rapport de luminance ≥ 1,12) ET elle porte un filet (bordure ou anneau d'ombre)
//       visible sur le noir (≥ 1,3) ;
//    C3 ce qui se touche DANS une carte (touche, segmenté, champ, bouton qui a son propre fond, hors plein perle) est un cran
//       plus clair que la carte (≥ 1,06) ;
//    C4 la pastille flottante du plein (« Imprimer N bordereaux ») a une bande NOIRE opaque derrière elle.
//  Mutations (rouges attendus) : MUTATION=carte (une carte au noir de la page) ⇒ C2 ; MUTATION=filet (son filet retiré) ⇒ C2 ;
//  MUTATION=touche (la touche d'une carte au fond de sa carte) ⇒ C3 ; MUTATION=bande (la bande du plein transparente) ⇒ C4.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-contraste-noir');
fs.mkdirSync(SHOTS, { recursive: true });
const MUT = process.env.MUTATION || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ONGLETS = liste('ONGLETS', 'journee,annonces,ventes,achats,compta,garage,messages,favoris,settings');
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };

const MESURE = (mut) => {
  let mute = false;
  const rgba = (c) => { const v = (String(c).match(/[\d.]+/g) || []).map(Number); return v.length >= 3 ? [v[0], v[1], v[2], v[3] == null ? 1 : v[3]] : [0, 0, 0, 0]; };
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const rapport = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const sur = (c, dessous) => [0, 1, 2].map((i) => c[i] * c[3] + dessous[i] * (1 - c[3])).concat(1);
  const vis = (e) => { if (!e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const devant = (e, r) => { const x = Math.min(Math.max(r.left + r.width / 2, 1), innerWidth - 1), y = Math.min(Math.max(r.top + Math.min(r.height / 2, 20), 1), innerHeight - 1); const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
  const nom = (e) => (typeof e.className === 'string' && e.className.trim() ? e.className.trim().split(/\s+/)[0] : e.tagName.toLowerCase()) + ((e.innerText || '').trim() ? ' « ' + (e.innerText || '').trim().split('\n')[0].slice(0, 22) + ' »' : '');
  const main = document.querySelector('.vrm-main');
  let page = null; for (let e = main; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0.5) { page = c; break; } }
  page = page || [0, 0, 0, 1];
  // le fond EFFECTIF sous un élément (fonds empilés jusqu'à la page)
  const fondSous = (e) => { const pile = []; for (let x = e.parentElement; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] > 0) pile.push(c); if (c[3] >= 1) break; } let f = page; for (const c of pile.reverse()) f = sur(c, f); return f; };
  const filet = (e, s) => {
    const bw = parseFloat(s.borderTopWidth) || 0;
    if (bw >= 0.5 && s.borderTopStyle !== 'none') return rgba(s.borderTopColor);
    const m = /(rgba?\([^)]*\))\s+0px\s+0px\s+0px\s+([\d.]+)px/.exec(s.boxShadow) || /0px\s+0px\s+0px\s+([\d.]+)px\s+(rgba?\([^)]*\))/.exec(s.boxShadow);
    if (m) { const col = /rgba?/.test(m[1]) ? m[1] : m[2], w = parseFloat(/rgba?/.test(m[1]) ? m[2] : m[1]); if (w >= 0.5) return rgba(col); }
    return null;
  };
  const cartes = [], sansDetache = [], touches = []; let nTouches = 0;
  const H = innerHeight, W = innerWidth;
  for (const e of document.querySelectorAll('.vrm-main *')) {
    if (!vis(e) || e.closest('img, svg, picture, [data-bd-photo], .n-vignette, .n-inv-photo, .n-onglets, .n-page-plein')) continue;
    const s = getComputedStyle(e), c = rgba(s.backgroundColor);
    if (c[3] < 0.95 || s.backgroundImage.includes('url(')) continue;
    const r = e.getBoundingClientRect();
    const w = Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0)), h = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0));
    if (w * h < 6000 || parseFloat(s.borderTopLeftRadius) < 8 || !devant(e, r)) continue;
    if (Math.min(r.width, r.height) <= 64 && parseFloat(s.borderTopLeftRadius) >= Math.min(r.width, r.height) / 2 - 1) continue;   // une touche ronde
    if (L(c) > 0.4) continue;   // le plein perle, une photo claire : pas une carte
    const dessous = fondSous(e);
    if (Math.abs(L(dessous) - L(page)) > 1e-4) continue;   // une surface posée SUR une carte : jugée en C3, pas en C2
    if (e.matches('button, [role="button"], a, input, textarea, select, label')) continue;
    if (mut && !mute && (mut === 'carte' || mut === 'filet')) {   // la mutation vise la PREMIÈRE carte jugée
      mute = true;
      if (mut === 'carte') e.style.setProperty('background-color', '#000000', 'important');
      else { e.style.setProperty('border-color', 'transparent', 'important'); e.style.setProperty('box-shadow', 'none', 'important'); }
      c.splice(0, 4, ...rgba(getComputedStyle(e).backgroundColor));
    }
    const f = filet(e, getComputedStyle(e));
    cartes.push(nom(e));
    const r1 = rapport(c, page), r2 = f ? rapport(sur(f, page), page) : 0;
    if (r1 < 1.12 || r2 < 1.3) sansDetache.push(`${nom(e)} fond ${c.slice(0, 3)} (${r1.toFixed(2)}) filet ${f ? f.map((x) => +(+x).toFixed(2)) : 'aucun'} (${r2.toFixed(2)})`);
    // C3 : ce qui se touche dans cette carte, avec son propre fond
    for (const t of e.querySelectorAll('button, [role="button"], .sb-touche, .n-segmente, input[type="search"], input[type="text"]')) {
      if (!vis(t)) continue;
      let ts = getComputedStyle(t), tc = rgba(ts.backgroundColor);
      if (tc[3] < 0.05 || L(tc) > 0.4) continue;   // sans fond (un lien, une rangée), ou le plein perle
      const tr = t.getBoundingClientRect(); if (tr.width * tr.height < 300 || tr.width * tr.height >= 0.6 * r.width * r.height || tr.width >= 0.9 * r.width || (tr.height >= 56 && tr.width >= 0.6 * r.width)) continue;   // la rangée entière qui se touche EST la carte
      let porteur = t.parentElement; while (porteur && porteur !== e && rgba(getComputedStyle(porteur).backgroundColor)[3] < 0.95) porteur = porteur.parentElement;
      if (porteur !== e) continue;   // dans une sous-surface : sa carte à elle
      if (mut === 'touche' && !mute) { mute = true; t.style.setProperty('background-color', `rgb(${c[0]},${c[1]},${c[2]})`, 'important'); ts = getComputedStyle(t); tc = rgba(ts.backgroundColor); }   // la PREMIÈRE touche jugée
      nTouches++;
      const vu = sur(tc, c);
      if (!(L(vu) > L(c) && rapport(vu, c) >= 1.06)) touches.push(`${nom(t)} ${vu.slice(0, 3).map(Math.round)} sur la carte ${c.slice(0, 3)} (${rapport(vu, c).toFixed(2)})`);
    }
  }
  const plein = document.querySelector('.n-page-plein');
  let bande = null;
  if (plein && vis(plein) && plein.querySelector('button')) bande = rgba(getComputedStyle(plein).backgroundColor);
  return { ecran: main && main.getAttribute('data-ecran'), page, cartes: cartes.length, nTouches, sansDetache: [...new Set(sansDetache)].slice(0, 8), touches: [...new Set(touches)].slice(0, 8), bande };
};

async function muter(pg) {
  if (!MUT) return;
  await pg.evaluate((mut) => {
    if (mut === 'bande') { const p = document.querySelector('.n-page-plein'); if (p) p.style.setProperty('background-color', 'transparent', 'important'); }
  }, MUT);
  await pg.waitForTimeout(200);
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  let bandesVues = 0;
  try {
    for (const W of LARGEURS) for (const id of ONGLETS) {
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=' + id });
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await attendre(pg, () => { const m = document.querySelector('.vrm-main'); return !!m && m.querySelectorAll('*').length > 30; });
      await pg.waitForTimeout(2500);
      await muter(pg);
      const r = await pg.evaluate(MESURE, MUT);
      const t = `${id} ${W}`;
      console.log(`\n── ${t} (écran ${r.ecran}, ${r.cartes} carte(s), ${r.nTouches} touche(s) dans une carte)`);
      dit(r.page && r.page[0] === 0 && r.page[1] === 0 && r.page[2] === 0, `C1 ${t} : la page est noire`, r.page);
      dit(r.sansDetache.length === 0, `C2 ${t} : chaque carte se détache du noir (plus claire + filet)`, r.sansDetache);
      dit(r.touches.length === 0, `C3 ${t} : ce qui se touche dans une carte est un cran plus clair`, r.touches);
      if (r.bande) { bandesVues++; dit(r.bande[3] >= 0.99 && r.bande[0] === 0 && r.bande[1] === 0 && r.bande[2] === 0, `C4 ${t} : une bande noire opaque derrière le plein flottant`, r.bande); }
      dit(!erreurs.length, `${t} : aucune erreur de page`, erreurs.slice(0, 3));
      await pg.screenshot({ path: path.join(SHOTS, `${id}-${W}.png`) });
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  dit(bandesVues > 0, `C4 : au moins un plein flottant a été vu (${bandesVues})`);
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
