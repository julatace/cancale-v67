// ════════════════════════════════════════════════════════════════════════════
//  BANC — LES ACHATS DE CHAQUE PLATEFORME (22 déc.) : logo du site, filtres en tuiles, relier depuis un achat Leboncoin
//  Julien : « pouvoir relier les achats de chaque plateforme, dans l'application VRM, avec les filtres et cetera, bien faits ».
//
//  Sur l'app RENDUE (le vrai `dist/`, base INVENTÉE : Vinted + Leboncoin + Vestiaire, la base de `filtre-plateformes.cjs`, avec
//  des achats Leboncoin `isSeller: false` et Vestiaire inventés ; garde réseau : rien ne sort), au téléphone (390 tactile) et à
//  l'ordinateur (1512), en clair et en sombre :
//    P1 chaque rangée d'achat porte le logo de SON site (plusieurs sites montrés) ;
//    P2 les filtres sont des TUILES (Période · Montant · Article relié), 44 px au moins ; aucun choix ⇒ « Filtres » sans nombre ;
//    P3 « Plus de 150 € » (aucun achat inventé n'y est) vide la liste, « Filtres » dit 1 ; « Tout effacer » rend la liste ;
//    P4 « À relier » : les achats Leboncoin ARRIVÉS restent, celui en route sort ;
//    P5 toucher un achat Leboncoin ouvre la feuille « Relier » depuis CET achat (`data-relier-depuis="lbc:…"`, achat retrouvé) ;
//    P6 aucune page plus large que l'écran, aucune erreur de page.
//  Captures : SORTIE (défaut <tmp>/banc-achats-plateformes) `<fen>-<theme>-<etape>.png` — à REGARDER.
//  `FENETRES=390,1512` `THEMES=clair,sombre` ; `BANC_DIST=…` juge un autre build (origin/main : P2, P5 rouges).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { baseSite } = require('./minimaliste.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-achats-plateformes');
fs.mkdirSync(SORTIE, { recursive: true });
const FENETRES = liste('FENETRES', '390,1512');
const THEMES = liste('THEMES', 'clair,sombre');
const ATTENTE = Number(process.env.ATTENTE || 2200);

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
// Achats inventés : Leboncoin A0 en route (shipped), A1 et A2 arrivés (done), au même titre (§5 : trois achats, trois lignes) ;
// Vestiaire VA0 en cours, VA1 livré.
function base() {
  const b = ['leboncoin', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), E.baseFiches());
  const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
  const lbc = b.rows.find((r) => r.id === 'lbc_ventes');
  if (lbc) for (let i = 0; i < 3; i++) lbc.data.ventes['A' + i] = { txId: 'A' + i, itemId: String(3300000000 + i), isSeller: false, price: (40 + i) * 100, prixListe: (45 + i) * 100, stepStatus: i ? 'done' : 'shipped', dateVente: iso(i + 2), title: 'Achat Leboncoin banc' };
  const achats = {}; for (let i = 0; i < 2; i++) achats['VA' + i] = { nom: 'Achat Vestiaire banc ' + i, montant: { valeur: 60 + i }, etat: i ? 'Livré' : 'En cours', date: iso(i + 3), compte: 'vcA' };
  b.rows = b.rows.filter((r) => r.id !== 'vc_achats'); b.rows.push({ id: 'vc_achats', data: { achats, lecture: { at: iso(0.02) } } });
  return b;
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); return ok; };
const vis = (pg, sel) => pg.locator(sel).filter({ visible: true });

// Ouvre les tuiles : téléphone = la feuille du « ⋯ » (« Filtres ») ; ordinateur = la touche « Filtres » de la barre d'outils.
async function ouvrirTuiles(pg, tel) {
  if (tel) { await vis(pg, '[data-achats-filtres-ouvrir]').first().click().catch(() => {}); }
  else if (!(await vis(pg, '[data-av3-afa]').count())) { await vis(pg, '[data-afa-ouvrir]').first().click().catch(() => {}); }
  await pg.waitForTimeout(700);
}
async function fermerTuiles(pg, tel) { if (tel) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); } }
async function choisirTuile(pg, tel, cle) { await ouvrirTuiles(pg, tel); await vis(pg, `[data-afa-tuile="${cle}"]`).first().click(); await pg.waitForTimeout(500); await fermerTuiles(pg, tel); await pg.waitForTimeout(500); }
async function onglet(pg, cle) { const o = vis(pg, `[data-av3-tuile="${cle}"]`).first(); if (await o.count()) { await o.click().catch(() => {}); await pg.waitForTimeout(700); } }
const tuilesVues = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-av-tuile]')].filter((e) => e.getClientRects().length && !e.closest('[hidden]'))
  .map((e) => ({ cle: e.getAttribute('data-av-tuile'), site: e.getAttribute('data-av-tuile-site'), logo: (e.querySelector('[data-av-site-logo]') || {}).getAttribute ? e.querySelector('[data-av-site-logo]').getAttribute('data-av-site-logo') : '' })));
const nAfa = (pg, tel) => pg.evaluate((tel) => { const b = [...document.querySelectorAll(tel ? '[data-achats-filtres-ouvrir]' : '[data-afa-ouvrir]')].find((e) => e.getClientRects().length); if (!b) return null; const n = tel ? b.querySelector('[data-afa-n]') : b; return n ? Number(n.getAttribute('data-afa-n')) : 0; }, tel);

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const fen of FENETRES) for (const th of THEMES) {
      const tel = Number(fen) < 600; const ou = `${fen} ${th}`;
      const erreurs = [];
      const o = await P.ouvrir(nav, { W: Number(fen), sombre: th === 'sombre', b: base(), url: '/?tab=journee', api: B.apiVolume });
      o.pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
      try {
        await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_filtre_plateformes'); sessionStorage.removeItem('vrm_achats_filtres_tuiles'); } catch (_) {} });
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE);
        await o.pg.waitForSelector('[data-av]', { timeout: 30000 }).catch(() => {});
        await onglet(o.pg, 'termines');
        const T0 = await tuilesVues(o.pg);
        const lbc = T0.filter((t) => t.site === 'leboncoin');
        dit(lbc.length >= 2 && lbc.every((t) => t.logo === 'leboncoin') && T0.filter((t) => t.site === 'vestiaire').every((t) => t.logo === 'vestiaire'), `P1 ${ou} : chaque rangée porte le logo de SON site`, T0);
        await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${th}-1-termines.png`) }).catch(() => {});
        dit((await nAfa(o.pg, tel)) === 0, `P2 ${ou} : aucun choix ⇒ « Filtres » sans nombre`, await nAfa(o.pg, tel));
        await ouvrirTuiles(o.pg, tel);
        const tuiles = await o.pg.evaluate(() => [...document.querySelectorAll('[data-afa-tuile]')].filter((e) => e.getClientRects().length).map((e) => ({ cle: e.getAttribute('data-afa-tuile'), h: Math.round(e.getBoundingClientRect().height), presse: e.getAttribute('aria-pressed') })));
        const groupes = new Set(tuiles.map((t) => t.cle.split(':')[0]));
        dit(groupes.size === 3 && tuiles.length >= 15 && tuiles.every((t) => t.h >= 44), `P2 ${ou} : trois groupes de tuiles, ${tuiles.length} tuiles ≥ 44 px`, tuiles);
        await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${th}-2-tuiles.png`) }).catch(() => {});
        await fermerTuiles(o.pg, tel);
        await choisirTuile(o.pg, tel, 'montant:plus150');
        const T1 = await tuilesVues(o.pg);
        dit(!T1.some((t) => t.site === 'leboncoin' || t.site === 'vestiaire') && (await nAfa(o.pg, tel)) === 1, `P3 ${ou} : « 150 € et plus » écarte les achats à 40–61 € ; « Filtres » dit 1`, { T1, n: await nAfa(o.pg, tel) });
        await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${th}-3-plus150.png`) }).catch(() => {});
        await ouvrirTuiles(o.pg, tel); await vis(o.pg, '[data-afa-effacer]').first().click().catch(() => {}); await o.pg.waitForTimeout(500); await fermerTuiles(o.pg, tel);
        dit((await tuilesVues(o.pg)).filter((t) => t.site === 'leboncoin').length === lbc.length, `P3 ${ou} : « Tout effacer » rend la liste`);
        await choisirTuile(o.pg, tel, 'liaison:aRelier');
        await onglet(o.pg, 'termines');
        const T2 = (await tuilesVues(o.pg)).filter((t) => t.site === 'leboncoin').map((t) => t.cle).sort();
        await onglet(o.pg, 'route');
        const T2r = (await tuilesVues(o.pg)).filter((t) => t.site === 'leboncoin').map((t) => t.cle);
        dit(T2.join() === 'leboncoin:A1,leboncoin:A2' && !T2r.length, `P4 ${ou} : « À relier » garde les achats Leboncoin arrivés (A1, A2), pas celui en route`, { T2, T2r });
        await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${th}-4-arelier.png`) }).catch(() => {});
        await ouvrirTuiles(o.pg, tel); await vis(o.pg, '[data-afa-effacer]').first().click().catch(() => {}); await o.pg.waitForTimeout(400); await fermerTuiles(o.pg, tel);
        await onglet(o.pg, 'termines');
        await vis(o.pg, '[data-av-tuile="leboncoin:A1"]').first().click().catch(() => {});
        await o.pg.waitForTimeout(1200);
        const f = await o.pg.evaluate(() => { const m = document.querySelector('[data-relier-depuis]'); const b = document.querySelector('[data-relier-achat]'); return { depuis: m && m.getAttribute('data-relier-depuis'), achat: b && b.getAttribute('data-relier-achat') }; });
        dit(f.depuis === 'lbc:A1' && f.achat === 'lbc:A1', `P5 ${ou} : toucher l’achat Leboncoin ouvre « Relier » depuis LUI`, f);
        await o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${th}-5-relier.png`) }).catch(() => {});
        await o.pg.keyboard.press('Escape').catch(() => {});
        const large = await o.pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        dit(large <= 1 && !erreurs.length, `P6 ${ou} : rien ne déborde, aucune erreur de page`, { large, erreurs });
      } catch (e) { dit(false, `P0 ${ou} : le banc a tourné`, String(e.message || e).slice(0, 300)); }
      finally { await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${verts} ✅ · ${rouges} ❌ — captures : ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
}
principal().catch((e) => { console.error(e); process.exit(1); });
