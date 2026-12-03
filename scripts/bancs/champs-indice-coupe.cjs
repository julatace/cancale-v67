require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC « UN INDICE DE CHAMP TROP LONG FINIT PAR … , JAMAIS COUPÉ NET » (3 déc., chasse aux défauts visibles)
//
//  Défaut vu à 390 px : les indices des champs de recherche étaient coupés net au bord du champ, au milieu d'un mot —
//  « Chercher : papier, URSSAF, numé » (Paramètres), « Rechercher un achat, un N°, un » (Achats), « N°, pseudo, suivi »
//  (la loupe). On ne voyait pas qu'il manquait la suite.
//
//  Ce que le banc juge (390 tactile, sombre, base inventée `_base-volume`) : sur chaque écran, chaque champ visible et
//  VIDE dont l'indice (placeholder) est plus large que sa place (mesuré au canevas avec la police calculée du champ)
//  porte `text-overflow: ellipsis` — l'indice finit alors par « … ». Un champ qui a le FOCUS (la loupe s'ouvre curseur
//  dedans) n'est pas jugé : Chromium n'y dessine pas les « … » (comportement du navigateur, rapporté seulement).
//
//    node scripts/bancs/champs-indice-coupe.cjs          (BANC_DIST=…)
// ════════════════════════════════════════════════════════════════════════════
const P = require('./design-passe.cjs');
const ECRANS = [
  ['parametres', '/?tab=settings'], ['achats', '/?tab=achats'], ['ventes', '/?tab=ventes'], ['annonces', '/?tab=annonces'],
  ['messages', '/?tab=messages'], ['emails', '/?tab=emails'], ['loupe', '/?tab=journee'],
];
function juger() {
  const cv = document.createElement('canvas').getContext('2d');
  const out = [];
  for (const i of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (i.value || !i.getClientRects().length) continue;
    const focus = i === document.activeElement;
    const r = i.getBoundingClientRect(); if (r.width < 20 || r.bottom <= 0 || r.top >= innerHeight) continue;
    const s = getComputedStyle(i); if (s.visibility === 'hidden') continue;
    cv.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const place = i.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    const large = cv.measureText(i.placeholder).width;
    if (large <= place + 1) continue;
    out.push({ indice: i.placeholder.slice(0, 50), classe: (i.className || i.localName).toString().split(/\s+/)[0], place: Math.round(place), large: Math.round(large), points: s.textOverflow === 'ellipsis', focus });
  }
  return out;
}
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const fautes = []; let longs = 0, ecrans = 0;
  for (const [nom, url] of ECRANS) {
    let o;
    try {
      o = await P.ouvrir(nav, { W: 390, sombre: true, b: P.base(), url });
      await P.pret(o.pg); await o.pg.waitForTimeout(1200);
      if (nom === 'loupe') { await o.pg.locator('button[data-recherche-loupe], [data-n-recherche]').first().tap().catch(() => {}); await o.pg.waitForTimeout(1200); }
      ecrans++;
      const champs = await o.pg.evaluate(juger);
      for (const c of champs) {
        if (c.focus) { console.log(`· ${nom} · ${c.classe} « ${c.indice} » a le focus : pas jugé (Chromium ne dessine pas les « … » dans un champ actif)`); continue; }
        longs++;
        console.log(`${c.points ? '✓' : '✗'} ${nom} · ${c.classe} « ${c.indice} » ${c.large} px dans ${c.place} px${c.points ? ' (…)' : ' — COUPÉ NET'}`);
        if (!c.points) fautes.push(`${nom} « ${c.indice.slice(0, 30)} »`);
      }
      if (!champs.length) console.log(`· ${nom} : aucun indice trop long`);
      if (o.erreurs.length) { console.log('   erreurs JS :', o.erreurs.slice(0, 2).join(' | ')); fautes.push(`${nom} erreur JS`); }
    } catch (e) { console.log('ÉCHEC', nom, String(e.message || e).slice(0, 160)); fautes.push(`${nom} échec`); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close();
  if (!ecrans) { console.log('✗ ROUGE — aucun écran'); process.exit(1); }
  console.log(fautes.length ? `✗ ROUGE — ${fautes.length} : ${fautes.join(' · ')}` : `✓ VERT — ${longs} indice(s) trop long(s), tous finis par …`);
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
