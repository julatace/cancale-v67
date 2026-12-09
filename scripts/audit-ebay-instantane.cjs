// ════════════════════════════════════════════════════════════════════════════
//  VENTE eBAY VUE EN SECONDES (9 déc. 2026, lot ebay-instantane), EXÉCUTÉ.
//        node scripts/audit-ebay-instantane.cjs [--src dossier] [--bg background.js] [--sans-mutation]
//
//  La VRAIE route (`api/ebay.js?mode=direct`) reçoit des notifications eBay de la forme DOCUMENTÉE (enveloppe SOAP,
//  `<ebl:NotificationSignature>` = Base64(MD5(Timestamp + DevID + AppID + CertID)), GetItemTransactionsResponse) ; autour,
//  une fausse base PostgREST À ÉTAT (owner, id, data ; `eq`, `like`, projections `data->…`, PATCH sur `rev`) et un faux eBay
//  (jeton OAuth, Fulfillment `getOrder` de la VRAIE forme : orderId, orderPaymentStatus, cancelStatus, lineItems[]).
//  Puis le VRAI `background.js` (scripts/_fond-vm.cjs) lit la ligne rangée et MASQUE par le chemin existant.
//  Données INVENTÉES (le dépôt est public).
//
//  Exigé :
//    S1 vente signée, commande relue PAYÉE ⇒ 200 ; `ebay_tokens_vendu_direct` porte l'annonce Vinted de CE N° (et son compte)
//       et l'annonce Leboncoin de CE N° ; getOrder appelé UNE fois avec le n° de la notification ; « Vendu ! » une fois ;
//    S2 la jumelle de titre identique sous un AUTRE N° n'est PAS retirée (identité seulement) ;
//    S3 rejouée, puis AuctionCheckoutComplete de la même commande ⇒ 200 doublon, aucun nouvel appel à eBay, base inchangée ;
//    S4 signature fausse ⇒ 412, aucun appel à eBay, rien rangé ;
//    S5 eBay muet à la relecture ⇒ 503, la vente reste « à relire », « Vendu ! » sonne une fois ; rejouée ⇒ 200, rangée UNE
//       fois, aucune seconde notification ;
//    S6 commande relue ANNULÉE, ou d'une AUTRE annonce que la notification ⇒ 200, rien retiré (jamais le corps seul) ;
//    S7 écriture de la ligne ratée ⇒ 503 ; rejouée ⇒ une seule entrée par annonce ;
//    S9 retrait rangé, « à relire » pas noté ⇒ 503 ; rejouée ⇒ toujours une entrée ;
//    S8 N° porté par deux fiches de titres différents (ambigu) ⇒ rien retiré ;
//    E1 l'extension (vraie) : liste de l'app ABSENTE, la ligne du serveur porte l'annonce ⇒ UN masquage sur CE compte ;
//    E2 entrée de plus de 48 h, ou d'un autre compte ⇒ rien ; E3 liste de l'app complète SANS l'annonce ⇒ masquée quand même,
//       jamais démasquée ; E4 rien dans la ligne ⇒ comme avant (rien) ;
//    M  MUTATIONS (api/ ou background.js affaiblis) ⇒ au moins un contrôle ROUGE chacune.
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
const BG = arg('--bg') || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const SANS_MUTATION = process.argv.includes('--sans-mutation');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

const V1 = '11111111-1111-4111-8111-111111111111';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const DEV = 'dev-de-banc', APP = 'app-de-banc', CERT = 'cert-de-banc';
process.env.EBAY_APP_ID = APP; process.env.EBAY_CERT_ID = CERT; process.env.EBAY_DEV_ID = DEV;
process.env.SUPABASE_SERVICE_KEY = 'cle-service-de-banc';
delete process.env.VAPID_PRIVATE_KEY;
const cleDe = (eias) => crypto.createHash('sha256').update('vrm-ebay-compte|' + String(eias)).digest('hex').slice(0, 16);
const EIAS1 = 'nY+sHZ2PrBmdj6wVnY+sEZ2PrA2dj6wFk4GlAJeEoQ2dj6x9nY+seQ==';
const CLE1 = cleDe(EIAS1);
const UID = '111';
const VA = '91020001', VB = '91020002', VC = '91020003';    // Vinted : N°17, N°18 (même titre), N°17 bis ? (voir S8)
const LBC = '2900000001';
const ITEM = '110012345678', ITEM2 = '110012345679';
const iso = (t) => new Date(t).toISOString();

// ── LA FORME DOCUMENTÉE D'UNE NOTIFICATION DE VENTE ─────────────────────────
const sig = (ts, cert = CERT) => crypto.createHash('md5').update(ts + DEV + APP + cert).digest('base64');
const enveloppe = (corps, { ts, signature }) => '<?xml version="1.0" encoding="UTF-8"?>'
  + '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">'
  + '<soapenv:Header><ebl:RequesterCredentials soapenv:mustUnderstand="0" xmlns:ebl="urn:ebay:apis:eBLBaseComponents">'
  + `<ebl:NotificationSignature xmlns:ebl="urn:ebay:apis:eBLBaseComponents">${signature == null ? sig(ts) : signature}</ebl:NotificationSignature>`
  + '</ebl:RequesterCredentials></soapenv:Header><soapenv:Body>' + corps.replace('{TS}', ts) + '</soapenv:Body></soapenv:Envelope>';
const vente = ({ evenement = 'FixedPriceTransaction', order = '12-34567-89012', item = ITEM, tx = '2900123456001' } = {}) =>
  '<GetItemTransactionsResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>{TS}</Timestamp><Ack>Success</Ack><Version>1149</Version>'
  + `<NotificationEventName>${evenement}</NotificationEventName><RecipientUserID>vendeur_un</RecipientUserID><EIASToken>${EIAS1}</EIASToken>`
  + `<Item><ItemID>${item}</ItemID><Title>Nike Air Max 90 blanc taille 42</Title><Seller><UserID>vendeur_un</UserID></Seller><SKU>VRM-17</SKU></Item>`
  + `<TransactionArray><Transaction><Buyer><UserID>acheteur_x</UserID></Buyer><CreatedDate>2026-12-09T09:00:00.000Z</CreatedDate>`
  + `<QuantityPurchased>1</QuantityPurchased><TransactionID>${tx}</TransactionID><TransactionPrice currencyID="EUR">74.5</TransactionPrice>`
  + `<ContainingOrder><OrderID>${order}</OrderID><OrderStatus>Completed</OrderStatus></ContainingOrder></Transaction></TransactionArray></GetItemTransactionsResponse>`;
// La VRAIE forme de Fulfillment getOrder (les champs que VRM lit déjà dans `ebay_orders`).
const commande = (id, o = {}) => ({ orderId: id, legacyOrderId: ITEM + '-2900123456001', creationDate: '2026-12-09T09:00:00.000Z', orderFulfillmentStatus: 'NOT_STARTED',
  orderPaymentStatus: o.paiement || 'PAID', cancelStatus: { cancelState: o.annule ? 'CANCELED' : 'NONE_REQUESTED', cancelRequests: [] }, sellerId: 'vendeur_un',
  pricingSummary: { total: { value: '74.50', currency: 'EUR' } },
  lineItems: [{ lineItemId: '10000000001', legacyItemId: o.item || ITEM, legacyVariationId: null, sku: o.sku == null ? 'VRM-17' : o.sku, title: 'Nike Air Max 90 blanc taille 42', quantity: 1,
    lineItemCost: { value: '74.50', currency: 'EUR' }, lineItemFulfillmentStatus: 'NOT_STARTED' }] });

// ── LA FAUSSE BASE (owner, id, data) ────────────────────────────────────────
let lignes = [], mode = {}, ebay = { commandes: {}, appels: [] };
const copie = (x) => JSON.parse(JSON.stringify(x));
const fiches = (o = {}) => Object.assign({ [VA]: { numero: '17', title: 'Nike Air Max 90 blanc' }, [VB]: { numero: '18', title: 'Nike Air Max 90 blanc' } }, o);
const etatInitial = (o = {}) => [
  { owner: NEUTRE, id: 'ebay_direct_routes', data: { routes: { ['k:' + CLE1]: { owner: V1, cle: CLE1, pseudo: 'vendeur_un', at: 1 }, 'u:vendeur_un': { owner: V1, cle: CLE1, pseudo: 'vendeur_un', at: 1 } }, rev: 1 } },
  { owner: V1, id: 'ebay_comptes', data: { comptes: [{ cle: CLE1, pseudo: 'vendeur_un', principal: true, ajouteLe: 1 }], rev: 1 } },
  { owner: V1, id: 'ebay_tokens', data: { refresh_token: 'rt-de-banc', savedAt: 1 } },
  { owner: V1, id: 'main', data: { vrm_numerotation: null, vinted_annonce_numeros: o.fiches || fiches(), vrm_ebay_liens: {}, vrm_annonces_retirees: {}, vrm_lbc_liens: {} } },
  { owner: V1, id: 'ebay_listings', data: { items: [{ itemId: ITEM, sku: 'VRM-17', title: 'Nike Air Max 90 blanc taille 42' }, { itemId: ITEM2, sku: 'VRM-18', title: 'Nike Air Max 90 blanc taille 42' }] } },
  { owner: V1, id: `harvest_${UID}_listings`, data: { uid: Number(UID), capturedAt: iso(Date.now() - 600000), payload: { items: [VA, VB, VC].map((id) => ({ id: Number(id), title: 'Nike Air Max 90 blanc', is_closed: false, is_hidden: false, is_draft: false, price: { amount: '90', currency_code: 'EUR' } })) } } },
  { owner: V1, id: `harvest_${UID}_enligne`, data: { capturedAt: iso(Date.now() - 600000), complet: true, ids: [VA, VB, VC], items: null } },
  { owner: V1, id: 'lbc_listings', data: { items: { [LBC]: { id: LBC, status: 'active', ref: '17', account: 'lbcacc1', subject: 'Nike Air Max 90', seenAt: iso(Date.now() - 600000) } }, lectures: { lbcacc1: { at: iso(Date.now() - 600000), total: 1, n: 1, ids: [LBC] } } } },
  { owner: V1, id: 'lbc_ventes', data: { ventes: {} } },
  { owner: V1, id: 'lbc_accounts', data: { accounts: { lbcacc1: { id: 'lbcacc1', sessionAt: iso(Date.now()) } } } },
];
const ligne = (owner, id) => lignes.find((r) => r.owner === owner && r.id === id);
const empreinte = () => JSON.stringify([...lignes].filter((r) => !/^push_|^ebay_tokens_acces|^ebay_connexion/.test(r.id)).sort((a, b) => (a.owner + a.id).localeCompare(b.owner + b.id)));
const chemin = (r, src) => { if (src === 'id' || src === 'owner') return r[src]; if (src === 'data') return r.data; let v = r.data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s]; return v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? (typeof v === 'object' ? JSON.stringify(v) : String(v)) : v); };
const like = (motif) => new RegExp('^' + motif.split('%').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$');
const filtrer = (sp) => lignes.filter((r) => { for (const [k, v] of sp.entries()) { if (['select', 'order', 'on_conflict', 'limit'].includes(k)) continue; const m = /^(eq|is|like)\.(.*)$/s.exec(v); if (!m) return false; const x = chemin(r, k); if (m[1] === 'eq' && !(x != null && String(x) === m[2])) return false; if (m[1] === 'like' && !(x != null && like(m[2]).test(String(x)))) return false; if (m[1] === 'is' && !(m[2] === 'null' && x == null)) return false; } return true; });
const projette = (r, sel) => { if (!sel) return r; const o = {}; for (const p of sel.split(',')) { const m = /^(?:([^:]+):)?(.+)$/.exec(p.trim()); const v = chemin(r, m[2]); o[m[1] || m[2].split(/->>|->/).pop()] = copie(v === undefined ? null : v); } return o; };
const rep = (c, s = 200) => new Response(c == null ? null : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, o = {}) => {
  const u = new URL(String(url)); const m = (o.method || 'GET').toUpperCase();
  if (u.hostname.endsWith('ebay.com')) {
    ebay.appels.push(m + ' ' + u.pathname);
    if (u.pathname === '/identity/v1/oauth2/token') return rep({ access_token: 'jeton-acces-de-banc', expires_in: 7200, token_type: 'User Access Token' });
    const c = /^\/sell\/fulfillment\/v1\/order\/([^/]+)$/.exec(u.pathname);
    if (c) {
      if (mode.ebayMuet) return rep({ errors: [{ errorId: 15000, message: 'Internal error' }] }, 500);
      const x = ebay.commandes[decodeURIComponent(c[1])];
      return x ? rep(x) : rep({ errors: [{ errorId: 32100, message: 'Invalid order ID' }] }, 404);
    }
    return rep({ errors: [{ message: 'non servi' }] }, 500);
  }
  if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
  if (u.pathname.startsWith('/rest/v1/rpc/')) return rep(null, 404);
  if (u.pathname !== '/rest/v1/app_data') return rep([], 200);
  const sp = u.searchParams;
  if (m === 'GET') return rep(filtrer(sp).map((r) => projette(r, sp.get('select'))));
  const cible = String(sp.get('id') || '') + String(o.body || '').slice(0, 300);
  if (mode.ecritureKo && /ebay_tokens_vendu_direct/.test(cible)) return rep({ message: 'refus' }, 503);
  if (mode.attenteKo && /ebay_direct/.test(String(sp.get('id') || '') + String(o.body || '').slice(0, 80)) && /"aRelire":\{\}/.test(String(o.body || ''))) { mode.attenteKo = false; return rep({ message: 'refus' }, 503); }
  if (m === 'PATCH') { const l = filtrer(sp); const c = JSON.parse(o.body); for (const r of l) r.data = c.data; return rep(l.map((r) => ({ id: r.id }))); }
  if (m === 'POST') {
    const rows = JSON.parse(o.body); const fusion = sp.get('on_conflict') === 'owner,id'; const ignore = /ignore-duplicates/.test(String((o.headers || {}).Prefer || ''));
    const out = [];
    for (const nv of rows) { const ex = ligne(nv.owner, nv.id); if (ex && !fusion) return rep({ message: 'duplicate' }, 409); if (ex && ignore) continue; if (ex) ex.data = nv.data; else lignes.push({ owner: nv.owner, id: nv.id, data: nv.data }); out.push({ id: nv.id }); }
    return /return=representation/.test(String((o.headers || {}).Prefer || '')) ? rep(out, 201) : rep(null, 201);
  }
  return rep(null, 405);
};
const fauxRes = () => { const r = { code: 0, corps: null, status(n) { r.code = n; return r; }, json(b) { r.corps = b; return r; }, setHeader() {}, end() { return r; } }; return r; };
const journal = () => { const d = (ligne(V1, 'push_journal') || {}).data; const l = d && (d.entrees || d.items || d.liste || d.notifs); return Array.isArray(l) ? l : []; };
const vd = () => ((ligne(V1, 'ebay_tokens_vendu_direct') || {}).data) || {};
const getOrders = () => ebay.appels.filter((a) => /\/sell\/fulfillment\/v1\/order\//.test(a));
const reinit = (o) => { lignes = copie(etatInitial(o)); mode = {}; ebay = { commandes: {}, appels: [] }; };

async function serveur() {
  const api = await import(pathToFileURL(path.join(RACINE, 'api/ebay.js')).href);
  const envoyer = async (corps, opt = {}) => {
    const ts = opt.ts || new Date().toISOString();
    const res = fauxRes();
    await api.default({ method: 'POST', query: { mode: 'direct' }, headers: { 'content-type': 'text/xml; charset=utf-8' }, body: enveloppe(corps, { ts, signature: opt.signature }) }, res);
    return res;
  };
  // S1, S2
  reinit(); ebay.commandes['12-34567-89012'] = commande('12-34567-89012');
  let r = await envoyer(vente());
  const m = (vd().masquer || []), rt = (vd().retirer || []);
  dit(r.code === 200 && r.corps && r.corps.ok === true, 'S1 vente signée, commande relue payée ⇒ 200', `${r.code} ${JSON.stringify(r.corps).slice(0, 200)}`);
  dit(getOrders().length === 1 && /12-34567-89012$/.test(getOrders()[0]), 'S1 la commande est RELUE chez eBay (getOrder, le n° de la notification), une fois', getOrders().join(','));
  dit(m.length === 1 && m[0].id === VA && m[0].uid === UID && m[0].num === '17' && m[0].o === '12-34567-89012', 'S1 l\'annonce Vinted du N°17 (et SON compte) est rangée à masquer', JSON.stringify(m));
  dit(rt.length === 1 && rt[0].site === 'leboncoin' && rt[0].id === LBC && rt[0].venduSur === 'eBay', 'S1 l\'annonce Leboncoin du N°17 est rangée à retirer', JSON.stringify(rt));
  dit(journal().length === 1, 'S1 « Vendu ! » sonne une fois', `n=${journal().length}`);
  dit(!m.some((x) => x.id === VB || x.id === VC), 'S2 la jumelle de MÊME titre sous un autre N° (et l\'annonce sans fiche) ne sont pas touchées', JSON.stringify(m.map((x) => x.id)));
  // S3
  let avant = empreinte(); const nAppels = ebay.appels.length;
  r = await envoyer(vente());
  dit(r.code === 200 && r.corps.doublon === true && empreinte() === avant && ebay.appels.length === nAppels, 'S3 rejouée ⇒ 200 doublon, aucun appel à eBay, base inchangée', `${r.code} ${JSON.stringify(r.corps)}`);
  r = await envoyer(vente({ evenement: 'AuctionCheckoutComplete' }));
  dit(r.code === 200 && r.corps.doublon === true && empreinte() === avant && journal().length === 1, 'S3 AuctionCheckoutComplete de la même commande ⇒ doublon, toujours une notification');
  // S4
  reinit(); ebay.commandes['12-34567-89012'] = commande('12-34567-89012'); avant = empreinte();
  r = await envoyer(vente(), { signature: sig(new Date().toISOString(), 'autre-cert') });
  dit(r.code === 412 && ebay.appels.length === 0 && empreinte() === avant, 'S4 signature fausse ⇒ 412, aucun appel à eBay, rien rangé', String(r.code));
  // S5
  reinit(); ebay.commandes['12-34567-89012'] = commande('12-34567-89012'); mode.ebayMuet = true;
  r = await envoyer(vente());
  const direct = ((ligne(V1, 'ebay_direct') || {}).data) || {};
  dit(r.code === 503 && !(vd().masquer || []).length && Object.keys(direct.aRelire || {}).length === 1 && journal().length === 1, 'S5 eBay muet à la relecture ⇒ 503, « à relire », rien retiré, « Vendu ! » sonné une fois', `${r.code} ${JSON.stringify(direct.aRelire || null)}`);
  mode = {};
  r = await envoyer(vente());
  const d2 = ((ligne(V1, 'ebay_direct') || {}).data) || {};
  dit(r.code === 200 && (vd().masquer || []).length === 1 && !Object.keys(d2.aRelire || {}).length && journal().length === 1, 'S5 rejouée ⇒ 200, rangée une fois, sortie de « à relire », aucune seconde notification', `${r.code} ${JSON.stringify(r.corps)}`);
  const ev = (d2.derniers || []).find((e) => e.sorte === 'vente');
  dit(!!(ev && ev.retrait && ev.retrait.masquer === 1 && ev.retrait.retirer === 1), 'S5 l\'événement dit ce qui est parti (1 Vinted, 1 Leboncoin)', JSON.stringify(ev && ev.retrait));
  r = await envoyer(vente());
  dit(r.code === 200 && r.corps.doublon === true && getOrders().length === 2, 'S5 une troisième fois ⇒ doublon, plus aucune relecture', `${getOrders().length}`);
  // S6
  for (const [nom, cmd] of [['annulée', commande('12-34567-89012', { annule: true })], ['remboursée', commande('12-34567-89012', { paiement: 'FULLY_REFUNDED' })], ['pas payée', commande('12-34567-89012', { paiement: 'PENDING' })], ['d\'une autre annonce', commande('12-34567-89012', { item: ITEM2, sku: 'VRM-18' })], ['introuvable', null]]) {
    reinit(); if (cmd) ebay.commandes['12-34567-89012'] = cmd;
    r = await envoyer(vente());
    dit(r.code === 200 && !(vd().masquer || []).length && !(vd().retirer || []).length, `S6 commande relue ${nom} ⇒ 200, RIEN retiré (le corps seul ne suffit pas)`, `${r.code} ${JSON.stringify(vd())}`);
  }
  // S7
  reinit(); ebay.commandes['12-34567-89012'] = commande('12-34567-89012'); mode.ecritureKo = true;
  r = await envoyer(vente());
  dit(r.code === 503, 'S7 écriture de la ligne ratée ⇒ 503 (eBay renvoie)', String(r.code));
  mode = {};
  r = await envoyer(vente()); await envoyer(vente({ evenement: 'AuctionCheckoutComplete' }));
  dit(r.code === 200 && (vd().masquer || []).length === 1 && (vd().retirer || []).length === 1, 'S7 rejouée ⇒ une seule entrée par annonce', JSON.stringify(vd()).slice(0, 200));
  // S9 le retrait rangé, mais la vente pas sortie de « à relire » (écriture ratée) ⇒ 503 ; rejouée ⇒ toujours UNE entrée.
  reinit(); ebay.commandes['12-34567-89012'] = commande('12-34567-89012'); mode.attenteKo = true;
  r = await envoyer(vente());
  const r9 = r.code;
  r = await envoyer(vente());
  dit(r9 === 503 && r.code === 200 && (vd().masquer || []).length === 1 && (vd().retirer || []).length === 1 && journal().length === 1, 'S9 retrait rangé mais « à relire » pas noté ⇒ 503, rejouée ⇒ toujours UNE entrée par annonce, une notification', `${r9} puis ${r.code} ${JSON.stringify(vd().masquer || [])}`);
  // S8
  reinit({ fiches: fiches({ [VC]: { numero: '17', title: 'Adidas Samba noir' } }) }); ebay.commandes['12-34567-89012'] = commande('12-34567-89012');
  r = await envoyer(vente());
  dit(r.code === 200 && !(vd().masquer || []).length && !(vd().retirer || []).length, 'S8 N°17 porté par deux fiches différentes (ambigu) ⇒ rien retiré', `${r.code} ${JSON.stringify(vd())}`);
}

// ── E. L'EXTENSION (vraie) ──────────────────────────────────────────────────
async function extension() {
  if (!fs.existsSync(BG)) { dit(false, 'E. background.js introuvable', BG); return; }
  const { faireFond } = require('./_fond-vm.cjs');
  const MOI = '0b0b0b0b-0000-4000-8000-00000000000a', UID2 = '222';
  const H = 3600000, J = 864e5;
  const SECU = { plateformes: { vinted: { repos: { actif: false } } } };
  const item = (id) => ({ id: Number(id), title: 'Nike Air Max 90', price: { amount: '90', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false });
  const monter = ({ main = {}, direct = null, connecte = UID } = {}) => {
    const st = { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.fr' }, vrmCloisonne: true };
    const l = {
      main: Object.assign({ vrm_securite_comptes: SECU }, main),
      [`harvest_${UID}_listings`]: { capturedAt: iso(Date.now() - 10 * 60000), payload: { items: [item(VA), item(VB)] } },
      [`harvest_${UID2}_wreq_api_v2_items_id_is_hidden`]: { uid: UID2, method: 'PUT', path: '/api/v2/items/10432215694/is_hidden', body: '{"is_hidden":true}', capturedAt: iso(Date.now() - 5 * J) },
    };
    if (direct) l.ebay_tokens_vendu_direct = direct;
    const caches = {};
    const vinted = (e) => {
      const h = /^\/api\/v2\/items\/(\d+)\/is_hidden$/.exec(e.chemin);
      if (h && e.methode === 'PUT') { let v = null; try { v = JSON.parse(e.corps).is_hidden; } catch (_) {} caches[h[1]] = v; return { status: 200, body: { item: { id: Number(h[1]), is_hidden: v } } }; }
      return { status: 404, body: {} };
    };
    const comptes = [{ vinted_user_id: UID, login: 'compte_un', domain: 'www.vinted.fr', access_token: 'j1' }, { vinted_user_id: UID2, login: 'compte_deux', domain: 'www.vinted.fr', access_token: 'j2' }];
    const f = faireFond({ src: BG, lignes: l, store: st, vinted, connecte, comptes });
    f.ctx.activeAccountId = async () => connecte;
    f.ctx.activeUidForDomain = async () => connecte;
    return Object.assign(f, { caches, lignes: l });
  };
  const masqueurs = (f) => f.j.vinted.filter((v) => /\/is_hidden$/.test(v.chemin) && v.methode === 'PUT');
  const tick = async (f) => (typeof f.ctx.masquerAilleursTick === 'function' ? f.ctx.masquerAilleursTick('banc') : { absent: true });
  const entree = (o = {}) => Object.assign({ id: VA, uid: UID, num: '17', site: 'eBay', o: '12-34567-89012', at: Date.now() - 60000 }, o);
  try {
    let f = monter({ direct: { v: 1, masquer: [entree()], retirer: [] } });
    let r = await tick(f);
    dit(masqueurs(f).length === 1 && masqueurs(f)[0].chemin === `/api/v2/items/${VA}/is_hidden` && f.caches[VA] === true, 'E1 liste de l\'app ABSENTE, la ligne du serveur porte l\'annonce ⇒ UN masquage, sur CE compte, par le chemin existant', JSON.stringify(r));
    dit(!f.j.vinted.some((v) => v.methode === 'DELETE'), 'E1 jamais une suppression');
    for (const [nom, o] of [['de plus de 48 h', { direct: { v: 1, masquer: [entree({ at: Date.now() - 49 * H })] } }], ['d\'un autre compte', { direct: { v: 1, masquer: [entree({ uid: UID2 })] } }], ['autre compte dans l\'onglet', { direct: { v: 1, masquer: [entree()] }, connecte: UID2 }], ['ligne vide', { direct: { v: 1, masquer: [] } }], ['pas de ligne', {}]]) {
      f = monter(o); await tick(f);
      dit(masqueurs(f).length === 0, `E2 entrée ${nom} ⇒ rien n'est masqué`);
    }
    const listeApp = { v: 1, at: Date.now() - 60000, complet: true, items: [] };
    f = monter({ main: { vinted_masquer_ailleurs: listeApp }, direct: { v: 1, masquer: [entree()] } });
    await tick(f);
    dit(masqueurs(f).length === 1 && f.caches[VA] === true, 'E3 liste de l\'app complète SANS la vente (pas encore relue) ⇒ masquée quand même');
    f = monter({ main: { vinted_masquer_ailleurs: listeApp, vinted_masquees_vrm: undefined }, direct: { v: 1, masquer: [entree()] } });
    f.lignes.vinted_masquees_vrm = { items: { [VA]: { uid: UID, etat: 'masquee', voulu: true, at: Date.now() - 60000 } } };
    f.lignes[`harvest_${UID}_listings`].payload.items[0].is_hidden = true;
    await tick(f);
    dit(masqueurs(f).length === 0, 'E3 masquée par VRM, liste de l\'app complète sans elle, entrée du serveur fraîche ⇒ JAMAIS démasquée');
  } catch (e) { dit(false, 'E. l\'extension a levé', String((e && e.stack) || e).slice(0, 300)); }
}

// ── M. LES MUTATIONS ────────────────────────────────────────────────────────
const MUTATIONS = [
  ['signature non exigée', "if (!v.ok) return rep(412", "if (false) return rep(412", 'api/_lib/ebay-temps-reel.js'],
  ['le corps cru sans relecture', "const p = commandeProuvee(c.data, { orderId, itemId });", "const p = { ok: true, lignes: [{ itemId: String(itemId), sku: 'VRM-17' }] };", 'api/_lib/ebay-vente-direct.js'],
  ['annulée prise pour vendue', "if (!KINDS_VENDUE.has(kind))", "if (false)", 'api/_lib/ebay-vente-direct.js'],
  ['rejouée ⇒ ajoutée deux fois', ".filter((e) => !deja.has(cle({ ...e, site: 'vinted' })));", ';', 'api/_lib/ebay-vente-direct.js'],
  ['relecture ratée acquittée', "if (!rv || rv.rejouer || rv.ok !== true) return rep(503", "if (!rv) return rep(503", 'api/_lib/ebay-temps-reel.js'],
  ['masquage par titre', "const n = numeroAnnonceEbay(a, mk, fiches, liensEbay);", "const n = numeroAnnonceEbay(a, mk, fiches, liensEbay); if (vinted) for (const [kk, vv] of vinted) if (kk !== cleNum(n)) for (const x of vv) if (x && x.titre && (vinted.get(cleNum(n)) || [])[0] && x.titre === (vinted.get(cleNum(n)) || [])[0].titre) masquer.push({ id: String(x.id), uid: String(x.uid), num: kk });", 'api/_lib/ebay-vente-direct.js'],
  ['l\'extension ignore la ligne du serveur', "const vd = await venduDirectLu();   // 5.587 : + les ventes eBay vues en secondes par le serveur\n  const liste = listeAvecDirect(m[MASQ_LISTE_CLE]", "const vd = null;\n  const liste = listeAvecDirect(m[MASQ_LISTE_CLE]", 'vinted-sync-extension/background.js'],
  ['l\'extension oublie les 48 h', "t - Number(e.at) < VD_GARDE_MS", "true", 'vinted-sync-extension/background.js'],
];
function mutations() {
  const src = path.join(__dirname, '..');
  for (const [nom, de, vers, fichier] of MUTATIONS) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-instant-'));
    try {
      fs.cpSync(path.join(src, 'api'), path.join(dir, 'api'), { recursive: true });
      fs.symlinkSync(path.join(src, 'src'), path.join(dir, 'src'));
      fs.symlinkSync(fs.realpathSync(path.join(src, 'node_modules')), path.join(dir, 'node_modules'));
      fs.copyFileSync(path.join(src, 'package.json'), path.join(dir, 'package.json'));
      fs.mkdirSync(path.join(dir, 'vinted-sync-extension'));
      fs.copyFileSync(path.join(src, 'vinted-sync-extension', 'background.js'), path.join(dir, 'vinted-sync-extension', 'background.js'));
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

serveur().then(extension).then(() => { if (!SANS_MUTATION) mutations(); }).catch((e) => dit(false, 'l\'audit a levé', String((e && e.stack) || e).slice(0, 400))).finally(() => {
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
});
