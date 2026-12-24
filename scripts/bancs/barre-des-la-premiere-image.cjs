// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC barre-des-la-premiere-image (17 déc., lot squelette-entete — coordinateur : « la barre du bas reste en gris jusqu'à
//  ~3,5 s, c'est la première chose que Julien voit »)
//
//  390 tactile, sombre, CPU ×4, SES barres (24 déc., navigation « comme Boursorama » : `vrm_barres`, niveau 1 posé à la main).
//    B1 · première visite (seule une copie d'AVANT est notée : v1, l'ancienne barre Annonces · Ventes · Achats) : la forme d'attente
//         dessine la barre GRISE (aucun libellé inventé, jamais l'ancienne barre qui clignote avant la nouvelle) ;
//    B2 · l'app, une fois sa barre dessinée, la note sur l'appareil (`vrm_barre_dessin`, src/barreDessin.js) ;
//    B3 · visite suivante : dès la PREMIÈRE image peinte, et sur l'image de 100 ms (la première visible à partir de 100 ms), les VRAIS libellés de sa barre sont visibles, dans
//         l'ordre de la barre de l'app, le même onglet allumé que l'app (aucun si l'app n'en allume aucun) ;
//    B4 · aucune erreur JavaScript.
//  Rouge sur le code d'avant (B2 : rien n'est noté ; B3 : la barre reste grise jusqu'à l'app). `BANC_DIST=…`, `CAPTURES=…`.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
if (!process.env.BANC_LENT) process.env.BANC_LENT = '600';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const CAPTURES = process.env.CAPTURES || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d) : '')); };

// Sonde : la barre de la forme d'attente sur la première image où la forme est VISIBLE, et à 100 ms.
const SONDE = () => {
  const t0 = performance.now();
  const lire = () => {
    const sq = document.querySelector('#vrm-demarrage .vrm-boot-sq');
    if (!sq || !sq.getClientRects().length) return null;
    const cs = getComputedStyle(sq); if (cs.display === 'none' || cs.visibility === 'hidden') return null;
    return [...sq.querySelectorAll('.bs-onglets > span')].map((s) => {
      const em = s.querySelector('em'); const r = em ? em.getBoundingClientRect() : null; const st = em ? getComputedStyle(em) : null;
      const vu = !!(em && r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.color !== 'rgba(0, 0, 0, 0)' && Number(st.opacity) > 0);
      return { txt: em ? em.textContent : '', vu, actif: s.hasAttribute('data-bs-actif'), svg: !!s.querySelector('svg') };
    });
  };
  window.__barre = { premiere: null, a100: null };
  const tour = () => {
    const t = performance.now() - t0;
    try {
      if (!window.__barre.premiere) { const b = lire(); if (b) window.__barre.premiere = { t: Math.round(t), b }; }
      // 100 ms comptées depuis la création du document : la première image visible à partir de là (aucune avant = rien de peint).
      if (!window.__barre.a100 && t >= 100) { const b = lire(); if (b) window.__barre.a100 = { t: Math.round(t), b }; }
    } catch (_) {}
    if (t < 4000) requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu'] });
  try {
    const o = await P.ouvrir(nav, { W: 390, sombre: true, b: fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1,
      ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }), vrm_barres: JSON.stringify({ v: 1, tel: { n1: { ids: ['journee', 'vinted', 'compta', 'garage'], connus: ['vinted'] } }, ordi: {}, rev: 2, at: 1 }) } });
    // La copie d'AVANT (v1), posée UNE fois (la première ouverture) : la visite suivante lit celle que l'app a notée.
    const ancienne = JSON.stringify({ v: 1, L: 'fr', cases: ['Aujourd’hui', 'Annonces', 'Ventes', 'Achats', 'Argent'].map((l, i) => ({ l, t: ['journee', 'annonces', 'ventes', 'achats', 'compta'][i], a: { viewBox: '0 0 24 24' }, s: '<path d="M3 6h18"></path>' })) });
    await o.pg.addInitScript((t) => { try { if (!sessionStorage.getItem('__banc_copie_avant')) { sessionStorage.setItem('__banc_copie_avant', '1'); localStorage.setItem('vrm_barre_dessin', t); } } catch (_) {} }, ancienne);
    await o.pg.setViewportSize({ width: 390, height: 844 });
    await o.pg.addInitScript(SONDE);
    const cdp = await o.ctx.newCDPSession(o.pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const url = `http://localhost:${P.PORT}/?tab=ventes`;

    // Première visite.
    await o.pg.goto(url, { waitUntil: 'commit' });
    await o.pg.waitForFunction(() => window.__barre && window.__barre.a100, null, { timeout: 15000 }).catch(() => {});
    const v1 = await o.pg.evaluate(() => window.__barre);
    const vraie = await o.pg.waitForFunction(() => {
      const b = [...document.querySelectorAll('[data-barre-native] > button.n-onglet')];
      return b.length >= 2 && b.every((x) => x.getClientRects().length) ? b.map((x) => ({ txt: (x.querySelector('.n-onglet-libelle') || {}).textContent || '', actif: x.getAttribute('aria-current') === 'page' })) : null;
    }, null, { timeout: 30000, polling: 100 }).then((h) => h.jsonValue()).catch(() => null);
    const note = await o.pg.waitForFunction(() => { try { const t = localStorage.getItem('vrm_barre_dessin'); return t && JSON.parse(t).v === 2 ? t : null; } catch (_) { return null; } }, null, { timeout: 8000, polling: 200 }).then((h) => h.jsonValue()).catch(() => null);
    const p1 = v1 && v1.premiere ? v1.premiere.b : null;
    dit(!!p1 && p1.length && p1.every((c) => !c.txt), 'B1 première visite (seule une copie d’avant notée) : la barre de la forme d’attente reste grise, aucun libellé', v1 && v1.premiere);
    dit(!!vraie && !!note, 'B2 l’app note sa barre dessinée sur l’appareil (vrm_barre_dessin v2, sous SES barres)', { vraie, note: note ? note.slice(0, 160) : null });

    // Visite suivante.
    await o.pg.goto(url, { waitUntil: 'commit' });
    await o.pg.waitForFunction(() => window.__barre && window.__barre.a100, null, { timeout: 15000 }).catch(() => {});
    const v2 = await o.pg.evaluate(() => window.__barre);
    if (CAPTURES) { fs.mkdirSync(CAPTURES, { recursive: true }); }
    const attendus = (vraie || []).map((c) => c.txt);
    console.log('   première image de la visite suivante :', JSON.stringify(v2 && v2.premiere));
    // (24 déc.) L'onglet allumé est celui que l'app allume (au niveau 1, Ventes n'est plus une place de la barre : aucun ou celui de l'app).
    const iActif = (vraie || []).findIndex((c) => c.actif);
    const juge = (x) => !!(x && x.b && x.b.length === attendus.length && attendus.length >= 2 && x.b.every((c, i) => c.vu && c.txt === attendus[i]) && x.b.every((c, i) => c.actif === (i === iActif)));
    dit(juge(v2 && v2.premiere), `B3 visite suivante : SA barre (${attendus.join(' · ')}) visible dès la première image peinte, l’onglet de l’app allumé (${iActif >= 0 ? attendus[iActif] : 'aucun'})`, v2 && v2.premiere);
    dit(juge(v2 && v2.a100), `B3 … et sur chaque image dès 100 ms (première image visible à ${v2 && v2.premiere ? v2.premiere.t : '—'} ms, jugée à ${v2 && v2.a100 ? v2.a100.t : '—'} ms)`, v2 && v2.a100);
    if (CAPTURES) await o.pg.screenshot({ path: path.join(CAPTURES, 'barre-visite-suivante.png') }).catch(() => {});
    dit(!o.erreurs.length, 'B4 aucune erreur JavaScript', o.erreurs.slice(0, 3));
    await o.ctx.close();
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message || e).slice(0, 300)); }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} barre-des-la-premiere-image : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
