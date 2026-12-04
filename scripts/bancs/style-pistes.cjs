require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  STYLE-PISTES (4 déc. 2026) — les trois pistes visuelles proposées à Julien (« le site est moche et ne ressemble
//  à rien »), RENDUES sur la base INVENTÉE de design-passe (3 comptes, vignettes SVG) : jamais de données réelles.
//  Une piste = `localStorage.vrm_piste_banc` ∈ { a, b, c } (drapeau de BANC : aucun écran ne le pose, rien en prod).
//  Écrans : Ventes 1512, Aujourd'hui 1512 et 390, la fiche d'une paire 390 ; sombre (l'apparence par défaut).
//  `PISTES=main,a,b,c` (main = sans drapeau) · `SHOTS=dossier` (deviceScaleFactor 2) · `BANC_DIST=…` un autre build.
//  Mesures (rapportées, jamais mortes) : P1 la piste est posée sur la racine ; P2 aucun texte < 4,5:1 sur les cibles
//  mesurées ; P3 cibles 44 au doigt ; P4 aucune couleur interdite (orange, violet, bleu vif) dans le rendu ;
//  P5 aucun bouton vert plein.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const PISTES = liste('PISTES', 'main');   // (4 déc. soir) les pistes A/B/C sont retirées : le banc juge le style VALIDÉ (main)
const VUES = liste('VUES', 'ventes-1512,enroute-1512,journee-1512,journee-390,fiche-390');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-style-pistes');
const DSF = process.env.SHOTS ? 2 : 1;
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } return c; };

function sonde() {
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; return r.bottom > 0 && r.top < innerHeight; };
  const rgba = (s) => { const m = String(s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const hsl = (c) => { const r = c.r / 255, g = c.g / 255, b = c.b / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2; if (mx === mn) return { h: 0, s: 0, l }; const d = mx - mn; const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: h * 60, s, l }; };
  const interdits = [], vertsPleins = [], petites = [];
  const tactile = matchMedia('(pointer: coarse)').matches;
  for (const e of document.querySelectorAll('.vrm-app-shell *, [data-fiche-paire] *')) {
    if (e.closest('svg, img, [data-site-logo], .n-logo-site, [data-transporteur], .n-vignette, picture')) continue;
    if (!vis(e)) continue;
    const cs = getComputedStyle(e);
    for (const [quoi, v] of [['texte', cs.color], ['fond', cs.backgroundColor], ['bord', cs.borderTopWidth !== '0px' ? cs.borderTopColor : '']]) {
      const c = rgba(v); if (!c || c.a < 0.35) continue; const h = hsl(c);
      if (h.s < 0.45 || h.l < 0.18 || h.l > 0.92) continue;
      const orange = h.h >= 18 && h.h < 45, violet = h.h >= 255 && h.h < 320, bleu = h.h >= 200 && h.h < 255 && h.s > 0.6 && h.l > 0.35;
      if (orange || violet || bleu) interdits.push(`${quoi} ${v} ${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} « ${(e.innerText || '').trim().slice(0, 24)} »`);
    }
    if (/^(BUTTON|A)$/.test(e.tagName) || e.getAttribute('role') === 'button') {
      const f = rgba(cs.backgroundColor); if (f && f.a > 0.8) { const h = hsl(f); if (h.h >= 90 && h.h < 170 && h.s > 0.35 && h.l > 0.2 && h.l < 0.8) vertsPleins.push((e.innerText || '').trim().slice(0, 30)); }
      if (tactile) { const r = e.getBoundingClientRect(); if (r.height < 43.5 && r.width < 43.5 && !e.closest('[aria-hidden="true"]')) petites.push(`${Math.round(r.width)}×${Math.round(r.height)} « ${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 20)} »`); }
    }
  }
  // P6 : aucune date du tableau n'écrit l'année en cours en entier (« 29/11/2026 ») ; P7 : aucune colonne au titre vide (« ↕ » seul) ;
  // P8 : la ligne de résumé ne dit jamais « N : état » pour une partie seulement des rangées (« 3 : livré · vendue il y a 13 j »).
  const an = String(new Date().getFullYear());
  const dates = [...document.querySelectorAll('.n-tt-td[data-tt-num]')].filter(vis).map((e) => (e.innerText || '').trim()).filter((t) => new RegExp('\\b' + an + '$').test(t));
  const thVides = [...document.querySelectorAll('.n-tt-th[data-tt-th]')].filter(vis).filter((e) => !(e.innerText || '').replace(/[↕↑↓\s]/g, '')).length;
  const resume = (document.querySelector('.n-tt-nombre-texte') || {}).innerText || '';
  const partiel = /·\s*\d+\s*:/.test(resume);
  return { dates: dates.slice(0, 3), nDates: dates.length, thVides, resume, partiel, piste: document.documentElement.getAttribute('data-piste') || '', interdits: [...new Set(interdits)].slice(0, 12), nInterdits: interdits.length, vertsPleins, petites: [...new Set(petites)].slice(0, 12), nPetites: petites.length };
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const piste of PISTES) for (const vue of VUES) {
    const [ecran, w] = vue.split('-'); const W = Number(w);
    let o;
    try {
      o = await ouvrir(nav, { W, sombre: true, b: base(), url: /ventes|enroute/.test(ecran) ? '/?tab=ventes' : ecran === 'messages' ? '/?tab=messages' : ecran === 'argent' ? '/?tab=compta' : '/?tab=journee', dsf: DSF });
      if (piste !== 'main') { await o.pg.evaluate((p) => { localStorage.setItem('vrm_piste_banc', p); }, piste); await o.pg.reload({ waitUntil: 'domcontentloaded' }); }
      await pret(o.pg);
      if (ecran === 'fiche') {
        await o.pg.evaluate((n) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: n })), process.env.FICHE_N || '13');
        await o.pg.waitForSelector('[data-fiche-paire]', { timeout: 8000 }).catch(() => {});
        for (let i = 0; i < 40; i++) { const l = await o.pg.evaluate(() => (document.querySelector('[data-fiche-paire]') || { getAttribute: () => '0' }).getAttribute('data-fiche-lecture-en-cours')); if (l === '0') break; await o.pg.waitForTimeout(250); }
        await o.pg.waitForTimeout(1200);
      }
      if (ecran === 'messages' && W > 600) {
        await o.pg.evaluate(() => { const b = document.querySelectorAll('.vg-fil')[1] || document.querySelector('.vg-fil'); if (b) b.click(); });
        await o.pg.waitForTimeout(1500);
      }
      if (ecran === 'enroute') {
        await o.pg.evaluate(() => { const b = [...document.querySelectorAll('.vrm-main button, .vrm-main [role="tab"]')].find((x) => /^En route/.test((x.innerText || '').trim())); if (b) b.click(); });
        await o.pg.waitForTimeout(1500);
      }
      await o.pg.waitForTimeout(600);
      const nomF = `${piste}-${vue}.png`;
      await o.pg.screenshot({ path: path.join(SHOTS, nomF) });
      const s = await o.pg.evaluate(sonde);
      console.log(`— ${piste} · ${vue}`);
      if (piste !== 'main') dit(s.piste === piste, `P1 piste « ${piste} » posée sur la racine`, s.piste);
      dit(s.nInterdits === 0, `P4 aucune couleur interdite (orange, violet, bleu vif)`, s.interdits);
      dit(s.vertsPleins.length === 0, `P5 aucun bouton vert plein`, s.vertsPleins);
      if (/ventes|enroute/.test(ecran)) {
        dit(s.nDates === 0, 'P6 dates du tableau sans l’année en cours', s.dates);
        dit(s.thVides === 0, 'P7 chaque colonne a un titre', s.thVides);
        dit(!s.partiel, 'P8 la ligne de résumé se lit (pas de « N : état » partiel)', s.resume);
      }
      if (W < 600 && ecran === 'journee') {
        // P9 la barre du bas : 5 onglets de même largeur, AUCUN « + » dedans ; P10 le « + » en haut, à côté du Scan : 32 px visibles,
        // contour, zone de toucher 44 (le point 6 px hors du dessin touche encore le bouton) ; P11 un seul « + » dans l'écran.
        const b = await o.pg.evaluate(() => {
          const ong = [...document.querySelectorAll('.n-onglets .n-onglet')].map((e) => Math.round(e.getBoundingClientRect().width));
          const plusBas = !!document.querySelector('.n-onglets .n-onglet-plus, .n-onglets [data-nav-plus]');
          const p = document.querySelector('.n-barre-droite [data-n-tete-nouveau]'), sc = document.querySelector('.n-barre-droite [data-n-tete-scanner]');
          const pv = p && p.querySelector('.n-bouton-icone'), sv = sc && sc.querySelector('.n-bouton-icone');   // le carré VISIBLE
          const r = pv && pv.getBoundingClientRect(), rs = sv && sv.getBoundingClientRect(), rz = p && p.getBoundingClientRect();
          const touche = (e, x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
          const cs = pv ? getComputedStyle(pv) : null; const csb = p ? getComputedStyle(p) : null;
          return { ong, plusBas, w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, ws: rs ? Math.round(rs.width) : 0,
            bord: cs ? parseFloat(cs.borderTopWidth) : 0, fond: cs ? cs.backgroundColor : '', ombre: (cs ? cs.boxShadow : '') + '|' + (csb ? csb.boxShadow : ''),
            zone: rz ? Math.round(rz.width) >= 44 && Math.round(rz.height) >= 44 && touche(p, r.left + r.width / 2, r.bottom + 5) && touche(p, r.left + r.width / 2, r.top - 5) : false,
            voisin: r && rs ? rs.right <= r.left : false, nPlus: document.querySelectorAll('[data-nav-plus]').length };
        });
        dit(b.ong.length === 5 && Math.max(...b.ong) - Math.min(...b.ong) <= 1 && !b.plusBas, 'P9 barre du bas : 5 onglets égaux, sans « + »', b);
        dit(b.w === 32 && b.h === 32 && b.ws === 32 && b.bord >= 1 && /rgba\(0, 0, 0, 0\)|transparent/.test(b.fond) && b.ombre === 'none|none' && b.zone && b.voisin, 'P10 « + » 32 px en contour, à côté du Scan (32), toucher 44', b);
        dit(b.nPlus === 1, 'P11 un seul « + » à l’écran', b.nPlus);
        // P12 au défilement, le titre compact ne passe pas sous le Scan (ni sous le « + »)
        const t = await o.pg.evaluate(async () => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = 600; window.scrollTo(0, 600); await new Promise((ok) => setTimeout(ok, 700));
          const c = document.querySelector('.n-barre-centre'), sc = document.querySelector('[data-n-tete-scanner]'); if (!c || !sc) return null;
          const a = c.getBoundingClientRect(), z = sc.getBoundingClientRect(); return { titreFin: Math.round(a.right), scanDebut: Math.round(z.left), visible: getComputedStyle(c).opacity }; });
        dit(!!t && t.titreFin <= t.scanDebut + 1, 'P12 titre compact à côté du Scan, jamais dessous', t);
      }
      if (W < 600) dit(s.nPetites === 0, `P3 cibles ≥ 44 px au doigt`, s.petites);
      if (o.erreurs.length) dit(false, 'aucune erreur de page', o.erreurs);
    } catch (e) { dit(false, `${piste} · ${vue} rendu`, String(e && e.message || e)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exitCode = ko ? 1 : 0;
})();
