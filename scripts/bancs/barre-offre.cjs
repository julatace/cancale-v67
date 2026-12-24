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
  for (const sombre of [true, false]) {
    const th = sombre ? 'sombre' : 'clair';
    console.log(`\n— 19,99 € Vinted · 390 ${th}`);
    { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b: profil(b0, CLIENT('pro', 'vinted')), url: '/?tab=journee' });
      await pret(pg);
      const b1 = await barre(pg);
      dit(b1 && b1.ids.join(',') === 'journee,vinted,garage,compta', `O1 ${th} : la barre = Ma journée · Vinted · Stock · Argent (eBay hors offre)`, b1);
      await pg.screenshot({ path: path.join(SHOTS, `390-${th}-1-vinted-seul.png`) });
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
  { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: true, b: profil(b0, null), url: '/?tab=journee' });
    await pret(pg);
    const b1 = await barre(pg);
    dit(b1 && b1.ids.join(',') === 'journee,vinted,ebay,garage,compta', 'O5 propriétaire : la règle d’avant (Vinted, eBay prouvés) · Stock · Argent', b1);
    await versMenu(pg);
    const m = await menu(pg);
    dit(!m.offre.length, 'O5 propriétaire : aucun site « offre supérieure »', m);
    erreursTout.push(...erreurs); await ctx.close(); }
  console.log('\n— 19,99 € Vinted · 1512 sombre');
  { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre: true, b: profil(b0, CLIENT('pro', 'vinted')), url: '/?tab=journee' });
    await pret(pg);
    const tete = await pg.evaluate(() => { const g = document.querySelector('[data-rail-natif] .n-laterale-groupe'); return g ? [...g.querySelectorAll('[data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree')) : null; });
    const m = await menu(pg);
    dit(tete && tete.join(',') === 'journee,vinted,garage,compta' && m.offre.join(',') === 'ebay', 'O1/O2 1512 : la colonne = Ma journée · Vinted · Stock · Argent ; eBay flouté plus bas', { tete, m });
    await pg.screenshot({ path: path.join(SHOTS, `1512-sombre-colonne-offre.png`) });
    erreursTout.push(...erreurs); await ctx.close(); }
  const vraies = erreursTout.filter((e) => !/favicon|net::ERR|Failed to load resource/.test(e));
  dit(!vraies.length, 'Z aucune erreur de page', vraies.slice(0, 5));
  await nav.close(); srv.close();
  console.log(`\nbarre-offre : ${ok} ✅ · ${ko} ❌ (captures : ${SHOTS})`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
