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
B.VUES.karim = { ...B.VUES.tel };            // (22 déc.) un gros vendeur : 3 comptes, 600 ventes, 600 annonces
B.VUES['karim-ordi'] = { ...B.VUES.ordi };
B.VUES['tel-grand'] = { ...B.VUES.tel };     // texte agrandi au plus grand (Paramètres → Apparence, `vrm_taille_texte`)
const GROS = (v) => v === 'karim' || v === 'karim-ordi';
// Un squelette encore à l'écran (chargement) : ce que les écrans natifs posent pendant une lecture.
const SQUELETTES = () => [...document.querySelectorAll('[aria-busy="true"], [class*="squelette"], [data-squelette]')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height > 4).length;
async function tempsSansSquelette(pg, max = 20000) { const t0 = Date.now(); while (Date.now() - t0 < max) { if (!(await pg.evaluate(SQUELETTES).catch(() => 1))) return Date.now() - t0; await pg.waitForTimeout(150); } return null; }
// Texte agrandi : un titre coupé (h1 plus large que sa boîte) ou un texte qui SORT de sa carte.
const DEBORDE = () => {
  const out = [];
  for (const h of document.querySelectorAll('h1, .n-tb-titre, .n-grand-titre')) if (h.getClientRects().length && h.scrollWidth > h.clientWidth + 2) out.push('titre « ' + h.textContent.trim().slice(0, 20) + ' » ' + h.scrollWidth + '>' + h.clientWidth);
  for (const t of document.querySelectorAll('.n-v4-plein-txt')) if (t.getClientRects().length && (() => { const r = t.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return false; const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && !!h.closest && h.closest('.n-v4-plein') === t.closest('.n-v4-plein'); })() && t.scrollWidth > t.clientWidth + 2) out.push('bouton « ' + t.textContent.trim().slice(0, 24) + ' » coupé');
  for (const c of document.querySelectorAll('.n-carte, .n-groupe, [data-tuile], .n-v4-case, .n-rangee')) {
    if (!c.getClientRects().length) continue; const b = c.getBoundingClientRect(); if (b.width < 40) continue;
    const w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const x of r.getClientRects()) if (x.width && (x.right > b.right + 2 || x.left < b.left - 2)) { out.push('« ' + n.textContent.trim().slice(0, 24) + ' » sort de sa case'); break; } if (out.length > 6) break; }
    if (out.length > 6) break;
  }
  return out;
};

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of (process.env.VUES ? process.env.VUES.split(',') : ['tel', 'tel-sombre', 'ordi', 'ordi-sombre', 'large', 'karim', 'karim-ordi', 'tel-grand'])) {
      const base = GROS(vue) ? B.fabriquer({ comptes: 3, ventes: 600, annonces: 600 }) : B.fabriquer(); await B.bordereauxLisibles(base);
      const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base);
      if (vue === 'tel-grand') await pg.addInitScript(() => { try { localStorage.setItem('vrm_taille_texte', 'tresGrand'); } catch (_) {} });
      const t0 = Date.now();
      await B.demarrer(pg, ICI, 'journee');
      await pg.waitForSelector('[data-v2-geste-jour]', { timeout: 25000 }).catch(() => {});
      await pg.waitForFunction(() => { const b = document.querySelector('[data-v2-geste-jour]'); return b && b.getAttribute('data-v2-geste-jour') !== 'lecture'; }, null, { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(1500);
      if (GROS(vue)) {   // R18 · le chargement d'Aujourd'hui puis de Ventes (600 articles) : aucun squelette au-delà de 4 s
        const tj = await tempsSansSquelette(pg); J.dit(vue, 'R18 · Aujourd’hui sans squelette en moins de 4 s (600 articles)', tj != null && tj < 4000, tj == null ? 'squelette encore là après 20 s' : `${tj} ms après le premier geste (${Date.now() - t0} ms depuis l’ouverture)`);
      }
      if (vue === 'tel-grand') { const d = await pg.evaluate(DEBORDE); J.dit(vue, 'R14 · texte agrandi : Aujourd’hui sans titre coupé ni texte hors de sa case', !d.length, d.slice(0, 5).join(' ; ')); }
      if (vue.startsWith('tel') || vue === 'karim') {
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
      if (GROS(vue) || vue === 'tel-grand') {
        await B.aller(pg, 'ventes', 200);
        const tv = await tempsSansSquelette(pg);
        if (GROS(vue)) J.dit(vue, 'R18 · Ventes (600 articles) sans squelette en moins de 4 s', tv != null && tv < 4000, tv == null ? 'squelette encore là après 20 s' : `${tv} ms`);
        await pg.waitForTimeout(800);
        if (vue === 'tel-grand') { const d = await pg.evaluate(DEBORDE); J.dit(vue, 'R14 · texte agrandi : Ventes sans titre coupé ni texte hors de sa case', !d.length, d.slice(0, 5).join(' ; ')); }
        await pg.screenshot({ path: path.join(SORTIE, `${vue}-ventes.png`) });
      }
      const err = JJ.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
      J.dit(vue, 'aucune erreur de page', !err.length, err.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'déroulé', false, e && e.stack); }
  await nav.close(); srv.close();
  process.exitCode = J.fin(SORTIE) ? 1 : 0;
})();
