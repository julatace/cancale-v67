process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  LES MENUS D'ACTIONS D'ANNONCES EN GROUPES (20 déc., lot autre-site) — Julien : « il y a beaucoup de choses : nouvel article,
//  publié ailleurs, modifier en masse, sélectionner, toutes les actions […] tu pourrais le diviser, mieux le trier ».
//  Base « comme Julien » (sombre, trois comptes Vinted), vrai `dist/`.
//    T  390 : la feuille « ⋯ » d'Annonces est en groupes titrés, dans l'ordre Créer · Plusieurs annonces · … · Plus ; Créer commence
//       par « Nouvel article » puis « Publier ailleurs » ; Plusieurs annonces = Sélectionner, Modifier en masse, Republier ;
//       AUCUNE entrée perdue (les 9 clés d'avant sont toutes là) ;
//    O  1512 : « Choisir une action » est en groupes titrés Créer · Plusieurs annonces · Prix · Plus ; « Publier ailleurs… » dans Créer,
//       le prix mini EN TÊTE, avant les groupes (8 déc.) ; aucune action perdue (même nombre de `data-tt-action` qu'actions servies, ≥ 12) ;
//       dans chaque groupe, une action qui ne s'y prête pas n'est jamais avant une qui sert.
//  `BANC_DIST=<dist d'avant>` : ROUGE (une liste à plat). `--prouve` : la règle pure (src/natif/groupesActions.js) et ses mutations.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const SHOTS = process.env.SHOTS || '';
let ko = 0;
const dire = (ok, l, d) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${d !== undefined ? '  ' + JSON.stringify(d).slice(0, 600) : ''}`); };

async function prouver() {
  const { pathToFileURL } = require('url');
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'natif', 'groupesActions.js'), 'utf8');
  const tmp = path.join(require('os').tmpdir(), 'ga-' + process.pid);
  fs.mkdirSync(tmp, { recursive: true });
  const MUT = {
    base: (s) => s,
    'sans-groupes': (s) => s.replace("for (const x of (haut || []).filter(Boolean)) (g[PLACE_PLUS[x.cle]] || g.plus).push(x);", 'for (const x of (haut || []).filter(Boolean)) g.plus.push(x);'),
    'perd-outils': (s) => s.replace('...(outils || []).filter(Boolean)]', ']'),
    'perd-inconnue': (s) => s.replace("g[groupeActionTableau(x.cle)].push(x);", "{ const k = groupeActionTableau(x.cle); if (k !== 'plus') g[k].push(x); }"),
    'ordre-groupes': (s) => s.replace("return ['creer', 'plusieurs', 'prix', 'plus'].filter", "return ['plus', 'prix', 'plusieurs', 'creer'].filter"),
    'ordre-creer': (s) => s.replace("const ORDRE_PLUS = Object.freeze(['photos', 'partout',", "const ORDRE_PLUS = Object.freeze(['partout', 'photos',"),
  };
  for (const [nom, f] of Object.entries(MUT)) {
    const fichier = path.join(tmp, nom + '.mjs'); fs.writeFileSync(fichier, f(src));
    const m = await import(pathToFileURL(fichier).href);
    const haut = ['photos', 'republier', 'partout', 'modifier', 'groupe', 'selectionner', 'inconnu'].map((cle) => ({ cle }));
    const bas = [{ cle: 'achat' }], outils = [{ cle: 'affichage' }, { cle: 'menu' }];
    const gp = m.groupesFeuillePlus({ haut, bas, outils });
    const cles = gp.flatMap((g) => g.items.map((x) => x.cle));
    const okT = JSON.stringify(gp.map((g) => g.cle)) === JSON.stringify(['creer', 'plusieurs', 'regler', 'plus'])
      && JSON.stringify(gp[0].items.map((x) => x.cle)) === JSON.stringify(['photos', 'partout'])
      && JSON.stringify(gp[1].items.map((x) => x.cle)) === JSON.stringify(['groupe', 'modifier', 'republier'])
      && cles.length === haut.length + bas.length + outils.length;
    const acts = ['recreer', 'versBrouillon', 'enLigne', 'baisser', 'masquer', 'modifier', 'partout', 'agent', 'prixSites', 'pauseLbc', 'finEbay', 'masse', 'relierSurs'].map((cle) => ({ cle }));
    const gt = m.groupesActionsTableau(acts, { prixEnPlus: true });
    const okO = JSON.stringify(gt.map((g) => g.cle)) === JSON.stringify(['creer', 'plusieurs', 'prix', 'plus'])
      && gt[0].items[0].cle === 'partout' && gt.flatMap((g) => g.items).length === acts.length;
    const ok = okT && okO;
    if (nom === 'base') dire(ok, 'prouve · la règle range sans rien perdre', { T: gp.map((g) => g.cle + ':' + g.items.map((x) => x.cle).join('/')), O: gt.map((g) => g.cle + ':' + g.items.length) });
    else dire(!ok, `prouve · mutation « ${nom} » attrapée`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

async function rendre() {
  const P = require('./design-passe.cjs');
  const J = require('./_comme-julien.cjs');
  const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const [W, H] of [[390, 844], [1512, 945], [1280, 800]]) {
      const o = await J.ouvrir(P, nav, { W: W < 600 ? 390 : 1512 });
      if (W >= 600) await o.pg.setViewportSize({ width: W, height: H });
      o.pg.on('pageerror', (e) => dire(false, `${W} · erreur de page`, String(e.message || e).slice(0, 200)));
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(4000);
      if (W < 600) {
        await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { cancelable: true, detail: { tab: 'annonces' } })));
        await o.pg.waitForSelector('[data-ad-v4-plus-feuille]', { timeout: 8000 }).catch(() => {});
        await o.pg.waitForTimeout(900);
        const r = await o.pg.evaluate(() => {
          const f = document.querySelector('[data-ad-v4-plus-feuille]'); if (!f) return null;
          const gs = [...f.querySelectorAll('[data-ad-v4-plus-groupe]')].map((g) => ({ cle: g.getAttribute('data-ad-v4-plus-groupe'), lab: (g.previousElementSibling && g.previousElementSibling.classList.contains('n-v4a-lab')) ? g.previousElementSibling.textContent.trim() : '', items: [...g.querySelectorAll('[data-ad-v4-plus]')].map((x) => x.getAttribute('data-ad-v4-plus')) }));
          return { gs, toutes: [...f.querySelectorAll('[data-ad-v4-plus]')].map((x) => x.getAttribute('data-ad-v4-plus')) };
        });
        const gs = r ? r.gs : [];
        const ordre = gs.map((g) => g.cle);
        dire(ordre[0] === 'creer' && ordre[1] === 'plusieurs' && ordre[ordre.length - 1] === 'plus' && gs.every((g) => g.lab), '390 · T groupes titrés Créer · Plusieurs annonces · … · Plus', gs.map((g) => g.cle + '«' + g.lab + '»'));
        dire(!!gs[0] && JSON.stringify(gs[0].items) === JSON.stringify(['photos', 'partout']), '390 · T Créer = Nouvel article, Publier ailleurs', gs[0]);
        dire(!!gs[1] && JSON.stringify(gs[1].items) === JSON.stringify(['groupe', 'modifier', 'republier']), '390 · T Plusieurs annonces = Sélectionner, Modifier en masse, Republier', gs[1]);
        const attendues = ['photos', 'republier', 'partout', 'modifier', 'groupe', 'selectionner', 'affichage', 'relire', 'menu'];
        const manque = attendues.filter((c) => !(r && r.toutes.includes(c)));
        dire(!manque.length, '390 · T aucune entrée perdue', { manque });
      } else {
        await o.pg.locator('[data-tt-ouvre="action"]:visible').first().click({ timeout: 8000 }).catch(() => {});
        await o.pg.waitForTimeout(900);
        const r = await o.pg.evaluate(() => {
          const m = [...document.querySelectorAll('[role=menu]')].find((x) => x.getClientRects().length); if (!m) return null;
          const gs = [...m.querySelectorAll('[data-tt-action-groupe]')].map((g) => ({ cle: g.getAttribute('data-tt-action-groupe'), titre: (g.querySelector('.n-tt-pop-titre') || {}).textContent || '',
            mini: !!g.querySelector('[data-eg-prixmini-mode]'),
            phrases: [...g.querySelectorAll('[data-tt-action]')].map((x) => ((x.querySelector('.n-tt-choix-raison') || {}).textContent || '').trim()).filter(Boolean),
            items: [...g.querySelectorAll('[data-tt-action]')].map((x) => ({ cle: x.getAttribute('data-tt-action'), off: x.disabled || x.getAttribute('aria-disabled') === 'true' })) }));
          const pop = m.closest('.n-tt-pop') || m; const pr = pop.getBoundingClientRect();
          const titres = [...m.querySelectorAll('.n-tt-pop-titre')].map((t) => { const q = t.getBoundingClientRect(); return { t: t.textContent, vu: q.top >= pr.top - 1 && q.bottom <= pr.bottom + 1 && q.bottom <= innerHeight }; });
          const premier = m.querySelector('[data-tt-action-groupe="creer"] button, [data-tt-action-groupe="creer"] [role=menuitem]');
          const mini = m.querySelector('[data-eg-prixmini]'); const g1 = m.querySelector('[data-tt-action-groupe]');
          const miniTete = !!(mini && g1 && (mini.compareDocumentPosition(g1) & Node.DOCUMENT_POSITION_FOLLOWING) && !mini.closest('[data-tt-action-groupe]'));
          return { miniTete, gs, n: m.querySelectorAll('[data-tt-action]').length, titres, popBas: Math.round(pr.bottom), haut: innerHeight, nouvel: !!(premier && premier.hasAttribute('data-tt-nouvel')) };
        });
        const gs = r ? r.gs : [];
        dire(JSON.stringify(gs.map((g) => g.cle)) === JSON.stringify(['creer', 'plusieurs', 'prix', 'plus']) && gs.every((g) => g.titre.trim()), `${W} · O groupes titrés Créer · Plusieurs annonces · Prix · Plus`, gs.map((g) => g.cle + '«' + g.titre + '»:' + g.items.length));
        dire(!!gs[0] && gs[0].items.some((x) => x.cle === 'partout'), `${W} · O « Publier ailleurs… » dans Créer`, gs[0] && gs[0].items);
        dire(!!r && r.nouvel, `${W} · O Créer commence par « Nouvel article »`);
        dire(!!r && r.titres.length >= 4 && r.titres.every((t) => t.vu) && r.popBas <= r.haut, `${W}×${H} · O les quatre groupes se voient sans défiler, le panneau tient dans l'écran`, r && { titres: r.titres, popBas: r.popBas, haut: r.haut });
        dire(!!r && r.miniTete, `${W} · O le prix mini EN TÊTE, avant les groupes`);
        const nG = gs.reduce((s, g) => s + g.items.length, 0);
        dire(!!r && r.n >= 12 && nG === r.n, `${W} · O aucune action perdue`, { n: r && r.n, dansGroupes: nG });
        const repetees = gs.map((g) => ({ cle: g.cle, n: g.phrases.length, uniques: new Set(g.phrases).size })).filter((x) => x.n > x.uniques);
        dire(!repetees.length, `${W} · O une même raison n'est jamais écrite deux fois dans un groupe (§7)`, { repetees });
        const malRange = gs.filter((g) => g.items.some((x, i) => x.off && g.items.slice(i + 1).some((y) => !y.off))).map((g) => g.cle);
        dire(!malRange.length, `${W} · O dans un groupe, ce qui sert avant ce qui ne s'y prête pas`, { malRange });
      }
      if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `menu-${W === 1280 ? '1280x800' : W}-${process.env.TAG || 'apres'}.png`) });
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
}

(async () => {
  if (process.argv.includes('--prouve')) await prouver(); else await rendre();
  console.log(ko ? `\n❌ menu-actions-groupes : ${ko} rouge(s)` : '\n✅ menu-actions-groupes : tout est vert');
  process.exit(ko ? 1 : 0);
})();
