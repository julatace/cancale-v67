require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE TEXTE D'UN BOUTON PLEIN NE TOUCHE PAS SES BORDS » (3 déc., chasse aux défauts visibles)
//
//  Défaut vu à 390 px sur la fiche d'une paire vendue sans achat relié : le bouton plein « Choisir l’achat ou saisir le
//  prix » passe sur deux lignes et ses deux lignes touchent le haut et le bas du fond vert (aucun jour entre le texte et
//  le bord du dessin). Le bouton plein n'avait aucune marge verticale : sur une ligne la hauteur mini (44) suffit, sur
//  deux le texte remplit tout.
//
//  Ce que le banc juge (390 tactile et 1512, sombre, base inventée `_base-volume`) : la fiche du N° 5 ouverte, chaque
//  bouton plein visible ; entre son libellé et le bord de son FOND dessiné (boîte de remplissage : la bordure
//  transparente de 4 px ne compte pas), au moins 3 px en haut et en bas.
//
//    node scripts/bancs/bouton-plein-respire.cjs          (BANC_DIST=… pour juger un autre build)
// ════════════════════════════════════════════════════════════════════════════
const P = require('./design-passe.cjs');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
function juger() {
  const out = [];
  for (const b of document.querySelectorAll('.n-bouton[data-n-variante="plein"]')) {
    const l = b.querySelector('.n-bouton-libelle');
    if (!l) continue;
    const rb = b.getBoundingClientRect(), rl = l.getBoundingClientRect();
    if (!rb.width || !rb.height || !rl.height || rb.bottom <= 0 || rb.top >= innerHeight) continue;
    const s = getComputedStyle(b);
    const haut = rb.top + parseFloat(s.borderTopWidth), bas = rb.bottom - parseFloat(s.borderBottomWidth);
    const lignes = Math.round(rl.height / (parseFloat(getComputedStyle(l).lineHeight) || 20));
    out.push({ texte: (l.textContent || '').trim().slice(0, 40), lignes, jourHaut: +(rl.top - haut).toFixed(1), jourBas: +(bas - rl.bottom).toFixed(1) });
  }
  return out;
}
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const fautes = []; let juges = 0, deuxLignes = 0;
  for (const W of LARGEURS) {
    let o;
    try {
      o = await P.ouvrir(nav, { W, sombre: true, b: P.base(), url: '/?tab=journee' });
      await P.pret(o.pg);
      await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '5' })));
      await o.pg.waitForSelector('[data-fd-plein]', { timeout: 10000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      for (const b of await o.pg.evaluate(juger)) {
        juges++; if (b.lignes > 1) deuxLignes++;
        const mal = b.jourHaut < 3 || b.jourBas < 3;
        console.log(`${mal ? '✗' : '✓'} ${W} « ${b.texte} » ${b.lignes} ligne(s) · jour haut ${b.jourHaut} px, bas ${b.jourBas} px`);
        if (mal) fautes.push(`${W} « ${b.texte} »`);
      }
      if (o.erreurs.length) { console.log('   erreurs JS :', o.erreurs.slice(0, 2).join(' | ')); fautes.push(`${W} erreur JS`); }
    } catch (e) { console.log('ÉCHEC', W, String(e.message || e).slice(0, 160)); fautes.push(`${W} échec`); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close(); P.srv.close();
  if (!juges) { console.log('✗ ROUGE — aucun bouton plein jugé (la fiche ne s’est pas ouverte ?)'); process.exit(1); }
  console.log(`(${deuxLignes} libellé(s) sur plusieurs lignes)`);
  console.log(fautes.length ? `✗ ROUGE — ${fautes.length} : ${fautes.join(' · ')}` : `✓ VERT — ${juges} boutons pleins, le texte respire`);
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
