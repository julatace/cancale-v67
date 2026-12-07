// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LA NUIT EST GRIS FONCÉ, QUEL QUE SOIT LE STYLE » (5 déc. 2026 — Julien, captures d'Argent et de Ventes en noir :
//  « je croyais t'avoir demandé de tout mettre en gris »). Mesuré : un style au choix rangé sur l'appareil (`vrm_style`,
//  src/natif/styleChoix.js) posait une nuit noire (« studio » #000000, « encre » #0A0A0B, « monochrome » #0B0B0C…).
//  Pour CHAQUE style (et sans style), en sombre, 390 tactile : Aujourd'hui, Ventes, Achats, Argent ; tout bloc visible de plus de
//  4 000 px² au fond OPAQUE plus sombre que le gris foncé de VRM (#22262B : canal max < 34) est rouge, nommé.
//  BANC_DIST : le build jugé. STYLES=a,b (défaut : tous) · ECRANS=… (défaut : journee,ventes,achats,argent).
// ═════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'nuit-gris-styles');
fs.mkdirSync(SORTIE, { recursive: true });
const { dit, fin } = B.journal('nuit-gris-styles');
const TOUS = ['', 'monochrome', 'graphite', 'ardoise', 'pierre', 'encre', 'papier', 'verre', 'nuit', 'menthe', 'studio', 'arcade', 'c3doux'];
const STYLES = process.env.STYLES ? process.env.STYLES.split(',') : TOUS;
const ECRANS = String(process.env.ECRANS || 'journee,ventes,achats,argent').split(',');
const SEUIL = 34;   // #22 : le canal le plus fort du gris foncé de VRM (#22262B)

(async () => {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const st of STYLES) {
      const nom = st || 'défaut';
      const { ctx, pg, J } = await B.ouvrir(nav, 'tel-sombre', B.fabriquer({}), { erreursIgnorees: /Failed to load resource|net::ERR|favicon|status of 50[23]|preload|ERR_FAILED|access control checks|Service Worker registration blocked by Playwright/ });
      await pg.addInitScript((s) => { try { if (s) localStorage.setItem('vrm_style', JSON.stringify(s)); else localStorage.removeItem('vrm_style'); } catch (_) {} }, st);
      await B.demarrer(pg, ICI, 'journee');
      const pose = await pg.evaluate(() => document.documentElement.getAttribute('data-style') || '');
      dit(nom, 'le style est bien posé sur la racine', pose === st, `data-style="${pose}"`);
      for (const e of ECRANS) {
        await B.aller(pg, e, 4500);
        const noirs = await pg.evaluate((SEUIL) => {
          const out = [];
          const lire = (c) => { const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(c); if (!m) return null; if (m[4] !== undefined && +m[4] < 0.9) return null; return Math.max(+m[1], +m[2], +m[3]); };
          for (const el of document.querySelectorAll('body, body *')) {
            const b = el.getBoundingClientRect(); if (b.width * b.height < 4000 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue;
            const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
            const L = lire(cs.backgroundColor);
            if (L !== null && L < SEUIL) out.push(`${el.tagName.toLowerCase()}.${String(el.className || '').split(' ').filter(Boolean).slice(0, 2).join('.')} ${cs.backgroundColor}`);
          }
          return [...new Set(out)].slice(0, 6);
        }, SEUIL);
        dit(nom, `${e} : aucun fond plus sombre que le gris foncé`, !noirs.length, noirs.join(' ¦ '));
        if (st === 'studio' || st === '') await pg.screenshot({ path: path.join(SORTIE, `${nom}-${e}.png`) }).catch(() => {});
      }
      dit(nom, 'aucune erreur de page', !J.erreurs.length, J.erreurs.slice(0, 2).join(' ¦ '));
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(fin(SORTIE) ? 1 : 0);
})();
