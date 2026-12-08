// ════════════════════════════════════════════════════════════════════════════
//  BANC — LA RANGÉE PLATEFORMES · COMPTES PARTOUT : STOCK, COLIS, COMMANDES (5 déc.)
//  Julien, après Messages (#1770) : la même ligne « Toutes · logos des sites · Comptes » partout. La rangée est UNE
//  (src/natif/FiltrePlateformes.jsx `BarreSitesComptes`), la règle est UNE (src/filtrePlateforme.js) ; le site et le compte
//  d'un article viennent de SA lecture (identifiant d'annonce, SKU, référence, compte qui l'a lue), jamais d'un titre (§5).
//
//  Sur l'app RENDUE (le vrai `dist/`, base INVENTÉE : Vinted sur plusieurs comptes + Leboncoin sur DEUX comptes portant le
//  MÊME nom « Moi » + eBay + Vestiaire, une fiche « à poster » sans aucune annonce ; garde réseau : rien ne sort), au
//  téléphone (390 tactile, sombre) et à l'ordinateur (1512, clair) :
//   STOCK
//    S1 la rangée est là, sous le titre et au-dessus de la recherche : « Toutes », le LOGO de chaque site de la base (Vinted,
//       Leboncoin, Vestiaire — chacun un bouton avec son logo), « Comptes » visible à droite ; cibles ≥ 44 au doigt ;
//    S2 un site coché ⇒ le Stock (« Tout ») compte exactement le nombre de sa puce, et chaque rangée montrée porte CE site ;
//    S3 les deux comptes Leboncoin « Moi » sont DEUX entrées (identité, jamais le nom) ; le second (3 annonces inventées) ⇒
//       « Tout » = 3, chaque rangée porte SON compte ;
//    S4 rien de deviné : la fiche « à poster » (aucune annonce lue, aucun site) est sous « Toutes » SANS site, et disparaît
//       dès qu'un site est coché ;
//    S5 le choix est retenu (rechargement) ; rien ne déborde ; aucune erreur de page.
//   COLIS (Ventes · À envoyer, En route) et COMMANDES (Ventes · Toutes)
//    V1 la MÊME rangée en haut, avec les quatre sites de la base ;
//    V2 un autre site que Vinted coché (Leboncoin ; eBay sous En route) ⇒ chaque rangée montrée est de ce site ;
//    V3 un compte Vinted coché par SON identité ⇒ chaque rangée montrée est de Vinted ; rien ne déborde.
//  Captures : SORTIE (défaut /tmp/banc-ligne-plateforme-partout) `<ecran>-<fen>-<theme>-<étape>.png`.
//  `FENETRES=390,1512` `ECRANS=stock,colis,commandes` ; `BANC_DIST=…` juge un autre build.
//  Preuve « rouge avant » : lancé sur un build d'origin/main (`BANC_DIST`), S1–S5 rougissent (le Stock n'a que ses deux
//  capsules d'avant). V1–V3 sont VERTS sur main : la rangée y est depuis #1755 (ils gardent qu'elle y reste).
//  Mutations (src/filtrePlateforme.js, build à part) : `gardeSitesComptes` rendue sans effet ⇒ S2, S3, S4 rougissent ;
//  `cleCompteLigne` par le NOM seul ⇒ S3 rougit (les deux « Moi » n'en font qu'un).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { baseSite } = require('./minimaliste.cjs');
const FSC = require('./_fsc.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-ligne-plateforme-partout');
fs.mkdirSync(SORTIE, { recursive: true });
const FENETRES = liste('FENETRES', '390,1512');
const ECRANS = liste('ECRANS', 'stock,colis,commandes');
const ATTENTE = Number(process.env.ATTENTE || 2200);
const J = 86400000;
const N_LBC_B = 3;   // les annonces du second compte Leboncoin « Moi »

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
// La base : celle du filtre par plateforme, plus un SECOND compte Leboncoin au même nom affiché (« Moi ») et ses 3 annonces
// (N° 8801-8803, à lui seul), et une fiche « à poster » (N° 8995) qu'aucune annonce ne porte encore.
function base() {
  const b = ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), E.baseFiches());
  const iso = (j) => new Date(Date.now() - j * J).toISOString();
  const acc = b.rows.find((r) => r.id === 'lbc_accounts');
  acc.data.accounts.lbcB = { id: 'lbcB', name: 'Moi', sessionAt: iso(0.05) };
  const lst = b.rows.find((r) => r.id === 'lbc_listings');
  for (let i = 0; i < N_LBC_B; i++) {
    const id = String(3300000100 + i);
    lst.data.items[id] = { ...Object.values(lst.data.items)[0], id, ref: String(8801 + i), customRef: 'VRM-' + (8801 + i), subject: 'Banc second compte Moi ' + i, account: 'lbcB', seenAt: iso(0.02) };
  }
  lst.data.lectures.lbcB = { at: iso(0.02), total: N_LBC_B, n: N_LBC_B };
  b.main[0].data.vrm_fiches_neuves = { banc8995: { id: 'banc8995', origine: 'en-attente', numero: '8995', titre: 'Banc à poster sans annonce', creeAt: iso(1) } };
  return b;
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); return ok; };
const vis = (pg, sel) => pg.locator(sel).filter({ visible: true }).first();
async function toucher(pg, tel, sel) {
  const l = vis(pg, sel);
  if (!(await l.count())) return false;
  await (tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })).catch(() => {});
  await pg.waitForTimeout(700);
  return true;
}
const capture = (o, nom) => o.pg.screenshot({ path: path.join(SORTIE, nom + '.png') }).catch(() => {});

// La rangée d'un écran, mesurée : ses boutons (logo, hauteur), sa place (sous le titre, au-dessus de `dessousSel`), « Comptes » visible.
const lireBarre = (o, ecran, dessousSel) => o.pg.evaluate(([ecran, dessousSel]) => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const r = [...document.querySelectorAll(`[data-fsc="${ecran}"]`)].find(v);
  if (!r) return null;
  const rb = r.getBoundingClientRect();
  const bs = [...r.querySelectorAll('[data-fsc-choix="toutes"], [data-fsc-site], [data-fsc-ouvrir]')].map((b) => ({ q: b.getAttribute('data-fsc-ouvrir') || b.getAttribute('data-fsc-site') || 'toutes',
    tag: b.tagName, logo: !!b.querySelector('.n-logo-site[data-site]'), h: Math.round(b.getBoundingClientRect().height), n: b.getAttribute('data-fsc-n') }));
  const dessous = [...document.querySelectorAll(dessousSel)].find(v);
  const titre = [...document.querySelectorAll('h1, .sm-titre, .n-page-titre')].find(v);
  const c = r.querySelector('[data-fsc-ouvrir="comptes"]'); const cb = c && c.getBoundingClientRect();
  return { boutons: bs, sites: bs.filter((x) => x.q !== 'toutes' && x.q !== 'comptes').map((x) => x.q), choix: r.getAttribute('data-fp-choix'), comptes: r.getAttribute('data-fsc-comptes') || '',
    avantDessous: !!dessous && rb.bottom <= dessous.getBoundingClientRect().top + 1, sousTitre: !titre || rb.top >= titre.getBoundingClientRect().top,
    comptesVu: !!cb && cb.left >= 0 && cb.right <= innerWidth + 1, debord: document.documentElement.scrollWidth > innerWidth + 1 };
}, [ecran, dessousSel]);
const barreOk = (b, sitesVoulus) => !!b && b.boutons.some((x) => x.q === 'toutes') && b.boutons.some((x) => x.q === 'comptes')
  && sitesVoulus.every((s) => b.boutons.some((x) => x.q === s && x.tag === 'BUTTON' && x.logo)) && b.avantDessous && b.sousTitre && b.comptesVu;

// ── STOCK ──
const etatStock = (o) => o.pg.evaluate(() => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const n = {}; for (const b of document.querySelectorAll('[data-et-statut-filtre]')) if (v(b)) n[b.getAttribute('data-et-statut-filtre')] = Number(b.getAttribute('data-et-n'));
  const lignes = [...document.querySelectorAll('[data-sr-ligne]')].filter(v).map((e) => ({ cle: e.getAttribute('data-sr-ligne'), sites: e.getAttribute('data-sr-sites') || '', comptes: e.getAttribute('data-sr-comptes') || '' }));
  return { n, lignes, debord: document.documentElement.scrollWidth > innerWidth + 1 };
});
// La feuille « Comptes » : ses entrées (identité, nombre, libellé) ; `cocher` : la clé à cocher seule (« Tous » d'abord).
async function feuilleComptes(o, tel, ecran, cocher = null) {
  if (!(await toucher(o.pg, tel, `[data-fsc="${ecran}"] [data-fsc-ouvrir="comptes"]`))) return null;
  await o.pg.waitForTimeout(500);
  const L = await o.pg.evaluate(() => { const f = [...document.querySelectorAll('[data-fsc-feuille="comptes"]')].find((e) => e.getClientRects().length); if (!f) return null;
    return [...f.querySelectorAll('[data-fsc-compte]')].map((e) => ({ cle: e.getAttribute('data-fsc-compte'), n: Number(e.getAttribute('data-fsc-n')), libelle: (e.textContent || '').trim().slice(0, 60), logo: !!e.querySelector('.n-logo-site[data-site]') })); });
  if (cocher && L) {
    await toucher(o.pg, tel, '[data-fsc-feuille="comptes"] [data-fsc-choix="tous"]');
    await toucher(o.pg, tel, `[data-fsc-feuille="comptes"] [data-fsc-compte="${cocher}"]`);
  }
  await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(600);
  return L;
}

// (8 déc., lot stock-400) L'ordre validé par Julien sur la maquette : titre → recherche → tuiles → vues → la rangée des sites → le
// contenu. La rangée est donc AU-DESSUS du contenu (la liste), plus au-dessus de la recherche ; la vue « Liste » (`vrm_stock_vue` =
// 'articles') est celle des rangées et des statuts que ce banc juge (la vue par défaut est devenue « Rangements »).
const STOCK_DESSOUS = '[data-et-statut-filtre], [data-s4-rangements]';
async function stock(nav, fen) {
  const tel = Number(fen) < 600, sombre = tel, th = sombre ? 'sombre' : 'clair', ou = `stock ${fen} ${th}`;
  const o = await P.ouvrir(nav, { W: Number(fen), sombre, b: base(), url: '/?tab=garage', api: B.apiVolume, ls: { vrm_design_v2: '1', vrm_stock_vue: 'articles', vrm_fiches_neuves: JSON.stringify(base().main[0].data.vrm_fiches_neuves) } });
  try {
    await o.pg.evaluate(() => { try { localStorage.removeItem('vrm_filtre_plateformes'); } catch (_) {} });
    await o.pg.goto(`http://localhost:${P.PORT}/?tab=garage`, { waitUntil: 'domcontentloaded' });
    await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE * 2);
    const b = await lireBarre(o, 'stock', STOCK_DESSOUS);
    await capture(o, `stock-${fen}-${th}-1-toutes`);
    dit(barreOk(b, ['vinted', 'leboncoin', 'vestiaire']), `S1 ${ou} : la rangée sous le titre, au-dessus de la recherche — Toutes, les logos Vinted · Leboncoin · Vestiaire, « Comptes » visible`, b);
    if (tel) dit(!!b && b.boutons.every((x) => x.h >= 44), `S1 ${ou} : cibles ≥ 44 au doigt`, b && b.boutons);
    let e = await etatStock(o);
    const tout0 = e.n.tout;
    // La fiche « à poster » : le statut « À poster » la montre (la liste « À ranger » n'en montre que les 5 premiers).
    await toucher(o.pg, tel, '[data-et-statut-filtre="aposter"]');
    const eap = await etatStock(o);
    const ap = eap.lignes.find((l) => l.cle === '8995');
    dit(!!ap && !ap.sites && !ap.comptes && eap.n.aposter === 1, `S4 ${ou} : la fiche « à poster » est sous « Toutes », SANS site ni compte (rien de deviné)`, { ap, n: eap.n, lignes: eap.lignes.slice(0, 3) });
    await toucher(o.pg, tel, '[data-et-statut-filtre="tout"]');
    dit(!!b && Number(b.boutons[0].n) === e.n.enligne, `S1 ${ou} : « Toutes » de la rangée = « En ligne » du Stock (${e.n.enligne})`, { barre: b && b.boutons[0], n: e.n });
    // ── S2 : un site à la fois ──
    const pu = (await FSC.puces(o.pg, 'stock')) || [];
    for (const site of ['leboncoin', 'vestiaire', 'vinted']) {
      const x = pu.find((p) => p.cle === site);
      await FSC.choisirSite(o.pg, tel, 'stock', site);
      e = await etatStock(o);
      if (site === 'leboncoin') await capture(o, `stock-${fen}-${th}-2-leboncoin`);
      const malRanges = e.lignes.filter((l) => !l.sites.split(',').includes(site));
      dit(!!x && x.n > 0 && e.n.tout === x.n && e.lignes.length > 0 && malRanges.length === 0, `S2 ${ou} : ${site} seul ⇒ « Tout » = ${x && x.n} (sa puce), chaque rangée montrée est de ${site}`, { puce: x, n: e.n, malRanges: malRanges.slice(0, 3) });
      if (site === 'leboncoin') dit(!e.lignes.some((l) => l.cle === '8995') && e.n.aposter === 0, `S4 ${ou} : Leboncoin coché ⇒ la fiche sans annonce n'est plus montrée`, { n: e.n });
    }
    await FSC.choisirSite(o.pg, tel, 'stock', 'toutes');
    // ── S3 : deux comptes « Moi » ──
    const cs = await feuilleComptes(o, tel, 'stock', 'leboncoin:lbcB');
    const moi = (cs || []).filter((c) => c.cle && c.cle.startsWith('leboncoin:') && /Moi/.test(c.libelle));
    dit(moi.length === 2 && moi.some((c) => c.cle === 'leboncoin:lbcA') && moi.some((c) => c.cle === 'leboncoin:lbcB') && new Set(moi.map((c) => c.libelle)).size === 2 && moi.every((c) => c.logo),
      `S3 ${ou} : les deux comptes Leboncoin « Moi » sont deux entrées (identité), avec le logo du site`, cs);
    dit((cs || []).some((c) => c.cle && c.cle.startsWith('vinted:')), `S3 ${ou} : les comptes Vinted y sont aussi, par leur identité`, cs);
    e = await etatStock(o);
    await capture(o, `stock-${fen}-${th}-3-compte`);
    dit(e.n.tout === N_LBC_B && e.lignes.length > 0 && e.lignes.every((l) => l.comptes.split('|').includes('leboncoin:lbcB')), `S3 ${ou} : le second « Moi » ⇒ « Tout » = ${N_LBC_B}, chaque rangée porte SON compte`, e);
    // ── S5 : retenu, puis tout rendu ──
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE * 2);
    const b2 = await lireBarre(o, 'stock', STOCK_DESSOUS);
    e = await etatStock(o);
    dit(!!b2 && b2.comptes === 'leboncoin:lbcB' && e.n.tout === N_LBC_B, `S5 ${ou} : le choix est retenu après rechargement`, { b2: b2 && b2.comptes, n: e.n });
    await feuilleComptes(o, tel, 'stock', null);
    await toucher(o.pg, tel, '[data-fsc="stock"] [data-fsc-ouvrir="comptes"]'); await toucher(o.pg, tel, '[data-fsc-feuille="comptes"] [data-fsc-choix="tous"]');
    await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(600);
    e = await etatStock(o);
    dit(e.n.tout === tout0, `S5 ${ou} : « Tous » rend tout le Stock (${e.n.tout} = ${tout0})`, e.n);
    dit(!e.debord && b && !b.debord, `S5 ${ou} : rien ne déborde`);
  } catch (err) { rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); }
  dit(!o.erreurs.length, `S5 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
  await o.ctx.close();
}

// ── COLIS (À envoyer, En route) et COMMANDES (Toutes) : Ventes ──
async function segment(o, tel, cle) {
  for (let i = 0; i < 4; i++) {
    await toucher(o.pg, tel, `[data-colis-onglet-choix="${cle}"]`);
    const ok = await o.pg.waitForFunction((c) => [...document.querySelectorAll('[data-colis-onglet]')].some((x) => x.getAttribute('data-colis-onglet') === c), cle, { timeout: 3000 }).then(() => true).catch(() => false);
    if (ok) break;
  }
  await o.pg.waitForTimeout(ATTENTE / 2);
}
const lignesVentes = (o) => o.pg.evaluate(() => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const site = (e) => { const l = e.querySelector('.n-logo-site[data-site]'); return e.getAttribute('data-vt-site') || (l ? l.getAttribute('data-site') : ''); };
  const sel = '[data-tt-ligne], [data-vn-rang], [data-vn-route], [data-toutes-vente]';
  return [...document.querySelectorAll(sel)].filter(v).filter((e) => !e.parentElement.closest(sel)).map((e) => ({ site: site(e), compte: e.getAttribute('data-toutes-compte') || '' }));
});
async function ventes(nav, fen, ecran) {
  const tel = Number(fen) < 600, sombre = tel, th = sombre ? 'sombre' : 'clair', ou = `${ecran} ${fen} ${th}`;
  const segs = ecran === 'colis' ? ['envoyer', 'envoyes'] : ['toutes'];
  const o = await P.ouvrir(nav, { W: Number(fen), sombre, b: base(), url: '/?tab=ventes', api: B.apiVolume, ls: { vrm_design_v2: '1' } });
  try {
    await o.pg.evaluate(() => { try { localStorage.removeItem('vrm_filtre_plateformes'); } catch (_) {} });
    await o.pg.goto(`http://localhost:${P.PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
    await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE * 2);
    for (const sg of segs) {
      await segment(o, tel, sg);
      const b = await lireBarre(o, 'ventes', '[data-colis-onglet-choix]');
      await capture(o, `${ecran}-${fen}-${th}-${sg}-1-toutes`);
      // Les sites de la base PRÉSENTS dans cette liste (En route n'a pas de Leboncoin ni de Vestiaire dans la base) : chacun son logo.
      const voulus = sg === 'envoyes' ? ['vinted', 'ebay'] : ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
      dit(barreOk(b, voulus) && b.sites.join(',') === voulus.slice().sort((x, y) => ['vinted', 'leboncoin', 'vestiaire', 'ebay'].indexOf(x) - ['vinted', 'leboncoin', 'vestiaire', 'ebay'].indexOf(y)).join(','),
        `V1 ${ou} · ${sg} : la rangée en haut — Toutes, les logos des sites de la liste (${voulus.join(', ')}), « Comptes »`, b);
      const autre = sg === 'envoyes' ? 'ebay' : 'leboncoin';
      await FSC.choisirSite(o.pg, tel, 'ventes', autre);
      let L = await lignesVentes(o);
      await capture(o, `${ecran}-${fen}-${th}-${sg}-2-${autre}`);
      dit(L.length > 0 && L.every((l) => l.site === autre), `V2 ${ou} · ${sg} : ${autre} coché ⇒ ${L.length} rangée(s), toutes de ${autre}`, L.slice(0, 5));
      await FSC.choisirSite(o.pg, tel, 'ventes', 'toutes');
      const cs = await feuilleComptes(o, tel, 'ventes', null);
      const cv = (cs || []).find((c) => c.cle && /^vinted:\d+$/.test(c.cle));
      if (cv) await feuilleComptes(o, tel, 'ventes', cv.cle);
      L = await lignesVentes(o);
      dit(!!cv && L.length > 0 && L.every((l) => l.site === 'vinted'),
        `V3 ${ou} · ${sg} : un compte Vinted coché par SON identité (${cv && cv.cle}) ⇒ ${L.length} rangée(s), toutes de Vinted`, { cv, L: L.slice(0, 4) });
      await toucher(o.pg, tel, '[data-fsc="ventes"] [data-fsc-ouvrir="comptes"]'); await toucher(o.pg, tel, '[data-fsc-feuille="comptes"] [data-fsc-choix="tous"]');
      await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(600);
      dit(!(await o.pg.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `V3 ${ou} · ${sg} : rien ne déborde`);
    }
  } catch (err) { rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); }
  dit(!o.erreurs.length, `V3 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
  await o.ctx.close();
}

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const fen of FENETRES) {
      if (ECRANS.includes('stock')) await stock(nav, fen);
      for (const ec of ['colis', 'commandes']) if (ECRANS.includes(ec)) await ventes(nav, fen, ec);
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} ligne-plateforme-partout : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  if (rouges) process.exitCode = 1;
}
if (require.main === module) principal();
