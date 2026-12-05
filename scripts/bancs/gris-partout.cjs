require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LE GRIS DE MA JOURNÉE SUR TOUT LE SITE (4 déc. 2026, soir) — Julien : « de tout le site, car il y a encore des parties
//  noires ». Le gris de référence est la page d'Aujourd'hui en sombre : #22262B. Rien de plus sombre ailleurs.
//
//  Base INVENTÉE (design-passe), sombre, le design que voit Julien (BANC_DESIGN_V2=defaut), 390 tactile ET 1512. Pour CHAQUE
//  écran monté (`?tab=…` : la liste des `tab===` de l'app, plus chaque entrée de la colonne de gauche) :
//    G1  tout élément visible qui a un FOND (couleur calculée, opacité ≥ 0,5, au moins 24 × 16 px) n'est pas plus sombre que
//        #22262B (luminance relative) ; exclus : Ma journée (laissée telle quelle, sa décision) et les pop-ups (feuilles,
//        dialogues, l'île : « sauf les pop-up »). La colonne de gauche, la barre du bas, les en-têtes de tableau, les écrans
//        vides et de chargement sont DEDANS ;
//    S1  à 1512, la barre collée du haut APRÈS défilement (fond, bande ::before de 32 px, haut de la colonne) n'est pas plus
//        sombre que #22262B (A2, 4 déc. : « une bande noire en haut » ; `--sv-haut` de design-v2.css) ;
//    D1  à 390, aucun bloc ne dépasse la largeur de l'écran (la carte « achats arrivés sans vente » allait à 406 px, chevron
//        coupé) ; un bloc dans une rangée qui défile en largeur n'est pas un débordement, la page qui défile en hauteur n'excuse rien.
//  Le banc imprime la LISTE de ce qu'il trouve (écran · largeur · élément · couleur). `ECRANS=…`, `LARGEURS=…`, `BANC_DIST=…`
//  (un autre build : main doit être rouge), `SHOTS=…` les captures.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, pret, srv, PORT, chromium } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
// Les écrans montés par l'app (les `tab===…` de src/App.jsx et src/ecrans/*.jsx), Ma journée exclue.
const RACINE = path.join(__dirname, '..', '..');
const sources = [path.join(RACINE, 'src', 'App.jsx'), ...fs.readdirSync(path.join(RACINE, 'src', 'ecrans')).filter((f) => f.endsWith('.jsx')).map((f) => path.join(RACINE, 'src', 'ecrans', f))];
const TABS_SOURCE = [...new Set(sources.flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/tab ?=== ?['"]([a-zA-Z_]+)['"]/g)].map((m) => m[1])))].filter((t) => t !== 'journee').sort();
const TABS = process.env.ECRANS ? liste('ECRANS', '') : TABS_SOURCE;
const LARGEURS = liste('LARGEURS', '1512,390').map(Number);
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-gris-partout');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } return c; };

const REF = '#22262B';
function mesurer(ref) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  // rgb()/rgba() en 0–255 ; color(srgb r g b / a) (ce que rend color-mix) en 0–1 : les deux ramenés en 0–255.
  const couleur = (t) => { const m = String(t || '').match(/[\d.]+/g); if (!m) return null; const v = m.map(Number); const f = /^color\(/.test(t) ? 255 : 1;
    return [v[0] * f, v[1] * f, v[2] * f, v.length > 3 ? v[3] : 1]; };
  const hexA = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const seuil = lum(hexA(ref)) - 1e-6;
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  const EXCL = '[role="dialog"], [aria-modal="true"], .n-feuille, [data-n-feuille], .n-feuille-couche, .n-ile-zone, #vrm-demarrage, .vrm-confirmation, [data-pop]';
  const nom = (e) => { const c = typeof e.className === 'string' ? e.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.') : ''; return e.tagName.toLowerCase() + (c ? '.' + c : '') + (e.id ? '#' + e.id : ''); };
  const chemin = (e) => { const p = e.parentElement; return (p && p !== document.body ? nom(p) + ' > ' : '') + nom(e); };
  const sombres = [], vus = new Set();
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest(EXCL)) continue;
    if (/^(IMG|VIDEO|CANVAS|PICTURE|svg|path|IFRAME|SOURCE)$/.test(el.tagName)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 24 || r.height < 16) continue;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const c = couleur(getComputedStyle(el).backgroundColor); if (!c) continue;
    const a = c[3]; if (a < 0.5) continue;
    if (lum(c) >= seuil) continue;
    const k = chemin(el) + hex(c); if (vus.has(k)) continue; vus.add(k);
    sombres.push({ el: chemin(el), c: hex(c), a: Math.round(a * 100) / 100, w: Math.round(r.width), h: Math.round(r.height) });
  }
  const vw = document.documentElement.clientWidth, debord = [];
  for (const el of document.querySelectorAll('.vrm-main *, .n-coque-ecran *')) {
    if (el.closest(EXCL) || el.closest('[data-n-defile-x], .n-tt, table')) continue;
    const r = el.getBoundingClientRect(); if (r.width < 40 || r.height < 24 || r.right <= vw + 1) continue;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    // Un bloc dans un défilement HORIZONTAL voulu (une rangée de puces qui défile, sans défilement vertical) n'est pas un débordement ;
    // la page elle-même (qui défile en hauteur) n'excuse rien.
    let x = el.parentElement, defile = false; while (x && x !== document.body) { const o = getComputedStyle(x).overflowX; if ((o === 'auto' || o === 'scroll') && x.scrollWidth > x.clientWidth + 1 && x.scrollHeight <= x.clientHeight + 1) { defile = true; break; } x = x.parentElement; }
    if (defile) continue;
    debord.push({ el: chemin(el), gauche: Math.round(r.left), droite: Math.round(r.right), vw });
  }
  const ecran = (document.querySelector('.vrm-main') || {}).getAttribute ? document.querySelector('.vrm-main').getAttribute('data-ecran') : '';
  const entrees = [...document.querySelectorAll('[data-nav-entree]')].map((e) => e.getAttribute('data-nav-entree'));
  return { ecran, sombres: sombres.slice(0, 40), nSombres: sombres.length, debord: debord.slice(0, 10), entrees };
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const trouve = [];
  try {
    for (const W of LARGEURS) {
      const faits = new Set();
      const file = TABS.slice();
      while (file.length) {
        const tab = file.shift(); if (faits.has(tab)) continue; faits.add(tab);
        const o = await ouvrir(nav, { W, sombre: true, b: base(), url: '/?tab=' + tab });
        try {
          await pret(o.pg);
          await o.pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || getComputedStyle(d).display === 'none' || Number(getComputedStyle(d).opacity) === 0; }, null, { timeout: 15000 }).catch(() => {});
          await o.pg.waitForTimeout(900);
          const m = await o.pg.evaluate(mesurer, REF);
          // Les entrées de la colonne de gauche / barre du bas : chacune est un écran à parcourir.
          if (!process.env.ECRANS) for (const e of m.entrees) if (e && e !== 'journee' && !faits.has(e) && !file.includes(e)) file.push(e);
          if (m.ecran === 'journee') { console.log(`  · ${W} ${tab} : ouvre Ma journée (exclue)`); continue; }
          for (const s of m.sombres) trouve.push(`${W}\t${tab}\t${s.el}\t${s.c}${s.a < 1 ? ' @' + s.a : ''}\t${s.w}×${s.h}`);
          dit(m.nSombres === 0, `G1 ${W} ${tab} (${m.ecran || '?'}) : aucun fond plus sombre que ${REF}`, m.sombres.slice(0, 6).map((s) => `${s.el} ${s.c} ${s.w}×${s.h}`).join(' ¦ '));
          if (W < 600) dit(m.debord.length === 0, `D1 390 ${tab} : aucun bloc ne dépasse l'écran`, m.debord);
          // S1 · à l'ordinateur, la barre collée du haut APRÈS défilement : son fond, la bande de 32 px posée au-dessus d'elle
          //      (::before de design-v2.css, `--sv-haut`) et ce qui se voit en haut de la colonne — jamais plus sombre que la page.
          if (W >= 1024) {
            const s1 = await o.pg.evaluate(async (ref) => {
              const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
              const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
              const seuil = lum([1, 3, 5].map((i) => parseInt(ref.slice(i, i + 2), 16))) - 1e-6;
              const couleur = (t) => { const m = String(t || '').match(/[\d.]+/g); if (!m) return null; const v = m.map(Number); const f = /^color\(/.test(t) ? 255 : 1; return [v[0] * f, v[1] * f, v[2] * f, v.length > 3 ? v[3] : 1]; };
              const sc = [...document.querySelectorAll('.vrm-main, .n-coque-ecran, body, html')].concat([document.scrollingElement]).find((x) => x && x.scrollHeight > x.clientHeight + 40);
              if (sc) sc.scrollTop = 600;
              await new Promise((r) => setTimeout(r, 500));
              const vus = [];
              const b = document.querySelector('.vrm-main > .vrm-barre-haut');
              if (b) { vus.push(['barre', getComputedStyle(b).backgroundColor]); const p = getComputedStyle(b, '::before'); if (p.content && p.content !== 'none') vus.push(['barre::before', p.backgroundColor]); }
              const m = document.querySelector('.vrm-main'); const r = m ? m.getBoundingClientRect() : { left: 0, right: innerWidth };
              for (const y of [4, 24]) { const e = document.elementFromPoint((r.left + r.right) / 2, y); if (e) vus.push(['haut y=' + y + ' ' + (e.className || e.tagName).toString().slice(0, 40), getComputedStyle(e).backgroundColor]); }
              const sombres = vus.filter(([, t]) => { const c = couleur(t); return c && c[3] >= 0.5 && lum(c) < seuil; });
              return { defile: sc ? sc.scrollTop : 0, sombres, vus };
            }, REF);
            dit(s1.sombres.length === 0, `S1 ${W} ${tab} : la barre collée du haut, après défilement, n'est pas plus sombre que ${REF}`, s1);
            for (const [q, c] of s1.sombres) trouve.push(`${W}\t${tab}\t${q} (collée, après défilement)\t${c}\t—`);
          }
          if (m.nSombres || (W < 600 && m.debord.length)) await o.pg.screenshot({ path: path.join(SHOTS, `${tab}-${W}.png`) });
        } finally { await o.ctx.close(); }
      }
    }
  } finally { await nav.close(); srv.close(); }
  if (trouve.length) { const f = path.join(SHOTS, 'liste.tsv'); fs.writeFileSync(f, 'largeur\técran\télément\tcouleur\ttaille\n' + trouve.join('\n') + '\n'); console.log(`\nListe (${trouve.length}) : ${f}`); }
  console.log(ko ? `\n❌ gris-partout : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ gris-partout : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
