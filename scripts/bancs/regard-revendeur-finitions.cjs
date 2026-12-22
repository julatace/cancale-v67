// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « REGARD REVENDEUR — FINITIONS » (22 déc.) Données INVENTÉES (_base-volume.cjs), écritures interceptées, vrai build.
//   R6  · 390 tactile, clair et sombre : « Imprimer N bordereaux » se voit SANS défiler (au-dessus de la barre du bas) ;
//   R11 · aucune tuile « Prix à baisser » à 0 (data-tuile="prix" data-n="0") ;
//   R13 · 1512 et 2560 : la ligne d'alerte d'Aujourd'hui ne dépasse pas 760 px ;
//   aucune erreur de page. Captures : SORTIE/<vue>-journee.png.   BANC_DIST=<dist d'avant> pour prouver le rouge.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'regard-revendeur-finitions');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('regard-revendeur-finitions');
B.VUES.large = { W: 2560, H: 1300, t: false, s: false };

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of ['tel', 'tel-sombre', 'ordi', 'ordi-sombre', 'large']) {
      const base = B.fabriquer(); await B.bordereauxLisibles(base);
      const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base);
      await B.demarrer(pg, ICI, 'journee');
      await pg.waitForSelector('[data-v2-geste-jour]', { timeout: 25000 }).catch(() => {});
      await pg.waitForFunction(() => { const b = document.querySelector('[data-v2-geste-jour]'); return b && b.getAttribute('data-v2-geste-jour') !== 'lecture'; }, null, { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      if (vue.startsWith('tel')) {
        const r = await pg.evaluate(() => {
          const b = document.querySelector('[data-v2-geste-jour]'); if (!b) return null;
          const barre = [...document.querySelectorAll('.n-barre-onglets, nav[aria-label], [data-barre-onglets]')].map((e) => e.getBoundingClientRect()).filter((x) => x.height > 0 && x.bottom >= innerHeight - 2).sort((a, c) => a.top - c.top)[0];
          const x = b.getBoundingClientRect();
          // sa place NATURELLE (sans le collage) : s'il y tient au-dessus de la barre, il ne doit PAS bouger (aucun recouvrement)
          b.style.setProperty('position', 'static', 'important'); const nat = b.getBoundingClientRect(); b.style.removeProperty('position');
          const pere = b.parentElement; let pa = null; for (let e = pere; e; e = e.parentElement) { const o = getComputedStyle(e); if (/(auto|scroll|hidden|clip)/.test(o.overflowY + o.overflowX)) { pa = (e.className || e.tagName) + ' ' + o.overflowX + '/' + o.overflowY; break; } }
          return { geste: b.getAttribute('data-v2-geste-jour'), haut: Math.round(x.top), bas: Math.round(x.bottom), natHaut: Math.round(nat.top), natBas: Math.round(nat.bottom), barre: barre ? Math.round(barre.top) : innerHeight, texte: b.textContent.trim(), defileur: pa };
        });
        if (!r || r.geste !== 'imprimer') J.dit(vue, 'R6 · « Imprimer N bordereaux » visible sans défiler', false, r ? `geste « ${r.geste} » (la base n’a rien à imprimer ?)` : 'bouton absent');
        else {
          J.dit(vue, 'R6 · « Imprimer N bordereaux » visible sans défiler', r.haut >= 0 && r.bas <= r.barre, `« ${r.texte} » ${r.haut}→${r.bas}, barre à ${r.barre}`);
          J.dit(vue, 'R6 · s’il tient à sa place, il n’en bouge pas (rien de recouvert)', r.natBas > r.barre - 10 || Math.abs(r.natHaut - r.haut) <= 1, `naturel ${r.natHaut}→${r.natBas}, montré ${r.haut} · défileur ${r.defileur}`);
        }
      } else {
        const l = await pg.evaluate(() => { const e = document.querySelector('.n-v4-journee > [data-tb="alertes"]'); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().width) : null; });
        J.dit(vue, 'R13 · ligne d’alerte ≤ 760 px', l == null || l <= 760, l == null ? 'pas de ligne (rien à dire)' : `${l} px`);
      }
      const zero = await pg.evaluate(() => document.querySelectorAll('[data-tuile="prix"][data-n="0"]').length);
      J.dit(vue, 'R11 · aucune tuile « Prix à baisser · 0 »', zero === 0, `${zero}`);
      await pg.screenshot({ path: path.join(SORTIE, `${vue}-journee.png`) });
      const err = JJ.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
      J.dit(vue, 'aucune erreur de page', !err.length, err.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'déroulé', false, e && e.stack); }
  await nav.close(); srv.close();
  process.exitCode = J.fin(SORTIE) ? 1 : 0;
})();
