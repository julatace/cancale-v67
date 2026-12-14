// ════════════════════════════════════════════════════════════════════════════
// BANC · LES ÉCRANS OUVERTS DU MENU PORTENT LA TÊTE v4 (10 déc. 2026, lot v4-suite-tetes)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « applique le design à tout », « trop d'écriture ». Au téléphone, Communauté, Brancher VRM, Parrainage, Mes comptes à
// distance et Ma semaine gardaient l'ancienne tête : « ‹ Menu » + loupe, scanner, « + », Messages, photo (5 icônes), et Ma semaine /
// Communauté écrivaient leur titre DEUX fois. Vrai `dist/`, base INVENTÉE (design-passe), 390 tactile, sombre et clair.
//   T1 la tête v4 : `[data-v4-page]`, un rond de retour à gauche, aucun rond à droite, plus de « ‹ Menu » texte ;
//   T2 le titre de l'écran se lit UNE fois (h1 visibles portant le même mot) ;
//   T3 le titre 34/700 ;
//   T4 aucune erreur de page.
// Rouge sur origin/main d'avant le lot (5 écrans × T1, Ma semaine et Communauté × T2). `ECRANS=`, `VUES=`, `SHOTS=`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const ECRANS = [['communaute', 'communaute'], ['extension', 'extension'], ['parrainage', 'parrainage'], ['adistance', 'adistance'], ['semaine', 'semaine']];
const VOULUS = String(process.env.ECRANS || '').split(',').filter(Boolean);
const VUES = String(process.env.VUES || '390-sombre,390-clair').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';

function juger() {
  const vis = (el) => { if (!el || !el.isConnected) return false; if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2; };
  const tete = document.querySelector('header.n-barre-titre');
  const out = { t1: [], t2: [], t3: [] };
  if (!tete) { out.t1.push('aucune tête'); return out; }
  if (!tete.matches('[data-v4-page]')) out.t1.push('pas la tête v4 (data-v4-page)');
  if ([...tete.querySelectorAll('.n-barre-retour')].some(vis)) out.t1.push('« ‹ Menu » texte d’avant');
  const droite = [...tete.querySelectorAll('.n-barre-droite button')].filter(vis);
  if (droite.length) out.t1.push(`${droite.length} rond(s) à droite`);
  const gauche = [...tete.querySelectorAll('.n-barre-gauche button')].filter(vis);
  if (gauche.length !== 1) out.t1.push(`${gauche.length} rond(s) de retour`);
  const h = document.querySelector('h1.n-v3-titre-dessous');
  const mot = h ? h.textContent.trim() : '';
  if (!mot) out.t2.push('aucun grand titre sous la barre');
  const memes = [...document.querySelectorAll('h1, h2')].filter((x) => vis(x) && x.textContent.trim() === mot);
  if (mot && memes.length !== 1) out.t2.push(`« ${mot} » écrit ${memes.length} fois`);
  if (h) { const cs = getComputedStyle(h); if (Math.abs(parseFloat(cs.fontSize) - 34) > 0.5 || Number(cs.fontWeight) !== 700) out.t3.push(`${cs.fontSize}/${cs.fontWeight}`); }
  return out;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  let rouges = 0, juges = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) rouges++; };
  try {
    for (const vue of VUES) {
      const sombre = !/clair/.test(vue);
      for (const [nom, tab] of ECRANS) {
        if (VOULUS.length && !VOULUS.includes(nom)) continue;
        const o = await P.ouvrir(nav, { W: 390, sombre, b: P.base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2,
          ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg);
        await o.pg.waitForTimeout(1500);
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${vue}-${nom}.png`) }).catch(() => {}); }
        const r = await o.pg.evaluate(juger);
        juges++;
        dire(!r.t1.length, `${nom} · ${vue} · T1 tête v4 (rond de retour, rien à droite)${r.t1.length ? ' — ' + r.t1.join(' ; ') : ''}`);
        dire(!r.t2.length, `${nom} · ${vue} · T2 le titre écrit une fois${r.t2.length ? ' — ' + r.t2.join(' ; ') : ''}`);
        dire(!r.t3.length, `${nom} · ${vue} · T3 titre 34/700${r.t3.length ? ' — ' + r.t3.join(' ; ') : ''}`);
        dire(!o.erreurs.length, `${nom} · ${vue} · T4 aucune erreur de page${o.erreurs.length ? ' — ' + o.erreurs[0] : ''}`);
        await o.ctx.close().catch(() => {});
      }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges || !juges ? '❌' : '✅'} v4-pages-menu : ${juges} écrans jugés, ${rouges} rouge(s)`);
  process.exit(rouges || !juges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
