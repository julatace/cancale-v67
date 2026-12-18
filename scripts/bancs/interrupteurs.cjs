// ════════════════════════════════════════════════════════════════════════════
//  BANC — LES INTERRUPTEURS (17 déc., finitions — Julien : « de beaux interrupteurs, inspire-toi d'Apple »).
//
//  Chaque interrupteur visible est celui du composant partagé (src/natif/Interrupteur.jsx, dessin dans src/natif/natif.css),
//  rendu par le vrai `dist/` (ou `BANC_DIST`), base inventée, garde réseau, 390 tactile et 1512, clair et sombre :
//    S1 chaque `role="switch"` visible porte le dessin `n-switch` (sur lui, ou dans la rangée qui se touche) ;
//    S2 la forme d'iOS : zone 51 × 44, piste 51 × 31 arrondie, pouce 27 ;
//    S3 un seul dessin par écran : tous les éteints ont la même piste, tous les allumés la même (couleur calculée) ;
//    S4 toucher bascule : le pouce passe de 0 à 20 px (relu sur la transformation du pouce) ;
//    S5 « réduire les animations » : le pouce ne glisse pas (transition de 0 s).
//  `ECRANS=menu,comptes,notifications` `LARGEURS` `THEMES` `SHOTS=dossier`. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquer } = require('./_base-volume.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const TOUS = [['menu', '/?tab=menu'], ['comptes', '/?tab=vintedaccounts'], ['notifications', '/?tab=settings&section=notifications'], ['apparence', '/?tab=settings&section=apparence']];
const VOULUS = liste('ECRANS', TOUS.map((e) => e[0]).join(','));

function base() {
  const b = fabriquer({ comptes: 3 });
  const at = '2026-11-01T10:00:00.000Z'; const m = b.main[0].data;
  Object.assign(m, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 }, vrm_parcours: { etat: 'fini', at } });
  return b;
}
function relever() {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && !e.closest('[inert], [hidden]') && getComputedStyle(e).visibility !== 'hidden'; };
  const px = (v) => Math.round(parseFloat(v) * 10) / 10;
  const tx = (t) => { const m = String(t).match(/matrix(?:3d)?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(',').map(Number); return Math.round(p.length === 16 ? p[12] : p[4]); };
  return [...document.querySelectorAll('[role="switch"]')].filter(vis).map((e) => {
    const d = e.classList.contains('n-switch') ? e : e.querySelector('.n-switch-dessin');
    const r = e.getBoundingClientRect();
    const o = { nom: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), dessin: !!d, tag: e.tagName.toLowerCase(), classe: String(e.className).slice(0, 40),
      sur: e.matches(':checked, [aria-checked="true"]'), mixte: e.getAttribute('aria-checked') === 'mixed', w: px(r.width), h: px(r.height) };
    if (d) {
      const av = getComputedStyle(d, '::before'), ap = getComputedStyle(d, '::after'), rd = d.getBoundingClientRect();
      Object.assign(o, { zw: px(rd.width), zh: px(rd.height), pw: px(av.width), ph: px(av.height), pr: px(av.borderTopLeftRadius), piste: av.backgroundColor,
        bw: px(ap.width), bh: px(ap.height), pouce: tx(ap.transform), dureeP: ap.transitionDuration });
    }
    return o;
  });
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const lancer = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  let nav = await lancer();
  for (const W of LARGEURS) for (const theme of THEMES) for (const [ecran, url] of TOUS.filter((e) => VOULUS.includes(e[0]))) {
    const ou = `${ecran} ${W} ${theme}`;
    let o = null;
    try {
      if (!nav.isConnected()) nav = await lancer();
      o = await P.ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url, api: B.apiVolume });
      await P.pret(o.pg); await o.pg.waitForTimeout(1500);
      const l = await o.pg.evaluate(relever);
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `${ecran}-${W}-${theme}.png`) });
      if (!l.length) { console.log(`  · ${ou} : aucun interrupteur visible`); continue; }
      console.log(`· ${ou} : ${l.length} interrupteur(s)`);
      const sans = l.filter((x) => !x.dessin);
      dit(!sans.length, `S1 ${ou} : chaque interrupteur porte le dessin partagé`, sans);
      const forme = l.filter((x) => x.dessin && !(Math.abs(x.zw - 51) <= .5 && Math.abs(x.zh - 44) <= .5 && Math.abs(x.pw - 51) <= .5 && Math.abs(x.ph - 31) <= .5 && x.pr >= 15 && Math.abs(x.bw - 27) <= .5 && Math.abs(x.bh - 27) <= .5));
      dit(!forme.length, `S2 ${ou} : zone 51 × 44, piste 51 × 31, pouce 27`, forme);
      const pistes = (s) => [...new Set(l.filter((x) => x.dessin && x.sur === s).map((x) => x.piste))];
      dit(pistes(false).length <= 1 && pistes(true).length <= 1, `S3 ${ou} : un seul dessin (éteints ${pistes(false).length}, allumés ${pistes(true).length} couleur(s))`, { eteints: pistes(false), allumes: pistes(true) });
      const pos = l.filter((x) => x.dessin && x.pouce !== (x.mixte ? 10 : x.sur ? 20 : 0));
      dit(!pos.length, `S4a ${ou} : le pouce est à sa place (0 éteint, 20 allumé, 10 pas su)`, pos);
      // S6 (17 déc.) Une rangée de réglage de la carte des e-mails porte TOUJOURS son interrupteur, même « pas su » (éteint,
      // pouce au milieu) : une rangée sans interrupteur avait l'air cassée. La rangée du bouton d'essai n'en a pas.
      if (ecran === 'notifications') {
        const nues = await o.pg.evaluate(() => [...document.querySelectorAll('[data-np-mails] .vrm-np-ligne')]
          .filter((li) => li.getBoundingClientRect().height > 0 && !li.querySelector('button:not([role="switch"]), a'))
          .filter((li) => !li.querySelector('[role="switch"]')).map((li) => li.textContent.trim().slice(0, 40)));
        dit(!nues.length, `S6 ${ou} : chaque réglage des e-mails a son interrupteur, même « pas su »`, nues);
      }
    } catch (e) { dit(false, `${ou} : banc interrompu`, String(e.message || e).slice(0, 160)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  // S4 (toucher) et S5 (mouvement réduit) : le Menu, 390, sombre.
  for (const reduit of [false, true]) {
    let o = null;
    try {
      if (!nav.isConnected()) nav = await lancer();
      o = await P.ouvrir(nav, { W: 390, sombre: true, b: base(), url: '/?tab=menu', api: B.apiVolume });
      if (reduit) await o.pg.emulateMedia({ reducedMotion: 'reduce' });
      await P.pret(o.pg); await o.pg.waitForTimeout(1200);
      const avant = await o.pg.evaluate(relever);
      const i = avant.findIndex((x) => x.dessin);
      if (i < 0) { dit(false, `S4/S5 menu : aucun interrupteur dessiné`, avant); continue; }
      if (reduit) { dit(avant[i].dureeP.split(',').every((d) => parseFloat(d) === 0), `S5 menu : mouvement réduit ⇒ le pouce ne glisse pas (${avant[i].dureeP})`, avant[i]); continue; }
      await o.pg.locator('[role="switch"]:visible').nth(i).click();
      await o.pg.waitForTimeout(700);
      const apres = await o.pg.evaluate(relever);
      dit(apres[i] && apres[i].sur !== avant[i].sur && apres[i].pouce === (apres[i].sur ? 20 : 0), `S4 menu : toucher bascule et le pouce suit (${avant[i].pouce} → ${apres[i] && apres[i].pouce})`, { avant: avant[i], apres: apres[i] });
    } catch (e) { dit(false, `S4/S5 menu : banc interrompu`, String(e.message || e).slice(0, 160)); }
    finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${rouges ? '❌' : '✅'} interrupteurs : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
