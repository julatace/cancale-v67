require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « barre-offre » (24 déc.) — la barre racine selon SON offre, les autres sites floutés au Menu, le filtre du Stock.
//  Julien (24 déc.) : « pour les personnes qui n'ont que Vinted, il y aura que Vinted en bas ; tu mettras eBay pour ceux qui ont eBay ;
//  dans le Plus, tous les autres onglets floutés, avec Vestiaire Collective et Leboncoin ; quand tu appuies sur eBay, ça te proposera
//  de passer à l'offre supérieure ; les autres, ça arrive bientôt » ; « on peut mettre Stock, avec le filtre eBay… ».
//  Base INVENTÉE (`design-passe.cjs`, Vinted + eBay prouvés), garde réseau, le dessin actuel. Profils servis par la réponse
//  `/api/compte?mode=abonnement` (jamais une écriture) :
//    O1  (390) 19,99 € Vinted, eBay ouvert : barre = Ma journée · Vinted · Stock · Argent (eBay prouvé mais hors offre : absent) ;
//    O2  (390) le Menu : eBay flouté (« Offre supérieure »), Leboncoin et Vestiaire floutés (« Arrive bientôt ») ;
//    O3  (390) toucher eBay flouté ⇒ la feuille « Offre supérieure » (24,99 €, « Changer plutôt de site ») ; rien du site monté ;
//    O4  (390) 24,99 € : barre = Ma journée · Vinted · eBay · Stock · Argent ; le Stock porte « Tous · Vinted · eBay » ;
//    O5  (390) propriétaire : la règle d'avant (sites prouvés), aucun site flouté hors « bientôt » ;
//    O7  (390) toucher Vinted (ou `?tab=espace_vinted`) ⇒ la barre de Vinted sur Annonces, AUCUNE page intermédiaire (24 déc.) ;
//    O6  (390) pastilles rouges et visite : l’onglet Vinted porte la pastille ROUGE des nouveautés ; entrer dans Annonces ⇒ sa pastille
//        s’efface, les lignes brillent (et tiennent plus d’1 s) ; aller sur Ventes puis revenir ⇒ la liste est là, plus rien ne brille ;
//    Z   aucune erreur de page.
//  ROUGE sur le code d'avant (BANC_DIST=<dist d'avant>) : O1 (eBay et Stock dans la barre de tous), O2, O3, O4 (aucun filtre).
//  `SHOTS=dossier` garde les captures.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-barre-offre');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3500); };
const copie = (b) => JSON.parse(JSON.stringify(b));
function profil(b0, abonnement) {
  const b = copie(b0);
  b.accounts = b.accounts.slice(0, 2);
  b.rows = b.rows.filter((r) => !['lbc_accounts', 'lbc_listings', 'vc_session', 'vc_listings', 'ebay_comptes'].includes(r.id));
  b.rows.push({ id: 'ebay_orders', data: { capturedAt: new Date(Date.now() - 3600e3).toISOString(), items: [] } });
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ ref: 'principal', principal: true, pseudo: 'vendeur_essai' }] } });
  delete b.main[0].data.vrm_onglets_barre; delete b.main[0].data.vrm_barres;
  if (abonnement) b.abonnement = abonnement;
  return b;
}
const barre = (pg) => pg.evaluate(() => { const bar = document.querySelector('[data-n-onglets]'); if (!bar) return null;
  return { ids: [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-n-onglet')), espace: bar.getAttribute('data-barre-espace') || '' }; });
const menu = (pg) => pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0;
  return { offre: [...document.querySelectorAll('[data-site-offre]')].filter(vis).map((x) => x.getAttribute('data-site-offre')),
    bientot: [...document.querySelectorAll('[data-menu-bientot]')].filter(vis).map((x) => x.getAttribute('data-menu-bientot')),
    floute: [...document.querySelectorAll('[data-site-floute] .vrm-site-floute')].filter(vis).length,
    sites: [...document.querySelectorAll('[data-groupe-sites]')].filter(vis).map((x) => x.getAttribute('data-groupe-sites')),
    // une tuile NORMALE d'un site (ni floutée, ni « bientôt ») : « Autres écrans », groupe « Sites »
    normales: [...document.querySelectorAll('[data-n-plus-entree="ebay"], [data-n-plus-entree="vinted"], [data-groupe-sites]')].filter(vis).map((x) => x.getAttribute('data-n-plus-entree') || x.getAttribute('data-groupe-sites')) }; });
const versMenu = async (pg) => { await pg.locator('[data-v4-rond="menu"], [aria-label="Menu"]').first().tap({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1500); };
const CLIENT = (plan, pf) => ({ ok: true, proprietaire: false, acces: true, plan, plateformeSolo: pf || undefined, ouvertes: ['vinted', 'ebay'] });

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const b0 = base();
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const erreursTout = [];
  for (const sombre of (process.env.SEULEMENT_O6 ? [] : [true, false])) {
    const th = sombre ? 'sombre' : 'clair';
    console.log(`\n— 19,99 € Vinted · 390 ${th}`);
    { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b: profil(b0, CLIENT('pro', 'vinted')), url: '/?tab=journee' });
      await pret(pg);
      const b1 = await barre(pg);
      dit(b1 && b1.ids.join(',') === 'journee,vinted,garage,compta', `O1 ${th} : la barre = Ma journée · Vinted · Stock · Argent (eBay hors offre)`, b1);
      await pg.screenshot({ path: path.join(SHOTS, `390-${th}-1-vinted-seul.png`) });
      // O7 (24 déc., Julien : « ça, tu dégages ») toucher Vinted : aucune page intermédiaire (articles, compte, extension) — la barre
      // devient celle de Vinted, sur son onglet d'entrée ; « ‹ » revient.
      await pg.click('[data-n-onglets] [data-n-onglet="vinted"]').catch(() => {}); await pg.waitForTimeout(2500);
      const e7 = await pg.evaluate(() => ({ esp: (document.querySelector('[data-n-onglets]') || { getAttribute: () => '' }).getAttribute('data-barre-espace'), ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'),
        intermediaire: document.querySelectorAll('[data-espace-site-rubrique], [data-esc-etat]').length, retour: !!document.querySelector('[data-esp-retour]') }));
      dit(e7.esp === 'vinted' && e7.ecran === 'annonces' && !e7.intermediaire && e7.retour, `O7 ${th} : toucher Vinted ⇒ la barre de Vinted sur Annonces, aucune page intermédiaire, « ‹ » en haut`, e7);
      await pg.goto(pg.url().replace(/\?.*$/, '') + '?tab=espace_vinted').catch(() => {}); await pret(pg);
      const e8 = await pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), intermediaire: document.querySelectorAll('[data-espace-site-rubrique], [data-esc-etat]').length }));
      dit(e8.ecran === 'annonces' && !e8.intermediaire, `O7 ${th} : un lien \`?tab=espace_vinted\` ⇒ Annonces de Vinted, jamais la page d'avant`, e8);
      await pg.click('[data-esp-retour]').catch(() => {}); await pg.waitForTimeout(1500);
      await versMenu(pg);
      const m = await menu(pg);
      dit(m.offre.join(',') === 'ebay' && m.bientot.includes('leboncoin') && m.bientot.includes('vestiaire') && m.floute >= 3 && !m.sites.includes('ebay') && !m.normales.includes('ebay'),
        `O2 ${th} : le Menu — eBay flouté (offre supérieure), Leboncoin et Vestiaire floutés (arrive bientôt)`, m);
      await pg.screenshot({ path: path.join(SHOTS, `390-${th}-2-menu-floutes.png`) });
      await pg.locator('[data-site-offre="ebay"]').first().tap({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(1400);
      const f = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0;
        return { feuille: vis(document.querySelector('[data-montee-site="ebay"]')), passer: vis(document.querySelector('[data-montee-passer="ebay"]')), changer: vis(document.querySelector('[data-montee-changer="ebay"]')),
          prix: (document.querySelector('[data-montee-site] [data-proposer-prix]') || { getAttribute: () => '' }).getAttribute('data-proposer-prix'), ecran: document.querySelector('.vrm-main').getAttribute('data-ecran') }; });
      dit(f.feuille && f.passer && f.changer && f.prix === '2499' && f.ecran === 'menu', `O3 ${th} : eBay flouté ⇒ « Offre supérieure » (24,99 €, changer de site), rien d'eBay monté`, f);
      await pg.screenshot({ path: path.join(SHOTS, `390-${th}-3-montee-ebay.png`) });
      erreursTout.push(...erreurs); await ctx.close(); }
    console.log(`\n— 24,99 € · 390 ${th}`);
    { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b: profil(b0, CLIENT('illimite')), url: '/?tab=journee' });
      await pret(pg);
      const b1 = await barre(pg);
      dit(b1 && b1.ids.join(',') === 'journee,vinted,ebay,garage,compta', `O4 ${th} : la barre = Ma journée · Vinted · eBay · Stock · Argent`, b1);
      await pg.screenshot({ path: path.join(SHOTS, `390-${th}-4-deux-sites.png`) });
      await pg.locator('[data-n-onglets] [data-n-onglet="garage"]').first().tap({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(2500);
      const fl = await pg.evaluate(() => [...document.querySelectorAll('[data-stock-filtre]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-stock-filtre')));
      dit(fl.join(',') === 'tous,vinted,ebay', `O4 ${th} : le Stock porte « Tous · Vinted · eBay »`, fl);
      await pg.screenshot({ path: path.join(SHOTS, `390-${th}-5-stock-filtre.png`) });
      erreursTout.push(...erreurs); await ctx.close(); }
  }
  console.log('\n— propriétaire · 390 sombre');
  if (!process.env.SEULEMENT_O6) { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: true, b: profil(b0, null), url: '/?tab=journee' });
    await pret(pg);
    const b1 = await barre(pg);
    dit(b1 && b1.ids.join(',') === 'journee,vinted,ebay,garage,compta', 'O5 propriétaire : la règle d’avant (Vinted, eBay prouvés) · Stock · Argent', b1);
    await versMenu(pg);
    const m = await menu(pg);
    dit(!m.offre.length, 'O5 propriétaire : aucun site « offre supérieure »', m);
    erreursTout.push(...erreurs); await ctx.close(); }
  console.log('\n— 19,99 € Vinted · 1512 sombre');
  if (!process.env.SEULEMENT_O6) { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre: true, b: profil(b0, CLIENT('pro', 'vinted')), url: '/?tab=journee' });
    await pret(pg);
    const tete = await pg.evaluate(() => { const g = document.querySelector('[data-rail-natif] .n-laterale-groupe'); return g ? [...g.querySelectorAll('[data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree')) : null; });
    const m = await menu(pg);
    dit(tete && tete.join(',') === 'journee,vinted,garage,compta' && m.offre.join(',') === 'ebay', 'O1/O2 1512 : la colonne = Ma journée · Vinted · Stock · Argent ; eBay flouté plus bas', { tete, m });
    await pg.screenshot({ path: path.join(SHOTS, `1512-sombre-colonne-offre.png`) });
    erreursTout.push(...erreurs); await ctx.close(); }
  // O6 · LES PASTILLES ROUGES ET LA VISITE (24 déc.) : un registre des nouveautés amorcé il y a 30 jours (tout ce qui a été capté depuis
  // est nouveau) ⇒ l'onglet Vinted porte une pastille rouge ; entrer dans Annonces ⇒ sa pastille 0, ses lignes en surbrillance ;
  // aller sur Ventes puis revenir ⇒ plus aucune surbrillance dans Annonces.
  console.log('\n— pastilles et visite · 390 sombre');
  { const b = profil(b0, CLIENT('illimite')); const il = Date.now() - 30 * 86400e3;
    b.main[0].data.vrm_captes_vus = { v: 1, depuis: { annonces: il, ventes: il, expedier: il, achats: il, retraits: il, messages: il, favoris: il, offres: il, favenvois: il, emails: il, ebay: il, litiges: il, leboncoin: il, vestiaire: il }, vus: {} };
    // La liste qu'un passage précédent sur Annonces aurait gardée sur l'appareil (identité + temps de capture : celles de la base inventée,
    // `vinted#<id d'annonce>`) — sans elle, aucune nouveauté n'est comptée hors de l'écran (et l'ouvrir pour la publier la noterait vue).
    const ids = (b.rows.find((r) => /^harvest_.*_listings$|^harvest_\d+$/.test(r.id) && r.data && r.data.payload && Array.isArray(r.data.payload.items)) || { data: { payload: { items: [] } } }).data.payload.items.slice(0, 6);
    const items = ids.map((x, i) => ['vinted#' + String(x.id), Date.now() - (i + 1) * 3600e3]);
    const listes = JSON.stringify({ owner: P.UID, l: { annonces: { at: Date.now() - 60e3, items } } });
    const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: true, b, url: '/?tab=journee', ls: { vrm_captes_listes: listes } });
    await pret(pg);
    const p1 = await pg.evaluate(() => { const x = document.querySelector('[data-n-onglets] [data-n-onglet="vinted"] [data-nav-nouveaux]'); return x ? { n: x.getAttribute('data-n'), fond: getComputedStyle(x).backgroundColor, texte: x.textContent } : null; });
    if (process.env.DEBUG_O6) console.log(await pg.evaluate(() => ({ reg: (localStorage.getItem('vrm_captes_vus') || '').slice(0, 300), listes: (localStorage.getItem('vrm_captes_listes') || '').slice(0, 300), marques: document.querySelectorAll('[data-nouveau]').length, diodes: [...document.querySelectorAll('[data-nav-nouveaux]')].map((x) => x.getAttribute('data-nav-nouveaux') + '=' + x.getAttribute('data-n')) })));
    dit(p1 && Number(p1.n) > 0 && p1.fond === 'rgb(255, 59, 48)', 'O6 l’onglet Vinted porte une pastille ROUGE (le nombre de nouveautés)', p1);
    await pg.screenshot({ path: path.join(SHOTS, '390-sombre-6-pastille.png') });
    await pg.click('[data-n-onglets] [data-n-onglet="vinted"]').catch(() => {}); await pg.waitForTimeout(1500);
    await pg.click('[data-n-onglets] [data-n-onglet="annonces"]').catch(() => {});
    await pg.waitForSelector('.vrm-main [data-nouveau="annonces"]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(800);
    const p2 = await pg.evaluate(() => ({ pastille: !!document.querySelector('[data-n-onglets] [data-n-onglet="annonces"] [data-nav-nouveaux]'), brille: document.querySelectorAll('.vrm-main [data-vrm-nouveau="1"], .vrm-main [data-vrm-nouveau="fort"]').length }));
    dit(p2 && !p2.pastille && p2.brille > 0, 'O6 entrée dans Annonces : sa pastille s’efface, les nouvelles lignes brillent', p2);
    await pg.screenshot({ path: path.join(SHOTS, '390-sombre-7-visite.png') });
    await pg.waitForTimeout(2500);
    const p3 = await pg.evaluate(() => document.querySelectorAll('.vrm-main [data-vrm-nouveau="1"], .vrm-main [data-vrm-nouveau="fort"]').length);
    dit(p3 > 0, 'O6 la surbrillance tient pendant la visite (plus d’1 s à l’écran)', p3);
    await pg.click('[data-n-onglets] [data-n-onglet="ventes"]').catch(() => {}); await pg.waitForTimeout(2000);
    await pg.click('[data-n-onglets] [data-n-onglet="annonces"]').catch(() => {});
    await pg.waitForSelector('.vrm-main .n-ad-titre, .vrm-main .n-ar-titre', { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1500);
    const p4 = await pg.evaluate(() => ({ brille: document.querySelectorAll('.vrm-main [data-vrm-nouveau="1"], .vrm-main [data-vrm-nouveau="fort"]').length, lignes: [...document.querySelectorAll('.vrm-main .n-ad-titre, .vrm-main .n-ar-titre')].filter((x) => x.getClientRects().length).length }));
    dit(p4.brille === 0 && p4.lignes > 0, 'O6 aller-retour (Ventes puis Annonces) : la liste est là, plus rien ne brille', p4);
    await pg.screenshot({ path: path.join(SHOTS, '390-sombre-8-retour-annonces.png') });
    erreursTout.push(...erreurs); await ctx.close(); }
  const vraies = erreursTout.filter((e) => !/favicon|net::ERR|Failed to load resource/.test(e));
  dit(!vraies.length, 'Z aucune erreur de page', vraies.slice(0, 5));
  await nav.close(); srv.close();
  console.log(`\nbarre-offre : ${ok} ✅ · ${ko} ❌ (captures : ${SHOTS})`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
