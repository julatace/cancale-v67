// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : eBAY — L'ACHETEUR QUI NE PAIE PAS · LES FRAIS DÉTAILLÉS PAR VENTE (9 déc., lot `ebay-impayes-frais`)
//         node scripts/audit-ebay-impayes-frais.cjs                 (contrôles + mutations)
//         node scripts/audit-ebay-impayes-frais.cjs --sans-mutations
// ═══════════════════════════════════════════════════════════════════════════
// Tout est INVENTÉ ici (commandes, transactions, réponses d'eBay, à la forme de la documentation) ; aucun
// réseau, aucune base. Le VRAI module est exécuté (§4.10) : api/_lib/ebay-impayes-frais.js.
//   A. la liste des impayés : statut ≠ PAID ET délai d'eBay (4 j) passé, lus sur la commande ; « date pas lue » nommée
//   B. l'annulation : rien sans `confirme` (pas même le jeton) ; relue AVANT (encore impayée, délai passé) ;
//      motif « l'acheteur n'a pas payé » ; « fait » seulement relu CANCELED ; coupure ⇒ incertain
//   C. le N° revient au stock par le chemin d'avant (annulerCommandeRangee ⇒ commandeEbayEngagee faux), et seulement prouvé
//   D. les frais : payé / frais de vente / fixe / pub / autres / reçu ; autre devise, frais inconnus, remboursement
//      ⇒ mis à part et nommés ; « au moins » + couverture ; CSV = les mêmes nombres
//   E. la route des frais : Finances API (apiz), pages suivies, lecture ratée ⇒ ok:false (jamais une liste vide)
//   F. le câblage, les textes (5 langues, ≤ 8 mots, ni « paire » ni « encaissé »), aucune étiquette achetée
// Mutations (copie de l'arbre, l'audit relancé DEPUIS elle, doit être ROUGE) :
//   auto · relu · avant · devise · inconnus · couverture · csv
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — exécuté', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ').slice(0, 300)); } };
const imp = (rel) => import('file://' + path.join(RACINE, rel));
const lire = (rel) => fs.readFileSync(path.join(RACINE, rel), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const J = 86400000;
const MAINTENANT = Date.UTC(2026, 11, 9, 12, 0, 0);

const commande = (id, { jours = 6, paiement = 'PENDING', annul = 'NONE_REQUESTED', date = true } = {}) => ({
  orderId: id, legacyOrderId: id, creationDate: date ? new Date(MAINTENANT - jours * J).toISOString() : undefined,
  orderPaymentStatus: paiement, orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: annul },
  lineItems: [{ lineItemId: 'L1', title: 'Article test', sku: 'VRM-12', legacyItemId: '110', quantity: 1 }] });

async function sectionA() {
  const M = await imp('api/_lib/ebay-impayes-frais.js');
  dit(M.DELAI_IMPAYE_JOURS === 4, 'A1 le délai d’eBay : 4 jours calendaires');
  const l = M.listeImpayes([
    commande('01-1', { jours: 6 }), commande('01-2', { jours: 2 }), commande('01-3', { paiement: 'PAID' }),
    commande('01-4', { paiement: 'FULLY_REFUNDED' }), commande('01-5', { annul: 'CANCEL_REQUESTED' }),
    commande('01-6', { date: false }), commande('01-7', { jours: 4 }), commande('01-8', { paiement: 'FAILED', jours: 9 }),
    commande('01-9', { annul: 'CANCEL_REJECTED', jours: 5 }),
  ], MAINTENANT);
  const ids = (x) => x.map((y) => y.orderId).join(',');
  dit(ids(l.prets) === '01-8,01-1,01-9,01-7', 'A2 prêtes : impayées ET délai passé (la plus ancienne d’abord ; 4 j pile compte)', ids(l.prets));
  dit(ids(l.attente) === '01-2', 'A3 délai pas fini ⇒ en attente, jamais prête', ids(l.attente));
  dit(ids(l.date) === '01-6', 'A4 date d’achat illisible ⇒ « date pas lue », jamais prête', ids(l.date));
  dit(!/01-3|01-4|01-5/.test(ids([...l.prets, ...l.attente, ...l.date])), 'A5 payée, remboursée, déjà en annulation : absentes');
  dit(l.prets.find((x) => x.orderId === '01-1').jours === 6, 'A6 le nombre de jours dit est lu sur la date d’achat');
}

// Un faux eBay : réponses par étape, chaque appel noté.
function fauxEbay(etapes) {
  const appels = [];
  const fetcher = async (url, opt) => {
    appels.push({ url, method: opt.method || 'GET', auth: opt.headers && opt.headers.Authorization, body: opt.body ? JSON.parse(opt.body) : null });
    const e = etapes.shift();
    if (!e) return { status: 500, text: async () => '' };
    if (e === 'coupure') throw new TypeError('fetch failed');
    return { status: e.status, text: async () => (e.json === undefined ? '' : JSON.stringify(e.json)) };
  };
  return { appels, fetcher };
}
async function routeAnnuler(etapes, b, { jetonKo = false } = {}) {
  const M = await imp('api/_lib/ebay-impayes-frais.js');
  const f = fauxEbay(etapes);
  let jetons = 0; const marques = [];
  const r = M.creerImpayesFraisEbay({ accessToken: async () => { jetons++; return jetonKo ? { ok: false, error: 'x', status: 401 } : { ok: true, token: 'T' }; },
    fetcher: f.fetcher, maintenant: () => MAINTENANT, marquerCommandeAnnulee: async (id) => { marques.push(id); return true; } });
  const out = await r.annulerImpaye(b, { owner: 'o' });
  return { out, appels: f.appels, jetons, marques };
}
async function sectionB() {
  const M = await imp('api/_lib/ebay-impayes-frais.js');
  const ID = '12-34567-89012';
  const impaye = commande(ID, { jours: 6 }), annulee = { ...impaye, cancelStatus: { cancelState: 'CANCELED' } };
  let t = await routeAnnuler([], { orderId: ID });
  dit(t.out.status === 400 && t.out.body.reason === 'confirmation' && t.jetons === 0 && t.appels.length === 0, 'B1 sans `confirme:true` : rien, pas même le jeton (jamais automatique)');
  t = await routeAnnuler([{ status: 200, json: impaye }, { status: 201, json: { cancelId: '5000123' } }, { status: 200, json: annulee }], { orderId: ID, confirme: true });
  const post = t.appels[1] || {};
  dit(t.appels.length === 3 && t.appels[0].method === 'GET' && /\/sell\/fulfillment\/v1\/order\/12-34567-89012$/.test(t.appels[0].url), 'B2 la commande est RELUE chez eBay avant l’envoi', JSON.stringify(t.appels.map((a) => a.method + ' ' + a.url)));
  dit(post.method === 'POST' && /\/post-order\/v2\/cancellation$/.test(post.url) && /^IAF /.test(post.auth || ''), 'B3 l’annulation part par Post-Order cancellation (IAF)');
  dit(post.body && post.body.cancelReason === M.RAISON_IMPAYE && post.body.buyerPaid === false && post.body.legacyOrderId === ID, 'B4 le motif « l’acheteur n’a pas payé », buyerPaid:false', JSON.stringify(post.body));
  dit(t.out.body.ok === true && t.out.body.fait === true && t.marques.join() === ID, 'B5 relue CANCELED ⇒ « fait », la commande rangée marquée une fois');
  t = await routeAnnuler([{ status: 200, json: impaye }, { status: 201, json: { cancelId: '5000123' } }, { status: 200, json: impaye }], { orderId: ID, confirme: true });
  dit(t.out.body.fait === false && t.out.body.envoye === true && t.marques.length === 0, 'B6 envoyée mais pas relue CANCELED ⇒ jamais « fait », rien marqué', JSON.stringify(t.out.body));
  t = await routeAnnuler([{ status: 200, json: impaye }, { status: 201, json: {} }, { status: 500 }], { orderId: ID, confirme: true });
  dit(t.out.body.fait === false && t.marques.length === 0, 'B7 relecture d’après ratée ⇒ pas « fait »');
  t = await routeAnnuler([{ status: 200, json: { ...impaye, orderPaymentStatus: 'PAID' } }], { orderId: ID, confirme: true });
  dit(t.out.status === 409 && t.appels.length === 1, 'B8 payée entre-temps (relue) ⇒ 409, rien envoyé');
  t = await routeAnnuler([{ status: 200, json: commande(ID, { jours: 2 }) }], { orderId: ID, confirme: true });
  dit(t.out.status === 409 && t.out.body.reason === 'delai' && t.appels.length === 1, 'B9 délai d’eBay pas passé (relu) ⇒ 409, rien envoyé');
  t = await routeAnnuler([{ status: 200, json: impaye }, 'coupure'], { orderId: ID, confirme: true });
  dit(t.out.status === 504 && t.out.body.reason === 'incertain' && t.marques.length === 0, 'B10 coupure après l’envoi ⇒ incertain (504), jamais « fait » ni « refusé »');
  t = await routeAnnuler([{ status: 200, json: impaye }, { status: 400, json: { errors: [{ errorId: 1, message: 'invalid reason' }] } }], { orderId: ID, confirme: true });
  dit(t.out.body.ok === false && t.out.body.reason === 'raison-refusee' && t.marques.length === 0, 'B11 motif refusé par eBay ⇒ dit, avec le geste sur ebay.fr');
  t = await routeAnnuler([{ status: 404 }], { orderId: ID, confirme: true });
  dit(t.out.body.ok === false && t.appels.length === 1, 'B12 commande pas relue ⇒ rien envoyé');
}

async function sectionC() {
  const A = await imp('api/_lib/ebay-apres-vente.js');
  const V = await imp('api/_lib/ventes-regle.js');
  const ID = '12-1-1';
  const rangee = { orders: [commande(ID, { jours: 6 })] };
  dit(V.commandeEbayEngagee(rangee.orders[0]) === true, 'C1 impayée : la vente engage encore le N° (pas de stock deviné)');
  const n2 = A.annulerCommandeRangee(rangee, ID);
  dit(n2 && V.commandeEbayEngagee(n2.orders[0]) === false, 'C2 marquée par le chemin d’avant ⇒ plus engagée ⇒ le N° revient au stock');
  const src = sansCommentaires(lire('api/ebay.js'));
  dit(/creerImpayesFraisEbay\(\{[\s\S]{0,400}marquerCommandeAnnulee:[\s\S]{0,200}annulerCommandeRangee\(/.test(src), 'C3 la route marque la commande par `annulerCommandeRangee` (aucun autre chemin)');
  const mod = sansCommentaires(lire('api/_lib/ebay-impayes-frais.js'));
  const iMarque = mod.lastIndexOf('marquerCommandeAnnulee(id, ctx)'), iPreuve = mod.lastIndexOf('if (!annulationProuvee(apres))');
  dit(iPreuve > 0 && iMarque > iPreuve, 'C4 le marquage vient APRÈS la preuve relue');
}

// Des transactions à la forme de la documentation (Finances getTransactions).
const vente = (id, { jour = 5, devise = 'EUR', base = '120.00', net = '108.45', total = '11.55', fees = [['FINAL_VALUE_FEE', '11.20'], ['FINAL_VALUE_FEE_FIXED_PER_ORDER', '0.35']] } = {}) => ({
  transactionId: 'T' + id, transactionType: 'SALE', bookingEntry: 'CREDIT', orderId: id, transactionDate: new Date(Date.UTC(2026, 10, jour, 10)).toISOString(), transactionStatus: 'PAYOUT',
  amount: { value: net, currency: devise }, totalFeeBasisAmount: { value: base, currency: devise }, ...(total == null ? {} : { totalFeeAmount: { value: total, currency: devise } }),
  orderLineItems: [{ lineItemId: 'L', marketplaceFees: fees.map(([feeType, value]) => ({ feeType, amount: { value, currency: devise } })) }] });
const pub = (id, value, jour = 6) => ({ transactionId: 'P' + id, transactionType: 'NON_SALE_CHARGE', bookingEntry: 'DEBIT', feeType: 'AD_FEE', transactionDate: new Date(Date.UTC(2026, 10, jour)).toISOString(),
  amount: { value, currency: 'EUR' }, references: [{ referenceId: id, referenceType: 'ORDER_ID' }, { referenceId: '110', referenceType: 'ITEM_ID' }] });
const JEU = () => [
  vente('A-1'), pub('A-1', '3.00'),
  vente('A-2', { jour: 12, base: '50.00', net: '44.10', total: '5.90', fees: [['FINAL_VALUE_FEE', '5.30'], ['FINAL_VALUE_FEE_FIXED_PER_ORDER', '0.35'], ['INTERNATIONAL_FEE', '0.25']] }),
  vente('A-3', { devise: 'USD' }),
  vente('A-4', { total: '12.00' }),
  vente('A-5', { total: null }),
  vente('A-6'), { transactionId: 'R6', transactionType: 'REFUND', bookingEntry: 'DEBIT', orderId: 'A-6', amount: { value: '120.00', currency: 'EUR' } },
  vente('B-1', { jour: 30 }),
];
async function sectionD() {
  const M = await imp('api/_lib/ebay-impayes-frais.js');
  const lignes = M.fraisParCommande(JEU());
  const L = (id) => lignes.find((x) => x.orderId === id) || {};
  const a1 = L('A-1');
  dit(a1.ecart === '' && a1.paye === 120 && a1.fvf === 11.2 && a1.fixe === 0.35 && a1.pub === 3 && a1.autres === 0 && a1.recu === 105.45, 'D1 une vente : payé, frais de vente, fixe, pub, reçu (net − pub)', JSON.stringify(a1));
  dit(L('A-2').autres === 0.25 && L('A-2').pub === 0 && L('A-2').recu === 44.1, 'D2 un autre frais (international) va dans « autres » ; pas de pub ⇒ 0', JSON.stringify(L('A-2')));
  dit(L('A-3').ecart === 'devise:USD' && L('A-3').recu === 0, 'D3 autre devise ⇒ mise à part et nommée (USD), jamais convertie', JSON.stringify(L('A-3')));
  dit(L('A-4').ecart === 'frais-inconnus', 'D4 détail ≠ total d’eBay ⇒ frais inconnus, mise à part');
  dit(L('A-5').ecart === 'frais-inconnus', 'D5 total des frais absent ⇒ frais inconnus, mise à part');
  dit(L('A-6').ecart === 'rembourse', 'D6 remboursement sur la commande ⇒ mise à part');
  const b = M.bilanFrais(lignes, '2026-11');
  dit(b.n === 3 && b.sur === 7 && b.complet === false, 'D7 couverture : 3 ventes comptées sur 7', `${b.n}/${b.sur}`);
  dit(b.totaux.recu === 258 && b.totaux.paye === 290 && b.totaux.fvf === 27.7 && b.totaux.pub === 3, 'D8 « au moins » : seules les comptées sont sommées', JSON.stringify(b.totaux));
  dit(b.aPart.map((x) => x.orderId).sort().join() === 'A-3,A-4,A-5,A-6', 'D9 les mises à part sont toutes rendues, nommées');
  const b12 = M.bilanFrais(M.fraisParCommande([vente('B-1', { jour: 30 })]), '2026-12');
  dit(b12.n === 0, 'D10 le mois de Paris : le 30 nov. reste en novembre');
  const csv = M.csvFrais(b, { entetes: ['D', 'C', 'P', 'F', 'X', 'Pu', 'Au', 'R', 'Dv', 'Ra'], raison: (r) => 'raison ' + r, total: 'Total', dateTexte: (t) => new Date(t).toISOString().slice(0, 10) });
  const rangs = csv.replace(/^﻿/, '').trim().split('\r\n').map((r) => r.split(';'));
  dit(rangs.length === 1 + 3 + 4 + 1, 'D11 CSV : en-tête, 3 ventes, 4 mises à part, 1 total', String(rangs.length));
  const r1 = rangs.find((r) => r[1] === 'A-1') || [];
  dit(r1.slice(2, 8).join('|') === '120,00|11,20|0,35|3,00|0,00|105,45', 'D12 CSV : les MÊMES nombres que l’écran', r1.join(';'));
  const rt = rangs[rangs.length - 1];
  dit(rt[0] === 'Total' && rt[1] === '3/7' && rt[7] === '258,00', 'D13 CSV : le total « au moins » et la couverture', rt.join(';'));
  const r3 = rangs.find((r) => r[1] === 'A-3') || [];
  dit(r3.slice(2, 8).every((x) => x === '') && r3[9] === 'raison devise:USD', 'D14 CSV : une mise à part sans nombre, avec sa raison');
}

async function sectionE() {
  const M = await imp('api/_lib/ebay-impayes-frais.js');
  const f = fauxEbay([{ status: 200, json: { transactions: JEU().slice(0, 3), next: 'https://apiz.ebay.com/sell/finances/v1/transaction?offset=200' } }, { status: 200, json: { transactions: JEU().slice(3) } }]);
  const r = M.creerImpayesFraisEbay({ accessToken: async () => ({ ok: true, token: 'T' }), fetcher: f.fetcher, maintenant: () => MAINTENANT });
  const o = await r.fraisVentes({ mois: '2026-11' }, {});
  dit(o.body.ok === true && o.body.complet === true && f.appels.length === 2 && f.appels.every((a) => a.url.startsWith('https://apiz.ebay.com/sell/finances/v1/transaction')), 'E1 Finances API (apiz), page suivante suivie');
  dit(decodeURIComponent(f.appels[0].url).includes('transactionDate:[2026-10-31T00:00:00.000Z..2026-12-02T00:00:00.000Z]'), 'E2 le mois demandé (un jour de marge pour Paris)', decodeURIComponent(f.appels[0].url));
  dit(Array.isArray(o.body.lignes) && o.body.lignes.length === 7, 'E3 une ligne par commande', String(o.body.lignes && o.body.lignes.length));
  const f2 = fauxEbay([{ status: 503 }]);
  const r2 = M.creerImpayesFraisEbay({ accessToken: async () => ({ ok: true, token: 'T' }), fetcher: f2.fetcher, maintenant: () => MAINTENANT });
  const o2 = await r2.fraisVentes({ mois: '2026-11' }, {});
  dit(o2.body.ok === false && !('lignes' in o2.body), 'E4 lecture ratée ⇒ ok:false, jamais une liste vide');
  const o3 = await r2.fraisVentes({ mois: '2026-13' }, {});
  dit(o3.status === 400, 'E5 mois invalide refusé');
}

async function sectionF() {
  const api = sansCommentaires(lire('api/ebay.js'));
  dit(/annulerimpaye:\s*\(ctx\)\s*=>\s*impayesFraisEbay\.annulerImpaye\(b,\s*ctx\)/.test(api) && /fraisventes:\s*\(ctx\)\s*=>\s*impayesFraisEbay\.fraisVentes\(b,\s*ctx\)/.test(api), 'F1 deux actions par paramètre dans api/ebay.js (aucune fonction ajoutée)');
  dit(/commerciales=new Set\(\[[^\]]*'annulerimpaye'/.test(api), 'F2 l’annulation est journalisée comme les autres gestes');
  const ventes = sansCommentaires(lire('src/ecrans/Comptabilite.jsx')), argent = sansCommentaires(lire('src/ebay/EspaceEbay.jsx'));
  dit(/<ImpayesEbayParesseux\b[^>]*orders=\{ebayCmd\}/.test(ventes) && /import\('\.\.\/ebay\/ImpayesFraisEbay\.jsx'\)\.then\(\(m\) => \(\{ default: m\.ImpayesEbay \}\)\)/.test(ventes), 'F3 les impayés sont RENDUS dans Ventes (près des commandes eBay à vérifier)');
  dit(/<FraisEbay compte=\{compte\} orders=\{commandes\}/.test(argent), 'F3b les frais sont RENDUS dans eBay → Argent');
  const comp = sansCommentaires(lire('src/ebay/ImpayesFraisEbay.jsx'));
  const iConf = comp.indexOf('await confirm('), iEnvoi = comp.indexOf("appelerEbay('annulerimpaye'");
  dit(iConf > 0 && iEnvoi > iConf && /if \(!ok\) return;/.test(comp.slice(iConf, iEnvoi)) && /confirme: true/.test(comp.slice(iEnvoi, iEnvoi + 200)), 'F4 l’app n’envoie qu’après SA confirmation');
  dit(/csvFrais\(b,/.test(comp) && /new Blob\(/.test(comp) && !/fetch\(/.test(comp), 'F5 le CSV est fait dans le navigateur, avec le bilan affiché');
  const cles = {};
  for (const L of ['fr', 'en', 'es', 'it', 'de']) {
    const s = lire(`src/i18n/langues/${L}/ebayImpayesFrais.js`);
    cles[L] = Object.fromEntries([...s.matchAll(/"(eif\.[^"]+)":\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => [m[1], m[2]]));
    dit(new RegExp(`ecran_ebayImpayesFrais from './${L}/ebayImpayesFrais.js'`).test(lire(`src/i18n/langues/${L}.js`)) && lire(`src/i18n/langues/${L}.js`).includes('...ecran_ebayImpayesFrais,'), `F6 ${L} : les textes branchés`);
  }
  const fr = Object.keys(cles.fr);
  dit(fr.length > 30 && ['en', 'es', 'it', 'de'].every((L) => fr.every((k) => cles[L][k]) && Object.keys(cles[L]).length === fr.length), 'F7 les mêmes clés dans les 5 langues');
  const utilisees = [...comp.matchAll(/tr\('(eif\.[a-z.\-]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.'));
  dit(utilisees.length > 20 && utilisees.every((k) => cles.fr[k]), 'F8 chaque clé lue par l’écran existe', utilisees.filter((k) => !cles.fr[k]).join(','));
  const textes = Object.values(cles).flatMap((o) => Object.values(o)).join(' \n ');
  dit(!/paire|pointure|sneaker|basket|zapatilla|scarpa|turnschuh/i.test(textes), 'F9 aucun mot de chaussure : VRM sert tous les vendeurs');
  dit(!/encaiss|cashed|cobrado|incassat|kassiert/i.test(textes + comp + lire('api/_lib/ebay-impayes-frais.js').replace(/Jamais « encaissé »/g, '')), 'F10 jamais « encaissé »');
  const longs = Object.entries(cles.fr).filter(([, v]) => v.split(/\s+/).filter((w) => /[\p{L}\d{]/u.test(w)).length > 8);
  dit(!longs.length, 'F11 une phrase par bloc, 8 mots au plus (fr)', longs.map(([k]) => k).join(','));
  const mod = sansCommentaires(lire('api/_lib/ebay-impayes-frais.js'));
  dit(!/logistics|shipping_quote|shipping_label|purchaseLabel|createShippingQuote/i.test(mod + comp), 'F12 VRM n’achète aucune étiquette');
  const nv = lire('src/nouveautes.js');
  dit(/id: 'ebay-impayes-frais'/.test(nv), 'F13 une ligne dans « Quoi de neuf »');
}

// ── MUTATIONS ────────────────────────────────────────────────────────────────
function copieArbre() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ebay-impayes-'));
  for (const sous of ['api', 'src']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/node_modules|\/fx\/|\/captures\//.test(s) });
  fs.mkdirSync(path.join(d, 'scripts'));
  fs.copyFileSync(__filename, path.join(d, 'scripts', path.basename(__filename)));
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(d, 'package.json'));
  // node_modules : celui de l'arbre, sinon le plus proche au-dessus (un worktree n'a pas le sien).
  let nm = ''; for (let r = path.resolve(RACINE); ; r = path.dirname(r)) { if (fs.existsSync(path.join(r, 'node_modules'))) { nm = path.join(r, 'node_modules'); break; } if (path.dirname(r) === r) break; }
  try { if (nm) fs.symlinkSync(nm, path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
function muter(d, fichier, avant, apres) {
  const f = path.join(d, fichier); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(avant)) throw new Error('mutation introuvable : ' + fichier + ' :: ' + avant.slice(0, 60));
  fs.writeFileSync(f, s.split(avant).join(apres));
}
function mutations() {
  const F = 'api/_lib/ebay-impayes-frais.js';
  const M = [
    ['temoin', []],   // la copie SANS mutation doit rester VERTE (sinon un rouge ne prouverait rien)
    ['auto', [[F, "if (!b || b.confirme !== true) return echec(", "if (false) return echec("]]],
    ['relu', [[F, 'if (!annulationProuvee(apres)) return', 'if (false) return']]],
    ['avant', [[F, "if (x.etat !== 'pret') return echec(", "if (false) return echec("]]],
    ['devise', [[F, 'if (m.c !== DEVISE_FRAIS) {', 'if (false) {']]],
    ['inconnus', [[F, 'if (!lu || !total || Math.abs(c2(somme) - total.v) > 0.01)', 'if (!lu)']]],
    ['couverture', [[F, 'n: comptees.length, sur: du.length', 'n: du.length, sur: du.length']]],
    ['csv', [[F, 'n(l.paye), n(l.fvf), n(l.fixe)', 'n(l.paye), n(l.fvf + l.fixe), n(l.fixe)']]],
  ];
  for (const [nom, edits] of M) {
    const d = copieArbre();
    try {
      for (const [f, a, b] of edits) muter(d, f, a, b);
      let rouge = false;
      try { execFileSync(process.execPath, [path.join(d, 'scripts', path.basename(__filename)), '--sans-mutations'], { env: { ...process.env, RACINE: d }, stdio: 'pipe', timeout: 120000 }); } catch (e) { rouge = true; if (nom === 'temoin') console.log(String(e.stdout || '').split('\n').filter((l) => /^KO/.test(l)).join('\n')); }
      if (nom === 'temoin') dit(!rouge, 'MUT témoin : la copie non mutée reste VERTE');
      else dit(rouge, `MUT ${nom} : l'audit devient ROUGE`);
    } catch (e) { dit(false, `MUT ${nom} : appliquée`, String(e.message || e).slice(0, 200)); }
    finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
}

(async () => {
  await essaie('A', sectionA);
  await essaie('B', sectionB);
  await essaie('C', sectionC);
  await essaie('D', sectionD);
  await essaie('E', sectionE);
  await essaie('F', sectionF);
  if (!process.argv.includes('--sans-mutations')) mutations();
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-impayes-frais : ${n - ko}/${n} — impayé annulé sur SON toucher et relu, frais détaillés, mises à part nommées, CSV aux mêmes nombres`);
  process.exit(ko ? 1 : 0);
})();
