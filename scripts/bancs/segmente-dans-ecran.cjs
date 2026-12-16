// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA CAPSULE DE CHOIX TIENT DANS L'ÉCRAN » (15 déc., revue-parfaite-b).
//
//  Défaut vu sur les captures à 390 px (base INVENTÉE de design-passe) : la capsule `.n-segmente` (forme « capsule ») recevait
//  `width: 100%` (src/natif/ordi-sobre.css) EN PLUS de la marge de page de 16 px : elle allait de 16 à 406 px sur un écran
//  de 390 — « Vendus » et « Terminées » coupés au bord droit (Catalogue, Leboncoin → Ventes).
//  T1 au téléphone (390), chaque capsule visible tient dans l'écran ET dans son parent (bord droit ≤ bord du parent) ;
//  T2 elle garde des marges égales à gauche et à droite (± 1 px) ;
//  O1 à l'ordinateur (1512) elle garde la largeur de ses libellés (≤ 600 px : jamais une pastille pleine largeur).
//  `BANC_DIST=…` (avant : rouge), `LARGEURS=390,1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const ECRANS = [['Catalogue', '/?tab=catalog'], ['Leboncoin', '/?tab=plat_leboncoin']];
let ko = 0;
const dit = (ok, quoi, det) => { if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${quoi}${det ? ' — ' + det : ''}`); };
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const [nom, url] of ECRANS) {
      const T = `${W} · ${nom} ·`;
      const o = await P.ouvrir(nav, { W, sombre: false, b: P.base(), url });
      await o.pg.waitForSelector('.n-segmente[data-v3-forme="capsule"]', { state: 'visible', timeout: 60000 }).catch(() => {});
      await o.pg.waitForTimeout(800);
      const segs = await o.pg.evaluate(() => [...document.querySelectorAll('.n-segmente[data-v3-forme="capsule"]')].filter((e) => e.offsetParent).map((e) => {
        const b = e.getBoundingClientRect(), p = e.parentElement.getBoundingClientRect();
        return { g: b.left, d: b.right, l: b.width, pg: p.left, pd: p.right, vw: document.documentElement.clientWidth, txt: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 40) };
      }));
      dit(segs.length > 0, `${T} une capsule de choix est montrée`, `${segs.length}`);
      for (const s of segs) {
        const det = `«${s.txt}» ${Math.round(s.g)}–${Math.round(s.d)} · parent ${Math.round(s.pg)}–${Math.round(s.pd)} · écran ${s.vw}`;
        if (W < 760) {
          dit(s.g >= 0 && s.d <= s.vw + 0.5 && s.d <= s.pd + 0.5, `${T} T1 la capsule tient dans l'écran et dans son parent`, det);
          dit(Math.abs((s.g - s.pg) - (s.pd - s.d)) <= 1, `${T} T2 marges égales à gauche et à droite`, det);
        } else {
          dit(s.l <= 600 && s.d <= s.vw, `${T} O1 à l'ordinateur, la largeur de ses libellés`, det);
        }
      }
      await o.ctx.close().catch(() => {});
    }
  } catch (e) { dit(false, 'le banc a tourné', String(e && e.message || e).slice(0, 200)); }
  await nav.close(); P.srv.close();
  console.log(ko ? `${ko} ROUGE(S)` : 'segmente-dans-ecran : tout est vert');
  process.exit(ko ? 1 : 0);
})();
