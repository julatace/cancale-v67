require('./bancs/_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « ebay-sans-vinted » (29 déc. 2026) — Julien, 18 h 46 : « Arrête de faire du lien entre eBay et Vinted. Il n'y en a aucun.
//  Hormis qu'on va pouvoir relier les annonces ensemble et cross-lister. […] Je ne veux pas voir les annonces de Vinted sur eBay. »
//  Plus tôt : « Quand j'appuie sur les ventes eBay ça me ramène sur Vinted, en plus j'ai même pas vendu sur eBay ».
//
//  Rendu RÉEL (dist/), base INVENTÉE qui a les DEUX sites : chaque texte Vinted porte « VINTSEUL », chaque texte eBay « EBAYSEUL ».
//  Chaque écran eBay (l'onglet eBay, Annonces, Commandes, Messages, Offres, Retours et litiges, Performances, Réglages eBay), à 390
//  (tactile) et à 1512 :
//    E1 aucun texte Vinted (titre, N° pris d'une fiche Vinted) ; aucune photo servie par Vinted ; aucun lien vers vinted.fr ;
//    E2 l'écran reste dans eBay (l'espace montré est eBay ; une liste commune y est filtrée sur eBay : `data-tache-site`) ;
//    E3 « Commandes » sans vente eBay dit SON vide (« Aucune vente eBay pour l'instant »), jamais les ventes de Vinted ;
//    E4 chaque bouton de l'onglet eBay (cases, rubriques) mène à un écran eBay, jamais à Ventes / Annonces / Messages de Vinted ;
//  Les DEUX ponts permis restent :
//    P1 relier : l'annonce eBay au SKU VRM-{n°} montre SON N° (identité), sans le titre de l'annonce Vinted ;
//    P2 cross-lister : « Publier sur eBay » s'ouvre, et l'article source peut s'y montrer (la feuille seule) ;
//  Z aucune erreur de page.
//  `SHOTS=dossier` : les captures (à REGARDER) ; `BANC_DIST=…` : juger un autre build (origin/main : rouge attendu) ;
//  `LARGEUR=390` ou `1512` : une seule largeur.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const { ouvrir, base, srv, PORT, chromium } = require('./bancs/design-passe.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 700) : '')); } return c; };
const T0 = Date.now(), J = 864e5, iso = (t) => new Date(t).toISOString();
const eur = (v) => ({ value: String(v), currency: 'EUR' });
const SANS_VENTE = process.env.SANS_VENTE === '1';   // Julien « n'a même pas vendu sur eBay » : aucune commande eBay
const commande = (i, livraison) => ({ orderId: `07-22222-0000${i}`, creationDate: iso(T0 - (1 + i) * J), orderPaymentStatus: 'PAID', orderFulfillmentStatus: livraison, buyer: { username: 'acheteur_' + i },
  lineItems: [{ sku: '', title: `EBAYSEUL commande ${i}`, quantity: 1, legacyItemId: '22000000000' + i }],
  pricingSummary: { total: eur('60.00'), priceSubtotal: eur('55.00') }, paymentSummary: { totalDueSeller: eur('57.00'), payments: [{ paymentStatus: 'PAID', amount: eur('60.00') }] }, totalMarketplaceFee: eur('3.00') });
let NUM_RELIE = '';
function donnees() {
  const b = base();
  const renomme = (o) => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (['title', 'item_title', 'titre', 'article'].includes(k) && typeof o[k] === 'string' && o[k]) o[k] = 'VINTSEUL ' + o[k]; else renomme(o[k]); } };
  for (const r of b.rows) if (/^(harvest_|email_)/.test(r.id)) renomme(r.data);
  const m = b.main[0].data;
  renomme(m.vinted_annonce_numeros);
  NUM_RELIE = String((Object.values(m.vinted_annonce_numeros || {})[0] || {}).numero || '1');
  b.rows = b.rows.filter((r) => !/^(ebay_|lbc_|vc_)/.test(r.id));
  Object.assign(m, { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' }, vrm_bilan_annee_vu: { at: '2026-12-20T10:00:00.000Z' } });
  delete m.vrm_barres; delete m.vrm_onglets_barre;
  const at = iso(T0);
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { capturedAt: at, complet: true, items: [
      // (1er janv.) Publiée APRÈS que l'article a reçu son N° : sinon l'app refuse, à raison, de la relier (numéro donné après la publication).
      // P1 : l'annonce eBay reliée par SON SKU au N° d'un article qui est aussi sur Vinted.
      { itemId: '330000000001', title: 'EBAYSEUL annonce reliee', price: '90.0', sku: 'VRM-' + NUM_RELIE, currency: 'EUR', photo: 'https://i.ebayimg.com/images/g/p1/s-l500.jpg', depuis: iso(T0 - 1 * J) },
      { itemId: '330000000002', title: 'EBAYSEUL annonce seule', price: '70.0', sku: '', currency: 'EUR', photo: 'https://i.ebayimg.com/images/g/p2/s-l500.jpg', depuis: iso(T0 - 9 * J), observateurs: 2 },
    ] } },
    { id: 'ebay_orders', data: { capturedAt: at, orders: SANS_VENTE ? [] : [commande(0, 'NOT_STARTED'), commande(1, 'FULFILLED')] } },
    { id: 'ebay_messages', data: { nonLus: 0, ids: [], complet: true, capturedAt: T0 } },
    { id: 'ebay_offres', data: { items: {}, capturedAt: T0 } });
  b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'illimite', configure: true, proprietaire: true, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] };
  return b;
}
const api = (u, req) => {
  if (!/\/api\/ebay/.test(u)) return null;
  let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
  if (body.action === 'status') return { ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] };
  if (body.action === 'offresrecues') return { ok: true, offres: [], page: 1, totalPages: 1 };
  if (body.action === 'messages') return { ok: true, conversations: [], messages: [], complet: true };
  return { ok: true };
};
const SEL_CIBLES = '.vrm-main [data-ebe-case], .vrm-main [data-ebe-rubrique], .vrm-main [data-ebe-bande-case], .vrm-main [data-ebe-partie-choix]';
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 120000 }).catch(() => {}); await pg.waitForSelector('.vrm-attente-coque', { state: 'detached', timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(4000); };
// Ce que montre l'écran (la colonne principale ; une feuille ouverte compte aussi, sauf celle de « Publier sur eBay »).
const vu = (pg) => pg.evaluate(() => {
  const vis = (x) => !!x && x.getClientRects().length > 0;
  const zones = [document.querySelector('.vrm-main'), ...document.querySelectorAll('[role="dialog"]')].filter(Boolean)
    .filter((z) => !z.closest('[data-ebay-publier-feuille], [data-pe-feuille], [data-publier-feuille]'));
  const texte = zones.map((z) => z.innerText || '').join('\n');
  const liens = zones.flatMap((z) => [...z.querySelectorAll('a[href]')]).filter(vis).map((a) => a.getAttribute('href')).filter((h) => /vinted\.(fr|com|net|[a-z]{2})\b/i.test(h));
  const photos = zones.flatMap((z) => [...z.querySelectorAll('img[src]')]).filter(vis).map((i) => i.getAttribute('src')).filter((s) => /vinted\.net|vinted\.fr/i.test(s));
  const lignesV = texte.split('\n').filter((l) => /VINTSEUL/.test(l)).slice(0, 4);
  const tache = document.querySelector('[data-tache]');
  const espBar = document.querySelector('[data-espace-courant], [data-n-onglets][data-espace]');
  // L'espace ALLUMÉ : à l'ordinateur l'entrée choisie de la colonne (`data-espace-site`), au téléphone la barre du site (eBay seul a
  // « Commandes », Vinted seul « Favoris »).
  const actif = [...document.querySelectorAll('nav [aria-current="page"], nav [aria-selected="true"], nav [data-actif="1"]')].find((x) => x.getAttribute('data-espace-site') || x.getAttribute('data-n-onglet'));
  const barre = document.querySelector('[data-n-onglets]');
  const espaceSite = (actif && actif.getAttribute('data-espace-site')) || (barre && barre.querySelector('[data-n-onglet="commandes"]') ? 'ebay' : barre && barre.querySelector('[data-n-onglet="favoris"]') ? 'vinted' : '');
  const ongletActif = actif ? (actif.getAttribute('data-espace-onglet') || actif.getAttribute('data-n-onglet') || '') : '';
  return { espaceSite, ongletActif, vinted: (texte.match(/VINTSEUL/g) || []).length, ebay: (texte.match(/EBAYSEUL/g) || []).length, lignesV, liens, photos,
    tache: tache ? tache.getAttribute('data-tache') : '', site: tache ? tache.getAttribute('data-tache-site') : '', q: location.search,
    espace: espBar ? (espBar.getAttribute('data-espace-courant') || espBar.getAttribute('data-espace')) : '',
    texte: texte.replace(/\s+/g, ' ').slice(0, 400) };
});
const clic = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return false; e.click(); return true; }, sel);
const capture = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom.replace(/[^\w]+/g, '-') + '.png') }).catch(() => {}); };
const juger = async (pg, t, nom) => {
  const v = await vu(pg);
  dit(v.vinted === 0 && !v.liens.length && !v.photos.length, `E1 ${t} ${nom} : rien de Vinted (texte, lien, photo)`, { lignes: v.lignesV, liens: v.liens.slice(0, 3), photos: v.photos.slice(0, 2), q: v.q });
  dit(!v.tache || ['', 'ebay'].includes(v.site) || !['ventes', 'annonces', 'messages', 'achats'].includes(v.tache), `E2 ${t} ${nom} : la liste est celle d'eBay`, { tache: v.tache, site: v.site, q: v.q });
  await capture(pg, `${t}-${nom}`);
  return v;
};
async function largeur(nav, W, erreurs) {
  const tel = W < 700, t = `[${W}]`;
  const o = await ouvrir(nav, { W, sombre: true, b: donnees(), url: '/?tab=journee', api });
  const pg = o.pg; pg.setDefaultTimeout(120000); await pret(pg);
  const allerEspace = async (onglet) => {
    if (tel) {
      if (await clic(pg, '[data-esp-retour]')) await pg.waitForTimeout(1200);
      await clic(pg, '[data-n-onglets] [data-n-onglet="ebay"]'); await pg.waitForTimeout(2500);
      if (onglet) await clic(pg, `[data-n-onglets] [data-n-onglet="${onglet}"]`);
    } else {
      const but = `nav.n-laterale [data-espace-site="ebay"][data-espace-onglet="${onglet}"]`;
      if (!(await clic(pg, but))) { await clic(pg, 'nav.n-laterale [data-lat-pli="ebay"]'); await pg.waitForTimeout(1200); await clic(pg, but); }
    }
    await pg.waitForTimeout(5000);
  };
  // (31 déc., Julien) « Retours et litiges » n'est plus un onglet : ce sont des onglets de Commandes, jugés par le banc ebay-que-ebay.
  for (const onglet of ['annonces', 'commandes', 'messages', 'offres']) {
    await allerEspace(onglet);
    const v = await juger(pg, t, 'eBay-' + onglet);
    if (onglet === 'annonces') {
      dit(v.ebay > 0, `${t} eBay · Annonces montre ses annonces eBay`, v.texte);
      // P1 : le N° (identité, SKU VRM-{n°}) est dit sur l'annonce reliée.
      // (le N° montré est celui que la règle d'identité lit sur le SKU, `numeroExterne` : un SKU d'avant la coupure du 11 oct. désigne
      // l'ancienne paire — on exige un N°, pas sa valeur.)
      const n1 = await pg.evaluate(() => { const m = document.querySelector('.vrm-main'); const tx = m ? m.innerText : ''; const i = tx.indexOf('EBAYSEUL annonce reliee'); return i >= 0 && /N°\s?[A-Z]?\d+/.test(tx.slice(i, i + 80)); });
      dit(n1, `P1 ${t} l'annonce eBay reliée par son SKU montre son N°`);
    }
    if (onglet === 'commandes') {
      if (SANS_VENTE) {
        dit(/Aucune vente eBay/i.test(v.texte), `E3 ${t} Commandes sans vente eBay dit son vide`, v.texte);
        // « Quand j'appuie sur les ventes eBay ça me ramène sur Vinted » : le geste du vide mène à eBay · Annonces.
        if (await clic(pg, '.vrm-main [data-vide-geste]')) {
          await pg.waitForTimeout(5000);
          const w = await juger(pg, t, 'eBay-commandes-vide-geste');
          dit(w.espaceSite === 'ebay' && (!w.ongletActif || w.ongletActif === 'annonces') && w.vinted === 0 && (!w.site || w.site === 'ebay'), `E3 ${t} le geste du vide ouvre eBay · Annonces (pas Vinted)`, { espace: w.espaceSite, onglet: w.ongletActif, tache: w.tache, site: w.site, q: w.q });
        } else dit(false, `E3 ${t} le vide de Commandes porte son geste`);
      } else dit(v.ebay > 0, `${t} eBay · Commandes montre ses commandes eBay`, v.texte);
    }
  }
  // Les pages du « Plus » de l'espace eBay, par leur lien (Performances, Réglages eBay) et l'onglet eBay lui-même.
  // (et par les LIENS profonds d'eBay — une notification, le widget, le retour du navigateur : `?tab=plat_ebay&section=…`)
  for (const [nom, q] of [['lien-messages', '/?tab=plat_ebay&section=messages'], ['lien-annonces', '/?tab=plat_ebay&section=annonces'], ['lien-ebay-messages', '/?tab=ebay_messages'],
    ['performances', '/?tab=plat_ebay&section=sante'], ['onglet-ebay', '/?tab=ebay']]) {
    await pg.goto(`http://localhost:${PORT}${q}`, { waitUntil: 'domcontentloaded' }); await pret(pg); await pg.waitForTimeout(2500);
    await juger(pg, t, nom);
  }
  // E4 : sur l'onglet eBay, chaque case et chaque rubrique mène à un écran eBay (jamais à une liste Vinted).
  const cibles = await pg.evaluate((SEL_CIBLES) => [...document.querySelectorAll(SEL_CIBLES)]
    .filter((x) => x.getClientRects().length).map((x, i) => { x.setAttribute('data-banc-cible', String(i)); return { i, nom: (x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40) }; }), SEL_CIBLES);
  dit(cibles.length > 0, `E4 ${t} l'onglet eBay a des cases et des rubriques à essayer`, cibles.length);
  for (const c of cibles.slice(0, 14)) {
    await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' }); await pret(pg); await pg.waitForTimeout(1500);
    await pg.evaluate((SEL_CIBLES) => [...document.querySelectorAll(SEL_CIBLES)].filter((x) => x.getClientRects().length).forEach((x, i) => x.setAttribute('data-banc-cible', String(i))), SEL_CIBLES);
    const fait = await clic(pg, `[data-banc-cible="${c.i}"]`); await pg.waitForTimeout(3500);
    if (!fait) continue;
    const v = await vu(pg);
    const versVinted = (['ventes', 'annonces', 'messages', 'achats'].includes(v.tache) && v.site && v.site !== 'ebay') || /tab=(plat_vinted|espace_vinted|favoris)\b/.test(v.q);
    dit(!versVinted && v.vinted === 0, `E4 ${t} « ${c.nom} » mène à un écran eBay`, { tache: v.tache, site: v.site, q: v.q, lignes: v.lignesV });
  }
  // P2 : « Publier sur eBay » (le pont du cross-listing) s'ouvre toujours depuis l'onglet eBay.
  await pg.goto(`http://localhost:${PORT}/?tab=ebay`, { waitUntil: 'domcontentloaded' }); await pret(pg); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { try { window.dispatchEvent(new Event('vrm:ebe-publier')); } catch (_) {} }); await pg.waitForTimeout(4000);
  const p2 = await pg.evaluate(() => !!document.querySelector('[role="dialog"], [data-ebay-publier], [data-ebay-form], [data-ebay-brouillon]'));
  dit(p2, `P2 ${t} « Publier sur eBay » s'ouvre (cross-lister reste permis)`);
  await capture(pg, `${t}-publier`);
  erreurs.push(...o.erreurs.map((e) => `${t} ${e}`));
  await o.ctx.close();
}
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const erreurs = [];
  try { for (const W of (process.env.LARGEUR ? process.env.LARGEUR.split(',').map(Number) : [1512, 390])) await largeur(nav, W, erreurs); }
  catch (e) { dit(false, 'le banc va au bout', String(e && e.message)); }
  dit(!erreurs.length, 'Z aucune erreur de page', erreurs.slice(0, 5));
  await nav.close(); try { srv.close(); } catch (_) {}
  console.log(`\naudit-ebay-sans-vinted : ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
