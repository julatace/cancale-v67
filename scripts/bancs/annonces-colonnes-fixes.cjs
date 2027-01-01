// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES COLONNES D'ANNONCES NE BOUGENT PAS » (15 déc., revue-parfaite-b).
//
//  Mesuré sur main (coordinateur, banc layout-shift hors CI) : à 1512 px, la colonne des PRIX d'Annonces glisse de 9 à 11 px
//  vers 9–10 s après le chargement. Cause : le tableau est en largeur automatique ; la colonne N° prend la largeur de SA plus
//  grande plaque. Quand une lecture tardive apporte un N° plus long (« N° B1234 », l'archive de la 013, ou un N° à 4 chiffres
//  à côté de N° à 3 chiffres), ou qu'un « — » devient une plaque, la colonne N° s'élargit et pousse la colonne des prix (et
//  tout ce qui suit) : décalage de mise en page sans geste.
//
//  Sur l'app RENDUE (dist), base INVENTÉE (design-passe), Annonces 1512, clair et sombre : le tableau montré, on provoque
//  l'arrivée tardive DANS la page (le texte d'une plaque devient « B12345 », puis une plaque devient « — ») et on relève la
//  colonne des prix (x et largeur de son en-tête) et la somme layout-shift :
//    C0 pendant l’arrivée NATURELLE (rangées d’abord avec « — », puis les plaques), la colonne des prix ne bouge pas ;
//    C1 la colonne des prix ne bouge pas (≤ 1 px) quand un N° plus long arrive ;
//    C2 ni quand une plaque cède la place à « — » ;
//    C3 aucun layout-shift né de ces changements (somme < 0,001) ;
//    C4 la plaque la plus longue tient dans sa cellule (rien de rogné).
//  `BANC_DIST=…` (avant : le build d'origin/main ⇒ rouge), `THEMES=clair`, `SHOTS=dossier`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const THEMES = String(process.env.THEMES || 'clair,sombre').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
let ko = 0;
const dit = (ok, quoi, det) => { if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${quoi}${det ? ' — ' + det : ''}`); };
(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const th of THEMES) {
      const o = await P.ouvrir(nav, { W: 1512, sombre: th === 'sombre', b: P.base(), url: '/?tab=annonces',
        // (31 déc., « les mêmes designs d'onglets que sur l'extension ») l'ordinateur s'ouvre en PHOTOS ; ce banc juge le TABLEAU, le choix « liste » de la bascule.
        ls: { 'vrm_tableau_annonces': JSON.stringify({ vueChoisie: 'liste' }) } });
      const vu = await o.pg.waitForSelector('.n-tt-table [data-tt-th="prix"]', { timeout: 60000 }).then(() => true).catch(() => false);
      dit(vu, `${th} · le tableau d'Annonces est montré (colonne des prix)`);
      if (!vu) { await o.ctx.close(); continue; }
      // C0 — l'arrivée NATURELLE : dès le tableau montré, la colonne des prix relevée à chaque image (les N° arrivent après les rangées).
      await o.pg.evaluate(() => { const r0 = { min: Infinity, max: -Infinity, n: 0 }; window.__prixX = r0; const pas = () => { const t = document.querySelector('.n-tt-table [data-tt-th="prix"]'); if (t) { const x = t.getBoundingClientRect().x; r0.min = Math.min(r0.min, x); r0.max = Math.max(r0.max, x); r0.n++; } if (!r0.fin) requestAnimationFrame(pas); }; requestAnimationFrame(pas); });
      // Le N° de chaque rangée lu (les plaques posées), puis le calme : on part d'un tableau ARRIVÉ.
      await o.pg.waitForFunction(() => document.querySelectorAll('.n-tt-td[data-tt-col="numero"] .n-plaque').length >= 3, null, { timeout: 60000 }).catch(() => {});
      await o.pg.waitForTimeout(3000);
      const mesure = () => o.pg.evaluate(() => { const r = document.querySelector('.n-tt-table [data-tt-th="prix"]').getBoundingClientRect(); return { x: r.x, w: r.width }; });
      const nat = await o.pg.evaluate(() => { window.__prixX.fin = true; return window.__prixX; });
      dit(nat.n > 0 && nat.max - nat.min <= 1, `${th} · C0 pendant l'arrivée des N°, la colonne des prix ne bouge pas`, `x de ${nat.min.toFixed(1)} à ${nat.max.toFixed(1)} sur ${nat.n} images`);
      await o.pg.evaluate(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift' }); });
      const a0 = await mesure();
      // Une lecture tardive apporte un N° plus long (archive « B… »).
      const pose = await o.pg.evaluate(() => { const n = document.querySelector('.n-tt-td[data-tt-col="numero"] .n-plaque-numero'); if (!n) return false; n.textContent = 'B12345'; return true; });
      await o.pg.waitForTimeout(400);
      const a1 = await mesure();
      dit(pose && Math.abs(a1.x - a0.x) <= 1 && Math.abs(a1.w - a0.w) <= 1, `${th} · C1 un N° plus long arrive : la colonne des prix ne bouge pas`, `x ${a0.x.toFixed(1)} → ${a1.x.toFixed(1)}, largeur ${a0.w.toFixed(1)} → ${a1.w.toFixed(1)}`);
      const rogne = await o.pg.evaluate(() => { const p = document.querySelector('.n-tt-td[data-tt-col="numero"] .n-plaque'); const td = p && p.closest('td'); if (!p || !td) return 'introuvable'; const a = p.getBoundingClientRect(), b = td.getBoundingClientRect(); return a.right <= b.right + 0.5 && a.left >= b.left - 0.5 && p.scrollWidth <= p.clientWidth + 1 ? '' : `plaque ${Math.round(a.left)}–${Math.round(a.right)} · cellule ${Math.round(b.left)}–${Math.round(b.right)}`; });
      dit(!rogne, `${th} · C4 la plaque « N° B12345 » tient dans sa cellule`, rogne);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `annonces-colonnes-${th}.png`) }); }
      // Une plaque cède la place à « — » (un N° pas encore lu).
      await o.pg.evaluate(() => { const ps = document.querySelectorAll('.n-tt-td[data-tt-col="numero"] .n-plaque'); for (const p of ps) { p.style.display = 'none'; p.insertAdjacentText('afterend', '—'); } });
      await o.pg.waitForTimeout(400);
      const a2 = await mesure();
      dit(Math.abs(a2.x - a0.x) <= 1 && Math.abs(a2.w - a0.w) <= 1, `${th} · C2 les plaques deviennent « — » : la colonne des prix ne bouge pas`, `x ${a0.x.toFixed(1)} → ${a2.x.toFixed(1)}, largeur ${a0.w.toFixed(1)} → ${a2.w.toFixed(1)}`);
      const cls = await o.pg.evaluate(() => window.__cls);
      dit(cls < 0.001, `${th} · C3 aucun layout-shift né de ces arrivées`, `somme ${cls.toFixed(4)}`);
      dit(!o.erreurs.length, `${th} · aucune erreur de page`, o.erreurs.join(' | ').slice(0, 200));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(ko ? `${ko} ROUGE(S)` : 'annonces-colonnes-fixes : tout est vert');
  process.exit(ko ? 1 : 0);
})();
