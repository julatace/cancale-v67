require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LA BARRE D'ONGLETS AU CHOIX (9 déc., Julien : « laisser le choix un peu comme les apps iPhone de mettre les onglets
//  que on veut ») — comme l'onglet « Plus » de Musique ou d'Horloge. Récit : docs/passation/2026-12-09-onglets-au-choix.md.
//
//  ⚠️⚠️ 23 déc. — RÉÉCRIT sur la navigation « comme Boursorama » (Julien : « Vas-y, c'est incroyable » ; récit
//  docs/passation/2026-12-23-navigation-sites.md) : SA barre est `vrm_barres` (téléphone et ordinateur séparés, 3 à 5 places,
//  « Rétablir »), un site PROUVÉ est une place de la barre qui ouvre SON espace ; l'ancien choix `vrm_onglets_barre` n'est plus lu.
//  Ce que le banc protégeait est gardé, chaque contrôle sur la règle nouvelle (même lettre ; les anciens énoncés : git log).
//  Base INVENTÉE (`design-passe.cjs`), garde réseau, dessin ACTUEL. Téléphone 390 × 844 tactile, clair ET sombre :
//    K1  rien posé : Ma journée · les sites PROUVÉS · Argent (ici Vinted, eBay, Leboncoin : Stock cède), aucun « Plus » ;
//    K2  Menu → UNE entrée « Onglets de la barre » ouvre « Modifier la barre » : Dans la barre = la barre, À ajouter = Stock,
//        Messages, aucun site non prouvé ;
//    K3  retirer Leboncoin et eBay (−), ajouter Stock (+), le GLISSER en 2e place (la poignée, au doigt) : l'aperçu et la barre
//        suivent — Ma journée · Stock · Vinted · Argent ; à 3 places, le « − » est éteint et ne retire rien ;
//    K4  la barre : places égales, ≥ 44 de haut, libellés ≥ 10 px et entiers ;
//    K5  Stock s'ouvre depuis la barre et s'allume, sans rond de retour, UN titre « Stock » ;
//    K6  un site retiré de la barre reste à DEUX touchers : le rond du Menu puis « Sites » → son espace (eBay, Vestiaire) ;
//    K7  le choix tient au rechargement (réglage rangé) ;
//    K8  une barre posée D'AVANT (`vrm_onglets_barre`, avec des sites) ne change rien ; Vinted ⇒ SON espace (ses 5 onglets),
//        Annonces de Vinted s'ouvre ; Menu → Sites → Vestiaire ⇒ son espace ; eBay : jamais un écran blanc ;
//    N2  Messages ouvert depuis le Menu : le rond de retour y ramène ;
//    N3  (24 déc.) Messages rangé dans SA barre d'avant : retiré de la barre racine (mélangé), le rond Messages reste ;
//    N4  Vestiaire · Annonces (son espace) : l'écran COMMUN filtré sur Vestiaire, UN titre, aucun bandeau ni « ‹ Annonces » ;
//        Vestiaire · Ventes : Ventes filtré sur Vestiaire ;
//    N5  `?tab=plat_leboncoin&section=colis` : Ventes · Leboncoin (l'espace Leboncoin), pas tous les sites ;
//  Ordinateur 1512, clair ET sombre :
//    K9  rien posé : la tête de la colonne = la barre du niveau 1 (+ Messages) ; un choix posé au TÉLÉPHONE ne la change pas ;
//    N6  un site de la colonne ⇒ la colonne de SON espace ; son onglet Ventes s'allume, lui seul.
//  Échoue sur le code d'avant (`BANC_DIST=<dist d'avant>`) : K1–K3, K6–K9, N3, N6.
//  `SHOTS=dossier` garde les captures ; `VIDEO=dossier` filme le geste « Modifier » (390 clair) ; `DSF=2` captures nettes.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le dessin que voient les vendeurs
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-onglets-choix');
fs.mkdirSync(SHOTS, { recursive: true });
const VIDEO = process.env.VIDEO || '';
const DSF = Number(process.env.DSF || 1);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
// « ‹ » d'un espace ouvert depuis le Menu ramène au Menu (d'où on venait) : on le referme par SA croix pour revenir à la barre.
const fermerMenu = async (pg) => { if (await pg.locator('[data-n-menu-fermer]').first().isVisible().catch(() => false)) { await pg.click('[data-n-menu-fermer]').catch(() => {}); await pg.waitForTimeout(900); } };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(2600); };
const SITES_IDS = ['vinted', 'ebay', 'leboncoin', 'vestiaire'];
// (24 déc.) Ma journée · deux sites · Stock · Argent : Leboncoin et Vestiaire (sites en trop) au Menu.
const DEFAUT = ['journee', 'vinted', 'ebay', 'garage', 'compta'];    // base de ce banc : quatre sites prouvés
// (24 déc., Julien : « tout ce qui est mélangé, à part Argent, tu ne le mets pas dans la barre ») Stock n'est plus proposable : le choix
// voulu se fait avec les SITES (Leboncoin retiré puis remis, glissé en 2e ; eBay reste hors de la barre pour K6).
const VOULU = ['journee', 'leboncoin', 'vinted', 'compta'];
const MELANGES = ['annonces', 'paires', 'ventes', 'achats', 'messages', 'colis', 'cat_bord', 'favoris'];   // Stock : l'exception voulue
const ecranVu = (pg) => pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return m && m.getAttribute('data-ecran'); });
const attendreEcran = (pg, id) => pg.waitForFunction((x) => { const m = document.querySelector('.vrm-main'); return m && m.getAttribute('data-ecran') === x; }, id, { timeout: 20000 }).catch(() => {});
const barre = (pg) => pg.evaluate(() => {
  const bar = document.querySelector('[data-n-onglets]'); if (!bar) return null;
  const tabs = [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length);
  return { ordre: tabs.map((x) => x.getAttribute('data-n-onglet')), actif: (bar.querySelector('[aria-current="page"]') || { getAttribute: () => null }).getAttribute('data-n-onglet'),
    espace: bar.getAttribute('data-barre-espace') || '',
    larg: tabs.map((x) => Math.round(x.getBoundingClientRect().width * 10) / 10), haut: tabs.map((x) => Math.round(x.getBoundingClientRect().height)),
    libelles: tabs.map((x) => { const l = x.querySelector('.n-onglet-libelle'); if (!l) return null; const r = document.createRange(); r.selectNodeContents(l);
      return { t: l.textContent, px: parseFloat(getComputedStyle(l).fontSize), entier: r.getBoundingClientRect().width <= l.getBoundingClientRect().width + 1 }; }) };
});
// SA barre est un RÉGLAGE SYNCHRONISÉ (`vrm_barres`, SYNC_KEYS) : posé dans `main` du nuage ET sur l'appareil (§6.3 : la vraie forme).
const avecBarres = (b, barres) => { const x = JSON.parse(JSON.stringify(b)); if (barres) x.main[0].data.vrm_barres = barres; else delete x.main[0].data.vrm_barres; return x; };
const barresTel = (ids) => ({ v: 1, tel: { n1: { ids, connus: ['vinted', 'ebay', 'leboncoin', 'vestiaire'] } }, rev: 1, at: 1 });
const toucher = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); await l.tap({ timeout: 15000 }); };
const versMenu = async (pg) => { await toucher(pg, '[data-v4-grille-menu]').catch(() => {}); await attendreEcran(pg, 'menu'); await pg.waitForTimeout(800);
  if ((await ecranVu(pg)) !== 'menu') { await pg.evaluate(() => { try { history.pushState(null, '', '/?tab=menu'); window.dispatchEvent(new PopStateEvent('popstate')); } catch (_) {} }); await attendreEcran(pg, 'menu'); await pg.waitForTimeout(700); } };
const feuille = (pg) => pg.evaluate(() => { const f = document.querySelector('[data-esp-modifier-feuille]'); if (!f || !f.getClientRects().length) return null;
  return { dans: [...f.querySelectorAll('[data-mb-dans]')].map((x) => x.getAttribute('data-mb-dans')), hors: [...f.querySelectorAll('[data-mb-hors]')].map((x) => x.getAttribute('data-mb-hors')),
    moinsEteints: f.querySelectorAll('[data-mb-dans][data-mb-seul]').length, apercu: (f.querySelector('[data-esp-mb-apercu]') || { getAttribute: () => null }).getAttribute('data-esp-mb-apercu') }; });
const geste = async (pg, sel) => { await toucher(pg, sel).catch(() => {}); await pg.waitForTimeout(450); };

async function telephone(nav, b, sombre, erreursTout) {
  const t = `390 ${sombre ? 'sombre' : 'clair'}`, th = sombre ? 'sombre' : 'clair';
  const video = VIDEO && !sombre ? VIDEO : '';
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b, url: '/?tab=journee', dsf: DSF, video });
  await pret(pg);
  await pg.evaluate(() => { document.documentElement.style.setProperty('--n-bas-sur', '34px'); for (const x of document.querySelectorAll('.vrm-toast')) try { x.click(); } catch (_) {} });
  const k1 = await barre(pg);
  dit(k1 && k1.ordre.join(',') === DEFAUT.join(',') && k1.espace === '', `K1 ${t} : rien posé ⇒ ${DEFAUT.join(' · ')}, aucun « Plus »`, k1 && k1.ordre);
  await pg.screenshot({ path: path.join(SHOTS, `390-${th}-1-defaut.png`) });
  // K2
  await versMenu(pg);
  const entrees = await pg.locator('[data-onglets-modifier-ouvrir]').evaluateAll((l) => l.filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-onglets-modifier-ouvrir')));
  dit(entrees.length === 1, `K2 ${t} : le Menu porte UNE entrée vers « Onglets de la barre »`, entrees);
  if (entrees.length) await toucher(pg, `[data-onglets-modifier-ouvrir="${entrees[0]}"]`).catch(() => {});
  await pg.waitForSelector('[data-esp-modifier-feuille]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(700);
  const k2 = await feuille(pg);
  dit(k2 && k2.dans.join(',') === DEFAUT.join(',') && !k2.hors.some((x) => MELANGES.includes(x)) && !k2.hors.some((x) => SITES_IDS.includes(x) && !['leboncoin', 'vestiaire'].includes(x)),
    `K2 ${t} : « Modifier la barre » : Dans la barre = la barre ; À ajouter : aucun écran mélangé (Stock, Messages…), aucun site non prouvé`, k2);
  await pg.screenshot({ path: path.join(SHOTS, `390-${th}-2-modifier.png`) });
  // K3
  await geste(pg, '[data-esp-modifier-feuille] [data-mb-dans="garage"] .n-ordre-rond');
  await geste(pg, '[data-esp-modifier-feuille] [data-mb-dans="ebay"] .n-ordre-rond');
  const plancher = await feuille(pg);
  dit(plancher && plancher.dans.length === 3 && plancher.moinsEteints === 3, `K3 ${t} : à 3 places, chaque « − » est éteint (jamais moins de 3)`, plancher);
  // le « − » éteint ne retire rien (à 3 places)
  await geste(pg, '[data-esp-modifier-feuille] [data-mb-dans="vinted"] .n-ordre-rond');
  await geste(pg, '[data-esp-modifier-feuille] [data-mb-hors="leboncoin"] .n-ordre-rond');
  // Stock glissé en 2e place par SA poignée (au doigt), comme l'écran « Modifier » d'avant
  try {
    const poignee = pg.locator('[data-esp-modifier-feuille] [data-mb-dans="leboncoin"] .n-ordre-poignee').first();
    const cible = pg.locator('[data-esp-modifier-feuille] [data-mb-dans="vinted"]').first();
    const a = await poignee.boundingBox(), c = await cible.boundingBox();
    if (a && c) {
      await pg.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await pg.mouse.down();
      for (let k = 1; k <= 12; k++) { await pg.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + (c.y + c.height * 0.3 - a.y - a.height / 2) * k / 12); await pg.waitForTimeout(40); }
      await pg.mouse.up(); await pg.waitForTimeout(600);
    }
  } catch (e) { dit(false, `K3 ${t} : glisser la poignée`, String(e.message || e)); }
  const k3 = await feuille(pg);
  dit(k3 && k3.dans.join(',') === VOULU.join(',') && k3.apercu === VOULU.join(','), `K3 ${t} : − Stock, − eBay, + Leboncoin glissé en 2e (l’aperçu suit) : ${k3 && k3.dans.join(' · ')}`, k3);
  await pg.screenshot({ path: path.join(SHOTS, `390-${th}-3-modifie.png`) });
  await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
  await pg.locator('[data-esp-modifier-feuille] .n-feuille-terminer, [data-esp-modifier-feuille] [data-n-feuille-fermer], [data-esp-modifier-feuille] [aria-label]').first().isVisible().then(async (v) => { if (v) await pg.locator('[data-esp-modifier-feuille] [data-n-feuille-fermer], [data-esp-modifier-feuille] .n-feuille-fermer').first().tap({ timeout: 3000 }).catch(() => {}); }).catch(() => {});
  await pg.waitForTimeout(600);
  // le Menu (plein écran, sans barre au dessin actuel) se referme par SA croix : on revient à l'écran d'avant, la barre en bas.
  if (await pg.locator('[data-n-menu-fermer]').first().isVisible().catch(() => false)) { await pg.click('[data-n-menu-fermer]').catch(() => {}); await pg.waitForTimeout(900); }
  // K4
  const k4 = await barre(pg);
  dit(k4 && k4.ordre.join(',') === VOULU.join(','), `K4 ${t} : la barre = ${VOULU.join(' · ')}`, k4 && k4.ordre);
  dit(k4 && Math.max(...k4.larg) - Math.min(...k4.larg) <= 1 && Math.min(...k4.haut) >= 44 && k4.libelles.every((l) => l && l.px >= 10 && l.entier), `K4 ${t} : places égales (${k4 && k4.larg.join('/')}), ≥ 44, libellés ≥ 10 px entiers`, k4);
  // K5
  await toucher(pg, '[data-n-onglet="compta"]').catch(() => {}); await attendreEcran(pg, 'compta'); await pg.waitForTimeout(900);
  const k5 = { ecran: await ecranVu(pg), actif: (await barre(pg) || {}).actif, retour: await pg.locator('[data-n-tete] [data-n-retour-menu]').count(),
    titres: await pg.evaluate(() => [...document.querySelectorAll('h1, h2, [class*="titre"]')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().top < 400 && !x.querySelector('h1, h2, [class*="titre"]') && x.textContent.trim() === 'Stock').length) };
  dit(k5.ecran === 'compta' && k5.actif === 'compta' && k5.retour === 0, `K5 ${t} : Argent s’ouvre depuis la barre, s’allume, sans « ‹ Menu »`, k5);
  await pg.screenshot({ path: path.join(SHOTS, `390-${th}-4-stock.png`) });
  // K6 — deux touchers : le rond du Menu, puis le site dans « Sites »
  for (const site of ['ebay', 'vestiaire']) {
    await toucher(pg, '[data-n-onglet="journee"]').catch(() => {}); await attendreEcran(pg, 'journee'); await pg.waitForTimeout(600);
    await versMenu(pg);
    const grp = await pg.evaluate(() => [...document.querySelectorAll('[data-groupe-sites]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-groupe-sites')));
    if (site === 'ebay') await pg.screenshot({ path: path.join(SHOTS, `390-${th}-5-menu.png`) });
    await toucher(pg, `[data-groupe-sites="${site}"]`).catch(() => {}); await pg.waitForTimeout(1800);
    const r = { grp, ...(await barre(pg) || {}), ecran: await ecranVu(pg) };
    dit(grp.includes(site) && r.espace === site, `K6 ${t} : ${site} retiré de la barre, ouvert en 2 touchers (Menu → Sites → son espace)`, { grp, espace: r.espace, ecran: r.ecran });
    await pg.click('[data-esp-retour]').catch(() => {}); await pg.waitForTimeout(1200); await fermerMenu(pg);
  }
  // K7
  await pg.reload(); await pret(pg);
  const k7 = await barre(pg);
  dit(k7 && k7.ordre.join(',') === VOULU.join(','), `K7 ${t} : le choix tient au rechargement`, k7 && k7.ordre);
  erreursTout.push(...erreurs);
  await ctx.close();
  if (video) { try { for (const f of fs.readdirSync(video)) if (f.endsWith('.webm') && !f.startsWith('modifier')) fs.renameSync(path.join(video, f), path.join(video, 'modifier-390-clair.webm')); } catch (_) {} }
}

async function sites(nav, b, erreursTout) {
  // Une barre posée D'AVANT (le réglage du 9 déc., avec des sites) n'est plus lue : la barre est celle des sites prouvés.
  const choix = JSON.stringify({ v: 1, barre: ['journee', 'leboncoin', 'vinted', 'ebay'], rev: 1, at: 1 });
  const bb = JSON.parse(JSON.stringify(b)); bb.main[0].data.vrm_onglets_barre = JSON.parse(choix);
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: false, b: bb, url: '/?tab=journee', dsf: DSF, ls: { vrm_onglets_barre: choix } });
  await pret(pg);
  const k = await barre(pg);
  dit(k && k.ordre.join(',') === DEFAUT.join(','), 'K8 390 : une barre posée d’avant ne change rien (les sites prouvés, Argent dedans)', k && k.ordre);
  await toucher(pg, '[data-n-onglet="vinted"]').catch(() => {}); await pg.waitForTimeout(1800);
  const v = await barre(pg);
  dit(v && v.espace === 'vinted' && v.ordre.join(',') === 'annonces,ventes,achats,messages,favoris', 'K8 390 : Vinted ouvre SON espace (Annonces · Ventes · Achats · Messages · Favoris et offres)', v && { espace: v.espace, ordre: v.ordre });
  await pg.screenshot({ path: path.join(SHOTS, '390-clair-6-vinted.png') });
  await toucher(pg, '[data-n-onglet="annonces"]').catch(() => {}); await attendreEcran(pg, 'annonces'); await pg.waitForTimeout(900);
  dit((await ecranVu(pg)) === 'annonces', 'K8 390 : Vinted · Annonces ouvre Annonces', await ecranVu(pg));
  await pg.click('[data-esp-retour]').catch(() => {}); await pg.waitForTimeout(1200); await fermerMenu(pg);
  await versMenu(pg); await toucher(pg, '[data-groupe-sites="vestiaire"]').catch(() => {}); await pg.waitForTimeout(1800);
  const vc = await barre(pg);
  dit(vc && vc.espace === 'vestiaire', 'K8 390 : Menu → Sites → Vestiaire ouvre SON espace', vc && { espace: vc.espace, ordre: vc.ordre, ecran: await ecranVu(pg) });
  await pg.screenshot({ path: path.join(SHOTS, '390-clair-6-vestiaire.png') });
  await pg.click('[data-esp-retour]').catch(() => {}); await pg.waitForTimeout(1200); await fermerMenu(pg);
  await toucher(pg, '[data-n-onglet="ebay"]').catch(() => {}); await pg.waitForTimeout(3500);
  const e = await pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), texte: (document.querySelector('.vrm-main').innerText || '').trim().length,
    espace: (document.querySelector('[data-n-onglets]') || { getAttribute: () => '' }).getAttribute('data-barre-espace') }));
  dit(e.espace === 'ebay' && e.texte > 40, 'K8 390 : eBay ouvre l’espace eBay — jamais blanc', e);
  await pg.screenshot({ path: path.join(SHOTS, '390-clair-7-ebay.png') });
  erreursTout.push(...erreurs);
  await ctx.close();
}

const tete = (pg) => pg.evaluate(() => { const t = document.querySelector('[data-n-tete]'); const vis = (x) => !!x && x.getClientRects().length > 0;
  return { retours: t ? [...t.querySelectorAll('[data-v3-retour], [data-n-retour-menu], .n-barre-retour')].filter(vis).length : -1, rondMessages: [...document.querySelectorAll('[data-n-coque-messages]')].some(vis),
    titres: [...document.querySelectorAll('h1, h2, [class*="titre"]')].filter((x) => vis(x) && x.getBoundingClientRect().top < 260 && !x.querySelector('h1, h2, [class*="titre"]')).map((x) => x.textContent.trim()).filter(Boolean) }; });
const h1Vus = (pg, txt) => pg.evaluate((t) => [...document.querySelectorAll('.vrm-main h1, [data-n-tete] h1, .n-grand-titre, [data-n-tete] [class*="titre"]')].filter((x) => x.getClientRects().length && !x.querySelector('h1, [class*="titre"]') && x.textContent.trim() === t).length, txt);
async function navigation(nav, b, sombre, erreursTout) {
  const t = `390 ${sombre ? 'sombre' : 'clair'}`, th = sombre ? 'sombre' : 'clair';
  { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b, url: '/?tab=journee', dsf: DSF });
    await pret(pg);
    await versMenu(pg);
    await toucher(pg, '[data-nav-entree="messages"]').catch(() => {}); await attendreEcran(pg, 'messages'); await pg.waitForTimeout(1200);
    const rond = pg.locator('[data-n-tete] [data-v4-retour="messages"], [data-n-tete] [data-v3-retour], [data-n-tete] .n-barre-retour').first();
    await rond.tap({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1500);
    dit((await ecranVu(pg)) === 'menu', `N2 ${t} : Messages ouvert depuis le Menu — le rond de retour y ramène`, await ecranVu(pg));
    erreursTout.push(...erreurs); await ctx.close(); }
  { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b: avecBarres(b, barresTel(['journee', 'messages', 'vinted', 'compta'])), url: '/?tab=journee', dsf: DSF,
      ls: { vrm_barres: JSON.stringify(barresTel(['journee', 'messages', 'vinted', 'compta'])) } });
    await pret(pg);
    // (24 déc., Julien : « tout ce qui est mélangé, à part Argent, tu ne le mets pas dans la barre ») Une barre RANGÉE d'avant qui portait
    // Messages (tous sites) le perd : la barre racine n'a pas d'onglet Messages, le rond Messages de la tête reste (il est joignable).
    const m = { ...(await barre(pg) || {}), ...(await tete(pg)) };
    dit(Array.isArray(m.ordre) && !m.ordre.includes('messages') && m.ordre.includes('vinted') && m.ordre[m.ordre.length - 1] === 'compta' && !m.rondMessages, `N3 ${t} : Messages rangé dans SA barre d'avant — retiré de la barre racine (mélangé) ; il vit dans chaque site, plus de rond en tête (31 déc.)`, m);
    await pg.screenshot({ path: path.join(SHOTS, `390-${th}-n3-messages.png`) });
    erreursTout.push(...erreurs); await ctx.close(); }
  { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b, url: '/?tab=journee', dsf: DSF });
    await pret(pg);
    await versMenu(pg); await toucher(pg, '[data-groupe-sites="vestiaire"]').catch(() => {}); await pg.waitForTimeout(1500);
    await toucher(pg, '[data-n-onglet="annonces"]').catch(() => {}); await attendreEcran(pg, 'annonces'); await pg.waitForTimeout(2200);
    const a = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0; const sec = [...document.querySelectorAll('section[data-tache="annonces"]')].find(vis);
      const fsc = [...document.querySelectorAll('[data-fsc="annonces"]')].find(vis);
      return { site: sec ? sec.getAttribute('data-tache-site') : null, filtre: fsc ? fsc.getAttribute('data-fp-choix') : null, bandeau: vis(document.querySelector('[data-tache-vue-site]')), egRetour: vis(document.querySelector('[data-eg-retour]')),
        espace: (document.querySelector('[data-n-onglets]') || { getAttribute: () => '' }).getAttribute('data-barre-espace') }; });
    const n4 = { ecran: await ecranVu(pg), ...a, annonces: await h1Vus(pg, 'Annonces') };
    dit(n4.ecran === 'annonces' && n4.espace === 'vestiaire' && (n4.filtre === 'vestiaire' || n4.site === 'vestiaire'), `N4 ${t} : Vestiaire · Annonces — l’écran commun, filtré sur Vestiaire`, n4);
    dit(n4.annonces === 1 && !n4.bandeau && !n4.egRetour, `N4 ${t} : UN titre « Annonces », aucun bandeau ni « ‹ Annonces » en double`, n4);
    await pg.screenshot({ path: path.join(SHOTS, `390-${th}-n4-vestiaire-annonces.png`) });
    await toucher(pg, '[data-n-onglet="ventes"]').catch(() => {}); await attendreEcran(pg, 'ventes'); await pg.waitForTimeout(1200);
    const n14 = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0; const sec = [...document.querySelectorAll('section[data-tache]')].find(vis); const fsc = [...document.querySelectorAll('[data-fsc="ventes"]')].find(vis); return { ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), site: sec ? sec.getAttribute('data-tache-site') : null, filtre: fsc ? fsc.getAttribute('data-fp-choix') : null }; });
    dit(n14.ecran === 'ventes' && (n14.filtre === 'vestiaire' || n14.site === 'vestiaire'), `N4 ${t} : Vestiaire · Ventes — l’écran commun Ventes, filtré sur Vestiaire`, n14);
    erreursTout.push(...erreurs); await ctx.close(); }
  { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b, url: '/?tab=plat_leboncoin&section=colis', dsf: DSF });
    await pret(pg); await pg.waitForTimeout(1200);
    const n5 = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0; const sec = [...document.querySelectorAll('section[data-tache]')].find(vis); return { ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), site: sec ? sec.getAttribute('data-tache-site') : null,
      espace: (document.querySelector('[data-n-onglets]') || { getAttribute: () => '' }).getAttribute('data-barre-espace') }; });
    dit(n5.ecran === 'ventes' && n5.site === 'leboncoin' && n5.espace === 'leboncoin', `N5 ${t} : le lien Colis de Leboncoin ouvre Ventes · Leboncoin (son espace)`, n5);
    erreursTout.push(...erreurs); await ctx.close(); }
}

async function ordiSites(nav, b, sombre, erreursTout) {
  const t = `1512 ${sombre ? 'sombre' : 'clair'}`;
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre, b, url: '/?tab=journee', dsf: DSF });
  await pret(pg);
  const actifs = () => pg.evaluate(() => [...document.querySelectorAll('[data-rail-natif] [aria-current="page"]')].map((x) => x.getAttribute('data-espace-onglet') || x.getAttribute('data-nav-entree')));
  // (24 déc.) La tête de la colonne : Ma journée · Vinted · eBay · Stock · Argent (Leboncoin et Vestiaire, sites en trop, au groupe « Sites »).
  for (const site of ['vinted', 'ebay']) {
    await pg.click(`[data-rail-natif] [data-n1-site="${site}"]`).catch(() => {}); await pg.waitForTimeout(2000);
    const esp = await pg.evaluate(() => (document.querySelector('[data-rail-natif]') || { getAttribute: () => '' }).getAttribute('data-lat-espace'));
    const cible = site === 'ebay' ? 'commandes' : 'ventes';
    await pg.click(`[data-rail-natif] [data-espace-onglet="${cible}"]`).catch(() => {}); await pg.waitForTimeout(1800);
    const r = { esp, actifs: await actifs(), ecran: await ecranVu(pg) };
    dit(r.esp === site && r.ecran === 'ventes' && r.actifs.join() === cible, `N6 ${t} : ${site} ⇒ la colonne de son espace ; ${cible} s’allume, lui seul`, r);
    if (site === 'vinted') await pg.screenshot({ path: path.join(SHOTS, `1512-${sombre ? 'sombre' : 'clair'}-n6-vinted.png`) });
    await pg.click('[data-rail-natif] [data-esp-retour]').catch(() => {}); await pg.waitForTimeout(1500);
  }
  erreursTout.push(...erreurs); await ctx.close();
}

async function ordinateur(nav, b, sombre, erreursTout) {
  const t = `1512 ${sombre ? 'sombre' : 'clair'}`;
  const tete = (pg) => pg.evaluate(() => { const g = document.querySelector('[data-rail-natif] .n-laterale-groupe'); const toutes = [...document.querySelectorAll('[data-rail-natif] [data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree'));
    return { tete: g ? [...g.querySelectorAll('[data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree')) : null, garage: toutes.filter((x) => x === 'garage').length }; });
  { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre, b, url: '/?tab=journee', dsf: DSF });
    await pret(pg);
    const r = await tete(pg);
    dit(r.tete && r.tete.join(',') === DEFAUT.join(','), `K9 ${t} : rien posé ⇒ la tête de la colonne = la barre du niveau 1 (sans Messages, 24 déc.)`, r);
    erreursTout.push(...erreurs); await ctx.close(); }
  const bt = barresTel(VOULU);
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre, b: avecBarres(b, bt), url: '/?tab=journee', dsf: DSF, ls: { vrm_barres: JSON.stringify(bt) } });
  await pret(pg);
  const r = await tete(pg);
  dit(r.tete && r.tete.join(',') === DEFAUT.join(',') && r.garage <= 1, `K9 ${t} : un choix posé au TÉLÉPHONE ne change pas la colonne de l’ordinateur ; Stock une fois au plus`, r);
  await pg.screenshot({ path: path.join(SHOTS, `1512-${sombre ? 'sombre' : 'clair'}-colonne.png`) });
  erreursTout.push(...erreurs); await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = base();
  // La base de ce banc vend sur les QUATRE sites (seule l'EXISTENCE des lignes fait la preuve : la sonde lit `select=id`) : Vinted,
  // eBay et Leboncoin dans la barre, Vestiaire au Menu (5 places). Vinted seul / un site : scripts/bancs/barre-sites-prouves.cjs.
  for (const id of ['lbc_accounts', 'vc_session', 'ebay_orders']) b.rows.push({ id, data: { capturedAt: new Date().toISOString(), items: [] } });
  delete b.main[0].data.vrm_barres; delete b.main[0].data.vrm_onglets_barre;
  const erreurs = [];
  try {
    for (const sombre of [false, true]) { console.log(`\nTéléphone 390 · ${sombre ? 'sombre' : 'clair'}`); await telephone(nav, b, sombre, erreurs); }
    console.log('\nTéléphone 390 · espaces de site'); await sites(nav, b, erreurs);
    for (const sombre of [false, true]) { console.log(`\nTéléphone 390 · navigation · ${sombre ? 'sombre' : 'clair'}`); await navigation(nav, b, sombre, erreurs); }
    for (const sombre of [false, true]) { console.log(`\nOrdinateur 1512 · ${sombre ? 'sombre' : 'clair'}`); await ordinateur(nav, b, sombre, erreurs); await ordiSites(nav, b, sombre, erreurs); }
  } catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  dit(!erreurs.length, 'aucune erreur de page', erreurs.slice(0, 5));
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} onglets-choix : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
