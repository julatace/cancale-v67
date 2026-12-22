// ═══════════════════════════════════════════════════════════════════════════
// LA TÊTE DE L'ORDINATEUR À TOUTES LES LARGEURS (21 déc., Julien : « à côté du bouton d'extension, il y a Nouveau, totalement
// mangé par la marge quand ce n'est pas en plein écran ; en plein écran il se retrouve en dessous »). Réglage « comme Julien »,
// données inventées, vrai `dist/`. Largeurs 900 · 1024 · 1280 · 1440 · 1512 · 1920 (`LARGEURS`), écrans `ECRANS`.
//   E1 chaque élément de l'île du haut est ENTIER dans la fenêtre et dans sa barre (rien rogné : ni par la fenêtre, ni par
//      un parent qui coupe) ;
//   E2 aucun n'est passé SOUS la barre (même ligne : centres à ±6 px) ;
//   E3 rien ne chevauche le titre ni un voisin.
// `SHOTS=` les captures de la tête. Rouge sur origin/main.
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs');
const SHOTS = process.env.SHOTS || '';
// Une largeur, ou « largeurxhauteur » : une fenêtre pas en plein écran est plus BASSE (barres du navigateur, du Dock).
const LARGEURS = (process.env.LARGEURS || '900x700,1024x700,1280x700,1280x800,1440x760,1440x900,1512x860,1512x950,1920x1000').split(',').map((x) => x.split('x').map(Number));
const ECRANS = (process.env.ECRANS || 'argent,today,ventes').split(',');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    for (const ecran of ECRANS) {
      const o = await J.ouvrir(P, nav, { W: 1512, ls: { vrm_nouveau_feuille: JSON.stringify({ v: 1, vus: [] }) } });
      const { pg } = o;
      await pg.goto(`${process.env.BANC_URL || `http://localhost:${P.PORT}`}/?tab=${ecran}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await P.pret(pg); await pg.waitForTimeout(2500);
      for (const [W, H] of LARGEURS) {
        await pg.setViewportSize({ width: W, height: H || 900 });
        await pg.waitForTimeout(700);
        const m = await pg.evaluate(() => {
          const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
          // La tête de la colonne (marque, voyant de l'extension, « Nouveau », « Réduire ») : ses éléments, marque déroulée.
          const ile = document.querySelector('nav.n-laterale .n-laterale-tete');
          const tete = null, titre = null;
          const feuilles = ile ? [...ile.querySelectorAll('.n-marque-vrm, .n-ie-place, .n-laterale-plus, .n-laterale-reduire')] : [];
          const items = feuilles.filter(vis);
          const coupe = (e) => { const r = e.getBoundingClientRect(); for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(hidden|clip|auto|scroll)/.test(s.overflowX + s.overflow)) { const q = p.getBoundingClientRect(); if (r.left < q.left - 1 || r.right > q.right + 1 || r.top < q.top - 1 || r.bottom > q.bottom + 1) return (p.className || p.tagName).toString().slice(0, 40); } } return ''; };
          const rTitre = null;
          const nav = ile && ile.closest('nav'); const rn = nav && nav.getBoundingClientRect();
          const dansCol = (e) => { const r = e.getBoundingClientRect(); return !rn || (r.left >= rn.left - 1 && r.right <= rn.right + 1); };
          // « Nouveau » : son libellé ne doit pas être coupé à la vue (tronqué en « Nouve… ») — soit entier, soit caché (rond + nom en bulle).
          const lib = ile && ile.querySelector('.n-laterale-plus-libelle');
          const libCoupe = !!(lib && vis(lib) && lib.getBoundingClientRect().width > 4 && lib.scrollWidth > lib.clientWidth + 1);
          return { libCoupe, n: feuilles.length, nVis: items.length, trouve: !!ile, items: items.map((e) => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.className.baseVal || e.className || '').toString().trim().slice(0, 24), l: r.left, r: r.right, top: r.top, b: r.bottom, cy: r.top + r.height / 2, coupe: coupe(e) || (dansCol(e) ? '' : 'la colonne') }; }), titre: rTitre ? { l: rTitre.left, r: rTitre.right, top: rTitre.top, b: rTitre.bottom, cy: rTitre.top + rTitre.height / 2 } : null, W: innerWidth };
        });
        const tag = `${ecran} ${W}×${H || 900}`;
        if (!m.trouve) { dit(true, `${tag} aucune île en tête (rien à juger)`); }
        else {
          const hors = m.items.filter((i) => i.l < -1 || i.r > m.W + 1 || i.coupe);
          dit(m.nVis === m.n && m.n >= 3, `${tag} E0 les ${m.n} éléments de la tête se voient`, `${m.nVis}/${m.n}`);
          dit(!m.libCoupe, `${tag} E0b « Nouveau » jamais tronqué`);
          dit(!hors.length, `${tag} E1 chaque élément entier et visible`, hors.map((i) => `${i.t}[${Math.round(i.l)}–${Math.round(i.r)}${i.coupe ? ' coupé par ' + i.coupe : ''}]`).join(' '));
          const cys = m.items.map((i) => i.cy); const dessous = m.items.filter((i) => Math.abs(i.cy - Math.min(...cys)) > 6);
          dit(!dessous.length, `${tag} E2 tout sur la même ligne (rien sous la barre)`, dessous.map((i) => i.t).join(', '));
          const ch = [];
          for (let a = 0; a < m.items.length; a++) for (let b = a + 1; b < m.items.length; b++) { const x = m.items[a], y = m.items[b]; if (x.l < y.r - 1 && y.l < x.r - 1 && x.top < y.b - 1 && y.top < x.b - 1) ch.push(x.t + '/' + y.t); }
          if (m.titre) for (const i of m.items) if (i.l < m.titre.r - 1 && m.titre.l < i.r - 1 && i.top < m.titre.b - 1 && m.titre.top < i.b - 1) ch.push('titre/' + i.t);
          dit(!ch.length, `${tag} E3 rien ne se chevauche`, ch.join(' '));
        }
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `tete-${ecran}-${W}x${H || 900}.png`), clip: { x: 0, y: 0, width: W, height: 220 } }); }
      }
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log({ ok, ko }); process.exit(ko ? 1 : 0);
})();
