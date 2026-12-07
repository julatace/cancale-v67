require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE PETIT TITRE NE PASSE PAS SOUS LES ICÔNES » (3 déc., chasse aux défauts visibles)
//
//  Défaut vu à 390 px : une fois l'écran défilé, le petit titre centré de la barre (`.n-barre-centre`) s'écrivait SOUS
//  les icônes de droite — « Aujourd’[icône]hui », « Mes comp[icône]tes ». La colonne de droite de la grille
//  (`minmax(0, 1fr)`) se laissait écraser sous la largeur de ses icônes, qui débordaient alors sur le titre.
//
//  Ce que le banc juge, sur l'app RENDUE (390 tactile ET 1512, sombre, base inventée `_base-volume`) : sur chaque écran
//  défilé jusqu'à ce que la barre soit réduite (`data-n-reduit`), la boîte du petit titre ne recouvre AUCUN bouton ni
//  lien de la même barre (> 1 px), et le titre reste lisible (au moins 40 px de large). Un écran dont la barre ne se
//  réduit pas est rapporté, pas jugé.
//  Et, page EN HAUT (petit titre invisible) : le mot du bouton retour se lit en entier — le petit titre caché gardait sa
//  place et coupait « Paramètres » en « Par… » (Connexions de l'extension, 390 px).
//
//    (6 déc.) Le chevauchement est aussi jugé par `barre-titre-chevauche` (main, 4 déc.) ; ce banc garde le mot du retour.
//    node scripts/bancs/barre-retour-mot.cjs          (BANC_DIST=… pour juger un autre build)
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const ECRANS = [
  ['journee', '/?tab=journee'], ['annonces', '/?tab=annonces'], ['ventes', '/?tab=ventes'], ['menu', '/?tab=menu'],
  ['mes-comptes', '/?tab=vintedaccounts'], ['argent', '/?tab=argent'], ['parametres', '/?tab=settings'],
  ['connexions', '/?tab=connexions'],
];
function retours() {
  const out = [];
  for (const l of document.querySelectorAll('.n-barre-titre:not([data-n-reduit]) .n-barre-retour-libelle')) {
    if (!l.getBoundingClientRect().width) continue;
    out.push({ mot: (l.textContent || '').trim(), coupe: l.scrollWidth > l.clientWidth + 1 });
  }
  return out;
}
function juger() {
  const out = [];
  for (const b of document.querySelectorAll('.n-barre-titre[data-n-reduit]')) {
    const c = b.querySelector('.n-barre-centre');
    if (!c || !(c.textContent || '').trim()) continue;
    const rc = c.getBoundingClientRect();
    if (rc.width === 0 || rc.height === 0) continue;
    const titre = c.textContent.trim();
    const touche = [];
    for (const x of b.querySelectorAll('button, a[href], [role="button"]')) {
      if (c.contains(x)) continue;
      const r = x.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(x).visibility === 'hidden') continue;
      const dx = Math.min(r.right, rc.right) - Math.max(r.left, rc.left);
      const dy = Math.min(r.bottom, rc.bottom) - Math.max(r.top, rc.top);
      if (dx > 1 && dy > 1) touche.push((x.getAttribute('aria-label') || x.textContent || x.className || '?').trim().slice(0, 30) + ` (${Math.round(dx)} px)`);
    }
    out.push({ titre, largeur: Math.round(rc.width), touche });
  }
  return out;
}
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const fautes = []; let juges = 0;
  for (const W of LARGEURS) for (const [nom, url] of ECRANS) {
    let o;
    try {
      o = await P.ouvrir(nav, { W, sombre: true, b: P.base(), url });
      await P.pret(o.pg); await o.pg.waitForTimeout(1500);
      for (const r of await o.pg.evaluate(retours)) {
        juges++;
        console.log(`${r.coupe ? '✗' : '✓'} ${nom}-${W} retour « ${r.mot} »${r.coupe ? ' COUPÉ (page en haut)' : ''}`);
        if (r.coupe) fautes.push(`${nom}-${W} retour « ${r.mot} » coupé`);
      }
      let barres = [];
      for (let i = 0; i < 6 && !barres.length; i++) {
        await o.pg.evaluate(() => {
          const c = [...document.querySelectorAll('.n-coque-ecran, .n-poussee, .vrm-main, [data-n-defile]')].filter((x) => x.scrollHeight > x.clientHeight + 40);
          for (const x of c) x.scrollTop += 260;
          window.scrollBy(0, 260);
        });
        await o.pg.waitForTimeout(500);
        barres = await o.pg.evaluate(juger);
      }
      if (!barres.length) { console.log(`· ${nom}-${W} : barre jamais réduite (pas jugé)`); continue; }
      for (const b of barres) {
        juges++;
        const mal = b.touche.length || b.largeur < 40;
        console.log(`${mal ? '✗' : '✓'} ${nom}-${W} « ${b.titre} » ${b.largeur} px${b.touche.length ? ' · recouvre : ' + b.touche.join(', ') : ''}`);
        if (mal) fautes.push(`${nom}-${W} « ${b.titre} »`);
      }
      if (o.erreurs.length) { console.log('   erreurs JS :', o.erreurs.slice(0, 2).join(' | ')); fautes.push(`${nom}-${W} erreur JS`); }
    } catch (e) { console.log('ÉCHEC', nom, W, String(e.message || e).slice(0, 160)); fautes.push(`${nom}-${W} échec`); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close();
  if (!juges) { console.log('✗ ROUGE — aucune barre réduite jugée'); process.exit(1); }
  console.log(fautes.length ? `✗ ROUGE — ${fautes.length} : ${fautes.join(' · ')}` : `✓ VERT — ${juges} barres réduites, aucun titre sous une icône`);
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
