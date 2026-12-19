process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  UN MORCEAU RATÉ : UN RECHARGEMENT SILENCIEUX, PUIS UNE SEULE CARTE (17 déc., urgence-ecran)
//  L'iPhone de Julien à 20 h 41, huit minutes après une mise en ligne : « Cet écran ne s'est pas chargé — Ta version de VRM
//  est à jour », la carte dessinée TROIS fois, empilée, rien d'autre. Recharger a suffi. Le serveur disait la MÊME version
//  (mise en ligne en cours de propagation, fichier en 404) : la relance de chargerSur ne rechargeait que pour une AUTRE
//  version ; chaque garde-fou dont le morceau ratait posait sa carte.
//  L'app RENDUE (dist/), base inventée de design-passe (aucune donnée réelle), 390 tactile, sombre :
//    R  le morceau de Paramètres répond 404 jusqu'au prochain chargement de la page (propagation), MÊME version servie :
//       on touche Paramètres ⇒ R1 UN rechargement, R2 Paramètres s'affiche, R3 aucune carte « ne s'est pas chargé » ;
//    U  quatre morceaux ratés pour de bon (Ma journée, deux bandeaux, une feuille toujours montée) : U1 au plus UN
//       rechargement (jamais une boucle), U2 UNE seule carte visible (avant : quatre, empilées), U3 aucun voile plein écran
//       sans carte.
//  `BANC_DIST=<dist>` juge un autre build (avant/après) ; `SHOTS=<dossier>` garde les captures ; `SEUL=R|U`.
//    node scripts/bancs/morceau-relance-unique.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { baseCapture } = require('./aujourdhui-moins-texte.cjs');
const SHOTS = process.env.SHOTS || '', SEUL = process.env.SEUL || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const ETAT = () => {
  const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  return {
    tab: history.state && history.state.vrmTab,
    cartes: [...document.querySelectorAll('[data-mettre-a-jour-vrm]')].filter(vis).length,
    voiles: [...document.querySelectorAll('.vrm-garde-feuille')].filter((v) => vis(v) && !v.querySelector('[data-mettre-a-jour-vrm]')).length,
    texte: ((document.querySelector('.vrm-main') || document.body).innerText || '').replace(/\s+/g, ' ').slice(0, 200),
  };
};
async function scenario(nav, b, nom, bloque, aller) {
  const { ctx, pg } = await P.ouvrir(nav, { W: 390, sombre: true, b, url: '/?tab=journee' });
  let chargements = 0; pg.on('load', () => { chargements++; });
  // Le service worker va chercher les fichiers lui-même : la route est posée sur le CONTEXTE.
  await ctx.route(/\/assets\//, (r) => (bloque(r.request().url(), chargements) ? r.fulfill({ status: 404, contentType: 'text/plain', body: 'NOT_FOUND' }) : r.fallback()));
  await pg.waitForLoadState('load').catch(() => {});
  chargements = 0;   // compté à partir de CE chargement (le goto du harnais ne compte pas)
  await pg.reload({ waitUntil: 'load' });
  chargements = 1;
  await pg.waitForSelector('.vrm-main, [data-mettre-a-jour-vrm]', { timeout: 30000 }).catch(() => {});
  await attendre(5000);
  const avant = chargements;
  if (aller) await pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })), aller).catch(() => {});
  await attendre(4000);
  await pg.waitForLoadState('load', { timeout: 15000 }).catch(() => {});
  await attendre(6000);
  const e = await pg.evaluate(ETAT).catch(() => ({}));
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }).catch(() => {}); }
  await ctx.close();
  return { ...e, recharges: chargements - avant, total: chargements - 1 };
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = baseCapture();
  try {
    if (!SEUL || SEUL === 'R') {
      console.log('── R : Paramètres en 404 jusqu’au prochain chargement, même version servie');
      // `n` = chargements de la page depuis la route : 1 = la page ouverte ; ≥ 2 = rechargée (la propagation est finie).
      const r = await scenario(nav, b, 'R-parametres', (u, n) => /\/assets\/Reglages-[\w-]+\.js/.test(u) && n < 2, 'settings');
      dit(r.recharges === 1, 'R1 un morceau raté (même version) ⇒ UN rechargement silencieux', r);
      dit(r.tab === 'settings' && /Paramètres/.test(r.texte || '') && !/ne s.est pas charg/.test(r.texte || ''), 'R2 Paramètres s’affiche après le rechargement (son contenu, pas la carte)', r);
      dit(r.cartes === 0, 'R3 aucune carte « Cet écran ne s’est pas chargé »', r);
    }
    if (!SEUL || SEUL === 'U') {
      console.log('── U : quatre morceaux ratés pour de bon');
      const u = await scenario(nav, b, 'U-une-carte', (x) => /\/assets\/(Feuilles-|AlerteFormeVinted-|AlerteModeration-|Aujourdhui-)[\w-]+\.js/.test(x), null);
      dit(u.total <= 1, 'U1 au plus UN rechargement (jamais une boucle)', u);
      dit(u.cartes === 1, 'U2 UNE seule carte visible (avant : une par morceau, empilées)', u);
      dit(u.voiles === 0, 'U3 aucun voile plein écran sans carte', u);
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc morceau-relance-unique : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
