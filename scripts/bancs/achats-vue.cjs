// ════════════════════════════════════════════════════════════════════════════
//  BANC — ACHATS : PASSER D'UN AFFICHAGE À L'AUTRE, ET REVENIR (6 déc.)
//  Julien, au téléphone : « je ne peux pas mettre en liste une fois que j'ai mis l'autre option ».
//  Mesuré sur main : « Tableau détaillé » était un lien TOUT EN BAS de la grille, « Revenir aux photos » un texte nu AU-DESSUS du
//  tableau, et l'écran gardait sa position : on arrivait au bas de l'autre affichage, le chemin du retour hors de vue.
//
//  Sur l'app RENDUE (vrai `dist/`, base inventée, garde réseau), à 390 tactile et 1512, en sombre. Ce qu'il juge (la RÈGLE :
//  le chemin vers l'autre affichage est À L'ÉCRAN, sans défiler, juste après chaque changement) — par la commande d'aujourd'hui
//  (`data-av-vue-choix`) ou celle d'hier (`data-av-tableau`, `data-av-vitrine`), la première visible :
//    W1 à l'arrivée, l'affichage « photos » montre le chemin vers la liste dans l'écran ;
//    W2 du BAS de la grille (après « Voir plus »), le chemin vers la liste se touche, la liste s'affiche, et le chemin du
//       retour est DANS L'ÉCRAN (sans défiler) ;
//    W3 du BAS de la liste, retour aux photos : la grille s'affiche, et le chemin vers la liste est dans l'écran ;
//    W4 le choix « liste » est retenu après rechargement, et le chemin du retour y est dans l'écran ;
//    W5 cibles ≥ 44 au doigt ; aucune erreur de page.
//  Preuve : sur un build d'origin/main, W1 à W4 rougissent (8 rouges : chaque chemin hors de l'écran). Mutation : « Photos · Liste »
//  rendu seulement sous les photos (App.jsx, `vitrineAchatsCoque &&`) ⇒ W2, W3, W4 rougissent.
//  Captures : SORTIE (défaut /tmp/banc-achats-vue) ; `FENETRES=390,1512` ; `BANC_DIST=…`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-achats-vue');
fs.mkdirSync(SORTIE, { recursive: true });
const FENETRES = liste('FENETRES', '390,1512');
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); return ok; };

// Les chemins : vers la LISTE (aujourd'hui « Liste » du segmenté, hier « Tableau détaillé ») et vers les PHOTOS.
const VERS = { liste: '[data-av-vue-choix="liste"], [data-av-tableau]', photos: '[data-av-vue-choix="photos"], [data-av-vitrine]' };
const etat = (o) => o.pg.evaluate((VERS) => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const dansEcran = (sel) => { const e = [...document.querySelectorAll(sel)].find(v); if (!e) return null; const r = e.getBoundingClientRect(); return { dedans: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, h: Math.round(r.height), top: Math.round(r.top) }; };
  return { vitrine: !!([...document.querySelectorAll('[data-av]')].find(v)), tableau: !!([...document.querySelectorAll('[data-achats-tableau]')].find(v)),
    versListe: dansEcran(VERS.liste), versPhotos: dansEcran(VERS.photos) };
}, VERS);
async function toucher(o, tel, sel) {
  const l = o.pg.locator(sel).filter({ visible: true }).first();
  if (!(await l.count())) return false;
  await l.scrollIntoViewIfNeeded().catch(() => {});
  await (tel ? l.tap() : l.click()).catch(() => {});
  await o.pg.waitForTimeout(1500);
  return true;
}
// Au BAS de l'écran : la page et chaque conteneur qui défile.
async function enBas(o, tel) {
  for (let i = 0; i < 12; i++) { const p = o.pg.locator('[data-av-plus]').filter({ visible: true }).first(); if (!(await p.count())) break; await p.scrollIntoViewIfNeeded().catch(() => {}); await (tel ? p.tap() : p.click()).catch(() => {}); await o.pg.waitForTimeout(250); }
  await o.pg.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); document.querySelectorAll('*').forEach((e) => { if (e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = e.scrollHeight; }); });
  await o.pg.waitForTimeout(600);
}
async function aller(o) {
  await o.pg.goto(`http://localhost:${P.PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg); await o.pg.waitForTimeout(3500);
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const fen of FENETRES) {
      const tel = Number(fen) < 600, ou = String(fen);
      const o = await P.ouvrir(nav, { W: Number(fen), sombre: true, b: E.baseFiches(), url: '/?tab=journee', api: B.apiVolume });
      await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_achats_vue'); } catch (_) {} });
      try {
        await aller(o);
        let e = await etat(o);
        await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-0-photos.png`) });
        dit(e.vitrine && !e.tableau, `W1 ${ou} : à l'arrivée, l'affichage « photos »`, e);
        dit(!!e.versListe && e.versListe.dedans, `W1 ${ou} : le chemin vers la liste est dans l'écran`, e.versListe);
        if (tel && e.versListe) dit(e.versListe.h >= 44, `W5 ${ou} : le chemin vers la liste fait ≥ 44 px`, e.versListe);
        // ── W2 : du bas de la grille vers la liste ──
        await enBas(o, tel);
        await toucher(o, tel, VERS.liste);
        e = await etat(o);
        await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-1-liste.png`) });
        dit(e.tableau && !e.vitrine, `W2 ${ou} : du bas de la grille, la liste s'affiche`, e);
        dit(!!e.versPhotos && e.versPhotos.dedans, `W2 ${ou} : le chemin du retour aux photos est dans l'écran, sans défiler`, e.versPhotos);
        if (tel && e.versPhotos) dit(e.versPhotos.h >= 44, `W5 ${ou} : le chemin vers les photos fait ≥ 44 px`, e.versPhotos);
        // ── W4 : retenu ──
        await aller(o); e = await etat(o);
        dit(e.tableau && !!e.versPhotos && e.versPhotos.dedans, `W4 ${ou} : la liste est retenue après rechargement, le retour dans l'écran`, e);
        // ── W3 : du bas de la liste vers les photos ──
        await enBas(o, tel);
        await toucher(o, tel, VERS.photos);
        e = await etat(o);
        await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-2-retour-photos.png`) });
        dit(e.vitrine && !e.tableau, `W3 ${ou} : du bas de la liste, les photos s'affichent`, e);
        dit(!!e.versListe && e.versListe.dedans, `W3 ${ou} : le chemin vers la liste est dans l'écran, sans défiler`, e.versListe);
      } catch (err) { rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); }
      dit(!o.erreurs.length, `W5 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} achats-vue : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
