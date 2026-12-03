require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA CARTE D'UN ACHAT À RETIRER DIT QUE SON CODE N'EST PAS LU » (3 déc., chasse aux défauts visibles)
//
//  Défaut vu à 390 px, Achats : au bas de chaque carte « À retirer » dont le code de retrait n'est pas lu, un « — »
//  seul, sous un trait, sans titre de colonne au-dessus (c'est le tableau de l'ordinateur qui porte « Code de retrait »).
//  Le « pas su » ne se disait pas.
//
//  Ce que le banc juge (390 tactile, sombre, base inventée `_base-volume`) : chaque code pas lu visible sur une carte
//  (`.ak-carte-tel [data-achat-code-vide]`) porte un TEXTE (au moins une lettre), jamais un tiret seul ; et la colonne du
//  tableau de l'ordinateur garde son « — » (le titre de colonne le situe) — 1512.
//
//    node scripts/bancs/achats-carte-code.cjs          (BANC_DIST=…)
// ════════════════════════════════════════════════════════════════════════════
const P = require('./design-passe.cjs');
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const fautes = []; let cartes = 0, cellules = 0;
  for (const W of [390, 1512]) {
    let o;
    try {
      o = await P.ouvrir(nav, { W, sombre: true, b: P.base(), url: '/?tab=achats' });
      await P.pret(o.pg); await o.pg.waitForTimeout(1500);
      const r = await o.pg.evaluate(() => {
        const vus = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).map((e) => (e.textContent || '').trim());
        return { cartes: vus('.ak-carte-tel [data-achat-code-vide]'), tableau: vus('[data-achat-code-vide]:not(.ak-carte-tel *)') };
      });
      if (W === 390) {
        cartes += r.cartes.length;
        const muets = r.cartes.filter((t) => !/\p{L}/u.test(t));
        console.log(`${muets.length ? '✗' : '✓'} 390 : ${r.cartes.length} carte(s) au code pas lu · ${muets.length} muette(s)${r.cartes[0] ? ' · ex. « ' + r.cartes[0] + ' »' : ''}`);
        if (muets.length) fautes.push(`390 : ${muets.length} carte(s) ne disent que « ${muets[0]} »`);
      } else {
        cellules += r.tableau.length;
        console.log(`· 1512 : ${r.tableau.length} cellule(s) « Code de retrait » pas lue(s) (ex. « ${r.tableau[0] || ''} »)`);
      }
      if (o.erreurs.length) { console.log('   erreurs JS :', o.erreurs.slice(0, 2).join(' | ')); fautes.push(`${W} erreur JS`); }
    } catch (e) { console.log('ÉCHEC', W, String(e.message || e).slice(0, 160)); fautes.push(`${W} échec`); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close();
  if (!cartes) { console.log('✗ ROUGE — aucune carte au code pas lu (la base ne sert plus d’achat à retirer ?)'); process.exit(1); }
  console.log(fautes.length ? `✗ ROUGE — ${fautes.join(' · ')}` : `✓ VERT — ${cartes} carte(s), le « pas lu » se dit (tableau : ${cellules} cellule(s))`);
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
