// ════════════════════════════════════════════════════════════════════════════
//  BANC — PARAMÈTRES : L'ATTENTE A LA FORME DE L'ÉCRAN (17 déc., finitions — audit UX #21 ; Julien : « que tout soit beaucoup
//  plus fluide » ; coordinateur : UNE attente, à la forme de l'écran).
//
//  Paramètres se charge à la demande (le morceau `Reglages-*.js`) : pendant ce temps l'app pose son squelette
//  (src/Squelette.jsx `FORMES`). Avant : la forme GÉNÉRIQUE (un bloc de rangées) ; l'écran arrivait ensuite avec la recherche,
//  la rangée du compte et la liste des rubriques à d'autres places — tout sautait.
//
//  Sur le vrai `dist/` (ou `BANC_DIST`), base inventée, garde réseau, 390 tactile (`THEMES=sombre,clair`) :
//    R1 l'attente est VUE (le morceau est TENU) ;
//    R2 elle porte les trois blocs de l'écran (`data-sq-repere` recherche · compte · rubriques) ;
//       (1er janv., v20) depuis la refonte du 26 déc. : + les trois cases d'état (`etats`) et les deux derniers cadres (`affichage`,
//       `rarement`) — SIX blocs, tous jugés en place ET en hauteur (avant : la liste des rubriques n'était jugée qu'en haut/largeur) ;
//    R3 chaque bloc est À LA PLACE du bloc vrai (haut, gauche, largeur, hauteur à ±2 px ; arrondi à ±1 px) : quand l'écran arrive, rien ne glisse.
//  `SHOTS=dossier` (l'attente et l'écran fini). Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // (1er janv.) l'écran que voit le vendeur, pas le DOM d'échafaudage
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquer } = require('./_base-volume.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); };

function base() {
  const b = fabriquer({ comptes: 3 }); const at = '2026-11-01T10:00:00.000Z';
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: at, fin: 'vu' } });
  return b;
}
const boite = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { t: Math.round(r.top), l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), r: parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0 }; };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  for (const theme of THEMES) {
    const ou = `390 ${theme}`; let o = null;
    try {
      o = await P.ouvrir(nav, { W: 390, sombre: theme === 'sombre', b: base(), url: '/manifest.webmanifest', api: B.apiVolume });
      // (1er janv. 2027) Le morceau est tenu AVANT l'ouverture, et sans le service worker du hors ligne : servi par lui, le morceau ne
      // passe plus par la route du banc, rien n'était retenu (l'attente passait en moins de 300 ms, mesurée vide).
      await o.pg.addInitScript(() => { try { navigator.serviceWorker.register = () => new Promise(() => {}); } catch (_) {} });
      let lacher; const tenu = new Promise((r) => { lacher = r; });
      await o.pg.route(/\/assets\/Reglages-[\w-]+\.js/, async (route) => { await tenu; return route.fallback(); });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
      await P.pret(o.pg);
      await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'settings' })));
      const vue = await o.pg.waitForFunction(() => !!document.querySelector('.vrm-main [data-squelette="settings"], .vrm-main .vrm-squelette'), null, { timeout: 8000 }).then(() => true).catch(() => false);
      await o.pg.waitForTimeout(300);
      const a = vue ? await o.pg.evaluate(`(${(() => { const bx = BOITE; const q = (n) => bx(document.querySelector('.vrm-main [data-sq-repere="' + n + '"]')); return { recherche: q('recherche'), compte: q('compte'), rubriques: q('rubriques'), etats: q('etats'), affichage: q('affichage'), rarement: q('rarement'), forme: (document.querySelector('.vrm-main .vrm-squelette') || {}).getAttribute ? document.querySelector('.vrm-main .vrm-squelette').getAttribute('data-squelette') : null }; }).toString().replace('BOITE', boite.toString())})()`) : null;
      if (SHOTS && vue) await o.pg.screenshot({ path: path.join(SHOTS, `reglages-${theme}-attente.png`) });
      lacher();
      await o.pg.waitForFunction(() => !document.querySelector('.vrm-main .vrm-squelette') && !!document.querySelector('.vrm-main .vrm-set-recherche'), null, { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(1200);
      const f = await o.pg.evaluate(`(${(() => { const bx = BOITE; const q = (s) => [...document.querySelectorAll('.vrm-main ' + s)].find((e) => e.getBoundingClientRect().height > 20); return { recherche: bx(q('.vrm-set-recherche')), compte: bx(q('[data-pm-moi]')), etats: bx(q('[data-pr-etats]')), rubriques: bx(q('[data-pm-section="quotidien"]')), affichage: bx(q('[data-pm-section="affichage"]')), rarement: bx(q('[data-pm-section="rarement"]')) }; }).toString().replace('BOITE', boite.toString())})()`);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `reglages-${theme}-fini.png`) });
      dit(vue, `R1 ${ou} : l'attente est vue`, { vue });
      if (!vue) continue;
      const BLOCS = ['recherche', 'compte', 'etats', 'rubriques', 'affichage', 'rarement'];
      dit(BLOCS.every((k) => a[k]), `R2 ${ou} : l'attente porte la recherche, le compte, les états et les trois cadres (forme « ${a.forme} »)`, a);
      for (const k of BLOCS) {
        const x = a[k], y = f[k];
        const okk = !!(x && y) && Math.abs(x.t - y.t) <= 2 && Math.abs(x.l - y.l) <= 2 && Math.abs(x.w - y.w) <= 2 && Math.abs(x.h - y.h) <= 2 && Math.abs(x.r - y.r) <= 1;
        dit(okk, `R3 ${ou} : « ${k} » à la place du vrai (attente ${x ? `${x.t}/${x.l} ${x.w}×${x.h} r${x.r}` : '—'}, écran ${y ? `${y.t}/${y.l} ${y.w}×${y.h} r${y.r}` : '—'})`, { x, y });
      }
    } catch (e) { dit(false, `${ou} : banc interrompu`, String(e.message || e).slice(0, 160)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${rouges ? '❌' : '✅'} reglages-attente : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
