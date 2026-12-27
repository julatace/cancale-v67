// ═══════════════════════════════════════════════════════════
//  BANC — ANNONCES AU TÉLÉPHONE : RIEN PAR-DESSUS RIEN (27 déc. 2026, lot masse)
//  Deux captures de l'iPhone de Julien : « À régler » posé PAR-DESSUS « Vinted ⌄ », « Annonces » écrit deux fois, « Toutes » coupée au
//  bord, un grand trou, et « Vendre sur eBay » ouvert DANS la liste, encadré, tout en bas. L'app construite (BANC_DIST), base INVENTÉE
//  (_ebay-telephone-base.cjs), 390 × 844 tactile. Jugé sur la géométrie, jamais sur un libellé :
//   T1 aucun texte d'un bouton n'en recouvre un autre ; T2 aucun trou de plus de 48 px entre deux blocs avant la liste ;
//   T3 le titre de l'écran n'est écrit qu'UNE fois ; T4 les statuts (En ligne · Brouillons · Toutes) tiennent dans l'écran ;
//   T5 « Vendre sur eBay » s'ouvre en PAGE (dialogue plein écran), la liste reste à sa place dessous ; T6 « ‹ » ramène à la liste.
//  BANC_PORT=6897 node scripts/bancs/annonces-tel-publier.cjs ; SHOTS=dossier.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'); const B = require('./_ebay-telephone-base.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-annonces-tel-publier'); fs.mkdirSync(SHOTS, { recursive: true });
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 500)}`); };
const GEO = () => {
  const M = document.querySelector('.vrm-main'), vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return e.getClientRects().length && r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('[aria-hidden="true"], .vrm-sr, .n-poussee') && r.top < innerHeight && r.bottom > 0; };
  const mot = (e) => (e.innerText || '').replace(/\s+/g, ' ').trim();
  const T = []; for (const e of M.querySelectorAll('*')) { if (!vis(e)) continue; for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const x = document.createRange(); x.selectNodeContents(n); const r = x.getBoundingClientRect(); if (r.width > 4 && r.left < innerWidth - 2) T.push({ t: n.textContent.trim().slice(0, 24), l: r.left, r: r.right, h: r.top, b: r.bottom, e }); } }
  const fixe = (e) => { for (let p = e; p && p !== M; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) return true; return false; };
  const over = []; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; if (a.e.contains(b.e) || b.e.contains(a.e) || fixe(a.e) !== fixe(b.e)) continue; const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.h, b.h); if (w > 4 && h > 6) over.push(a.t + ' / ' + b.t); }
  const lignes = T.map((x) => [x.h, x.b]).concat([...M.querySelectorAll('button, input, img, svg')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; })).sort((a, b) => a[0] - b[0]);
  // Jusqu'à la liste (ou son état vide, qui respire exprès).
  const debut = Math.min(innerHeight * 0.75, ...[...M.querySelectorAll('.n-vide, [data-eg-liste], .n-v4a-liste, [data-ebay-annonce]')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect().top));
  let bas = null, trou = 0; for (const [h, b] of lignes) { if (h > debut + 1) break; if (bas != null) trou = Math.max(trou, Math.round(h - bas)); bas = bas == null ? b : Math.max(bas, b); }
  const titres = T.filter((x) => /^‹?\s*(Annonces)$/.test(x.t) && x.h < innerHeight * 0.4).length;
  const statuts = [...M.querySelectorAll('[data-eg-segment]')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().right));
  return { over: over.slice(0, 5), trou, titres, statuts, large: innerWidth };
};
(async () => {
  await new Promise((r) => B.srv.listen(B.PORT, r)); const nav = await B.naviguer(); const { pg, erreurs } = await B.ouvrir(nav, { section: 'annonces' });
  const cap = (n) => pg.screenshot({ path: path.join(SHOTS, n + '.png'), timeout: 90000 }).catch(() => {});
  const juge = async (nom) => { const g = await pg.evaluate(GEO); dit(!g.over.length, `T1 ${nom} : aucun texte par-dessus un autre`, g.over); dit(g.trou <= 48, `T2 ${nom} : aucun trou > 48 px`, g.trou); dit(g.titres <= 1, `T3 ${nom} : le titre une seule fois`, g.titres); if (g.statuts.length) dit(g.statuts.every((x) => x <= g.large), `T4 ${nom} : les statuts tiennent dans l'écran`, g.statuts); return g; };
  await pg.goto(`http://localhost:${B.PORT}/?tab=plat_vinted&section=annonces`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('[data-eg-ecran]', { timeout: 60000 }); await pg.waitForTimeout(3500); await cap('1-vinted'); await juge('Vinted');
  const ok = await pg.evaluate(() => { const r = document.querySelector('[data-eg-ecran]'), k = Object.keys(r).find((x) => x.startsWith('__reactFiber')); for (let f = r[k]; f; f = f.return) if (f.memoizedProps && typeof f.memoizedProps.onEcranSite === 'function') { f.memoizedProps.onEcranSite('ebay'); return true; } return false; });
  dit(ok, 'l’écran eBay s’ouvre depuis Annonces'); await pg.waitForSelector('[data-poster="ebay"]', { timeout: 60000 }); await pg.waitForTimeout(1500); await cap('2-ebay'); await juge('eBay');
  const y0 = await pg.evaluate(() => { const e = document.querySelector('[data-ebay-annonce]'); return e && Math.round(e.getBoundingClientRect().top); });
  await pg.evaluate(() => document.querySelector('[data-poster="ebay"]').click()); await pg.waitForSelector('.ebf', { timeout: 60000 }); await pg.waitForTimeout(900); await cap('3-vendre');
  const v = await pg.evaluate(() => { const p = document.querySelector('[data-ebay-vendre-page]'), r = p && p.getBoundingClientRect(), e = document.querySelector('[data-ebay-annonce]'); return { page: !!(p && p.querySelector('.ebf') && r.width >= innerWidth - 1 && r.height >= innerHeight - 1), dansListe: !!document.querySelector('.vrm-main .ebf'), titres: [...p.querySelectorAll('h1, h2')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().width > 2).length, y: e && Math.round(e.getBoundingClientRect().top) }; });
  dit(v.page && !v.dansListe && v.titres <= 1 && v.y === y0, 'T5 « Vendre sur eBay » : une page plein écran, un seul titre, la liste n’a pas bougé dessous', { ...v, y0 });
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(900); dit(!(await pg.$('.ebf')), 'T6 « ‹ » : le formulaire se ferme'); await pg.click('[data-esp-retour]'); await pg.waitForTimeout(1500);
  dit(!!(await pg.$('[data-eg-ecran]')), 'T6 « ‹ » : retour à la liste des annonces'); await cap('4-retour'); dit(!erreurs.length, 'aucune erreur de page', erreurs);
  await nav.close(); B.srv.close(); console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ annonces-tel-publier'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
