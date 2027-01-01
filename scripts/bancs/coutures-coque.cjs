require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « coutures-coque » (29 déc.) — LES COUTURES DE LA COQUE.
//  Julien (après la tuile eBay d'Aujourd'hui qui comptait une fausse vente et ouvrait Vinted) : « tu regardes absolument toutes
//  les coutures, tout doit être irréprochable ». Une couture = un endroit où la coque passe la main à un écran.
//
//  Base INVENTÉE (`design-passe.cjs`, profil « Vinted + eBay » de navigation-sites), garde réseau. Ce banc TOUCHE chaque élément :
//    L  (1512 clair) CHAQUE entrée de la colonne (groupes dépliés) : l'écran ouvert est le sien (data-ecran), l'entrée touchée est
//       l'entrée allumée (aria-current), et une entrée d'un site (data-espace-site) mène dans l'espace de CE site — jamais dans
//       celui d'un autre ; une entrée sans site ne laisse aucun espace de site allumé ; la roue d'un groupe = Paramètres de CE site ;
//    M  (1512) CHAQUE ligne du menu du compte : son écran (data-nav-entree = data-ecran), le menu refermé, aucun espace de site ;
//    B  (390 sombre) CHAQUE onglet de la barre du niveau 1, puis dans chaque espace CHAQUE onglet et CHAQUE entrée du « ⋯ » :
//       la barre reste celle du site, l'onglet touché allumé, l'écran du bon site ; « ‹ » ramène au niveau 1 ;
//    H  (390) le retour du navigateur défait UN geste à la fois (espace → onglet → retour) ;
//    D  liens profonds `?tab=…&site=…&section=…` (390 et 1512) : l'écran ET l'espace annoncés ;
//    N  une notification du centre (cloche) ouvre l'écran de SON lien, dans l'espace de SON site ;
//    P  le « + » (Nouveau) s'ouvre et se referme sans changer d'écran ; la loupe s'ouvre et se referme sans changer d'écran ;
//    Z  aucune erreur de page.
//  Données jugées : data-* et nombres (jamais un libellé). `BANC_DIST=` juge un autre build ; `SHOTS=` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const ORIGINE = process.env.BANC_URL || `http://127.0.0.1:${PORT}`;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-coutures-coque');
fs.mkdirSync(SHOTS, { recursive: true });
const SEUL = String(process.env.SEUL || '').split(',').filter(Boolean);
const LARGEURS_BANC = String(process.env.BANC_LARGEUR || '390,1512').split(',').map(Number).filter(Boolean);   // un morceau du banc (CLAUDE.md §6, CI)
const veut = (k) => !SEUL.length || SEUL.includes(k);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } return c; };
// Prêt = l'écran posé ET les sites lus (plus de tête « en attente » au téléphone, plus de colonne en attente à l'ordinateur).
const pret = async (pg) => {
  await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  await pg.waitForFunction(() => document.documentElement.getAttribute('data-vrm-espace') !== 'attente' && !document.querySelector('[data-lat-attente]')
    && (document.querySelector('[data-lat-pli]') || document.querySelector('[data-n-onglets] [data-n-onglet="ebay"], [data-n-onglets][data-barre-espace]')), null, { timeout: 25000 }).catch(() => {});
 
};
const copie = (b) => JSON.parse(JSON.stringify(b));
function profil(b0) {
  const b = copie(b0);
  b.accounts = b.accounts.slice(0, 2);
  while (b.accounts.length < 2) { const a = copie(b0.accounts[0]); a.vinted_user_id = String(880000 + b.accounts.length); if (a.id) a.id = 'acc-' + b.accounts.length; a.vinted_login = 'compte_essai_' + b.accounts.length; b.accounts.push(a); }
  const tous = ['lbc_accounts', 'lbc_listings', 'vc_session', 'vc_listings', 'ebay_orders', 'lbc_ventes', 'vc_ventes', 'ebay_listings', 'ebay_comptes'];
  b.rows = b.rows.filter((r) => !tous.includes(r.id));
  b.rows.push({ id: 'ebay_orders', data: { capturedAt: new Date(Date.now() - 3600e3).toISOString(), items: [] } });
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'vendeur_essai' }] } });
  delete b.main[0].data.vrm_onglets_barre; delete b.main[0].data.vrm_barres;
  // Le centre des notifications : une vente eBay (lien de SON site) et un message Vinted.
  const at = (m) => new Date(Date.now() - m * 60000).toISOString();
  b.rows.push({ id: 'push_journal', data: { n: 2, rev: 'r1', entrees: [
    { seq: 2, at: at(5), famille: 'ventes', cat: 'vente', titre: 'Vendu', texte: 'Article A', url: '/?tab=ventes&site=ebay', etat: 'envoyee' },
    { seq: 1, at: at(9), famille: 'messages', cat: 'message', titre: 'Message', texte: 'Article B', url: '/?tab=messages&site=vinted', etat: 'envoyee' },
  ] } }, { id: 'push_journal_lu', data: { luJusqua: 0, lus: [] } });
  return b;
}

// L'état de la coque, lu dans le DOM (data-* seulement). Une page qui ne répond pas en 8 s rend `{ gelee: true }` (jamais un banc pendu).
const etat = (pg) => Promise.race([etatBrut(pg), new Promise((r) => setTimeout(() => r({ gelee: true }), 8000))]);
const etatBrut = (pg) => pg.evaluate(() => {
  const vis = (x) => !!x && x.getClientRects().length > 0;
  const m = document.querySelector('.vrm-main');
  const lat = document.querySelector('[data-n-laterale]');
  const bar = document.querySelector('[data-n-onglets]');
  const latAct = lat ? [...lat.querySelectorAll('.n-laterale-entree[aria-current="page"]')].map((e) => e.getAttribute('data-n-entree') || '') : [];
  const latActSite = lat ? [...lat.querySelectorAll('.n-laterale-entree[aria-current="page"]')].map((e) => (e.getAttribute('data-espace-site') || '') + ':' + (e.getAttribute('data-espace-onglet') || e.getAttribute('data-nav-entree') || '')) : [];
  const bAct = bar ? bar.querySelector('[aria-current="page"]') : null;
  const reg = document.querySelector('[data-parametres]');
  return {
    ecran: m ? m.getAttribute('data-ecran') : null,
    espaceLat: lat ? (lat.getAttribute('data-lat-espace') || '') : null,
    latAct, latActSite,
    barreEsp: bar && vis(bar) ? (bar.getAttribute('data-barre-espace') || '') : null,
    barreAct: bAct ? bAct.getAttribute('data-n-onglet') : '',
    bandeau: (() => { const b = document.querySelector('[data-esp-bandeau]'); return vis(b) ? b.getAttribute('data-esp-bandeau') : ''; })(),
    racine: document.documentElement.getAttribute('data-vrm-espace') || '',
    // La catégorie de Paramètres montrée : au téléphone la page poussée (`data-categorie-ouverte`), à l'ordinateur le volet de droite
    // (la section `data-categorie-ecran` visible) — les deux règles de l'écran, lues telles quelles.
    catReglages: reg ? (reg.getAttribute('data-categorie-ouverte') || ([...reg.querySelectorAll('[data-categorie-ecran]')].filter(vis).map((x) => x.getAttribute('data-categorie-ecran'))[0] || '')) : null,
    menuCompte: vis(document.getElementById('vrm-menu-compte')),
    feuilles: [...document.querySelectorAll('[role="dialog"]')].filter(vis).length,
    q: location.search,
  };
});

// Une touche du clavier ne pend jamais le banc (une page occupée la retient) : 5 s au plus.
const touche = (pg, k) => Promise.race([pg.keyboard.press(k).catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
// Après un toucher : l'état se stabilise (même état 1,6 s de suite, 14 s au plus — la machine du banc est lente, l'écran arrive à la demande).
async function pose(pg, depart = null) {
  const t0 = Date.now(); let der = '', depuis = Date.now();
  while (Date.now() - t0 < 14000) {
    await pg.waitForTimeout(400);
    const s = await etat(pg).catch(() => null); if (!s || s.gelee) continue;
    if (s.ecran === 'settings' && !s.catReglages && Date.now() - t0 < 12000) continue;   // Paramètres pas encore monté (son morceau arrive)
    const k = JSON.stringify(s);
    if (depart && s && s.ecran === depart && Date.now() - t0 < 6000) { der = k; depuis = Date.now(); continue; }
    if (k !== der) { der = k; depuis = Date.now(); continue; }
    if (Date.now() - depuis > 1600) return s;
  }
  return etat(pg);
}

// ── L · M : la colonne de l'ordinateur ──
async function colonne(nav, b0, erreursTout) {
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre: false, b: profil(b0), url: '/?tab=journee' });
  await pret(pg);
  await pg.waitForSelector('[data-lat-pli="ebay"]', { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  // Tous les groupes dépliés.
  for (let i = 0; i < 6; i++) { const n = await pg.$$('[data-lat-pli][aria-expanded="false"]'); if (!n.length) break; await n[0].click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(300); }
  const entrees = await pg.evaluate(() => [...document.querySelectorAll('[data-n-laterale] .n-laterale-entree')].filter((e) => e.getClientRects().length).map((e, i) => ({
    i, cle: e.getAttribute('data-n-entree') || '', nav: e.getAttribute('data-nav-entree') || '', site: e.getAttribute('data-espace-site') || '', onglet: e.getAttribute('data-espace-onglet') || '',
    n1site: e.getAttribute('data-n1-site') || '', sansPage: e.hasAttribute('data-n-sans-page') })));
  dit(entrees.length >= 10, `L0 la colonne porte ${entrees.length} entrées (≥ 10)`, entrees);
  await pg.screenshot({ path: path.join(SHOTS, 'colonne-1512-clair.png') });
    // L'écran commun que sert chaque onglet d'espace (la vue d'un site est l'écran commun filtré sur lui, `redirigerOnglet`).
  const ESP = { vinted: { annonces: 'annonces', ventes: 'ventes', achats: 'achats', messages: 'messages', favoris: 'messages' }, ebay: { annonces: 'annonces', commandes: 'ventes', messages: 'messages', offres: 'ventes', retours: 'ventes', performances: 'ventes' } };
  const SEULES = String(process.env.ENTREES || '').split(',').filter(Boolean);
  for (const e of entrees.filter((x) => !SEULES.length || SEULES.includes(x.cle) || SEULES.includes(x.site + '·' + x.onglet))) {
    // Repartir de Ma journée (un geste à la fois, chaque entrée jugée seule).
    const selE = e.site ? `[data-n-laterale] .n-laterale-entree[data-espace-site="${e.site}"][data-espace-onglet="${e.onglet}"]` : `[data-n-laterale] .n-laterale-entree[data-n-entree="${e.cle}"]:not([data-espace-site])`;
    // Le groupe de ce site replié (par un passage d'avant) : déplié d'abord.
    if (e.site) await pg.click(`[data-lat-pli="${e.site}"][aria-expanded="false"]`, { timeout: 2000 }).catch(() => {});
    await pg.click(selE, { timeout: 4000 }).catch(() => {});
    const s = await pose(pg, e.cle === 'journee' || e.sansPage ? null : 'journee');
    if (!dit(!s.gelee, `L7 [${e.site ? e.site + '·' + e.onglet : e.cle}] la page répond après le toucher`)) continue;
    const nom = e.site ? `${e.site}·${e.onglet}` : (e.cle || e.nav);
    if (e.site) {
      const attendu = (ESP[e.site] || {})[e.onglet];
      if (!s.ecran || !attendu || s.ecran !== attendu) console.log('     (écran servi : ' + s.ecran + ')');
      dit(s.espaceLat === e.site || (s.latActSite.length === 1 && s.latActSite[0] === `${e.site}:${e.onglet}`), `L1 [${nom}] mène dans l'espace de ${e.site}`, s);
      dit(s.latActSite.length === 1 && s.latActSite[0] === `${e.site}:${e.onglet}`, `L2 [${nom}] l'entrée touchée est la SEULE allumée`, s);
      if (attendu) dit(s.ecran === attendu, `L3 [${nom}] l'écran ouvert est ${attendu}`, s);
    } else if (e.sansPage) {
      // Une entrée qui ouvre une feuille ou un panneau (jamais un écran) : l'écran reste Ma journée, et c'est LUI qui reste allumé.
      dit(s.ecran === 'journee' && s.latAct.length === 1 && s.latAct[0] === 'journee', `L8 [${nom}] (feuille) l'écran reste Ma journée, toujours allumé`, s);
    } else {
      dit(!s.espaceLat, `L4 [${nom}] aucun espace de site allumé`, s);
      dit(s.latAct.length === 1 && (s.latAct[0] === e.cle), `L2 [${nom}] l'entrée touchée est la SEULE allumée`, s);
      const ecranAttendu = { 'n1-vinted': 'annonces', 'n1-ebay': 'plat_ebay' }[e.cle] || (e.cle || '').replace(/^n1-/, '');
      dit(s.ecran && (s.ecran === ecranAttendu || ecranAttendu === 'journee' && s.ecran === 'journee'), `L3 [${nom}] l'écran ouvert est le sien (${ecranAttendu})`, s);
    }
    await touche(pg, 'Escape'); await touche(pg, 'Escape');
    await Promise.race([pg.evaluate(() => { const j = document.querySelector('[data-n-laterale] .n-laterale-entree[data-n-entree="journee"]'); if (j) j.click(); }), new Promise((r) => setTimeout(r, 8000))]); await pg.waitForTimeout(900);
  }
  // La roue de chaque groupe de site : Paramètres de CE site.
  for (const site of await pg.evaluate(() => [...document.querySelectorAll('[data-lat-reglages]')].map((x) => x.getAttribute('data-lat-reglages')))) {
    await pg.click(`[data-lat-reglages="${site}"]`, { timeout: 4000 }).catch(() => {});
    const s = await pose(pg, 'journee');
    dit(s.ecran === 'settings' && s.catReglages === 'site-' + site, `L5 la roue du groupe ${site} : Paramètres de ${site}`, s);
    dit(!s.latAct.length || s.latActSite.every((x) => x.startsWith(site + ':')), `L6 la roue du groupe ${site} n'allume aucune entrée d'un autre site`, s);
    await Promise.race([pg.evaluate(() => { const j = document.querySelector('[data-n-laterale] .n-laterale-entree[data-n-entree="journee"]'); if (j) j.click(); }), new Promise((r) => setTimeout(r, 8000))]); await pg.waitForTimeout(900);
  }
  // M : le menu du compte.
  await pg.click('[data-nav-compte]', { timeout: 4000 }).catch(() => {});
  await pg.waitForSelector('#vrm-menu-compte [data-nav-entree]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(400);
  await pg.screenshot({ path: path.join(SHOTS, 'menu-compte-1512-clair.png') });
  const lignes = await pg.evaluate(() => [...document.querySelectorAll('#vrm-menu-compte [data-nav-entree]')].map((e) => e.getAttribute('data-nav-entree')));
  dit(lignes.length >= 4, `M0 le menu du compte porte ${lignes.length} lignes nommées`, lignes);
  for (const id of lignes) {
    if (!(await pg.evaluate(() => { const m = document.getElementById('vrm-menu-compte'); return !!m && m.getClientRects().length > 0; }))) { await pg.click('[data-nav-compte]', { timeout: 4000 }).catch(() => {}); await pg.waitForSelector('#vrm-menu-compte [data-nav-entree]', { timeout: 8000 }).catch(() => {}); }
    const av = (await etat(pg)).ecran;
    await pg.click(`#vrm-menu-compte [data-nav-entree="${id}"]`, { timeout: 4000 }).catch(() => {});
    const s = await pose(pg, av);
    dit(s.ecran === id, `M1 [${id}] du menu ouvre son écran`, s);
    dit(!s.menuCompte, `M2 [${id}] le menu se referme`, s);
    dit(!s.espaceLat && !s.latActSite.some((x) => x.split(':')[0]), `M3 [${id}] aucun espace de site allumé`, s);
  }
  erreursTout.push(...erreurs.map((x) => '[1512] ' + x));
  await ctx.close();
}

// ── B · H : la barre du téléphone ──
async function barres(nav, b0, erreursTout) {
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: true, b: profil(b0), url: '/?tab=journee' });
  await pret(pg);
  await pg.waitForSelector('[data-n-onglets] [data-n-onglet="ebay"]', { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const ids = await pg.evaluate(() => [...document.querySelectorAll('[data-n-onglets] .n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')));
  await pg.screenshot({ path: path.join(SHOTS, 'barre-390-sombre.png') });
  dit(ids.includes('vinted') && ids.includes('ebay'), `B0 la barre du niveau 1 : ${ids.join(' · ')}`, ids);
  const ATT = { journee: 'journee', garage: 'garage', compta: 'compta' };
  for (const id of ids) {
    { const av = (await etat(pg)).ecran; await pg.click(`[data-n-onglets] [data-n-onglet="${id}"]`, { timeout: 4000 }).catch(() => {}); var dep = av; }
    const s = await pose(pg, dep);
    if (id === 'vinted' || id === 'ebay') {
      dit(s.barreEsp === id && s.bandeau === id, `B1 [${id}] ouvre l'espace de ${id}`, s);
      const ong = await pg.evaluate(() => [...document.querySelectorAll('[data-n-onglets] .n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')));
      for (const o of ong) {
        { const av = (await etat(pg)).ecran; await pg.click(`[data-n-onglets] [data-n-onglet="${o}"]`, { timeout: 4000 }).catch(() => {}); var dep = av; }
        const t = await pose(pg, dep);
        dit(t.barreEsp === id && t.barreAct === o && t.bandeau === id, `B2 [${id}·${o}] la barre de ${id} reste, ${o} allumé`, t);
        await pg.screenshot({ path: path.join(SHOTS, `esp-${id}-${o}-390-sombre.png`) });
      }
      // Le « ⋯ » de l'espace : chaque entrée garde l'espace de CE site.
      await pg.click('[data-esp-plus]', { timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(800);
      const plus = await pg.evaluate(() => [...document.querySelectorAll('[data-esp-plus-entree]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-esp-plus-entree')));
      dit(plus.length >= 1, `B3 [${id}] le « ⋯ » porte ${plus.length} entrées`, plus);
      for (const p of plus) {
        if (!(await pg.evaluate(() => [...document.querySelectorAll('[data-esp-plus-entree]')].some((x) => x.getClientRects().length)))) { await pg.click('[data-esp-plus]', { timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(700); }
        { const av = (await etat(pg)).ecran; await pg.click(`[data-esp-plus-entree="${p}"]`, { timeout: 4000 }).catch(() => {}); var dep = av; }
        const t = await pose(pg, dep);
        dit(t.barreEsp === id, `B4 [${id}·⋯·${p}] la barre de ${id} est gardée`, t);
        if (p === 'reglages') dit(t.ecran === 'settings' && t.catReglages === 'site-' + id, `B5 [${id}·⋯·réglages] Paramètres de ${id}`, t);
      }
      { const av = (await etat(pg)).ecran; await pg.click('[data-esp-retour]', { timeout: 4000 }).catch(() => {}); var dep = av; }
      const r = await pose(pg, dep);
      dit(!r.barreEsp && !r.bandeau, `B6 [${id}] « ‹ » ramène au niveau 1`, r);
    } else {
      dit(!s.barreEsp && !s.bandeau && s.ecran === (ATT[id] || id), `B7 [${id}] ouvre ${ATT[id] || id}, au niveau 1`, s);
    }
  }
  // H : le retour du navigateur.
  await pg.click('[data-n-onglets] [data-n-onglet="journee"]', { timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(1500);
  { const av = (await etat(pg)).ecran; await pg.click('[data-n-onglets] [data-n-onglet="ebay"]', { timeout: 4000 }).catch(() => {}); var dep = av; }
  const h0 = await pose(pg, dep);
  const premier = h0.barreAct;
  const autre = await pg.evaluate((a) => [...document.querySelectorAll('[data-n-onglets] .n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')).find((x) => x !== a), premier);
  await pg.click(`[data-n-onglets] [data-n-onglet="${autre}"]`, { timeout: 4000 }).catch(() => {});
  await pg.goBack().catch(() => {});
  const h1 = await pose(pg);
  dit(h1.barreEsp === 'ebay' && h1.barreAct === premier, `H1 retour : eBay · ${premier} (un geste défait)`, { h0, h1 });
  await pg.goBack().catch(() => {});
  const h2 = await pose(pg);
  dit(!h2.barreEsp && h2.ecran === 'journee', `H2 retour encore : Ma journée, niveau 1`, h2);
  // P : le « + » et la loupe.
  for (const [cle, sel] of [['plus', '[data-n-tete-nouveau], [data-nav-plus]'], ['loupe', '[data-n-tete-loupe], [data-recherche-loupe]']]) {
    // La loupe de la tête est celle de Ventes (les autres écrans ont la leur dans la page) : jugée dans Vinted · Ventes.
    if (cle === 'loupe') { await pg.click('[data-n-onglets] [data-n-onglet="vinted"]', { timeout: 4000 }).catch(() => {}); await pose(pg); await pg.click('[data-n-onglets] [data-n-onglet="ventes"]', { timeout: 4000 }).catch(() => {}); }
    const avant = await pose(pg);
    const l = pg.locator(sel).filter({ visible: true }).first();
    const n = await l.count();
    dit(n > 0, `P0 [${cle}] présent au téléphone`, sel);
    if (!n) continue;
    await l.click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(900);
    await pg.screenshot({ path: path.join(SHOTS, `${cle}-390-sombre.png`) });
    const ouvert = await pose(pg);
    await touche(pg, 'Escape'); await pg.waitForTimeout(800);
    const apres = await pose(pg);
    dit(apres.ecran === avant.ecran && apres.barreEsp === avant.barreEsp, `P1 [${cle}] ouvert puis fermé : même écran, même espace`, { avant, ouvert, apres });
  }
  erreursTout.push(...erreurs.map((x) => '[390] ' + x));
  await ctx.close();
}

// ── C : la colonne seule (le composant, sans l'app) ──
// `BANC_LATERALE=<fichier>` juge une autre copie de src/natif/BarreLaterale.jsx (avant/après, mutation). Le composant est rendu
// par esbuild dans une page vide : Ma journée allumée, une entrée qui ouvre une feuille (`sansPage`), une entrée d'écran.
async function composant(nav) {
  const esbuild = require(path.join(__dirname, '..', '..', 'node_modules', 'esbuild'));
  const comp = process.env.BANC_LATERALE || path.join(__dirname, '..', '..', 'src', 'natif', 'BarreLaterale.jsx');
  const entree = `import React from 'react'; import { createRoot } from 'react-dom/client'; import { BarreLaterale } from ${JSON.stringify(comp)};
    function Banc() { const [actif, poser] = React.useState('journee');
      return React.createElement(BarreLaterale, { actif, onChoisir: poser, groupes: [{ titre: '', entrees: [
        { cle: 'journee', libelle: 'J' }, { cle: 'publications', libelle: 'P', sansPage: true, onChoisir: () => { window.__feuille = (window.__feuille || 0) + 1; } }, { cle: 'garage', libelle: 'G' } ] }] }); }
    createRoot(document.getElementById('r')).render(React.createElement(Banc));`;
  const r = await esbuild.build({ stdin: { contents: entree, resolveDir: path.join(__dirname, '..', '..', 'src'), loader: 'jsx' }, bundle: true, write: false, format: 'iife', loader: { '.css': 'empty', '.js': 'jsx' }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent', nodePaths: [path.join(__dirname, '..', '..', 'node_modules')] });
  const ctx = await nav.newContext({ viewport: { width: 1512, height: 900 } }); const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e)));
  await pg.setContent('<!doctype html><html><body><div id="r"></div></body></html>');
  await pg.addScriptTag({ content: r.outputFiles[0].text });
  await pg.waitForSelector('[data-n-entree="journee"]', { timeout: 10000 });
  const allumees = () => pg.evaluate(() => [...document.querySelectorAll('.n-laterale-entree[aria-current="page"]')].map((e) => e.getAttribute('data-n-entree')));
  await pg.click('[data-n-entree="publications"]'); await pg.waitForTimeout(300);
  const a1 = await allumees(); const f1 = await pg.evaluate(() => window.__feuille || 0);
  dit(f1 === 1 && a1.join(',') === 'journee', 'C1 une entrée qui ouvre une feuille (sansPage) : la feuille s’ouvre, Ma journée reste la seule allumée', { a1, f1 });
  dit(await pg.evaluate(() => document.querySelector('[data-n-entree="publications"]').hasAttribute('data-n-sans-page')), 'C2 l’entrée sans page le dit (data-n-sans-page, lu par le banc de l’app)');
  await pg.click('[data-n-entree="garage"]'); await pg.waitForTimeout(300);
  const a2 = await allumees();
  dit(a2.join(',') === 'garage', 'C3 une entrée d’écran s’allume au toucher, seule', a2);
  dit(!erreurs.length, 'C4 aucune erreur de page (composant)', erreurs);
  await ctx.close();
}

// ── D : liens profonds ──
const LIENS = [
  { url: '/?tab=ventes&site=ebay', esp: 'ebay', ecran: 'ventes', onglet: 'commandes' },
  { url: '/?tab=plat_ebay&section=offres', esp: 'ebay', ecran: 'ventes', onglet: 'offres' },
  { url: '/?tab=plat_ebay&section=agent', esp: 'ebay', ecran: 'ventes', onglet: 'retours' },
  { url: '/?tab=espace_ebay', esp: 'ebay' },
  // Les liens écrits par les notifications du serveur (api/_lib/*) : le rappel de l'agent eBay, une enchère eBay qui finit.
  { url: '/?tab=ebay_agent', esp: 'ebay', ecran: 'ventes', onglet: 'retours' },
  { url: '/?tab=plat_ebay&section=annonces', esp: 'ebay', ecran: 'annonces', onglet: 'annonces' },
  { url: '/?tab=espace_vinted', esp: 'vinted' },
  { url: '/?tab=ventes&site=vinted', esp: 'vinted', ecran: 'ventes', onglet: 'ventes' },
  { url: '/?tab=messages&site=vinted', esp: 'vinted', ecran: 'messages', onglet: 'messages' },
  { url: '/?tab=messages&vue=favoris', esp: 'vinted', ecran: 'messages', onglet: 'favoris' },
  { url: '/?tab=annonces&vue=republier', esp: 'vinted', ecran: 'annonces', onglet: 'annonces' },
  { url: '/?tab=settings&section=notifications', esp: '', ecran: 'settings' },
  { url: '/?tab=compta', esp: '', ecran: 'compta' },
  { url: '/?tab=garage', esp: '', ecran: 'garage' },
];
async function liens(nav, b0, erreursTout) {
  // Le lien que le SERVEUR écrit dans la notification d'une enchère eBay qui finit (la règle EXÉCUTÉE, jamais recopiée) : l'espace eBay.
  try {
    const { pathToFileURL } = require('url');
    const m = await import(pathToFileURL(path.join(__dirname, '..', '..', 'api', '_lib', 'ebay-gerer.js')).href);
    const u = m.notifEnchere({ titre: 'Article', minutes: 5, encheres: 1, itemId: '1' }).url;
    if (!LIENS.some((l) => l.url === u)) LIENS.push({ url: u, esp: 'ebay', source: 'notifEnchere' });
    dit(!/[?&]tab=ebay(&|$)/.test(u), `D0 la notification d'enchère eBay mène dans l'espace eBay (${u})`, u);
  } catch (e) { dit(false, 'D0 la notification d’enchère eBay se lit', String(e && e.message || e)); }
  for (const W of LARGEURS_BANC) {
    const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: W === 390, b: profil(b0), url: '/?tab=journee' });
    await pret(pg);
    for (const l of LIENS) {
      await pg.goto(ORIGINE + l.url).catch(() => {}); await pret(pg);
      const s = await pose(pg);
      const esp = W === 390 ? s.barreEsp || '' : (s.latActSite.length === 1 ? s.latActSite[0].split(':')[0] : (s.espaceLat || ''));
      dit(esp === l.esp, `D1 [${W}] ${l.url} : espace « ${l.esp || 'niveau 1'} »`, s);
      if (l.ecran) dit(s.ecran === l.ecran, `D2 [${W}] ${l.url} : écran ${l.ecran}`, s);
      if (l.onglet && W === 390) dit(s.barreAct === l.onglet, `D3 [${W}] ${l.url} : onglet ${l.onglet} allumé`, s);
      if (l.onglet && W === 1512) dit(s.latActSite.length === 1 && s.latActSite[0] === `${l.esp}:${l.onglet}`, `D3 [${W}] ${l.url} : l'entrée ${l.esp}·${l.onglet} allumée`, s);
    }
    erreursTout.push(...erreurs.map((x) => `[${W}] ` + x));
    await ctx.close();
  }
}

// ── N : une notification du centre ──
async function notifs(nav, b0, erreursTout) {
  for (const W of LARGEURS_BANC) {
    const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: W === 390, b: profil(b0), url: '/?tab=journee&cloche=1' });
    await pret(pg);
    // Un groupe replié se déplie (les deux notifications sont de genres différents : aucun groupe attendu).
    for (const g of await pg.$$('[data-centre-groupe][aria-expanded="false"]')) await g.click({ timeout: 3000 }).catch(() => {});
    const lignes = await pg.evaluate(() => [...document.querySelectorAll('[data-centre-entree]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-centre-entree')));
    await pg.screenshot({ path: path.join(SHOTS, `cloche-${W}.png`) });
    dit(lignes.length >= 2, `N0 [${W}] le centre montre les 2 notifications`, lignes);
    const sel = '[data-centre-entree="2"]';
    if (await pg.locator(sel).count()) {
      await pg.locator(sel).first().click({ timeout: 4000 }).catch(() => {}); await pret(pg);
      const s = await pose(pg);
      const esp = W === 390 ? s.barreEsp || '' : (s.latActSite.length === 1 ? s.latActSite[0].split(':')[0] : (s.espaceLat || ''));
      dit(s.ecran === 'ventes' && esp === 'ebay', `N1 [${W}] la vente eBay du centre ouvre eBay (écran et espace)`, s);
    }
    erreursTout.push(...erreurs.map((x) => `[${W}] ` + x));
    await ctx.close();
  }
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const b0 = base();
  const lancer = () => chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
  let nav = await lancer();
  const erreursTout = [];
  try {
    // Une page tuée par la machine (mémoire du conteneur, « Page crashed ») n'est pas un verdict : la partie est rejouée UNE fois.
    for (const [k, f] of [['C', composant], ['L', colonne], ['B', barres], ['D', liens], ['N', notifs]]) {
      if (!veut(k)) continue;
      for (let essai = 1; essai <= 3; essai++) {
        const o0 = ok, k0 = ko, e0 = erreursTout.length;
        try { await f(nav, b0, erreursTout); break; } catch (e) {
          const tuee = /crashed|Target (page, context or browser )?closed|has been closed/i.test(String(e && e.message || e));
          if (tuee && essai < 3) { console.log(`  ↻ partie ${k} rejouée (page tuée par la machine)`); ok = o0; ko = k0; erreursTout.length = e0; await nav.close().catch(() => {}); nav = await lancer(); continue; }
          dit(false, `la partie ${k} a planté`, String(e && e.stack || e)); break;
        }
      }
    }
  } catch (e) { dit(false, 'le banc a planté', String(e && e.stack || e)); }
  dit(!erreursTout.length, 'Z aucune erreur de page', erreursTout.slice(0, 8));
  await nav.close(); srv.close();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
