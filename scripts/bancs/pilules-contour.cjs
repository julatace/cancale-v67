require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  « CONTOUR ACTIF » (8 déc., Julien : « le moins de phrases possible », « que des boutons » ; style choisi : « Contour actif »)
//  Sur l'app RENDUE (iPhone 390 px, tactile ; sombre et clair), chaque PILULE (les filtres et les menus d'une rangée de
//  pilules : `.n-ad-puce`, `.n-i29-puce`, le choix de compte) et chaque ACTION SECONDAIRE (`.n-actions`, hors le plein) :
//   C1 la zone de toucher fait au moins 44 px de haut ;
//   C2 le dessin VU (le pseudo-élément qui porte le filet, sinon la pilule intérieure) fait 34 px, rond (rayon ≥ moitié) ;
//   C3 filet de 1 px, NEUTRE (aucune teinte : écart r/g/b ≤ 24, donc jamais orange), fond transparent quand elle n'est pas choisie ;
//   C4 texte 13 px, normal (400) ; choisie : 600 ;
//   C5 choisie : tuile éclaircie (encre à 8–35 %) + diode, texte à l'encre (20 déc. ; avant : PLEINE) ;
//   C6 un menu (le tri d'Annonces) porte un chevron de 12 px à 55 % ;
//   C7 il y a bien des pilules (≥ 3 par thème) et au moins une choisie — un banc sans objet ne passe pas.
//  On juge le RENDU (getComputedStyle, boîtes), jamais une classe. `ECRANS=cat_annonces,journee` ; `THEMES=sombre,clair` ;
//  `SHOTS=<dossier>` (captures à REGARDER) ; `BANC_DIST=<dist d'avant>` (rouge attendu sur main) ; `NAVIGATEUR=webkit`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { base, srv, PORT } = P;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = liste('ECRANS', 'cat_annonces,journee,achats');
const THEMES = liste('THEMES', 'sombre,clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? ' — ' + String(d).slice(0, 600) : '')); } };

// Dans la page : chaque pilule et action secondaire visible, ce qu'elle DESSINE.
const MESURE = () => {
  const rgb = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const visible = (el) => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[aria-hidden="true"], [hidden], [inert]'); };
  const dessin = (el) => {
    // Le dessin vit dans ::before s'il porte un filet ou un fond ; sinon dans l'élément lui-même ; sinon dans sa pilule intérieure.
    const b = getComputedStyle(el, '::before');
    const porte = (cs) => cs && (parseFloat(cs.borderTopWidth) > 0 || ((rgb(cs.backgroundColor) || {}).a > 0) || (cs.boxShadow && cs.boxShadow !== 'none'));
    if (b.content && b.content !== 'none' && porte(b)) return { ou: '::before', h: parseFloat(b.height), cs: b };
    const cs = getComputedStyle(el);
    if (porte(cs)) return { ou: 'bouton', h: el.getBoundingClientRect().height, cs };
    for (const c of el.querySelectorAll('span')) { const s = getComputedStyle(c); if (porte(s)) return { ou: 'interieur', h: c.getBoundingClientRect().height, cs: s }; }
    return { ou: 'rien', h: 0, cs };
  };
  const els = [...document.querySelectorAll('.vrm-main button.n-ad-puce, .vrm-main button.n-i29-puce, .vrm-main button.n-cc-bouton, .vrm-main .n-actions button[data-n-action]')]
    .filter((e) => visible(e) && e.getAttribute('data-n-variante') !== 'plein');
  return els.map((e) => {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), d = dessin(e), dc = d.cs;
    const choisie = e.getAttribute('aria-pressed') === 'true' || e.classList.contains('is-actif');
    const chev = e.matches('[data-ad-tri]') ? [...e.querySelectorAll('svg')].map((s) => { let o = 1, x = s; while (x && x !== e) { o *= Number(getComputedStyle(x).opacity); x = x.parentElement; } return { w: s.getBoundingClientRect().width, o: Math.round(o * 100) / 100 }; }) : null;
    return { quoi: (e.getAttribute('data-n-action') ? 'action:' + e.getAttribute('data-n-action') : '') + (e.getAttribute('data-ad-tri') ? 'tri' : '') + (e.getAttribute('data-fsc-choix') || e.getAttribute('data-fsc-site') || e.getAttribute('data-fp-site') || e.getAttribute('data-ad-puce') || e.getAttribute('data-fsc-ouvrir') || e.getAttribute('data-cc-bouton') || ''),
      texte: (e.textContent || '').trim().slice(0, 30), choisie, zone: Math.round(r.height * 10) / 10, ou: d.ou, h: Math.round(d.h * 10) / 10, rayon: parseFloat(dc.borderTopLeftRadius), filet: parseFloat(dc.borderTopWidth),
      couleurFilet: dc.borderTopColor, fond: dc.backgroundColor, police: parseFloat(cs.fontSize), poids: Number(cs.fontWeight), encre: cs.color, chev, fondBouton: cs.backgroundColor, imageBouton: cs.backgroundImage };
  });
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = base();
  const neutre = (c) => { const m = String(c).match(/\d+(\.\d+)?/g); if (!m) return false; const [r, g, bl] = m.map(Number); return Math.max(r, g, bl) - Math.min(r, g, bl) <= 24; };
  const egal = (c, [r, g, bl]) => { const m = String(c).match(/\d+(\.\d+)?/g); return !!m && Math.abs(m[0] - r) <= 1 && Math.abs(m[1] - g) <= 1 && Math.abs(m[2] - bl) <= 1 && (m[3] == null || Number(m[3]) > 0.98); };
  const transparent = (c) => /rgba\(0, 0, 0, 0\)|transparent/.test(String(c)) || /rgba\([^)]*,\s*0\)$/.test(String(c));
  console.log(`pilules-contour · ${NAVIGATEUR} · ${ECRANS.join(',')} · ${THEMES.join(',')}`);
  try {
    for (const theme of THEMES) {
      const sombre = theme === 'sombre'; const FOND = sombre ? [242, 242, 245] : [22, 24, 29], TEXTE = sombre ? [22, 24, 29] : [242, 242, 245];
      const toutes = [];
      for (const e of ECRANS) {
        const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: 390, sombre, b, url: '/?tab=' + e, dsf: 3 });
        try {
          await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(6000);
          const L = await pg.evaluate(MESURE); L.forEach((x) => { x.ecran = e; }); toutes.push(...L);
          console.log(`  · ${e}@${theme} : ${L.length} pilules (${L.filter((x) => x.choisie).length} choisies)`);
          if (process.env.SHOTS) {
            fs.mkdirSync(process.env.SHOTS, { recursive: true });
            await pg.screenshot({ path: path.join(process.env.SHOTS, `${e}-390-${theme}.png`) });
            const rangee = await pg.$('.vrm-main .n-ad-puces, .vrm-main .n-actions');
            if (rangee) await rangee.screenshot({ path: path.join(process.env.SHOTS, `${e}-390-${theme}-pilules.png`) }).catch(() => {});
          }
          if (erreurs.length) console.log('     erreurs : ' + erreurs.join(' | ').slice(0, 200));
        } finally { await ctx.close(); }
      }
      const T = (x) => `${x.ecran}/${x.quoi || x.texte}`;
      const mal = (f) => toutes.filter(f).map((x) => `${T(x)} ${JSON.stringify({ zone: x.zone, ou: x.ou, h: x.h, rayon: x.rayon, filet: x.filet, cf: x.couleurFilet, fond: x.fond, police: x.police, poids: x.poids, encre: x.encre })}`);
      dit(toutes.length >= 3 && toutes.some((x) => x.choisie), `C7 ${theme} : ${toutes.length} pilules vues, ${toutes.filter((x) => x.choisie).length} choisies`);
      let m = mal((x) => x.zone < 43.5); dit(!m.length, `C1 ${theme} : zone de toucher ≥ 44 px`, m.join(' ¦ '));
      m = mal((x) => Math.abs(x.h - 34) > 0.6 || x.rayon < x.h / 2 - 0.5); dit(!m.length, `C2 ${theme} : dessin de 34 px, rond`, m.join(' ¦ '));
      m = mal((x) => Math.abs(x.filet - 1) > 0.01 || !neutre(x.couleurFilet) || (!x.choisie && !transparent(x.fond))); dit(!m.length, `C3 ${theme} : filet neutre de 1 px, fond transparent`, m.join(' ¦ '));
      m = mal((x) => x.police !== 13 || x.poids !== (x.choisie ? 600 : 400)); dit(!m.length, `C4 ${theme} : texte 13 px, 400 (choisie 600)`, m.join(' ¦ '));
      // (20 déc., logo-extension-sites — Julien : plus de capsule pleine) choisie = TUILE ÉCLAIRCIE (l'encre du thème à 8–35 % sur le
      // bouton) + DIODE (radial-gradient), texte à l'encre du thème ; avant : pleine (FOND / TEXTE).
      const alpha = (c) => { const t = String(c); const m = t.match(/[\d.]+/g) || []; return /^color\(srgb/.test(t) || /^rgba/.test(t) ? Number(m[3] == null ? 1 : m[3]) : 1; };
      const clairete = (c) => { const m = (String(c).match(/[\d.]+/g) || []).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
      const encreOk = (c) => (sombre ? clairete(c) > 0.85 : clairete(c) < 0.15);   // l'encre du thème : claire en sombre, foncée en clair
      m = mal((x) => x.choisie && !(alpha(x.fondBouton) >= 0.08 && alpha(x.fondBouton) <= 0.35 && /radial-gradient/.test(x.imageBouton) && encreOk(x.encre))); dit(!m.length, `C5 ${theme} : choisie = tuile éclaircie + diode, texte à l'encre`, m.join(' ¦ '));
      const tri = toutes.filter((x) => x.quoi === 'tri');
      dit(tri.length > 0 && tri.every((x) => (x.chev || []).some((c) => Math.abs(c.w - 12) < 0.6 && Math.abs(c.o - 0.55) < 0.02)), `C6 ${theme} : le menu « tri » porte un chevron de 12 px à 55 %`, JSON.stringify(tri.map((x) => x.chev)));
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} pilules-contour : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
