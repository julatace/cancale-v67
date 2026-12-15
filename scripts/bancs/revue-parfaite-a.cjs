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
//    A4 Litiges et retours (390) : la carte et les segments à la gouttière du titre (22), pas à 44 (double marge) ;
//    A5 Achats (≥ 600 px) : « Chiffres ▾ » DANS la carte des chiffres (il dépassait au-dessus du bord, top −16 px), et la carte
//       prend la ligne entière comme les rangées dessous (elle s'arrêtait à 720 px) ;
//    A3 aucun écran tombé sur le garde-fou, aucune erreur de page.
// ════════════════════════════════════════════════════════════════════════
const path = require('path');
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
      { const b = P.base(); const o = await P.ouvrir(nav, { W, sombre: false, b, url: '/?tab=litiges' }); await P.pret(o.pg); await o.pg.waitForTimeout(3000);
        const r = await o.pg.evaluate(() => { const g = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().left) : null; }; const lit = document.querySelector('.vrm-lit'); let enfant = null; if (lit) { const cs = getComputedStyle(lit); enfant = Math.round(lit.getBoundingClientRect().left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)); } return { h1: g('.vrm-main h1'), contenu: enfant }; });
        await o.pg.screenshot({ path: path.join(P.SHOTS, `revue-a-litiges-${W}.png`) });
        dit(r.h1 != null && r.contenu != null && Math.abs(r.h1 - r.contenu) <= 2, `A4 ${W} : Litiges, le contenu à la gouttière du titre (titre ${r.h1}, contenu ${r.contenu})`);
        await o.ctx.close(); }
      // A5
      if (W >= 600) { const b = P.base(); const o = await P.ouvrir(nav, { W, sombre: false, b, url: '/?tab=achats' }); await P.pret(o.pg); await o.pg.waitForTimeout(3000);
        const r = await o.pg.evaluate(() => { const c = document.querySelector('[data-carte-stats="achats"]'); const m = c && c.querySelector('[data-carte-modifier]'); const h = c && c.closest('.vrm-achats');
          if (!c || !m || !h) return { manque: true, c: !!c, m: !!m, h: !!h };
          const rc = c.getBoundingClientRect(), rm = m.getBoundingClientRect(), rh = h.getBoundingClientRect(), cs = getComputedStyle(h);
          return { carte: [rc.left, rc.top, rc.right, rc.bottom].map(Math.round), bouton: [rm.left, rm.top, rm.right, rm.bottom].map(Math.round), droite: Math.round(rh.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth)) }; });
        await o.pg.screenshot({ path: path.join(P.SHOTS, `revue-a-achats-${W}.png`) });
        const dedans = r.carte && r.bouton[0] >= r.carte[0] - 1 && r.bouton[1] >= r.carte[1] - 1 && r.bouton[2] <= r.carte[2] + 1 && r.bouton[3] <= r.carte[3] + 1;
        dit(!!dedans, `A5 ${W} : Achats, « Chiffres » dans sa carte`, JSON.stringify(r));
        dit(r.carte && Math.abs(r.carte[2] - r.droite) <= 4, `A5 ${W} : Achats, la carte des chiffres prend la ligne (bord ${r.carte && r.carte[2]}, ligne ${r.droite})`, JSON.stringify(r));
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
