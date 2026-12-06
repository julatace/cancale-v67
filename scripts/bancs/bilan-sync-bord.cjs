// ════════════════════════════════════════════════════════════════════════════
//  BANC « DONNÉES · VOIR LE DÉTAIL » PAS COUPÉ (29 nov. 2026, lot finitions-29)
//
//  `BilanSynchronisation` (src/BilanSynchronisation.jsx) se montre en tête de Paramètres › Comptes eBay et de
//  Leboncoin. Son résumé est une rangée flex de 44–48 px dont AUCUNE règle ne centrait le texte : « Données  Voir le
//  détail » collé au bord du haut, la carte semblait rognée (390 et 1512, clair et sombre). Ce banc le MESURE sur
//  les données inventées du socle `_a11y.cjs` (aucune fx/) :
//   B1. le texte du résumé est centré dans sa rangée (± 3 px) et ne touche pas son bord du haut (≥ 6 px) ;
//   B2. le résumé tient dans sa carte et la carte dans la fenêtre (aucun débordement à droite ni à gauche) ;
//   B3. aucune erreur de page.
//  BANC_PORT, BANC_DIST, BANC_CAPTURES ; `node scripts/bancs/bilan-sync-bord.cjs`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
const PAGES = [
  { nom: 'Comptes eBay', url: '?tab=plat_ebay&section=compte' },
];

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  try {
    for (const largeur of [390, 1512]) for (const sombre of [false, true]) for (const P of PAGES) {
      const T = `${largeur < 700 ? '📱' : '🖥️'}${sombre ? '🌙' : '☀️'} ${P.nom}`;
      await essaie(T, async () => {
        const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, url: P.url, attente: 6000 });
        try {
          await pg.waitForSelector('[data-bilan-synchronisation] > summary', { timeout: 30000 });
          await pg.waitForTimeout(800);
          const m = await pg.evaluate(() => {
            const d = [...document.querySelectorAll('[data-bilan-synchronisation]')].find((e) => e.getClientRects().length);
            const s = d.querySelector(':scope > summary');
            const rs = s.getBoundingClientRect(), rd = d.getBoundingClientRect();
            // Les boîtes des TEXTES (une rangée flex étire ses enfants : on mesure les glyphes, pas les boîtes).
            const lignes = []; const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
            for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); lignes.push(...[...r.getClientRects()].filter((x) => x.width > 0 && x.height > 0)); }
            const haut = Math.min(...lignes.map((x) => x.top)), bas = Math.max(...lignes.map((x) => x.bottom));
            return { sHaut: rs.top, sBas: rs.bottom, sG: rs.left, sD: rs.right, dG: rd.left, dD: rd.right, dHaut: rd.top, dBas: rd.bottom, tHaut: haut, tBas: bas, vw: document.documentElement.clientWidth };
          });
          const ecart = Math.abs((m.tHaut + m.tBas) / 2 - (m.sHaut + m.sBas) / 2);
          dit(ecart <= 3 && m.tHaut - m.sHaut >= 6, `${T} · B1 le texte est centré dans sa rangée, loin du bord du haut`, JSON.stringify({ ecart: Math.round(ecart * 10) / 10, auBord: Math.round(m.tHaut - m.sHaut) }));
          dit(m.sG >= m.dG - 0.5 && m.sD <= m.dD + 0.5 && m.sHaut >= m.dHaut - 0.5 && m.sBas <= m.dBas + 0.5 && m.dG >= -0.5 && m.dD <= m.vw + 0.5, `${T} · B2 le résumé tient dans sa carte, la carte dans la fenêtre`, JSON.stringify(m));
          await A.capture(pg, `bilan-sync-${largeur}-${sombre ? 'sombre' : 'clair'}`);
          dit(errs.length === 0, `${T} · B3 aucune erreur de page`, errs.slice(0, 2).join(' | '));
        } finally { await ctx.close(); }
      });
    }
  } finally { await b.close(); A.srv.close(); }
  const n = A.compte();
  console.log(`\n${n.ok} ✅ · ${n.ko} ❌ — captures : ${A.CAPTURES}`);
  process.exit(n.ko ? 1 : 0);
}
main();
