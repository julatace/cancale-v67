require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « navigation-sites » (23 déc.) — la navigation « comme Boursorama » validée par Julien (« Vas-y, c'est incroyable »).
//  Spécification : docs/passation/2026-12-23-vinted-ebay-archi.md §6 ; récit : docs/passation/2026-12-23-navigation-sites.md.
//  Règle : src/navigation/espaces.js ; dessin : src/navigation/EspaceUI.jsx ; coque : App.jsx (BottomBar, LateraleNative, AppCoeur).
//
//  Base INVENTÉE (`design-passe.cjs`), garde réseau. Profils : vinted1 · vinted5 · vinted-ebay · ebay (eBay seul) · nouveau.
//    N1  (390) la barre du NIVEAU 1 : Ma journée · les sites · Stock · Argent (« aucun site » : Ma journée · Stock · Argent) — 24 déc.,
//        Julien : « tout ce qui est mélangé, à part Argent, tu ne le mets pas dans la barre » (Stock gardé, avec son filtre par site) ;
//        N0 : aucun onglet mélangé (Annonces, Ventes, Achats, Messages…) dans la barre racine ni dans la tête de la colonne ;
//    E1  (390) toucher Vinted : la barre DEVIENT Annonces · Ventes · Achats · Messages · Favoris et offres ; la tête de l'espace
//        (« ‹ » nommé « Retour à Ma journée », pastille + nom, filet) ; le rond Messages RETIRÉ (un onglet Messages est visible) ;
//    E2  (390) Ventes dans l'espace : la barre reste celle de Vinted, « Ventes » allumé, l'écran = Ventes filtré sur Vinted ;
//    E3  (390) le retour du navigateur ramène au niveau 1 (Ma journée), sa barre revenue ;
//    E4  (390) « ‹ » ramène au niveau 1 ; retour dans Vinted ⇒ le DERNIER onglet ouvert (Ventes) ;
//    E7  (390) dans un espace, le titre = l'onglet, aucune 2e rangée ni carte qui double la barre ;
//    E8  (390) aucun libellé de la barre coupé ;  E9  « Modifier la barre » : retirer, gardé au rechargement, « Rétablir » ;
//    E10 (390) l'appui long sur la barre ouvre « Modifier la barre » ;  E11 filtres d'Annonces dans Vinted : « Relié », sans Plateforme ;
//    E5  (390) lien profond `?tab=plat_ebay&section=offres` ⇒ l'espace eBay sur Offres (vinted-ebay) ;
//    E6  (390) « ⋯ » de l'espace ⇒ « Réglages Vinted » ⇒ Paramètres ouvert sur les réglages de Vinted, la barre de Vinted gardée ;
//    C1  (1512) la colonne (26 déc.) : Général sans Messages ni Favoris, un groupe par site avec ses onglets, qui ne change pas en y entrant ;
//    C2  (1512) ni Leboncoin ni Vestiaire dans la colonne (26 déc., Julien : « sur l'ordi pour l'instant ») ; le téléphone garde leurs boutons ;
//    Z   aucune erreur de page.
//  ROUGE sur le code d'avant (`BANC_DIST=<dist d'avant>`) : N1 (la barre était Aujourd'hui · Annonces · Ventes · Achats · Argent), E1–E6, C1.
//  `SHOTS=dossier` garde les captures ; `PROFILS=vinted-ebay` en choisit.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// Le dessin ACTUEL, celui que voient les vendeurs (jamais le DOM d'avant le 17 nov. que la porte des bancs pose par défaut,
// `vrm_banc_dom_ancien`, scripts/bancs/_garde-reseau.cjs) : la coque se juge sur l'app servie.
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const ORIGINE = process.env.BANC_URL || `http://127.0.0.1:${PORT}`;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-navigation-sites');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3200); };
const copie = (b) => JSON.parse(JSON.stringify(b));
const SITE_LIGNES = { ebay: ['ebay_orders'] };
function profil(b0, { vinted, sites = [], ebayRelie = false }) {
  const b = copie(b0);
  b.accounts = b.accounts.slice(0, vinted);
  while (b.accounts.length < vinted) { const a = copie(b0.accounts[0]); a.vinted_user_id = String(880000 + b.accounts.length); if (a.id) a.id = 'acc-' + b.accounts.length; a.vinted_login = 'compte_essai_' + b.accounts.length; b.accounts.push(a); }
  const tous = ['lbc_accounts', 'lbc_listings', 'vc_session', 'vc_listings', 'ebay_orders', 'lbc_ventes', 'vc_ventes', 'ebay_listings', 'ebay_comptes'];
  b.rows = b.rows.filter((r) => !tous.includes(r.id));
  for (const s of sites) for (const id of SITE_LIGNES[s] || []) b.rows.push({ id, data: { capturedAt: new Date(Date.now() - 3600e3).toISOString(), items: [] } });
  if (ebayRelie) b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'vendeur_essai' }] } });
  delete b.main[0].data.vrm_onglets_barre; delete b.main[0].data.vrm_barres;
  return b;
}
// (27 déc., Julien : « ne doit pas avoir Leboncoin ») Ce banc joue le PROPRIÉTAIRE : eBay, qui lui est ouvert, est toujours dans SA barre
// (`sitesBarreOffre`, `ebayAjoute`). La barre d'un client suit son offre : audit-barre-racine.
const PROFILS = [
  { id: 'vinted1', nom: 'Vinted seul, 1 compte', vinted: 1, ebayAjoute: true, n1: ['journee', 'vinted', 'ebay', 'garage', 'compta'] },
  { id: 'vinted5', nom: 'Vinted seul, 5 comptes', vinted: 5, ebayAjoute: true, n1: ['journee', 'vinted', 'ebay', 'garage', 'compta'] },
  { id: 'vinted-ebay', nom: 'Vinted + eBay', vinted: 2, sites: ['ebay'], ebayRelie: true, n1: ['journee', 'vinted', 'ebay', 'garage', 'compta'] },
  { id: 'ebay', nom: 'eBay seul', vinted: 0, sites: ['ebay'], ebayRelie: true, n1: ['journee', 'ebay', 'garage', 'compta'] },
  { id: 'nouveau', nom: 'aucun site', vinted: 0, ebayAjoute: true, n1: ['journee', 'ebay', 'garage', 'compta'] },
].filter((p) => !process.env.PROFILS || process.env.PROFILS.split(',').includes(p.id));
const VINTED = ['annonces', 'ventes', 'achats', 'messages', 'favoris'];
// Les écrans mélangés (tous sites) : jamais une place de la barre racine (24 déc.). Les clés sont celles de la barre (`data-n-onglet`).
const MELANGES = ['annonces', 'paires', 'ventes', 'achats', 'messages', 'colis', 'cat_bord', 'favoris'];   // Stock : l'exception voulue (son filtre par site)

const barre = (pg) => pg.evaluate(() => { const bar = document.querySelector('[data-n-onglets]'); if (!bar || bar.hidden) return null;
  return { ids: [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')),
    actif: (bar.querySelector('[aria-current="page"]') || { getAttribute: () => '' }).getAttribute('data-n-onglet'), espace: bar.getAttribute('data-barre-espace') || '' }; });
const etat = (pg) => pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0;
  const b = document.querySelector('[data-esp-bandeau]'); const r = document.querySelector('[data-esp-retour]');
  return { bandeau: vis(b) ? b.getAttribute('data-esp-bandeau') : '', retour: vis(r) ? r.getAttribute('aria-label') : '', rond: [...document.querySelectorAll('[data-n-coque-messages]')].some(vis),
    ecran: (document.querySelector('.vrm-main') || { getAttribute: () => '' }).getAttribute('data-ecran'), q: location.search }; });
const toucher = async (pg, cle) => { await pg.click(`[data-n-onglets] [data-n-onglet="${cle}"]`).catch(() => {}); await pg.waitForTimeout(1800); };
const egal = (a, b) => Array.isArray(a) && a.join(',') === b.join(',');

async function telephone(nav, b0, p, erreursTout) {
  const t = `[${p.nom} · 390]`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: true, b: profil(b0, p), url: '/?tab=journee' });
  await pret(pg);
  const b1 = await barre(pg);
  dit(b1 && egal(b1.ids, p.n1) && !b1.espace, `N1 ${t} la barre du niveau 1 : ${p.n1.join(' · ')}`, b1);
  dit(b1 && !b1.ids.some((id) => MELANGES.includes(id)), `N0 ${t} aucun onglet mélangé (tous sites) dans la barre racine, sauf Ma journée et Argent`, b1);
  await pg.screenshot({ path: path.join(SHOTS, `${p.id}-390-n1.png`) });
  if (p.n1.includes('vinted')) {
    await toucher(pg, 'vinted');
    const b2 = await barre(pg), e2 = await etat(pg);
    dit(b2 && b2.espace === 'vinted' && egal(b2.ids, VINTED), `E1 ${t} Vinted : la barre devient ${VINTED.join(' · ')}`, b2);
    dit(e2.bandeau === 'vinted' && /Ma journée/.test(e2.retour), `E1 ${t} la tête de l'espace : « ‹ » (Retour à Ma journée) et Vinted`, e2);
    dit(!e2.rond, `E1 ${t} le rond Messages est retiré (onglet Messages visible)`, e2);
    await toucher(pg, 'ventes');
    const b3 = await barre(pg), e3 = await etat(pg);
    dit(b3 && b3.espace === 'vinted' && b3.actif === 'ventes' && e3.ecran === 'ventes', `E2 ${t} Ventes dans l'espace : la barre de Vinted, Ventes allumé`, { b3, e3 });
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-390-vinted-ventes.png`) });
    await pg.goBack().catch(() => {}); await pg.waitForTimeout(2200);
    const b4 = await barre(pg), e4 = await etat(pg);
    dit(b4 && !b4.espace && egal(b4.ids, p.n1) && e4.ecran === 'journee', `E3 ${t} le retour du navigateur : niveau 1 (Ma journée)`, { b4, e4 });
    await toucher(pg, 'vinted');
    const b5 = await barre(pg);
    dit(b5 && b5.espace === 'vinted' && b5.actif === 'ventes', `E4 ${t} retour dans Vinted : le dernier onglet ouvert (Ventes)`, b5);
    await pg.click('[data-esp-retour]').catch(() => {}); await pg.waitForTimeout(2000);
    const b6 = await barre(pg), e6 = await etat(pg);
    dit(b6 && !b6.espace && !e6.bandeau, `E4 ${t} « ‹ » : niveau 1`, { b6, e6 });
    await toucher(pg, 'vinted');
    await pg.click('[data-esp-plus]').catch(() => {}); await pg.waitForTimeout(900);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-390-vinted-plus.png`) });
    await pg.click('[data-esp-plus-entree="reglages"]').catch(() => {}); await pg.waitForTimeout(2500);
    const e7 = await etat(pg), b7 = await barre(pg);
    const cat = await pg.evaluate(() => { const r = document.querySelector('[data-parametres]'); return r ? r.getAttribute('data-categorie-ouverte') : null; });
    dit(e7.ecran === 'settings' && cat === 'site-vinted' && b7 && b7.espace === 'vinted', `E6 ${t} « ⋯ » → Réglages Vinted : Paramètres sur Vinted, la barre de Vinted gardée`, { e7, cat, b7 });
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-390-reglages-vinted.png`) });
  }
  if (p.id === 'vinted-ebay') {
    await pg.goto(ORIGINE + '/?tab=plat_ebay&section=offres').catch(() => {}); await pret(pg);
    const b8 = await barre(pg), e8 = await etat(pg);
    dit(b8 && b8.espace === 'ebay' && b8.actif === 'offres' && e8.bandeau === 'ebay', `E5 ${t} lien profond eBay · Offres : l'espace eBay sur Offres`, { b8, e8 });
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-390-ebay-offres.png`) });
    // E7 · dans un espace, le grand titre = l'onglet choisi ; aucune 2e rangée qui répète la barre ; « Retours et litiges » n'est pas une carte en plus.
    const e9 = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0;
      const h = [...document.querySelectorAll('[data-tete-native] h1, .n-v3-titre')].find(vis);
      const act = document.querySelector('[data-n-onglets] [aria-current="page"]');
      return { titre: h ? h.textContent.trim() : '', actif: act ? (act.getAttribute('aria-label') || (act.querySelector('.n-onglet-libelle') || {}).textContent || '').trim() : '',
        sous: [...document.querySelectorAll('[data-tache-sous]')].some(vis), litiges: [...document.querySelectorAll('.vrm-entree-litiges-hote')].some((x) => vis(x) && x.textContent.trim()),
        tete: [...document.querySelectorAll('[data-site-tete]')].some(vis),
        // les ronds posés dans le haut de l'écran (sous la tête) : leur nom, pour les nommer s'il y en a un de trop
        ronds: [...document.querySelectorAll('.vrm-main button')].filter((x) => { if (!vis(x) || x.closest('[data-esp-bandeau]')) return false; const r = x.getBoundingClientRect(); return r.top < 260 && r.left > 280 && r.width < 64; })
          .map((x) => (x.getAttribute('aria-label') || x.title || '') + ' ' + [...x.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name).join(' ') + ' @' + Math.round(x.getBoundingClientRect().top)) }; });
    dit(e9.titre && e9.titre === e9.actif && !e9.sous && !e9.litiges && !e9.tete && e9.ronds.length === 0, `E7 ${t} eBay · Offres : le titre est l'onglet, aucune rangée ni carte qui double la barre`, e9);
  }
  // E8 · aucun libellé de la barre coupé (375 px de large au plus serré, ici 390) : chaque libellé visible tient dans sa place.
  for (const site of ['vinted', ...(p.sites || [])]) {
    if (!p.n1.includes(site)) continue;
    // d'abord le niveau 1 (on peut être dans l'espace d'un AUTRE site), puis le site ; le banc vérifie qu'il y est bien.
    if (await pg.$('[data-esp-retour]')) { await pg.click('[data-esp-retour]').catch(() => {}); await pg.waitForTimeout(1200); }
    await toucher(pg, site);
    const dans = await barre(pg);
    if (!dans || dans.espace !== site) { dit(false, `E8 ${t} ${site} : l'espace ne s'ouvre pas`, dans); continue; }
    const coupes = await pg.evaluate(() => [...document.querySelectorAll('[data-n-onglets] .n-onglet-libelle')].filter((x) => x.getClientRects().length && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent));
    dit(!coupes.length, `E8 ${t} ${site} : aucun libellé de la barre coupé`, coupes);
    // E9 · « Modifier la barre » : retirer un onglet le retire de la barre, gardé au rechargement ; « Rétablir » rend la barre par défaut.
    if (site !== 'vinted') continue;
    await pg.click('[data-esp-plus]').catch(() => {}); await pg.waitForTimeout(700);
    await pg.click('[data-esp-modifier]').catch(() => {}); await pg.waitForTimeout(700);
    const avant = await barre(pg);
    await pg.click('[data-mb-dans="favoris"] .n-ordre-rond').catch(() => {}); await pg.waitForTimeout(700);
    const apres = await barre(pg);
    dit(avant && apres && apres.ids.length === avant.ids.length - 1 && !apres.ids.includes('favoris'), `E9 ${t} Modifier la barre : « Favoris et offres » retiré`, { avant, apres });
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
    await pg.reload().catch(() => {}); await pret(pg); await toucher(pg, 'vinted');
    const garde = await barre(pg);
    dit(garde && garde.espace === 'vinted' && !garde.ids.includes('favoris'), `E9 ${t} la barre posée est gardée au rechargement`, garde);
    await pg.click('[data-esp-plus]').catch(() => {}); await pg.waitForTimeout(700);
    await pg.click('[data-esp-modifier]').catch(() => {}); await pg.waitForTimeout(700);
    await pg.click('[data-mb-retablir]').catch(() => {}); await pg.waitForTimeout(700);
    const ret = await barre(pg);
    dit(ret && egal(ret.ids, VINTED), `E9 ${t} « Rétablir » : la barre de Vinted par défaut`, ret);
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
  }
  // E10 · l'APPUI LONG sur la barre ouvre « Modifier la barre » de CETTE barre ; l'onglet allumé ne change pas.
  // (24 déc.) Sans Vinted prouvé (eBay seul, aucun site), il n'y a pas d'espace Vinted : l'appui long se juge sur la barre du NIVEAU 1
  // (« Modifier la barre » du niveau 1, sur l'onglet Argent) ; E11 (Annonces DANS Vinted) n'a pas d'objet et le dit.
  const avecVinted = p.n1.includes('vinted');
  if (await pg.$('[data-esp-retour]')) { await pg.click('[data-esp-retour]').catch(() => {}); await pg.waitForTimeout(1200); }
  if (avecVinted) await toucher(pg, 'vinted');
  const av10 = await barre(pg);
  const cible10 = await pg.$(`[data-n-onglets] [data-n-onglet="${avecVinted ? 'achats' : 'compta'}"]`);
  if (cible10) { const r = await cible10.boundingBox(); await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pg.mouse.down(); await pg.waitForTimeout(800); await pg.mouse.up(); await pg.waitForTimeout(900); }
  const e10 = await pg.evaluate(() => ({ feuille: [...document.querySelectorAll('[data-esp-modifier-feuille]')].some((x) => x.getClientRects().length > 0) }));
  const ap10 = await barre(pg);
  dit(!!cible10 && e10.feuille && av10 && ap10 && ap10.actif === av10.actif && ap10.espace === (avecVinted ? 'vinted' : av10.espace), `E10 ${t} appui long sur la barre ${avecVinted ? 'de Vinted' : 'du niveau 1'} : « Modifier la barre », l’onglet allumé ne change pas`, { e10, av10, ap10 });
  await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
  // E11 · dans l'espace Vinted, les filtres d'Annonces : « Relié » (Seulement sur Vinted / Aussi sur eBay) avec un autre site prouvé,
  // et jamais la rangée « Plateforme » (la plateforme EST l'espace : aucune PILULE de site, ni dans la feuille ni sur l'écran ; le
  // bouton des comptes de la même rangée reste) ; un seul site : pas de « Relié ».
  if (!avecVinted) console.log(`  ℹ️ E11 ${t} sans objet : aucun espace Vinted (Vinted n'est pas prouvé)`);
  else { await toucher(pg, 'annonces'); await pg.waitForTimeout(1200);
  await pg.click('.n-af-filtrer').catch(() => {}); await pg.waitForTimeout(1500);
  const e11 = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0;
    return { relie: [...document.querySelectorAll('[data-af-relie]')].some(vis), choix: [...document.querySelectorAll('[data-af-relie-choix]')].filter(vis).map((x) => x.getAttribute('data-af-relie-choix')),
      plateforme: [...document.querySelectorAll('[data-fsc="annonces"] [data-fsc-site], [data-fsc="annonces"] [data-ad-v4-site]')].some(vis), feuille: [...document.querySelectorAll('[data-af-feuille]')].some(vis) }; });
  const deux = (p.sites || []).length > 0;
  dit(e11.feuille && !e11.plateforme && (deux ? e11.relie && e11.choix.join(',') === 'seul,deux' : !e11.relie), `E11 ${t} filtres d’Annonces dans Vinted : ${deux ? '« Relié » (Seulement sur Vinted · Aussi sur eBay)' : 'pas de « Relié » (un seul site)'}, aucune rangée Plateforme`, e11);
  if (SHOTS && deux) await pg.screenshot({ path: path.join(SHOTS, `${p.id}-390-filtres-relie.png`) });
  await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); }
  erreursTout.push(...erreurs.map((e) => `${t} ${e}`));
  await ctx.close();
}

async function ordinateur(nav, b0, p, erreursTout) {
  const t = `[${p.nom} · 1512]`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre: true, b: profil(b0, p), url: '/?tab=journee' });
  await pret(pg);
  // ⚠️⚠️ (26 déc., refonte de l'ordinateur validée par Julien, puis « laisser email et stock, tu enlèves messages et favoris, c'est déjà dans
  // chaque plateforme… enlever Le Bon Coin et Vestiaire Collectif, sur l'ordi pour l'instant ») La colonne montre TOUT, en groupes : Général
  // (Ma journée · Stock · Argent · E-mails), un groupe par site (ses onglets), Outils. Sans aucun site : la tête du niveau 1, comme avant.
  const lireCol = () => pg.evaluate(() => ({ groupes: [...document.querySelectorAll('[data-rail-natif] .n-laterale-groupe')].map((g) => ({ site: (g.querySelector('[data-lat-pli]') || { getAttribute: () => '' }).getAttribute('data-lat-pli'),
      ids: [...g.querySelectorAll('[data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree')) })), retour: !!document.querySelector('[data-rail-natif] [data-esp-retour]'),
    hors: [...document.querySelectorAll('[data-rail-natif] .n-laterale-groupe [data-menu-bientot], [data-rail-natif] [data-espace-site], [data-rail-natif] [data-lat-pli], [data-rail-natif] .n-laterale-groupe [data-n1-site]')].map((x) => x.getAttribute('data-menu-bientot') || x.getAttribute('data-espace-site') || x.getAttribute('data-lat-pli') || x.getAttribute('data-n1-site')).filter((x) => /leboncoin|vestiaire/.test(x || '')),
    ecran: document.querySelector('.vrm-main').getAttribute('data-ecran') }));
  const sitesP = p.n1.filter((id) => ['vinted', 'ebay'].includes(id));
  const c0 = await lireCol(); const tete = c0.groupes[0] && c0.groupes[0].ids;
  const attendu = sitesP.length ? ['journee', 'garage', 'compta', 'emails'] : [...p.n1];
  dit(egal(tete, attendu), `C1 ${t} la colonne, en tête : ${attendu.join(' · ')}`, tete);
  dit(Array.isArray(tete) && !tete.some((id) => MELANGES.includes(id)), `N0 ${t} ni Messages ni Favoris en tête de la colonne`, tete);
  dit(egal(c0.groupes.map((g) => g.site).filter(Boolean), sitesP), `C1 ${t} un groupe par site : ${sitesP.join(' · ') || 'aucun'}`, c0.groupes);
  dit(!c0.hors.length, `C2 ${t} ni Leboncoin ni Vestiaire dans la colonne (26 déc.)`, c0.hors);
  await pg.screenshot({ path: path.join(SHOTS, `${p.id}-1512-n1.png`) });
  if (sitesP.includes('vinted')) {
    const gv = c0.groupes.find((g) => g.site === 'vinted');
    dit(gv && egal(gv.ids.slice(0, 5), VINTED), `C1 ${t} sous Vinted : ses onglets, Messages et Favoris compris`, gv);
    await pg.click('[data-rail-natif] [data-espace-site="vinted"][data-espace-onglet="ventes"]').catch(() => {}); await pg.waitForTimeout(2200);
    const c = await lireCol();
    dit(c.ecran === 'ventes' && !c.retour && egal(c.groupes[0].ids, attendu), `C1 ${t} entrer dans Vinted · Ventes : la colonne ne change pas (plus de « ‹ »)`, c);
    await pg.screenshot({ path: path.join(SHOTS, `${p.id}-1512-vinted.png`) });
  }
  erreursTout.push(...erreurs.map((e) => `${t} ${e}`));
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const b0 = base();
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const erreurs = [];
  try {
    for (const p of PROFILS) { console.log(`\n— ${p.nom}`); await telephone(nav, b0, p, erreurs); await ordinateur(nav, b0, p, erreurs); }
  } catch (e) { dit(false, 'le banc s’est déroulé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  dit(erreurs.length === 0, 'Z aucune erreur de page', erreurs.slice(0, 5));
  console.log(`\nnavigation-sites : ${ok} ✅ · ${ko} ❌ (captures : ${SHOTS})`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
