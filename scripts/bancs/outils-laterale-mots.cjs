require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES MOTS DES OUTILS DE LA BARRE LATÉRALE SE LISENT EN ENTIER » (3 déc., chasse aux défauts visibles)
//
//  Défaut vu à 1512 px, sur CHAQUE écran : sous « Mon compte », les quatre outils de la barre latérale écrivaient
//  « Monta… », « Présen… », « Scanner », « Aide » — quatre cases de même largeur, les mots longs coupés en points de
//  suspension alors que la place totale suffisait.
//
//  Ce que le banc juge (1512, sombre, base inventée `_base-volume`, en français ET dans les quatre autres langues) :
//  chaque mot visible des outils (`.n-laterale-outil-mot`, `.vrm-hbtn-stream-lib`) tient dans sa case
//  (scrollWidth ≤ clientWidth + 1), et chaque case reste une cible d'au moins 32 px de large.
//
//    node scripts/bancs/outils-laterale-mots.cjs          (BANC_DIST=… ; LANGUES=fr,de)
// ════════════════════════════════════════════════════════════════════════════
const P = require('./design-passe.cjs');
const LANGUES = String(process.env.LANGUES || 'fr,en,es,it,de').split(',');
function juger() {
  const out = [];
  // (14 déc., barre-laterale) Les outils sont des lignes NOMMÉES du menu de la carte du compte : leurs mots s'y lisent en entier.
  for (const m of document.querySelectorAll('.n-laterale-outils .n-laterale-outil-mot, .n-laterale-outils .vrm-hbtn-stream-lib, [data-n-menu-compte] .n-lat-menu-lib')) {
    const r = m.getBoundingClientRect();
    if (!r.width || getComputedStyle(m).display === 'none') continue;
    const bouton = m.closest('button, a, [role="button"]') || m.parentElement;
    out.push({ mot: (m.textContent || '').trim(), coupe: m.scrollWidth > m.clientWidth + 1, case: Math.round(bouton.getBoundingClientRect().width) });
  }
  return out;
}
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const fautes = []; let juges = 0;
  for (const langue of LANGUES) {
    let o;
    try {
      o = await P.ouvrir(nav, { W: 1512, sombre: true, b: P.base(), url: '/?tab=journee' });
      if (langue !== 'fr') { await o.pg.evaluate((l) => localStorage.setItem('vrm_langue', l), langue); await o.pg.reload({ waitUntil: 'domcontentloaded' }); }
      await P.pret(o.pg); await o.pg.waitForTimeout(1000);
      if (await o.pg.$('[data-n-laterale] [data-nav-compte]')) { await o.pg.click('[data-n-laterale] [data-nav-compte]').catch(() => {}); await o.pg.waitForSelector('[data-n-menu-compte]', { timeout: 5000 }).catch(() => {}); await o.pg.waitForTimeout(300); }
      const mots = await o.pg.evaluate(juger);
      for (const m of mots) {
        juges++;
        const mal = m.coupe || m.case < 32;
        if (mal) fautes.push(`${langue} « ${m.mot} »`);
      }
      console.log(`${mots.some((m) => m.coupe || m.case < 32) ? '✗' : '✓'} ${langue} : ${mots.map((m) => `${m.mot}${m.coupe ? ' (COUPÉ)' : ''} ${m.case} px`).join(' · ') || '(aucun outil)'}`);
      if (o.erreurs.length) { console.log('   erreurs JS :', o.erreurs.slice(0, 2).join(' | ')); fautes.push(`${langue} erreur JS`); }
    } catch (e) { console.log('ÉCHEC', langue, String(e.message || e).slice(0, 160)); fautes.push(`${langue} échec`); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close();
  if (!juges) { console.log('✗ ROUGE — aucun outil jugé'); process.exit(1); }
  console.log(fautes.length ? `✗ ROUGE — ${fautes.length} : ${fautes.join(' · ')}` : `✓ VERT — ${juges} mots, aucun coupé`);
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
