// ════════════════════════════════════════════════════════════════════════════
//  « LA PUB eBAY RAPPORTE-T-ELLE ? » (9 déc. 2026, lot ebay-instantane, partie 2), EXÉCUTÉ.
//        node scripts/audit-ebay-pub.cjs [--src dossier] [--sans-mutation]
//
//  La VRAIE route (`api/ebay.js`, actions `pubrapport` et `pubarreter`) derrière une fausse session, une fausse base
//  PostgREST (ebay_comptes, ebay_tokens, ebay_listings) et un faux eBay de la forme DOCUMENTÉE : Marketing API
//  (getCampaigns, getAds, getCampaign, pauseCampaign) et Finances API (getTransactions : SALE avec orderLineItems et
//  marketplaceFees, NON_SALE_CHARGE feeType AD_FEE avec references ITEM_ID, REFUND). Puis les règles PURES de l'écran
//  (`src/ebay/PubEbay.jsx` : beneficeAnnonce, totalPub), compilées par esbuild. Données INVENTÉES (dépôt public).
//
//  Exigé :
//    P1 seules les campagnes « coût par vente » de CE site, en cours ou en pause ;
//    P2 une vente attribuée = un frais de pub qui nomme l'annonce ; argent reçu = vente − frais de pub posé à part ;
//    P3 une commande remboursée n'a pas d'argent sûr (à vérifier) ; un frais posé DANS la vente n'est pas retiré deux fois ;
//    P4 un frais de pub sans annonce, une autre devise : comptés à part, jamais attribués ni additionnés ;
//       une vente SANS frais de pub n'est attribuée à aucune annonce ;
//    P5 plus de 3 pages de transactions ⇒ `complet:false` (« au moins ») ; P6 une lecture refusée ⇒ ok:false + raison ;
//    A1 arrêter sans confirmation ⇒ 400, rien envoyé ; A2 confirmé ⇒ UNE pause, « arrêtée » relue PAUSED ;
//    A3 une campagne qui n'est pas « coût par vente » ⇒ 409, rien envoyé ; A4 pause pas encore vue ⇒ relu:false ;
//    A5 déjà en pause ⇒ rien envoyé ;
//    F1 bénéfice = reçu − prix d'achat de CETTE paire ; prix pas saisi ⇒ « — » (manque nommé) ; F2 total = somme de ce
//       qu'on connaît, couverture « k sur n », manques comptés ;
//    M  MUTATIONS ⇒ au moins un contrôle ROUGE chacune.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : ''; };
const RACINE = arg('--src') || path.join(__dirname, '..');
const SANS_MUTATION = process.argv.includes('--sans-mutation');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

const V1 = '11111111-1111-4111-8111-111111111111';
process.env.EBAY_APP_ID = 'app-de-banc'; process.env.EBAY_CERT_ID = 'cert-de-banc'; process.env.EBAY_DEV_ID = 'dev-de-banc';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
const cleDe = (eias) => crypto.createHash('sha256').update('vrm-ebay-compte|' + String(eias)).digest('hex').slice(0, 16);
const CLE1 = cleDe('eias-de-banc');
const I1 = '110012340001', I2 = '110012340002', I3 = '110012340003', I4 = '110012340004', I9 = '110012340009';

// ── LE FAUX eBAY (formes documentées) ───────────────────────────────────────
let mode = {}, appels = [], statuts = {};
const camp = (id, statut, modele = 'COST_PER_SALE', mk = 'EBAY_FR') => ({ campaignId: id, campaignName: 'Campagne ' + id, campaignStatus: statut, marketplaceId: mk,
  fundingStrategy: { fundingModel: modele, ...(modele === 'COST_PER_SALE' ? { bidPercentage: '6.0' } : {}) }, startDate: '2026-10-01T00:00:00.000Z' });
const ads = { C1: [I1, I2, I3], C2: [I4], C3: [I9], C4: [I9] };
const eur = (v, c = 'EUR') => ({ value: String(v), currency: c });
const transactions = () => [
  { transactionId: 'T1', transactionType: 'SALE', bookingEntry: 'CREDIT', orderId: '01-00001-00001', amount: eur('60.00'), totalFeeAmount: eur('8.00'), transactionDate: '2026-12-01T10:00:00.000Z',
    orderLineItems: [{ lineItemId: '1', feeBasisAmount: eur('68.00'), marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: eur('8.00') }] }] },
  { transactionId: 'T2', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', amount: eur('5.00'), transactionDate: '2026-12-01T10:05:00.000Z',
    references: [{ referenceId: '01-00001-00001', referenceType: 'ORDER_ID' }, { referenceId: I1, referenceType: 'ITEM_ID' }] },
  { transactionId: 'T3', transactionType: 'SALE', bookingEntry: 'CREDIT', orderId: '01-00002-00002', amount: eur('55.00'), totalFeeAmount: eur('7.00'), transactionDate: '2026-12-02T10:00:00.000Z', orderLineItems: [] },
  { transactionId: 'T4', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', orderId: '01-00002-00002', amount: eur('3.00'), transactionDate: '2026-12-02T10:05:00.000Z',
    references: [{ referenceId: I2, referenceType: 'ITEM_ID' }] },
  { transactionId: 'T5', transactionType: 'REFUND', bookingEntry: 'DEBIT', orderId: '01-00002-00002', amount: eur('55.00'), transactionDate: '2026-12-04T10:00:00.000Z' },
  { transactionId: 'T6', transactionType: 'SALE', bookingEntry: 'CREDIT', orderId: '01-00003-00003', amount: eur('70.00'), totalFeeAmount: eur('13.00'), transactionDate: '2026-12-03T10:00:00.000Z',
    orderLineItems: [{ lineItemId: '3', marketplaceFees: [{ feeType: 'FINAL_VALUE_FEE', amount: eur('9.00') }, { feeType: 'AD_FEE', amount: eur('4.00') }] }] },
  { transactionId: 'T7', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', orderId: '01-00003-00003', amount: eur('1.00'), transactionDate: '2026-12-03T10:05:00.000Z',
    references: [{ referenceId: I3, referenceType: 'ITEM_ID' }] },
  { transactionId: 'T8', transactionType: 'SALE', bookingEntry: 'CREDIT', orderId: '01-00004-00004', amount: eur('80.00'), totalFeeAmount: eur('10.00'), transactionDate: '2026-12-05T10:00:00.000Z', orderLineItems: [] },
  { transactionId: 'T9', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', amount: eur('2.00'), transactionDate: '2026-12-06T10:00:00.000Z', references: [] },
  { transactionId: 'T10', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', orderId: '01-00005-00005', amount: eur('2.50', 'GBP'), transactionDate: '2026-12-06T11:00:00.000Z',
    references: [{ referenceId: I4, referenceType: 'ITEM_ID' }] },
  { transactionId: 'T11', transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'INSERTION_FEE', amount: eur('0.35'), transactionDate: '2026-12-06T12:00:00.000Z', references: [{ referenceId: I1, referenceType: 'ITEM_ID' }] },
];
const rep = (c, s = 200) => new Response(c == null ? null : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
const lignes = () => [
  { owner: V1, id: 'ebay_comptes', data: { comptes: [{ cle: CLE1, pseudo: 'vendeur_un', principal: true, type: 'particulier', typeLuLe: Date.now(), site: 'FR', ajouteLe: Date.now() - 86400000, vuLe: Date.now() }], rev: 1 } },
  { owner: V1, id: 'ebay_tokens', data: { refresh_token: 'rt-de-banc', saved_at: Date.now() - 86400000, refresh_expires_days: 548 } },
  { owner: V1, id: 'ebay_listings', data: { items: [{ itemId: I1, sku: 'VRM-17', title: 'Nike Dunk Low gris 42' }, { itemId: I2, sku: 'VRM-18', title: 'Nike Dunk Low gris 42' }, { itemId: I3, sku: 'VRM-19', title: 'Asics Gel 43' }] } },
];
let base = [];
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url)); const m = (o.method || 'GET').toUpperCase();
  if (u.hostname.endsWith('ebay.com')) {
    appels.push(m + ' ' + u.hostname.split('.')[0] + u.pathname);
    if (u.pathname === '/identity/v1/oauth2/token') return rep({ access_token: 'jeton-acces-de-banc', expires_in: 7200, token_type: 'User Access Token' });
    if (u.pathname === '/sell/marketing/v1/ad_campaign' && m === 'GET') {
      if (mode.marketingMuet) throw new TypeError('fetch failed');
      return rep({ campaigns: [camp('C1', statuts.C1 || 'RUNNING'), camp('C2', 'PAUSED'), camp('C3', 'RUNNING', 'COST_PER_CLICK'), camp('C4', 'RUNNING', 'COST_PER_SALE', 'EBAY_GB')], total: 4 });
    }
    let x = /^\/sell\/marketing\/v1\/ad_campaign\/([^/]+)\/ad$/.exec(u.pathname);
    // (1er janv. 2027) 500 par page au plus, la suite par `next` (documentation getAds).
    if (x && mode.pubPage) { const l = ads[x[1]] || [], o = Number(u.searchParams.get('offset') || 0); return rep({ total: l.length, next: o + mode.pubPage < l.length ? `https://api.ebay.com${u.pathname}?limit=500&offset=${o + mode.pubPage}` : undefined, ads: l.slice(o, o + mode.pubPage).map((id, i) => ({ adId: x[1] + '-' + (o + i), listingId: id, bidPercentage: '6.0', adStatus: 'ACTIVE' })) }); }
    if (x) return rep({ ads: (ads[x[1]] || []).map((id, i) => ({ adId: x[1] + '-' + i, listingId: id, bidPercentage: '6.0', adStatus: 'ACTIVE' })) });
    x = /^\/sell\/marketing\/v1\/ad_campaign\/([^/]+)\/pause$/.exec(u.pathname);
    if (x && m === 'POST') { if (!mode.pauseNonVue) statuts[x[1]] = 'PAUSED'; return new Response(null, { status: 204 }); }
    x = /^\/sell\/marketing\/v1\/ad_campaign\/([^/]+)$/.exec(u.pathname);
    if (x && m === 'GET') { const id = x[1]; const c = id === 'C2' ? camp('C2', 'PAUSED') : id === 'C3' ? camp('C3', 'RUNNING', 'COST_PER_CLICK') : camp(id, statuts[id] || 'RUNNING'); return rep(c); }
    if (u.pathname === '/sell/finances/v1/transaction') {
      if (mode.financesRefus) return rep({ errors: [{ errorId: 1100, message: 'Access denied' }] }, 403);
      const page = Number(u.searchParams.get('offset') || 0);
      const suite = mode.pagesInfinies ? `https://apiz.ebay.com/sell/finances/v1/transaction?limit=200&offset=${page + 200}` : undefined;
      return rep({ transactions: page === 0 ? transactions() : [], total: 11, ...(suite ? { next: suite } : {}) });
    }
    return rep({ errors: [{ message: 'non servi ' + u.pathname }] }, 500);
  }
  if (u.pathname === '/auth/v1/user') return rep({ id: V1, email: 'v@exemple.test' });
  // (22 déc.) `vrm_acces` dans SA vraie forme (migration 027) : le propriétaire de l'installation (eBay ne s'ouvre qu'à lui) et `acces` booléen (porte de l'offre).
  if (u.pathname === '/rest/v1/rpc/vrm_acces') return rep({ proprietaire: true, obligatoire: false, acces: true, lecture: true });
  if (u.pathname.startsWith('/rest/v1/rpc/')) return rep(true);
  if (u.pathname !== '/rest/v1/app_data') return rep([], 200);
  const sp = u.searchParams;
  if (m === 'GET') {
    const id = (sp.get('id') || '').replace(/^eq\./, ''), ow = (sp.get('owner') || '').replace(/^eq\./, '');
    const sel = sp.get('select') || 'data';
    if (sel === 'owner') return rep([{ owner: V1 }]);
    const l = base.filter((r) => (!id || r.id === id) && (!ow || r.owner === ow));
    if (/^rev:/.test(sel)) return rep(l.map((r) => ({ rev: r.data.rev != null ? String(r.data.rev) : null })));
    if (/->>/.test(sel)) return rep(l.map((r) => { const o = {}; for (const p of sel.split(',')) { const m = /^(?:([^:]+):)?data->>(\w+)$/.exec(p); if (m) o[m[1] || m[2]] = r.data[m[2]] == null ? null : String(r.data[m[2]]); } return o; }));
    return rep(l.map((r) => ({ id: r.id, data: r.data })));
  }
  return rep(null, 201);
};
const fauxRes = () => { const r = { code: 0, corps: null, status(n) { r.code = n; return r; }, json(b) { r.corps = b; return r; }, setHeader() {}, end() { return r; } }; return r; };
const pauses = () => appels.filter((a) => /POST api\/sell\/marketing\/v1\/ad_campaign\/[^/]+\/pause$/.test(a));
const reinit = () => { mode = {}; appels = []; statuts = {}; base = JSON.parse(JSON.stringify(lignes())); };

async function serveur() {
  const api = await import(pathToFileURL(path.join(RACINE, 'api/ebay.js')).href);
  const appel = async (body) => { const res = fauxRes(); await api.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-v1.sig', 'content-type': 'application/json' }, body }, res); return res; };

  reinit();
  let r = await appel({ action: 'pubrapport' });
  const b = r.corps || {};
  const a = (id) => (b.annonces || []).find((x) => x.listingId === id) || {};
  dit(r.code === 200 && b.ok === true, 'P0 pubrapport ⇒ 200 ok', `${r.code} ${JSON.stringify(b).slice(0, 300)}`);
  dit(JSON.stringify((b.campagnes || []).map((c) => c.id + ':' + c.statut)) === JSON.stringify(['C1:RUNNING', 'C2:PAUSED']), 'P1 seules les campagnes coût par vente de CE site, en cours ou en pause', JSON.stringify(b.campagnes));
  dit(a(I1).ventes === 1 && a(I1).pub === 5 && a(I1).recu === 55 && a(I1).sures === 1 && a(I1).titre === 'Nike Dunk Low gris 42' && a(I1).sku === 'VRM-17' && a(I1).sponsorisee === true,
    'P2 vente attribuée par SON frais de pub ; reçu = 60 − 5 ; titre et SKU de l\'annonce', JSON.stringify(a(I1)));
  dit(a(I2).ventes === 1 && a(I2).aVerifier === 1 && a(I2).recu == null, 'P3 commande remboursée ⇒ pas d\'argent sûr, « à vérifier »', JSON.stringify(a(I2)));
  dit(a(I3).ventes === 1 && a(I3).pub === 5 && a(I3).recu === 69, 'P3 frais posé DANS la vente (4) déjà déduit : reçu = 70 − 1, jamais 70 − 5', JSON.stringify(a(I3)));
  dit(b.sansAnnonce && b.sansAnnonce.n === 1 && b.sansAnnonce.total === 2 && b.autreDevise === 1 && a(I4).ventes === 0 && a(I4).pub === 0,
    'P4 frais sans annonce et autre devise comptés à part, jamais attribués', JSON.stringify({ s: b.sansAnnonce, d: b.autreDevise, i4: a(I4) }));
  dit(!(b.annonces || []).some((x) => (x.commandes || []).includes('01-00004-00004')) && !(b.annonces || []).some((x) => x.listingId === I9),
    'P4 une vente SANS frais de pub n\'est attribuée à aucune annonce ; une annonce d\'une campagne au clic n\'apparaît pas');
  dit(b.complet === true, 'P5 une seule page ⇒ complet', String(b.complet));
  reinit(); mode.pubPage = 2;
  r = await appel({ action: 'pubrapport' });
  dit([I1, I2, I3].every((id) => ((r.corps && r.corps.annonces) || []).some((x) => x.listingId === id && x.sponsorisee === true)), 'P5b annonces sponsorisées sur plusieurs pages (`next`) ⇒ toutes dites « sponsorisées »', JSON.stringify(((r.corps && r.corps.annonces) || []).map((x) => [x.listingId, x.sponsorisee])));
  reinit(); mode.pagesInfinies = true;
  r = await appel({ action: 'pubrapport' });
  dit(r.corps && r.corps.ok === true && r.corps.complet === false && appels.filter((x) => /finances/.test(x)).length === 3, 'P5 plus de 3 pages ⇒ complet:false (« au moins »), 3 lectures au plus', JSON.stringify({ c: r.corps && r.corps.complet, n: appels.filter((x) => /finances/.test(x)).length }));
  reinit(); mode.financesRefus = true;
  r = await appel({ action: 'pubrapport' });
  dit(r.corps && r.corps.ok === false && r.corps.reason === 'scope' && !r.corps.annonces, 'P6 Finances refusée ⇒ ok:false, raison « scope », jamais une liste vide', JSON.stringify(r.corps).slice(0, 200));
  reinit(); mode.marketingMuet = true;
  r = await appel({ action: 'pubrapport' });
  dit(r.corps && r.corps.ok === false && r.corps.reason === 'injoignable', 'P6 Marketing muet ⇒ ok:false, injoignable', JSON.stringify(r.corps).slice(0, 200));

  reinit();
  r = await appel({ action: 'pubarreter', campaignId: 'C1' });
  dit(r.code === 400 && r.corps.reason === 'confirmation' && pauses().length === 0, 'A1 sans confirmation ⇒ 400, rien envoyé à eBay', `${r.code} ${pauses().length}`);
  r = await appel({ action: 'pubarreter', campaignId: 'C1', confirme: true });
  dit(r.code === 200 && r.corps.ok === true && r.corps.relu === true && r.corps.statut === 'PAUSED' && pauses().length === 1, 'A2 confirmé ⇒ UNE pause, relue PAUSED chez eBay', `${r.code} ${JSON.stringify(r.corps)} ${pauses().length}`);
  reinit();
  r = await appel({ action: 'pubarreter', campaignId: 'C3', confirme: true });
  dit(r.code === 409 && pauses().length === 0, 'A3 campagne au clic ⇒ 409, rien envoyé', `${r.code} ${pauses().length}`);
  reinit(); mode.pauseNonVue = true;
  r = await appel({ action: 'pubarreter', campaignId: 'C1', confirme: true });
  dit(r.code === 200 && r.corps.relu === false, 'A4 pause envoyée mais pas encore vue ⇒ relu:false (jamais « arrêtée » sans eBay)', JSON.stringify(r.corps));
  reinit();
  r = await appel({ action: 'pubarreter', campaignId: 'C2', confirme: true });
  dit(r.code === 200 && r.corps.deja === true && pauses().length === 0, 'A5 déjà en pause ⇒ rien envoyé', `${JSON.stringify(r.corps)} ${pauses().length}`);
}

async function ecran() {
  const esbuild = require(path.join(fs.realpathSync(path.join(RACINE, 'node_modules')), 'esbuild'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-pub-'));
  try {
    const sortie = path.join(dir, 'p.cjs');
    await esbuild.build({ entryPoints: [path.join(RACINE, 'src/ebay/PubEbay.jsx')], bundle: true, platform: 'node', format: 'cjs', outfile: sortie, loader: { '.jsx': 'jsx', '.js': 'jsx', '.css': 'empty', '.svg': 'empty', '.png': 'empty' },
      nodePaths: [fs.realpathSync(path.join(RACINE, 'node_modules'))], logLevel: 'silent', jsx: 'transform', define: { 'import.meta.env': '{}' } });
    const { beneficeAnnonce, totalPub } = require(sortie);
    const l1 = { listingId: I1, sku: 'VRM-17', ventes: 1, sures: 1, aVerifier: 0, recu: 55, pub: 5 };
    const l2 = { listingId: I2, sku: 'VRM-18', ventes: 1, sures: 0, aVerifier: 1, recu: null, pub: 3 };
    const l3 = { listingId: I3, sku: 'VRM-19', ventes: 1, sures: 1, aVerifier: 0, recu: 69, pub: 5 };
    const l4 = { listingId: I4, ventes: 0, sures: 0, aVerifier: 0, recu: null, pub: 0 };
    const achat = (id) => (id === I1 ? 30 : id === I2 ? 20 : null);
    const b1 = beneficeAnnonce(l1, 30), b3 = beneficeAnnonce(l3, null), b2 = beneficeAnnonce(l2, 20);
    dit(b1.v === 25 && b3.v === null && b3.manque === 'achat' && b2.v === null && b2.manque === 'averifier' && beneficeAnnonce(l4, 10).v === null,
      'F1 bénéfice = reçu − achat de CETTE paire ; achat pas saisi ⇒ « — » + manque nommé ; remboursée ⇒ à vérifier', JSON.stringify({ b1, b2, b3 }));
    dit(beneficeAnnonce({ ...l1, sures: 2, ventes: 2, recu: 110 }, 30).v === null, 'F1 deux ventes d\'une annonce à quantité ⇒ pas de bénéfice deviné');
    const t = totalPub([l1, l2, l3, l4], achat);
    dit(t.ventes === 3 && t.pub === 13 && t.benefice === 25 && t.connues === 1 && t.manques.achat === 1 && t.manques.averifier === 1,
      'F2 total = ce qu\'on connaît (25 €), couverture 1 sur 3, manques comptés', JSON.stringify(t));
    dit(totalPub([l2, l3], achat).benefice === null, 'F2 aucune vente connue ⇒ « — », jamais 0');
  } catch (e) { dit(false, 'F. l\'écran n\'a pas pu être exécuté', String((e && e.stack) || e).slice(0, 300)); }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}

const MUTATIONS = [
  ['frais dans la vente retiré deux fois', 'l.recu = r2((l.recu || 0) + c.net - c.pub);', 'l.recu = r2((l.recu || 0) + c.net - c.pub - c.dansVente);', 'api/_lib/ebay-pub.js'],
  ['remboursement ignoré', "    } else if (t.sorte === 'retour') {\n      cmd(t.orderId).sure = false;", "    } else if (t.sorte === 'retour') {", 'api/_lib/ebay-pub.js'],
  ['autre devise additionnée', "      if (t.montant.c !== devise) { autreDevise++; continue; }\n      const s = t.credit", "      const s = t.credit", 'api/_lib/ebay-pub.js'],
  ['vente sans frais de pub attribuée', 'if (!c.pubVue && !c.dansVente) continue;', '', 'api/_lib/ebay-pub.js'],
  ['campagne au clic gardée', "=== 'COST_PER_SALE'\n    && (!c.marketplaceId", "!== 'X'\n    && (!c.marketplaceId", 'api/_lib/ebay-pub.js'],
  ['arrêt sans confirmation', "if (b.confirme !== true) return echec('Confirme l’arrêt", "if (false) return echec('Confirme l’arrêt", 'api/_lib/ebay-pub.js'],
  ['arrêt dit fait sans relecture', "relu: !!(apres && apres.statut === 'PAUSED')", 'relu: true', 'api/_lib/ebay-pub.js'],
  ['lecture refusée rendue vide', "if (!r.ok) return { ko: lectureRatee(r, 'tes frais de pub eBay', true) };", 'if (!r.ok) break;', 'api/_lib/ebay-pub.js'],
  ['bénéfice sans prix d\'achat', "if (achat == null || !Number.isFinite(Number(achat))) return { v: null, manque: 'achat' };", '', 'src/ebay/PubEbay.jsx'],
  ['total qui dit 0 au lieu de « — »', 'benefice: connues ? benef : null', 'benefice: benef', 'src/ebay/PubEbay.jsx'],
];
function mutations() {
  const src = path.join(__dirname, '..');
  for (const [nom, de, vers, fichier] of MUTATIONS) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-pub-'));
    try {
      fs.cpSync(path.join(src, 'api'), path.join(dir, 'api'), { recursive: true });
      fs.cpSync(path.join(src, 'src'), path.join(dir, 'src'), { recursive: true, filter: (p) => !/[\\/]src[\\/](assets|fx)([\\/]|$)/.test(p) });
      fs.symlinkSync(fs.realpathSync(path.join(src, 'node_modules')), path.join(dir, 'node_modules'));
      fs.copyFileSync(path.join(src, 'package.json'), path.join(dir, 'package.json'));
      const f = path.join(dir, fichier);
      const t = fs.readFileSync(f, 'utf8');
      if (!t.includes(de)) { dit(false, `M. mutation « ${nom} » introuvable`); continue; }
      fs.writeFileSync(f, t.split(de).join(vers));
      const r = spawnSync(process.execPath, [__filename, '--src', dir, '--sans-mutation'], { encoding: 'utf8', timeout: 180000 });
      const rouges = (String(r.stdout).match(/^❌/gm) || []).length;
      dit(r.status !== 0 && rouges > 0, `M. mutation « ${nom} » ⇒ l'audit passe au rouge`, `${rouges} contrôle(s) rouge(s)`);
    } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  }
}

serveur().then(ecran).then(() => { if (!SANS_MUTATION) mutations(); }).catch((e) => dit(false, 'l\'audit a levé', String((e && e.stack) || e).slice(0, 400))).finally(() => {
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
});
