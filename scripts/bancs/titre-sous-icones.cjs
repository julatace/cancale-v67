require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LE PETIT TITRE N'EST JAMAIS SOUS LES ICÔNES (4 déc., style-ile) — capture iPhone de Julien : page défilée, le petit titre
//  « Aujourd'hui » de la barre était dessiné SUR le scanner (« Aujourd'h[icône]i »). Les quatre ronds de droite (scanner, loupe,
//  messages, profil) dépassaient leur colonne `1fr` et débordaient à gauche, sur le titre (src/natif/natif.css `.n-barre-titre`).
//  L'app RENDUE (dist/), Aujourd'hui du design natif, la base INVENTÉE de design-passe (aucune donnée réelle : dépôt public).
//  À 320, 375 et 390 px, clair et sombre, page défilée (titre réduit montré) :
//    T1 le petit titre est montré (`data-n-reduit`, opacité) — sinon le contrôle ne jugerait rien ;
//    T2 aucune ligne du petit titre (Range) ne touche un bouton, un lien ou une icône de la barre ;
//    T3 le petit titre reste dans l'écran.
//  `MUTATION=colonnes` remet les colonnes d'avant (`minmax(0, 1fr)` à droite) : T2 doit rougir ; `MUTATION=chevauche` (tête v3) pose
//  les ronds sur le titre : T2 doit rougir.
//  `BANC_DIST=<dist>` juge un autre build ; `SHOTS=<dossier>` garde les captures.
//    node scripts/bancs/titre-sous-icones.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { baseCapture, ouvrir } = require('./aujourdhui-moins-texte.cjs');
const SHOTS = process.env.SHOTS || '', MUT = process.env.MUTATION || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => P.chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseCapture();
  try {
    for (const sombre of [true, false]) {
      const { ctx, pg } = await ouvrir(nav, { W: 390, sombre, style: '', b });
      for (const W of [390, 375, 320]) {
        const T = `${W}-${sombre ? 'sombre' : 'clair'}`;
        console.log(`── ${T}`);
        await pg.setViewportSize({ width: W, height: 844 });
        await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); if (m) m.scrollTop = 600; });
        await pg.waitForFunction(() => { const t = document.querySelector('.vrm-main .n-barre-titre[data-n-reduit] .n-barre-centre'); return !!t && Number(getComputedStyle(t).opacity) > 0.9; }, null, { timeout: 8000 }).catch(() => {});
        if (MUT === 'chevauche') await pg.evaluate(() => { for (const d of document.querySelectorAll('.n-v3-tete .n-barre-droite')) d.style.setProperty('margin-left', '-120px', 'important'); });   // la tête v3 : les ronds posés sur le titre ⇒ T2 rougit
        if (MUT === 'colonnes') await pg.evaluate(() => { for (const h of document.querySelectorAll('.n-barre-titre')) h.style.setProperty('grid-template-columns', 'minmax(0, 1fr) minmax(0, auto) minmax(0, 1fr)', 'important'); });
        await pg.waitForTimeout(300);
        const r = await pg.evaluate(() => {
          const barre = [...document.querySelectorAll('.vrm-main .n-barre-titre')].find((h) => h.getClientRects().length);
          if (!barre) return null;
          // (8 déc., onglets v3) La tête v3 n'a plus de petit titre : LE titre (32/700) vit dans la barre, à côté des ronds, à toute
          // position de défilement — c'est lui qui ne doit jamais toucher une icône.
          const v3 = barre.matches('.n-v3-tete');
          const centre = v3 ? barre.querySelector('h1.n-v3-titre') : barre.querySelector('.n-barre-centre');
          const vu = !!centre && (v3 || barre.hasAttribute('data-n-reduit')) && Number(getComputedStyle(centre).opacity) > 0.5 && /\S/.test(centre.textContent || '');
          const coupe = (a, k) => Math.min(a.right, k.right) - Math.max(a.left, k.left) > 0.5 && Math.min(a.bottom, k.bottom) - Math.max(a.top, k.top) > 0.5;
          const icones = [...barre.querySelectorAll('.n-barre-droite :is(button, a, svg, img, [role="button"]), .n-barre-gauche :is(button, a, svg, img, [role="button"])')]
            .filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
          const fautes = [], dehors = [];
          const it = document.createTreeWalker(centre, NodeFilter.SHOW_TEXT);
          for (let n = it.nextNode(); n; n = it.nextNode()) {
            if (!/\S/.test(n.nodeValue)) continue;
            const rg = document.createRange(); rg.selectNodeContents(n);
            // (5 déc.) Le texte ABRÉGÉ (« Aujou… », overflow + ellipse) : seule la part VISIBLE compte — la boîte du texte rognée par
            // chaque ancêtre (jusqu'à la barre) qui coupe ce qui déborde. Avant, le texte entier (caché compris) était jugé.
            const clip = (() => { let c = { left: -1e9, right: 1e9, top: -1e9, bottom: 1e9 }; for (let e = n.parentElement; e && e !== barre.parentElement; e = e.parentElement) { const st = getComputedStyle(e); if (st.overflowX !== 'visible' || st.textOverflow === 'ellipsis') { const r = e.getBoundingClientRect(); c = { left: Math.max(c.left, r.left), right: Math.min(c.right, r.right), top: Math.max(c.top, r.top), bottom: Math.min(c.bottom, r.bottom) }; } } return c; })();
            for (const q0 of rg.getClientRects()) {
              const q = { left: Math.max(q0.left, clip.left), right: Math.min(q0.right, clip.right), top: Math.max(q0.top, clip.top), bottom: Math.min(q0.bottom, clip.bottom) };
              q.width = q.right - q.left;
              if (q.width < 1) continue;
              for (const k of icones) if (coupe(q, k.getBoundingClientRect())) fautes.push(`« ${n.nodeValue.trim()} » ${Math.round(q.left)}–${Math.round(q.right)} sous ${k.getAttribute('aria-label') || k.tagName} ${Math.round(k.getBoundingClientRect().left)}–${Math.round(k.getBoundingClientRect().right)}`);
              if (q.left < -0.5 || q.right > innerWidth + 0.5) dehors.push(`${Math.round(q.left)}–${Math.round(q.right)}`);
            }
          }
          return { vu, titre: (centre && centre.textContent || '').trim(), icones: icones.length, fautes: [...new Set(fautes)], dehors };
        });
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `titre-${T}${MUT ? '-' + MUT : ''}.png`), clip: { x: 0, y: 0, width: W, height: 140 } }); }
        if (!dit(!!r && r.vu && r.icones >= 2, `T1 ${T} : le petit titre est montré, page défilée (${r ? r.icones : 0} icônes dans la barre)`, r)) continue;
        dit(!r.fautes.length, `T2 ${T} : « ${r.titre} » ne passe sous aucune icône`, r.fautes);
        dit(!r.dehors.length, `T3 ${T} : le petit titre reste dans l'écran`, r.dehors);
      }
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc titre-sous-icones${MUT ? ` (MUTATION=${MUT})` : ''} : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
