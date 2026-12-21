// ════════════════════════════════════════════════════════════════════════════
//  BANC — ACHATS : LA LISTE, TOUJOURS (20 déc. ; remplace « passer d'un affichage à l'autre » du 6 déc.)
//  Julien (20 déc.) : « Il y a photo et liste. C'est un peu la même chose. Donc laisse en liste… tout le temps. Mais pas de photo. »
//  Le choix « Photos · Liste » est RETIRÉ ; une préférence retenue d'avant (photos, ancien tableau) ne doit plus rien changer.
//
//  Sur l'app RENDUE (vrai `dist/`, base inventée, garde réseau), à 390 tactile et 1512, en sombre, pour CHAQUE préférence
//  d'hier (aucune · `vrm_achats_vue=tableau` · `vrm_achats_rangees=photos` · `vrm_achats_vue_tel=tableau`) :
//    W1 la liste d'Achats (la vitrine, `data-av`) est rendue, jamais l'ancien tableau (`data-achats-tableau`) ;
//    W2 aucun choix d'affichage à l'écran ni dans la feuille du ⋯ ;
//    W3 à l'ordinateur, le tableau des achats ; au téléphone, des rangées pleine largeur ;
//    W4 aucune erreur de page.
//  Preuve : sur le build d'avant (19 déc.), W2 rougit (le choix est là) et la préférence « photos » donne la grille (W3).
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
const PREFS = [['aucune', {}], ['vue=tableau', { vrm_achats_vue: 'tableau' }], ['rangees=photos', { vrm_achats_rangees: 'photos' }], ['tel=tableau', { vrm_achats_vue_tel: 'tableau', vrm_achats_vue_tel_v3: '1' }]];
const CHOIX = '[data-av-vue], [data-av-vue-choix], .av3-vue, .vrm-achats-vue, [data-av-tableau], [data-av-vitrine], [data-ach-geste="liste"]';
const etat = (o, W) => o.pg.evaluate(([CHOIX, W]) => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  return { vitrine: !!([...document.querySelectorAll('[data-av]')].find(v)), ancien: !!([...document.querySelectorAll('[data-achats-tableau]')].find(v)),
    choix: [...document.querySelectorAll(CHOIX)].filter(v).length, table: !!([...document.querySelectorAll('.av3-tt[role="table"] [data-av-tt-rangee]')].find(v)),
    rangees: [...document.querySelectorAll('[data-av-tuile]')].filter(v).map((e) => { const r = e.getBoundingClientRect(); return r.width >= W * 0.75 && r.height <= 130; }) };
}, [CHOIX, W]);

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const fen of FENETRES) {
      const W = Number(fen), tel = W < 600;
      for (const [nom, prefs] of PREFS) {
        const ou = `${fen} · ${nom}`;
        const o = await P.ouvrir(nav, { W, sombre: true, b: E.baseFiches(), url: '/?tab=journee', api: B.apiVolume });
        try {
          await o.pg.evaluate((prefs) => { try { localStorage.setItem('vrm_design_v2', '1'); for (const k of ['vrm_achats_vue', 'vrm_achats_rangees', 'vrm_achats_vue_tel', 'vrm_achats_vue_tel_v3', 'vrm_achats_vue_tel_v4', 'vrm_achats_vue_v2']) localStorage.removeItem(k); for (const [k, v] of Object.entries(prefs)) localStorage.setItem(k, v); } catch (_) {} }, prefs);
          await o.pg.goto(`http://localhost:${P.PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
          await P.pret(o.pg); await o.pg.waitForTimeout(3500);
          // La liste se juge dans une case qui a des rangées (« À retirer » montre des cartes de colis) : En route, sinon Terminés.
          for (const cas of ['route', 'termines']) { await o.pg.locator(`[data-av3-tuile="${cas}"]`).filter({ visible: true }).first().click().catch(() => {}); await o.pg.waitForTimeout(1000);
            if (await o.pg.evaluate(() => !!document.querySelector('[data-av-tuile]'))) break; }
          let e = await etat(o, W);
          await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${nom.replace(/\W+/g, '-')}.png`) });
          dit(e.vitrine && !e.ancien, `W1 ${ou} : la liste d'Achats, jamais l'ancien tableau`, e);
          if (tel) { const p = o.pg.locator('[data-n-coque-plus]').filter({ visible: true }).first(); if (await p.count()) { await p.tap().catch(() => {}); await o.pg.waitForTimeout(1200); } }
          const e2 = await etat(o, W);
          dit(e.choix === 0 && e2.choix === 0, `W2 ${ou} : aucun choix d'affichage (écran ${e.choix}, feuille ${e2.choix})`, e2);
          dit(tel ? (e.rangees.length > 0 && e.rangees.every(Boolean)) : e.table, `W3 ${ou} : ${tel ? 'des rangées pleine largeur' : 'le tableau des achats'}`, e);
        } catch (err) { rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); }
        dit(!o.erreurs.length, `W4 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
        await o.ctx.close();
      }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} achats-vue : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
