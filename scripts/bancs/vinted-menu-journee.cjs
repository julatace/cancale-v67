process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  VINTED · PLUS · AUJOURD'HUI (17 déc., revue en lecture seule sur le réglage « comme Julien »)
//  Réglage « comme Julien » (_comme-julien.cjs : SA barre Aujourd'hui · Annonces · Ventes · Vinted · Plus, sombre, trois comptes
//  Vinted, photos de baskets dessinées), données inventées, vrai `dist/`, 390 tactile (iPhone) et 1512, sombre.
//
//    V1 l'onglet Vinted porte SON titre (« Vinted ») ; à 1512 la loupe et la cloche ne couvrent plus la 1re rangée ;
//    V2 ses rubriques sont des TUILES (celles de « Plus ») : icône ≥ 20 px, 56 px de haut au moins, trois par rangée au plus —
//       plus une liste nue sur toute la largeur aux icônes de 16 px ;
//    V3 chaque tuile qu'une source compte porte son nombre : Messages = la pastille de la tête (12), Ventes et Annonces = un
//       nombre ou « — » (jamais « 0 » inventé, jamais vide) ;
//    P1 SA barre porte « Plus » : aucun rond ⊞ (`data-v4-grille-menu`) en tête d'Aujourd'hui, d'Annonces, de Ventes ;
//    P2 la page de l'onglet « Plus » s'appelle « Plus » (plus « Menu ») et aucune de ses sections ne s'appelle aussi « Plus » ;
//    P3 la barre d'origine (sans « Plus ») garde le ⊞ : c'est sa seule porte du Menu ; à 1512 la colonne de gauche est là ;
//    J1 un seul site a vendu : pas de case « Ventes de la semaine par site » (elle redisait « 18 ventes ») ;
//    J2 « En ligne » ne porte pas l'icône du cœur (celle des favoris) ;
//    J3 ce qui manque au total se dit en 6 mots au plus, sans « pas lu », le détail sous « Pourquoi ? » ;
//    J4 (1512) « Retraits à jour » : la case d'image n'est pas vide ;
//    J5 (1512) la barre « 1 alerte » a la largeur de la colonne du contenu (même bord gauche, même bord droit) ;
//    J6 (1512) sous « Dernières ventes », pas de grand vide : le bas des photos rejoint le bas du bouton Imprimer (≤ 24 px).
//  `BANC_DIST=…` (avant/après), `LARGEURS=390,1512`, `SHOTS=<dossier>` (captures « comme Julien »).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l, d) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${d !== undefined ? '  ' + JSON.stringify(d) : ''}`); };
const cap = async (o, nom) => { if (process.env.SHOTS) await o.pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };
// Le tracé du cœur, lu dans la source de CET arbre (ICON_PATHS) : la règle juge le dessin rendu, pas un nom.
const COEUR = (() => { try { const s = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8'); const m = /\n\s*heart:\s*<><path d="([^"]+)"/.exec(s); return m ? m[1].trim() : ''; } catch (_) { return ''; } })();

async function aller(o, tab, attendre = 2500) {
  await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(o.pg);
  await o.pg.waitForTimeout(attendre);
}
// `__V(sel)` dans la page : les éléments VISIBLES (une boîte, pas cachés).
const posertV = (o) => o.pg.addInitScript(() => { window.__V = (sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }); });

(async () => {
  if (!COEUR) dire(false, 'le tracé de « heart » est introuvable dans src/App.jsx');
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const tel = W < 600, v = `${W} sombre`;
      const o = await J.ouvrir(P, nav, { W }); await posertV(o);
      // ── VINTED ──
      await aller(o, 'espace_vinted', 4000);
      await o.pg.waitForSelector('[data-espace-site-rubrique]', { timeout: 15000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const e = await o.pg.evaluate(() => {
        const tuiles = __V('[data-espace-site-rubrique]');
        const r = (x) => { const q = x.getBoundingClientRect(); return { l: Math.round(q.left), t: Math.round(q.top), r: Math.round(q.right), b: Math.round(q.bottom), w: Math.round(q.width), h: Math.round(q.height) }; };
        const titres = __V('h1, .n-v3-titre, .n-grand-titre').filter((x) => x.getBoundingClientRect().top < 200).map((x) => x.textContent.trim());
        const main = document.querySelector('.vrm-main'); const lm = main ? main.getBoundingClientRect().width : innerWidth;
        // l'île du haut : tout bouton visible hors des tuiles, dans les 120 premiers px
        const ile = __V('button, a[href]').filter((b) => !b.closest('[data-espace-site-rubrique]') && !b.closest('.n-laterale, nav, [data-n-laterale]') && b.getBoundingClientRect().top < 120);
        const couvre = [];
        for (const b of ile) { const q = b.getBoundingClientRect(); for (const t of tuiles) { const z = t.getBoundingClientRect(); if (q.left < z.right && q.right > z.left && q.top < z.bottom && q.bottom > z.top) couvre.push((b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 20) + '→' + t.getAttribute('data-espace-site-rubrique')); } }
        return { titres, couvre, largeurMain: Math.round(lm),
          tuiles: tuiles.map((t) => { const svg = t.querySelector('svg'); const s = svg ? svg.getBoundingClientRect() : null; return { cle: t.getAttribute('data-espace-site-rubrique'), ...r(t), ic: s ? Math.round(Math.min(s.width, s.height)) : 0, n: t.getAttribute('data-espace-compteur') }; }) };
      });
      dire(e.titres.includes('Vinted'), `${v} · V1 l'onglet Vinted porte son titre`, e.titres);
      dire(e.couvre.length === 0, `${v} · V1 aucun bouton du haut ne couvre une rubrique`, e.couvre);
      const tl = e.tuiles;
      dire(tl.length === 6 && tl.every((t) => t.ic >= 20 && t.h >= 56 && t.w <= e.largeurMain * 0.45), `${v} · V2 six TUILES (icône ≥ 20 px, ≥ 56 px de haut, trois par rangée au plus)`, tl.map((t) => `${t.cle} ${t.w}x${t.h} ic${t.ic}`));
      const n = Object.fromEntries(tl.map((t) => [t.cle, t.n]));
      const nombreOuTiret = (x) => typeof x === 'string' && /^(\d[\d\s\u202f\u00a0]*\+?|—)$/.test(x);
      dire(n.messages === '12' && nombreOuTiret(n.ventes) && nombreOuTiret(n.annonces), `${v} · V3 Messages = 12, Ventes et Annonces : un nombre ou « — »`, n);
      await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o, `${W}-sombre-vinted`);

      // ── PLUS ──
      if (tel) {
        const grilles = {};
        for (const t of ['journee', 'paires', 'ventes']) { await aller(o, t, 2500); grilles[t] = await o.pg.evaluate(() => __V('[data-v4-grille-menu]').length); }
        dire(Object.values(grilles).every((x) => x === 0), `${v} · P1 « Plus » dans la barre : aucun rond ⊞ en tête`, grilles);
        await aller(o, 'menu', 2500);
        const m = await o.pg.evaluate(() => ({
          titre: __V('.n-v3-titre, h1, .n-grand-titre, .n-barre-centre').map((x) => x.textContent.trim()).filter(Boolean).slice(0, 3),
          sections: __V('.n-grille-menu-titre').map((x) => x.textContent.trim()) }));
        dire(m.titre[0] === 'Plus' && !m.titre.includes('Menu') && !m.sections.includes('Plus'), `${v} · P2 la page s'appelle « Plus », aucune section « Plus »`, m);
        await cap(o, `${W}-sombre-plus`);
      } else {
        const lat = await o.pg.evaluate(() => __V('aside button, aside a, .n-laterale button, nav button').length);
        dire(lat >= 5, `${v} · P3 à l'ordinateur, la colonne de gauche mène partout (${lat} entrées)`);
      }

      // ── AUJOURD'HUI ──
      await aller(o, 'journee', 2500);
      await o.pg.waitForSelector('[data-v4-journee] [data-v4-gros]', { timeout: 25000 }).catch(() => {});
      await o.pg.waitForSelector('[data-v4-info="enligne"]', { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(2500);
      if (!tel) await o.pg.waitForSelector('[data-rpg-ajour], [data-rpg-carte-num]', { timeout: 15000 }).catch(() => {});
      const a = await o.pg.evaluate(({ coeur }) => {
        const r = (x) => { if (!x) return null; const q = x.getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), t: Math.round(q.top + scrollY), b: Math.round(q.bottom + scrollY) }; };
        const sites = document.querySelector('[data-v4-sites]');
        const el = document.querySelector('[data-v4-info="enligne"]');
        const traces = el ? [...el.querySelectorAll('path')].map((p) => (p.getAttribute('d') || '').trim()) : null;
        const manque = (document.querySelector('[data-v4-manque]') || { getAttribute: () => '' }).getAttribute('data-v4-manque') || '';
        const pq = document.querySelector('[data-v4-manque-pourquoi]');
        const aj = document.querySelector('[data-rpg-ajour] .rpg-photo');
        const ajContenu = aj ? [...aj.querySelectorAll('*')].some((x) => { const q = x.getBoundingClientRect(); return q.width > 4 && q.height > 4; }) : null;
        // l'alerte : la boîte qui se voit (son fond) — le premier descendant de [data-tb=alertes] qui a une largeur
        const al = document.querySelector('[data-tb="alertes"]');
        let barre = null; if (al) { for (const x of [al, ...al.querySelectorAll('*')]) { const cs = getComputedStyle(x); const q = x.getBoundingClientRect(); if (q.width > 40 && q.height > 20 && cs.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) { barre = x; break; } } }
        const g = document.querySelector('.n-v4-j-gauche'), d = document.querySelector('.n-v4-j-droite');
        const contenu = (c) => { if (!c) return null; const k = [...c.children].filter((x) => x.getBoundingClientRect().height > 0); return k.length ? Math.round(Math.max(...k.map((x) => x.getBoundingClientRect().bottom)) + scrollY) : null; };
        return { sites: sites ? sites.getAttribute('data-v4-sites') : null, traces, coeur: traces ? traces.includes(coeur) : null, manque, pourquoi: !!pq, ajour: aj ? ajContenu : 'absente',
          barre: r(barre), gros: r(document.querySelector('[data-v4-journee] [data-v4-gros]')), duo: r(document.querySelector('.n-v4-journee .n-v4-duo')), carte: r(document.querySelector('.n-v4-journee .rpg-carte')),
          finG: (() => { const x = document.querySelector('.n-v4-j-gauche [data-v2-geste-jour]'); return x ? Math.round(x.getBoundingClientRect().bottom + scrollY) : contenu(g); })(), finD: (() => { const x = document.querySelector('.n-v4-j-droite [data-v2-bloc="ventes"]'); return x ? Math.round(x.getBoundingClientRect().bottom + scrollY) : contenu(d); })(), deuxCol: !!(g && d && getComputedStyle(g).display !== 'contents' && getComputedStyle(d).display !== 'contents') };
      }, { coeur: COEUR });
      const nSites = a.sites ? a.sites.split(',').filter(Boolean).length : 0;
      dire(a.sites === null || nSites >= 2, `${v} · J1 « Ventes par site » seulement à partir de deux sites`, a.sites);
      dire(Array.isArray(a.traces) && a.traces.length > 0 && a.coeur === false, `${v} · J2 « En ligne » sans l'icône du cœur`, { coeur: a.coeur, n: a.traces && a.traces.length });
      const mots = a.manque ? a.manque.split(' · ').map((x) => x.trim().split(/\s+/).length) : [];
      dire(!a.manque || (!/pas lus?\b/i.test(a.manque) && mots.every((x) => x <= 6) && a.pourquoi), `${v} · J3 ce qui manque en 6 mots au plus, sans « pas lu », détail sous « Pourquoi ? »`, { manque: a.manque, pourquoi: a.pourquoi });
      if (!tel) {
        dire(a.ajour === true || a.ajour === 'absente', `${v} · J4 « Retraits à jour » : la case d'image n'est pas vide`, a.ajour);
        if (a.ajour === 'absente') console.log('   (J4 : une vente à retirer occupe la carte — pas de « à jour » à juger ici)');
        const bordD = a.duo ? a.duo.r : (a.carte ? a.carte.r : null), bordG = a.gros ? a.gros.l : (a.carte ? a.carte.l : null);
        dire(!!a.barre && bordG != null && bordD != null && Math.abs(a.barre.l - bordG) <= 2 && Math.abs(a.barre.r - bordD) <= 2, `${v} · J5 la barre d'alerte a les bords de la colonne du contenu`, { barre: a.barre, gauche: bordG, droite: bordD });
        dire(a.deuxCol && a.finG != null && a.finD != null && Math.abs(a.finG - a.finD) <= 24, `${v} · J6 le bas des photos et le bas du bouton Imprimer alignés (≤ 24 px)`, { gauche: a.finG, droite: a.finD });
      }
      await o.pg.evaluate(() => window.scrollTo(0, 0)); await cap(o, `${W}-sombre-aujourdhui`);
      await o.pg.evaluate((y) => window.scrollTo(0, y), tel ? 1100 : 700); await o.pg.waitForTimeout(500); await cap(o, `${W}-sombre-aujourdhui-bas`);
      if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});

      // ── LA BARRE D'ORIGINE (sans « Plus ») : le ⊞ reste, seule porte du Menu ──
      if (tel) {
        const b = J.base(); delete b.main[0].data.vrm_onglets_barre;
        const o2 = await J.ouvrir(P, nav, { W, b }); await posertV(o2);
        await aller(o2, 'journee', 3500);
        const g = await o2.pg.evaluate(() => ({ grille: __V('[data-v4-grille-menu]').length, plus: __V('[data-n-onglet="__plus"], [data-nav-entree="__plus"]').length }));
        dire(g.grille === 1 && g.plus === 0, `${v} · P3 barre d'origine (sans « Plus ») : le ⊞ reste`, g);
        await o2.ctx.close().catch(() => {});
      }
    }
  } finally {
    await nav.close().catch(() => {});
    P.srv.close();
  }
  console.log(ko ? `\n❌ vinted-menu-journee : ${ko} rouge(s)` : '\n✅ vinted-menu-journee : tout est vert');
  process.exit(ko ? 1 : 0);
})();
