// ════════════════════════════════════════════════════════════════════════════
//  BANC « DÉCOUPE : VENTES › TOUTES, MÊME RENDU » (5 déc., découpe d'App.jsx, lot 1)
//
//  `VentesToutes` est sortie d'App.jsx dans src/ecrans/VentesToutes.jsx, chargée à la demande. Ce banc ouvre Ventes ›
//  Toutes et Ventes › Annulées à 390 (doigt) et 1512 (souris), clair et sombre, sur les données inventées du socle
//  `_a11y.cjs` (aucune fx/), et exige :
//   D1. la liste s'affiche (rangées `data-toutes-vente`) — le morceau à la demande est bien chargé et rendu ;
//   D2. aucune erreur de page ;
//   D3. l'empreinte de la liste (site|id de chaque rangée, dans l'ordre, et le texte visible) est écrite dans
//       BANC_EMPREINTE (un fichier JSON) : lancé sur l'arbre d'AVANT et d'APRÈS, les deux fichiers doivent être égaux.
//  Captures pleine page dans BANC_CAPTURES. BANC_PORT, BANC_DIST.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
const empreinte = {};

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  try {
    for (const largeur of [390, 1512]) for (const sombre of [false, true]) for (const onglet of ['toutes', 'annulees']) {
      const tel = largeur < 700;
      const T = `${tel ? '📱' : '🖥️'}${sombre ? '🌙' : '☀️'} ${onglet}`;
      await essaie(T, async () => {
        const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: 'ventes', attente: 6000 });
        try {
          const t = pg.locator(`[data-colis-onglet-choix="${onglet}"]`).filter({ visible: true }).first();
          await t.waitFor({ timeout: 60000 }); if (tel) await t.tap(); else await t.click();
          if (onglet === 'toutes') await pg.waitForSelector('[data-toutes-vente]', { timeout: 20000 });
          await pg.waitForTimeout(1500);
          await A.finirAnimations(pg).catch(() => {});
          const lignes = await pg.$$eval('[data-toutes-vente]', (l) => l.filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-toutes-vente') + '|' + e.getAttribute('data-toutes-id') + '|' + (e.innerText || '').replace(/\s+/g, ' ').trim()));
          empreinte[T] = lignes;
          if (onglet === 'toutes') dit(lignes.length > 0, `${T} D1 la liste s'affiche (${lignes.length} rangées)`);
          if (process.env.BANC_CAPTURES) await pg.screenshot({ path: `${process.env.BANC_CAPTURES}/decoupe-ventes-${onglet}-${largeur}-${sombre ? 'sombre' : 'clair'}.png`, fullPage: true });
          dit(!errs.length, `${T} D2 aucune erreur de page`, errs.slice(0, 2).join(' | '));
        } finally { await ctx.close(); }
      });
    }
  } finally { await b.close(); A.srv.close(); }
  if (process.env.BANC_EMPREINTE) fs.writeFileSync(process.env.BANC_EMPREINTE, JSON.stringify(empreinte, null, 1));
  const n = A.compte();
  console.log(`\n${n.ok} ✅ · ${n.ko} ❌`);
  process.exit(n.ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
