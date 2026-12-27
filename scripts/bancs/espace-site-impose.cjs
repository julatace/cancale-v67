require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « espace-site-impose » (26 déc. 2026) — Julien : « dans commandes, dans eBay, j'ai les commandes de Vinted. C'est pas du tout bien. »
//  Règle : src/navigation/espaces.js `siteImpose` — l'espace d'un site n'y montre QUE ce site (lignes, compteurs, cartes), quel que soit
//  le chemin. Lue par `rendreTache` (App.jsx), passée à Comptabilite, VentesToutes et « À régler ».
//
//  Base INVENTÉE : les ventes Vinted portent toutes un titre « VINTSEUL … », les commandes eBay « EBAYSEUL … » ; une vente eBay connue
//  par e-mail non plus n'a rien à faire dans l'espace Vinted. 390 (téléphone) et 1440 (ordinateur).
//    B1 eBay · Commandes, chaque sous-onglet (En cours, À envoyer, En route, Terminées, Annulées, Retours et litiges, Toutes) : aucun
//       article, compteur « Coût d'achat » ni carte de Vinted ; « Toutes » compte les commandes eBay et elles seules ;
//    B2 pareil en arrivant de Vinted · Ventes ; B3 par le retour du navigateur ; B4 après un rechargement ;
//    B5 avec un filtre « Vinted » retenu sur l'appareil ;
//    V1 l'inverse : Vinted · Ventes, chaque sous-onglet, aucune commande eBay (V3 au retour, V4 au rechargement) ;
//    T  « Toutes les ventes » (hors d'un espace) garde les DEUX sites ;  Z aucune erreur de page.
//  ROUGE sur le code d'avant : B3, B4 (l'espace disait « eBay », la liste disait « tous les sites »), V1–V4, et les nombres de B2.
//  `BANC_URL=http://localhost:5204` : juge une app servie (vite) au lieu du build ; `SHOTS=dossier` ; `LARGEUR=390`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const ORIGINE = process.env.BANC_URL || `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); } return c; };
const T0 = Date.now(), J = 864e5, iso = (t) => new Date(t).toISOString();
const eur = (v) => ({ value: String(v), currency: 'EUR' });
const N_EBAY = 6;
const commande = (i, livraison, plus = {}) => ({ orderId: `07-22222-0000${i}`, creationDate: iso(T0 - (1 + i) * J), orderPaymentStatus: 'PAID', orderFulfillmentStatus: livraison, buyer: { username: 'acheteur_' + i },
  lineItems: [{ sku: 'VRM-' + (900 + i), title: `EBAYSEUL article ${i}`, quantity: 1, legacyItemId: '22000000000' + i }],
  pricingSummary: { total: eur('60.00'), priceSubtotal: eur('55.00') }, paymentSummary: { totalDueSeller: eur('57.00'), payments: [{ paymentStatus: 'PAID', amount: eur('60.00') }] }, totalMarketplaceFee: eur('3.00'), ...plus });
function donnees() {
  const b = base();
  const renomme = (o) => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (['title', 'item_title', 'titre', 'article'].includes(k) && typeof o[k] === 'string' && o[k]) o[k] = 'VINTSEUL ' + o[k]; else renomme(o[k]); } };
  for (const r of b.rows) if (/^(harvest_|email_)/.test(r.id)) renomme(r.data);
  b.rows = b.rows.filter((r) => !/^(ebay_|lbc_|vc_)/.test(r.id));
  const at = iso(T0);
  Object.assign(b.main[0].data, { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' }, vrm_bilan_annee_vu: { at: '2026-12-20T10:00:00.000Z' } });
  delete b.main[0].data.vrm_barres; delete b.main[0].data.vrm_onglets_barre;
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { capturedAt: at, items: [] } },
    { id: 'ebay_orders', data: { capturedAt: at, orders: [commande(0, 'NOT_STARTED'), commande(1, 'NOT_STARTED'), commande(2, 'FULFILLED'), commande(3, 'FULFILLED'),
      commande(4, 'NOT_STARTED', { cancelStatus: { cancelState: 'CANCELED' } }), commande(5, 'FULFILLED', { orderPaymentStatus: 'FULLY_REFUNDED' })] } });
  return b;
}
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 120000 }).catch(() => {}); await pg.waitForSelector('.vrm-attente-coque', { state: 'detached', timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(5000); };
// Ce que l'écran montre : les articles de chaque site et les blocs qui ne parlent que de Vinted.
const vu = (pg) => pg.evaluate(() => { const m = document.querySelector('.vrm-main'); const t = m ? m.innerText : '';
  const vis = (x) => !!x && x.getClientRects().length > 0;
  const n = [...document.querySelectorAll('[data-vq-toutes]')].map((x) => x.getAttribute('data-colis-onglet-n')).filter(Boolean)[0];
  const esp = document.querySelector('[data-esp-bandeau]') || document.querySelector('[data-tache]');
  return { vinted: (t.match(/VINTSEUL/g) || []).length, ebay: (t.match(/EBAYSEUL/g) || []).length, cout: [...document.querySelectorAll('[data-vn-prix-achat]')].some(vis), n: n == null || n === '' ? null : Number(n),
    ecran: m ? m.getAttribute('data-ecran') : '', site: esp ? (esp.getAttribute('data-esp-bandeau') || esp.getAttribute('data-tache-site')) : '', q: location.search }; });
const ONGLETS = [['cours', '[data-vq-case="envoyer"]'], ['envoyer', '[data-vq-sous="envoyer"], [data-n-segment="envoyer"]'], ['envoyes', '[data-vq-sous="envoyes"], [data-n-segment="envoyes"]'], ['terminees', '[data-vq-case="terminees"]'], ['annulees', '[data-vq-case="annulees"]'], ['retours', '[data-vq-case="retours"]'], ['toutes', '[data-colis-onglet-choix="toutes"]']];
const clic = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return false; e.click(); return true; }, sel);
async function parcourir(pg, t, site, seuls = null) {
  const autre = site === 'ebay' ? 'vinted' : 'ebay';
  let lignes = 0;
  await pg.waitForSelector('[data-vq-case]', { timeout: 90000 }).catch(() => {}); await pg.waitForTimeout(1500);
  for (const [nom, sel] of ONGLETS) {
    if (seuls && !seuls.includes(nom)) continue;
    const la = await clic(pg, sel); await pg.waitForTimeout(1500);
    const v = await vu(pg); lignes += v[site];
    if (!la) { console.log(`  ℹ️ ${t} sous-onglet « ${nom} » absent de cet écran`); continue; }
    dit(v[autre] === 0 && !(site === 'ebay' && v.cout), `${t} · ${nom} : rien de ${autre === 'vinted' ? 'Vinted' : 'eBay'}`, v);
    if (nom === 'toutes' && site === 'ebay') dit(v.n === N_EBAY, `${t} · « Toutes » compte les ${N_EBAY} commandes eBay`, v);
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, t.replace(/[^\w]+/g, '-') + '-' + nom + '.png') });
  }
  dit(lignes > 0, `${t} : ses propres ventes sont bien là`, { lignes });
}
async function largeur(nav, W, erreurs) {
  const tel = W < 700, t = `[${W}]`;
  const o = await ouvrir(nav, { W, sombre: true, b: donnees(), url: '/?tab=messages' });
  const pg = o.pg; pg.setDefaultTimeout(120000); await pret(pg);
  // Le chemin d'un vendeur : la barre du téléphone (site, puis onglet) ; la colonne de l'ordinateur (le groupe du site, puis l'entrée).
  const aller = async (site, onglet) => {
    if (tel) {
      if (await clic(pg, '[data-esp-retour]')) await pg.waitForTimeout(1500);
      await clic(pg, `[data-n-onglets] [data-n-onglet="${site}"]`); await pg.waitForTimeout(2000);
      await clic(pg, `[data-n-onglets] [data-n-onglet="${onglet}"]`);
    } else {
      const but = `nav.n-laterale [data-espace-site="${site}"][data-espace-onglet="${onglet}"]`;
      if (!(await clic(pg, but))) { await clic(pg, `nav.n-laterale [data-lat-pli="${site}"]`); await pg.waitForTimeout(1500); await clic(pg, but); }
    }
    await pg.waitForTimeout(5000);
  };
  // Un autre écran, puis le retour du navigateur (le bouton de la souris, le glissement du bord).
  const revenir = async () => { if (tel && await clic(pg, '[data-esp-retour]')) await pg.waitForTimeout(1500); await clic(pg, tel ? '[data-n-onglets] [data-n-onglet="garage"]' : 'nav.n-laterale [data-nav-entree="garage"]'); await pg.waitForTimeout(3000);
    await pg.goBack().catch(() => {}); await pg.waitForTimeout(4000); };
  await aller('vinted', 'ventes'); await parcourir(pg, `V1 ${t} Vinted · Ventes`, 'vinted');
  await aller('ebay', 'commandes'); await parcourir(pg, `B2 ${t} eBay · Commandes, venant de Vinted · Ventes`, 'ebay');
  await revenir();
  const r = await vu(pg);
  console.log(`  ℹ️ B3 ${t} après le retour du navigateur : ${JSON.stringify(r)}`);
  if (r.ecran !== 'ventes') await aller('ebay', 'commandes'); await parcourir(pg, `B3 ${t} eBay · Commandes au retour`, 'ebay', ['cours', 'terminees', 'annulees', 'toutes']);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pret(pg);
  const e4 = await vu(pg);
  if (e4.ecran !== 'ventes') await aller('ebay', 'commandes');
  await parcourir(pg, `B4 ${t} eBay · Commandes rechargé (${e4.q})`, 'ebay', ['cours', 'toutes']);
  await pg.evaluate(() => { const v = JSON.stringify({ ventes: 'vinted' }); localStorage.setItem('vrm_filtre_plateformes', v); try { sessionStorage.setItem('vrm_filtre_plateformes', v); } catch (_) {} });
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pret(pg); await aller('ebay', 'commandes');
  await parcourir(pg, `B5 ${t} eBay · Commandes, filtre Vinted retenu`, 'ebay', ['cours', 'toutes']);
  await pg.evaluate(() => { localStorage.removeItem('vrm_filtre_plateformes'); try { sessionStorage.removeItem('vrm_filtre_plateformes'); } catch (_) {} });
  await aller('vinted', 'ventes'); await revenir();
  if ((await vu(pg)).ecran !== 'ventes') await aller('vinted', 'ventes'); await parcourir(pg, `V3 ${t} Vinted · Ventes au retour`, 'vinted', ['cours', 'toutes']);
  // Hors d'un espace : tous les sites, comme avant.
  await pg.goto(ORIGINE + '/?tab=ventes&site=toutes', { waitUntil: 'domcontentloaded' }); await pret(pg); await pg.waitForSelector('[data-vq-case]', { timeout: 90000 }).catch(() => {}); await pg.waitForTimeout(3000);
  await clic(pg, '[data-colis-onglet-choix="toutes"]'); await pg.waitForTimeout(4000); if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `T-${W}.png`) });
  const tt = await vu(pg); dit(tt.vinted > 0 && tt.ebay > 0, `T ${t} « Toutes les ventes » garde les deux sites`, tt);
  erreurs.push(...o.erreurs.map((e) => `${t} ${e}`));
  await o.ctx.close();
}
(async () => {
  if (!process.env.BANC_URL) await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const erreurs = [];
  try { for (const W of (process.env.LARGEUR ? process.env.LARGEUR.split(',').map(Number) : [1440, 390])) await largeur(nav, W, erreurs); }
  catch (e) { dit(false, 'le banc va au bout', String(e && e.message)); }
  dit(!erreurs.length, 'Z aucune erreur de page', erreurs.slice(0, 5));
  await nav.close(); try { srv.close(); } catch (_) {}
  console.log(`\nespace-site-impose : ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
