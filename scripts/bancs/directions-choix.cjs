require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LES TROIS DIRECTIONS VISUELLES À CHOISIR (30 nov. 2026 — docs/design/DIRECTIONS.md). Julien : « il y a bcp de design
//  trop simple et moche je veux que ça soit amélioré ». Sur l'app RENDUE (base inventée de design-passe, photos libres
//  du mode exemple par `PHOTOS_BANC`), pour chaque direction (et l'actuel) en SOMBRE (son défaut), à 390 tactile et
//  1512, sur Aujourd'hui, Ventes et la fiche d'une paire :
//    A  la direction est APPLIQUÉE (`data-vrm-direction` sur la racine) ; sans choix, AUCUN attribut (l'app d'avant) ;
//    D  aucune couleur orange/ambre calculée hors logos et photos, aucun rouge hors doublon de N° (CLAUDE.md §3, §7) ;
//    G  rien ne déborde de l'écran, aucune erreur d'app.
//  `DIRECTIONS=actuel,A,B,C` `THEMES=sombre` `LARGEURS=390,1512` `ECRANS=journee,ventes,fiche` `SHOTS=<dossier>`.
//  Les captures sont nommées `<A|B|C|actuel>-<aujourdhui|ventes|fiche>-<largeur>.png` (rien dans le dépôt : il est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-directions');
fs.mkdirSync(SHOTS, { recursive: true });
const DIRS = (process.env.DIRECTIONS || 'actuel,A,B,C').split(',');
const THEMES = (process.env.THEMES || 'sombre').split(',');
const LARGEURS = (process.env.LARGEURS || '390,1512').split(',').map(Number);
const ECRANS = (process.env.ECRANS || 'journee,ventes,fiche').split(',');
const NOM_ECRAN = { journee: 'aujourdhui', ventes: 'ventes', fiche: 'fiche' };
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } return c; };

const MESURE = () => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const hsl = (c) => { const r = c.r / 255, g = c.g / 255, b = c.b / 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return { h: 0, s: 0, l }; const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return { h, s, l }; };
  const ambre = (c) => { if (!c || c.a < 0.15) return false; const x = hsl(c); return x.h >= 18 && x.h <= 55 && x.s > 0.40 && x.l > 0.12 && x.l < 0.92; };
  const violet = (c) => { if (!c || c.a < 0.15) return false; const x = hsl(c); return x.h >= 255 && x.h <= 320 && x.s > 0.35 && x.l > 0.15 && x.l < 0.9; };
  const LOGO = '.n-logo-site, [class*="logo"], [data-site-logo], img, picture, video, canvas, [data-n-doublon], [data-n-ton="doublon"], .vrm-logo';
  const racines = [...document.querySelectorAll('.vrm-main, .n-onglets, [data-fiche-paire]')];
  const oranges = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!racines.some((r) => r.contains(el)) || el.closest(LOGO)) continue;
    const q = el.getBoundingClientRect(); if (q.width < 3 || q.height < 3 || q.bottom < 0 || q.top > innerHeight) continue;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const cs = getComputedStyle(el);
    for (const s of [cs.color, cs.backgroundColor, cs.borderTopColor, ...(cs.backgroundImage.match(/rgba?\([^)]+\)/g) || [])]) { const c = parse(s); if (ambre(c) || violet(c)) { oranges.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${s}`); break; } }
  }
  return { direction: document.documentElement.getAttribute('data-vrm-direction') || '', oranges: [...new Set(oranges)].slice(0, 8), deborde: document.documentElement.scrollWidth - innerWidth };
};

async function ouvrir(nav, { W, sombre, dir, url, b }) {
  try { const d = b.main[0].data; d.vrm_apparence = sombre ? 'sombre' : 'clair'; d.vinted_dark = !!sombre; } catch (_) {}
  const o = await P.ouvrir(nav, { W, sombre, b, url, dsf: W < 600 ? 2 : 1 });
  await o.pg.addInitScript(([dir, sombre]) => { try { if (dir && dir !== 'actuel') localStorage.setItem('vrm_direction', JSON.stringify(dir)); else localStorage.removeItem('vrm_direction'); localStorage.removeItem('vrm_style'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); } catch (_) {} }, [dir, sombre]);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  o.erreurs.length = 0;
  return o;
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = base();
  try {
    for (const W of LARGEURS) for (const dir of DIRS) for (const th of THEMES) for (const e of ECRANS) {
      const sombre = th === 'sombre', tactile = W < 600;
      const cle = `${dir}-${NOM_ECRAN[e]}-${W}${THEMES.length > 1 ? '-' + th : ''}`;
      console.log(`\n── ${cle}`);
      const o = await ouvrir(nav, { W, sombre, dir, url: '/?tab=' + (e === 'fiche' ? 'annonces' : e), b });
      try {
        await o.pg.waitForSelector('.vrm-main', { timeout: 45000 }).catch(() => {});
        if (e === 'journee') await o.pg.waitForFunction(() => /\d/.test((document.querySelector('.n-heros-valeur') || {}).textContent || '') && !document.querySelector('.n-heros .n-os, .n-cc .n-os'), null, { timeout: 60000 }).catch(() => {});
        else await o.pg.waitForFunction(() => document.querySelectorAll('.vrm-main .n-plaque').length >= 3, null, { timeout: 60000 }).catch(() => {});
        await o.pg.waitForTimeout(3000);
        if (e === 'fiche') {
          const c = await o.pg.evaluate(() => { for (const e of document.querySelectorAll('[data-fiche-ligne][data-fl-num], [data-eg-article]:not([data-eg-numero=""])')) { const r = e.getBoundingClientRect(); if (r.width < 40 || r.height < 30 || r.top < 110 || r.bottom > innerHeight - 110) continue;
            const x = Math.min(innerWidth - 8, r.left + Math.min(r.width * 0.5, 190)), y = r.top + r.height / 2; const t = document.elementFromPoint(x, y); if (t && e.contains(t)) return { x, y }; } return null; });
          if (c) { if (tactile) await o.pg.touchscreen.tap(c.x, c.y); else await o.pg.mouse.click(c.x, c.y); await o.pg.waitForSelector('[data-fiche-paire]', { timeout: 8000 }).catch(() => {}); await o.pg.waitForTimeout(1500); }
          dit(!!(await o.pg.$('[data-fiche-paire]')), `${cle} : la fiche de la paire est ouverte`);
        }
        // les photos À L'ÉCRAN chargées (une planche de design sans ses photos ne montre rien)
        await o.pg.waitForFunction(() => [...document.images].filter((i) => { const r = i.getBoundingClientRect(); return r.width > 20 && r.bottom > 0 && r.top < innerHeight; }).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 10000 }).catch(() => {});
        await o.pg.waitForTimeout(600);
        await o.pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast, .n-toast')) t.remove(); });
        const m = await o.pg.evaluate(MESURE);
        if (dir === 'actuel') dit(!m.direction, `A ${cle} : sans choix, aucune direction posée`, m.direction);
        else dit(m.direction === dir, `A ${cle} : la direction ${dir} est appliquée`, m.direction);
        if (dir !== 'actuel') dit(!m.oranges.length, `D ${cle} : ni orange, ni ambre, ni violet`, m.oranges);
        dit(m.deborde <= 1 && !o.erreurs.length, `G ${cle} : rien ne déborde, aucune erreur`, { deborde: m.deborde, erreurs: o.erreurs });
        await o.pg.screenshot({ path: path.join(SHOTS, cle + '.png') });
        if (process.env.LONG) await o.pg.screenshot({ path: path.join(SHOTS, cle + '-long.png'), fullPage: true });
      } finally { await o.ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} directions-choix : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
