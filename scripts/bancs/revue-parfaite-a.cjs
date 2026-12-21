require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════
//  BANC « REVUE PARFAITE A » (15 déc. — Julien : « il ne peut pas y avoir le moindre bug ») — Aujourd'hui, Ventes, Colis,
//  Achats et leurs liens. Base INVENTÉE (`_base-volume`, design-passe.cjs), vrai `dist/` (`BANC_DIST=` pour un autre build),
//  390 tactile et 1512 souris. Chaque contrôle a échoué sur le build d'avant (docs/passation/2026-12-15-revue-parfaite-a.md).
//    A1 `?tab=inventory` (l'ancien Inventaire, retiré du menu le 11 nov.) ouvre le Stock, jamais Aujourd'hui ;
//    A2 Ventes · Leboncoin : une vente Leboncoin LUE (finalisée, sans date de capture `at`) ⇒ « Aucun colis Leboncoin à
//       envoyer », jamais « Colis Leboncoin : pas encore lus » (`data-lbc-colis-vide="lu"`) ;
//    A4 Achats (1512) : (20 déc.) plus de « Photos · Liste » (Julien : « laisse en liste tout le temps ») — aucune capsule, le tableau rendu ;
//    A3 aucun écran tombé sur le garde-fou, aucune erreur de page.
// ════════════════════════════════════════════════════════════════════════
const path = require('path');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design que voit le vendeur (sans lui, _garde-reseau sert le DOM d'avant le 17 nov.)
const P = require('./design-passe.cjs');
let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 300) : '')); } };
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      // A1
      { const b = P.base(); const o = await P.ouvrir(nav, { W, sombre: false, b, url: '/?tab=inventory' }); await P.pret(o.pg); await o.pg.waitForTimeout(2500);
        const r = await o.pg.evaluate(() => ({ url: location.search, garage: !!document.querySelector('.vrm-main [data-stock-ecran], .vrm-main [data-garage], [data-ecran="garage"]'), titre: (document.querySelector('.vrm-main h1') || {}).textContent || '', garde: /n.a pas pu s.afficher/.test(document.body.innerText) }));
        dit(/stock/i.test(r.titre) && !/aujourd/i.test(r.titre) && !r.garde, `A1 ${W} : ?tab=inventory ouvre le Stock (titre « ${r.titre.trim()} »)`, JSON.stringify(r));
        dit(!o.erreurs.length, `A3 ${W} : inventory sans erreur de page`, o.erreurs.join(' | '));
        await o.ctx.close(); }
      // A4
      if (W >= 760) { const b = P.base(); const o = await P.ouvrir(nav, { W, sombre: false, b, url: '/?tab=achats' }); await P.pret(o.pg); await o.pg.waitForTimeout(3000);
        const r = await o.pg.evaluate(() => ({ capsule: [...document.querySelectorAll('.av3-vue, [data-av-vue], [data-av-vue-choix]')].filter((e) => e.getClientRects().length).length,
          table: !!document.querySelector('.av3-tt[role="table"]') }));
        await o.pg.screenshot({ path: path.join(P.SHOTS, `revue-a-achats-${W}.png`), clip: { x: 900, y: 0, width: W - 900, height: 200 } });
        dit(r.capsule === 0 && r.table, `A4 ${W} : Achats, aucun « Photos · Liste », le tableau rendu`, JSON.stringify(r));
        dit(!o.erreurs.length, `A3 ${W} : Achats sans erreur de page`, o.erreurs.join(' | '));
        await o.ctx.close(); }
      // A2
      { const b = P.base();
        b.rows.push({ id: 'lbc_ventes', data: { updatedAt: new Date().toISOString(), ventes: { 'lbc-9001': { txId: 'lbc-9001', itemId: '88001', isSeller: true, title: 'Basket exemple 42', price: 4500, parcelColor: 'finished', stepLabel: 'Vente finalisée' } } } });
        const o = await P.ouvrir(nav, { W, sombre: false, b, url: '/?tab=ventes&site=leboncoin' }); await P.pret(o.pg); await o.pg.waitForTimeout(3500);
        const r = await o.pg.evaluate(() => { const v = document.querySelector('[data-lbc-colis-vide]'); return { etat: v ? v.getAttribute('data-lbc-colis-vide') : null, texte: v ? v.textContent.trim() : '', garde: /n.a pas pu s.afficher/.test(document.body.innerText) }; });
        await o.pg.screenshot({ path: path.join(P.SHOTS, `revue-a-lbc-${W}.png`) });
        dit(r.etat === 'lu' && !/pas encore lu/i.test(r.texte) && !r.garde, `A2 ${W} : une vente Leboncoin lue ⇒ « lu » (${r.etat} · « ${r.texte} »)`);
        dit(!o.erreurs.length, `A3 ${W} : Ventes · Leboncoin sans erreur de page`, o.erreurs.join(' | '));
        await o.ctx.close(); }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(ko ? `\n❌ revue-parfaite-a : ${ko} rouge(s), ${ok} verts` : `\n✅ revue-parfaite-a : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
