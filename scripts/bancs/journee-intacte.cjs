// ════════════════════════════════════════════════════════════════════════════
//  MA JOURNÉE ET LES POP-UP INTACTS (4 déc. 2026) — Julien, mot pour mot : « ne modifie pas ma journée, tu laisses ça comme ça »
//  et « sauf bien sûr, les pop-up, ils sont très bien ». Ce banc PROUVE que le lot « gris partout + Net et plat » n'y touche pas :
//  il capture, sur le build de RÉFÉRENCE (origin/main) puis sur le build jugé, avec la même base inventée (design-passe), sombre,
//  animations coupées :
//    I1 le CONTENU de Ma journée (`[data-attente-ecran="journee"]`, sans la coque : barres et latérale changent partout) à 390 et 1512 ;
//    I2 la fiche d'une paire (fenêtre par-dessus, `[data-fiche-paire]`) à 390 ;
//    I3 la feuille « Relier achats et ventes » ouverte depuis Ventes (`[role="dialog"]`) à 390 ;
//  et compare pixel à pixel : écart moyen par canal ≤ SEUIL_MOYEN (défaut 1,0 / 255) ET part des pixels qui changent de plus de 8
//  ≤ SEUIL_CHANGE (défaut 0,2 %) — l'horloge des données n'est pas figée, un bouton recoloré suffit à dépasser.
//  Lancer : `node scripts/bancs/journee-intacte.cjs <dist de référence> [<dist jugé, défaut dist>]`
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const [, , mode, a, b] = process.argv;
if (mode === 'capturer') {
  process.env.BANC_DIST = path.resolve(a);
  process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // la Ma journée que voit Julien (pas le DOM d'avant le 17 nov.)
  require('./_porte-banc.cjs');
  const P = require('./design-passe.cjs');
  (async () => {
    fs.mkdirSync(b, { recursive: true });
    await new Promise((r) => P.srv.listen(P.PORT, r));
    const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
    const prise = async (W, nom, geste, cible, url = '/?tab=journee') => {
      const o = await P.ouvrir(nav, { W, sombre: true, b: P.base(), url });
      try {
        await o.pg.emulateMedia({ reducedMotion: 'reduce' }); await P.pret(o.pg);
        await o.pg.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important} .vrm-toasts,[data-maj-avis]{visibility:hidden!important} .n-barre-titre,.n-onglets,.n-laterale{visibility:hidden!important}' });
        if (geste) await o.pg.evaluate(geste);
        await o.pg.waitForTimeout(1500);
        const el = await o.pg.$(cible);
        if (!el) { console.log(`  ✗ ${nom} : ${cible} absent`); return; }
        await el.screenshot({ path: path.join(b, nom + '.png') });
      } finally { await o.ctx.close(); }
    };
    await prise(390, 'journee-390', null, '[data-attente-ecran="journee"]');
    await prise(1512, 'journee-1512', null, '[data-attente-ecran="journee"]');
    await prise(390, 'fiche-390', () => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '130' })), '[data-fiche-paire]');
    await prise(390, 'feuille-relier-390', () => { const x = document.querySelector('.vrm-relier-achat, [data-vt-relier]'); if (x) x.click(); }, '[role="dialog"]', '/?tab=ventes');
    await nav.close(); P.srv.close();
  })();
  return;
}
(async () => {
  const ref = path.resolve(mode || ''), juge = path.resolve(a || path.join(__dirname, '..', '..', 'dist'));
  if (!mode || !fs.existsSync(ref)) { console.log('usage : journee-intacte.cjs <dist de référence> [<dist jugé>]'); process.exit(2); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'journee-intacte-'));
  for (const [d, x] of [[ref, 'ref'], [juge, 'juge']]) execFileSync(process.execPath, [__filename, 'capturer', d, path.join(tmp, x)], { stdio: 'inherit', env: { ...process.env, BANC_PORT: String(20000 + Math.floor(Math.random() * 20000)) } });
  const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const pg = await nav.newPage(); const seuil = Number(process.env.SEUIL_MOYEN || 1);
  let ko = 0, ok = 0;
  const NOMS = { 'journee-390': 'I1 Ma journée 390', 'journee-1512': 'I1 Ma journée 1512', 'fiche-390': 'I2 fiche d’une paire', 'feuille-relier-390': 'I3 feuille « Relier achats et ventes »' };
  for (const f of Object.keys(NOMS)) {
    const A = path.join(tmp, 'ref', f + '.png'), B = path.join(tmp, 'juge', f + '.png');
    if (!fs.existsSync(A) || !fs.existsSync(B)) { ko++; console.log(`  ❌ ${NOMS[f]} : capture absente`); continue; }
    const r = await pg.evaluate(async ([x, y]) => {
      const lire = async (b64) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
      const P1 = await lire(x), P2 = await lire(y);
      if (P1.width !== P2.width || P1.height !== P2.height) return { taille: `${P1.width}×${P1.height} ≠ ${P2.width}×${P2.height}` };
      let s = 0, n = 0, chg = 0; for (let i = 0; i < P1.data.length; i += 4) { let m = 0; for (let k = 0; k < 3; k++) { const d = Math.abs(P1.data[i + k] - P2.data[i + k]); s += d; if (d > m) m = d; } n += 3; if (m > 8) chg++; }
      return { moyen: +(s / n).toFixed(3), change: +(100 * chg / (P1.data.length / 4)).toFixed(2) };
    }, [fs.readFileSync(A).toString('base64'), fs.readFileSync(B).toString('base64')]);
    const bon = !r.taille && r.moyen <= seuil && r.change <= Number(process.env.SEUIL_CHANGE || 0.2); if (bon) ok++; else ko++;
    console.log(`  ${bon ? '✅' : '❌'} ${NOMS[f]} = référence : ${r.taille ? 'tailles ' + r.taille : `écart moyen ${r.moyen}/255 · ${r.change} % des pixels > 8`}`);
  }
  await nav.close();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${tmp}`);
  process.exitCode = ko ? 1 : 0;
})();
