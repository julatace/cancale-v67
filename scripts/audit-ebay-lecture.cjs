// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : eBAY SANS ALLER SUR eBAY — LECTURE COMPLÈTE (30 nov., lot `ebay-complet-lecture`)
//         node scripts/audit-ebay-lecture.cjs                 (contrôles + mutations)
//         node scripts/audit-ebay-lecture.cjs --sans-mutations
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « je sais même pas si j'ai fait des ventes ou quoi sur eBay. Je veux également mes messages, je veux
// mes notifications, mes favoris ». Tout est INVENTÉ ici (commandes, messages, offres, retours, réponses d'eBay) ;
// aucun réseau. Les VRAIS modules sont exécutés (§4.10) : api/_lib/ebay-relecture.js contre un faux eBay et la
// fausse base PostgREST (_faux-inbound.cjs), api/_lib/ebay-veille.js, src/ebay/santeConnexion.js.
//   A. LA CAUSE : eBay rend les commandes de la plus ANCIENNE à la plus récente (doc getOrders) ; 260 commandes en
//      90 jours ⇒ la vente du jour DOIT être lue (avant : la page 0 de 50 seulement ⇒ jamais lue)
//   B. l'état de la connexion rangé à chaque lecture (refus d'eBay, 403, succès), jamais pour une base en panne
//   C. UNE carte : « Reconnecter » / « Réessayer » / rien (src/ebay/santeConnexion.js)
//   D. la veille : une notification par message, offre, retour NOUVEAU — une fois ; l'historique ne sonne jamais
//   E. la veille câblée : mémo pas écrit ⇒ rien ne part ; jamais le pseudo d'un acheteur ; jeton refusé ⇒ rien lu
//   F. les vendeurs visités (lignes de jeton seulement) ; G. les favoris eBay (WatchList) ; H. le câblage
// Mutations (copie de l'arbre, l'audit relancé DEPUIS elle, doit être ROUGE) :
//   page0      : retour à la page 0 de 50 (le code d'avant)
//   connexion  : l'état de la connexion n'est plus rangé
//   historique : la 1re lecture d'un compte fait sonner tout l'historique
//   carte      : un refus d'eBay ne montre plus la carte
//   memo       : la notification part même si le mémo n'est pas écrit
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — exécuté', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ').slice(0, 300)); } };
const imp = (rel) => import('file://' + path.join(RACINE, rel));
const H = 3600000, J = 86400000;
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// Une commande eBay à la forme de la documentation (Fulfillment getOrders).
const commande = (i, t) => ({ orderId: `12-${String(10000 + i)}-00000`, creationDate: new Date(t).toISOString(), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED',
  cancelStatus: { cancelState: 'NONE_REQUESTED' }, paymentSummary: { totalDueSeller: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' },
  lineItems: [{ lineItemId: 'L' + i, title: 'Nike Air Max 1 bleu 44', sku: 'VRM-' + i, legacyItemId: String(1100 + i), quantity: 1 }] });

// ── A. LA CAUSE : TOUTES LES PAGES, LA VENTE DU JOUR LUE ─────────────────────
async function sectionAB() {
  const { fauxInbound, A } = require(path.join(__dirname, '_faux-inbound.cjs'));
  const F = fauxInbound(RACINE); F.vider();
  process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert';
  const maintenant = Date.now();
  // 260 commandes en 90 jours, la plus ANCIENNE d'abord (« oldest to newest », doc getOrders) ; la dernière : ce matin.
  const toutes = Array.from({ length: 260 }, (_, i) => commande(i + 1, maintenant - 89 * J + i * Math.floor(89 * J / 260)));
  const venteDuJour = toutes[toutes.length - 1].orderId;
  let mode = { commandes: 'ok', jeton: 'ok', page2: 'ok' }, appels = [];
  const fauxEbay = async (url, opts = {}) => {
    const u = String(url);
    if (u.includes('identity/v1/oauth2/token')) {
      if (mode.jeton === 'refuse') return new Response(JSON.stringify({ error: 'invalid_grant', error_description: 'the provided authorization refresh token is invalid' }), { status: 400 });
      return new Response(JSON.stringify({ access_token: 'AT-' + Date.now(), expires_in: 7200 }), { status: 200 });
    }
    if (/api\.ebay\.com\/sell\/fulfillment\/v1\/order\?/.test(u)) {
      appels.push(u);
      if (mode.commandes === '403') return new Response(JSON.stringify({ errors: [{ errorId: 1100, message: 'Access denied' }] }), { status: 403 });
      const q = new URL(u).searchParams; const lim = Math.min(Number(q.get('limit') || 50), 200), off = Number(q.get('offset') || 0);
      if (off > 0 && mode.page2 === 'panne') return new Response('{}', { status: 500 });
      const page = toutes.slice(off, off + lim);
      const next = off + lim < toutes.length ? `https://api.ebay.com/sell/fulfillment/v1/order?limit=${lim}&offset=${off + lim}` : undefined;
      return new Response(JSON.stringify({ href: u, limit: lim, offset: off, total: toutes.length, orders: page, ...(next ? { next } : {}) }), { status: 200 });
    }
    if (/shipping_fulfillment/.test(u)) return new Response(JSON.stringify({ fulfillments: [] }), { status: 200 });
    return F.fauxFetch(url, opts);
  };
  global.fetch = fauxEbay;
  const rl = await imp('api/_lib/ebay-relecture.js');
  global.fetch = fauxEbay;
  const r1 = await rl.relireCommandesCompte({ owner: A, compte: { suffixe: '' }, token: 'AT' });
  const ligne = F.base.get(`${A}|ebay_orders`);
  const ids = new Set(((ligne && ligne.orders) || []).map((o) => o.orderId));
  dit(r1.ok === true && ids.has(venteDuJour), 'A1 260 commandes en 90 jours, la plus ancienne d\'abord : la VENTE DU JOUR est lue et rangée', JSON.stringify({ ok: r1.ok, lues: ids.size, appels: appels.length }));
  dit(ids.size === 260 && ligne && ligne.complet === true, 'A2 toutes les commandes de la fenêtre sont rangées, la lecture se dit complète', JSON.stringify({ n: ids.size, complet: ligne && ligne.complet, total: ligne && ligne.total }));
  dit(appels.length > 0 && appels.every((u) => /limit=200/.test(u)), 'A3 200 par page (le maximum documenté) : 2 appels au lieu de 6', appels.length + ' appel(s)');
  // Une page suivante en panne : la 1re page reste rangée, la lecture se dit PARTIELLE (« au moins »), rien d'effacé.
  F.vider(); appels = []; mode.page2 = 'panne';
  const r2 = await rl.relireCommandesCompte({ owner: A, compte: { suffixe: '' }, token: 'AT' });
  const l2 = F.base.get(`${A}|ebay_orders`);
  dit(r2.ok === true && l2 && l2.orders.length === 200 && l2.complet !== true, 'A4 page suivante en panne : la page lue est rangée, la lecture est dite PARTIELLE', JSON.stringify({ n: l2 && l2.orders.length, complet: l2 && l2.complet }));
  mode.page2 = 'ok';

  // ── B. L'ÉTAT DE LA CONNEXION ──
  F.vider(); F.base.set(`${A}|ebay_tokens`, { refresh_token: 'RT-1', saved_at: Date.now() - 30 * J, refresh_expires_days: 547 });
  mode.jeton = 'refuse';
  const r3 = await rl.relireCommandesCompte({ owner: A, compte: { suffixe: '' } });
  const c3 = F.base.get(`${A}|ebay_connexion`);
  dit(!r3.ok && r3.reason === 'reconnecter' && c3 && c3.raison === 'reconnecter' && c3.echecs === 1 && !F.base.get(`${A}|ebay_orders`), 'B1 eBay refuse la connexion (invalid_grant) : l\'état « reconnecter » est RANGÉ, aucune commande effacée', JSON.stringify(c3));
  dit(c3 && !JSON.stringify(c3).includes('RT-1'), 'B2 l\'état rangé ne porte jamais le jeton');
  mode.jeton = 'ok';
  const r4 = await rl.relireCommandesCompte({ owner: A, compte: { suffixe: '' } });
  const c4 = F.base.get(`${A}|ebay_connexion`);
  dit(r4.ok && c4 && c4.raison === null && c4.echecs === 0 && Number(c4.okA) > 0, 'B3 la lecture suivante réussit : l\'état redevient bon (raison effacée, date de lecture posée)', JSON.stringify(c4));
  mode.commandes = '403';
  const r5 = await rl.relireCommandesCompte({ owner: A, compte: { suffixe: '' } });
  const c5 = F.base.get(`${A}|ebay_connexion`);
  dit(!r5.ok && c5 && c5.raison === 'refuse-ebay' && c5.statut === 403 && c5.okA === c4.okA, 'B4 403 sur les commandes : « refuse-ebay », la date de la dernière lecture RÉUSSIE est gardée', JSON.stringify(c5));
  mode.commandes = 'ok';
  F.base.delete(`${A}|ebay_tokens`); F.base.delete(`${A}|ebay_connexion`);
  const r6 = await rl.relireCommandesCompte({ owner: A, compte: { suffixe: '' } });
  dit(!r6.ok && r6.reason === 'not-connected' && !F.base.get(`${A}|ebay_connexion`), 'B5 aucun compte eBay relié : AUCUNE ligne d\'état créée (pas d\'eBay fantôme)', r6.reason);
  const e = rl.etatConnexionApres(null, { ok: false, reason: 'base' });
  dit(e === undefined && rl.etatConnexionApres(null, { ok: false, reason: 'store-unreachable' }) === undefined, 'B6 une base en panne n\'est pas une panne d\'eBay : rien n\'est rangé');
}

// ── C. LA CARTE ──────────────────────────────────────────────────────────────
async function sectionC() {
  const s = await imp('src/ebay/santeConnexion.js');
  const now = Date.now();
  const c = (lecture, o = {}) => ({ relie: true, pseudo: 'julien-shop', principal: true, lecture, ...o });
  const k1 = s.carteConnexionEbay([c({ okA: now - 2 * J, raison: 'reconnecter', echecs: 1, depuis: now - H })], now);
  dit(k1 && k1.cle === 'reconnecter' && k1.comptes[0].pseudo === 'julien-shop', 'C1 eBay refuse la connexion : la carte « Reconnecter » dès la 1re fois (c\'est définitif)', JSON.stringify(k1));
  const k2 = s.carteConnexionEbay([c({ okA: now - H, raison: 'refuse-ebay', echecs: 1 })], now);
  const k2b = s.carteConnexionEbay([c({ okA: now - H, raison: 'refuse-ebay', echecs: 2 })], now);
  dit(k2 === null && k2b && k2b.cle === 'reconnecter', 'C2 un 401/403 : une fois peut être un hoquet (rien), deux fois de suite ⇒ « Reconnecter »');
  const k3 = s.carteConnexionEbay([c({ okA: now - 30 * H, raison: 'ebay', echecs: 3 })], now);
  const k3b = s.carteConnexionEbay([c({ okA: now - 2 * H, raison: 'ebay', echecs: 5 })], now);
  dit(k3 && k3.cle === 'muet' && k3b === null, 'C3 eBay muet depuis plus de 24 h (3 essais) ⇒ « Réessayer » ; muet depuis 2 h ⇒ rien encore');
  dit(s.carteConnexionEbay([c({ okA: now - 5 * 60000, raison: null, echecs: 0 })], now) === null, 'C4 tout va bien : aucune carte');
  dit(s.carteConnexionEbay([c(undefined), c(null)], now) === null && s.carteConnexionEbay(null, now) === null, 'C5 « pas su » n\'est ni une alerte ni un feu vert : aucune carte');
  dit(s.carteConnexionEbay([c({ raison: 'reconnecter', echecs: 3 }, { relie: false })], now) === null, 'C6 un compte déconnecté (pas relié) ne fait pas la carte');
  const k7 = s.carteConnexionEbay([c({ okA: now - 30 * H, raison: 'ebay', echecs: 4 }, { pseudo: 'b' }), c({ raison: 'reconnecter', echecs: 1 }, { pseudo: 'a' })], now);
  dit(k7 && k7.cle === 'reconnecter' && k7.comptes.length === 1 && k7.comptes[0].pseudo === 'a', 'C7 deux soucis : « Reconnecter » passe avant « Réessayer », UNE carte');
  dit(s.etatLectureEbay({ raison: 'reconnecter', echecs: 1 }) === 'reconnecter', 'C8 la même règle sert au bouton « agir » (eBay refusé ⇒ connexion expirée)');
}

// ── D. LA VEILLE (pure) ──────────────────────────────────────────────────────
async function sectionD() {
  const v = await imp('api/_lib/ebay-veille.js');
  const now = Date.now();
  const msg = (id, o = {}) => ({ id, vivant: true, t: now - H, titre: 'Nike Air Max 1', extrait: 'Dispo en 44 ?', ...o });
  const lus1 = { messages: [msg('M1')], offres: [{ id: 'O1', vivant: true, t: now, titre: 'Jordan 1', eur: 90 }], retours: [{ id: '5000001', vivant: true, t: now - 2 * H, titre: 'Dunk Low' }] };
  const p1 = v.nouveautesEbay(null, lus1, now);
  dit(p1.aPousser.length === 0 && p1.silencieux === 3, 'D1 la 1re lecture d\'un compte range tout « vu » : l\'historique ne sonne JAMAIS', JSON.stringify({ n: p1.aPousser.length }));
  const lus2 = { messages: [msg('M1'), msg('M2'), msg('M3', { vivant: false }), msg('M4', { t: now - 5 * J })], offres: [{ id: 'O1', vivant: true, t: now }, { id: 'O2', vivant: true, t: now, titre: 'Jordan 4', eur: 120 }], retours: [{ id: '5000001', vivant: true, t: now - 2 * H }, { id: '5000002', vivant: true, t: now - H, titre: 'Dunk Low' }] };
  const p2 = v.nouveautesEbay(p1.memoApres, lus2, now);
  const ids2 = p2.aPousser.map((x) => x.sorte[0] + ':' + x.id).sort();
  dit(JSON.stringify(ids2) === JSON.stringify(['m:M2', 'o:O2', 'r:5000002']), 'D2 2e lecture : le NOUVEAU message, la NOUVELLE offre, le NOUVEAU retour sonnent — pas ceux déjà vus, pas le répondu, pas le vieux', JSON.stringify(ids2));
  const p3 = v.nouveautesEbay(p2.memoApres, lus2, now + 60000);
  dit(p3.aPousser.length === 0, 'D3 relu une heure plus tard : rien ne sonne deux fois');
  const p4 = v.nouveautesEbay(p2.memoApres, { messages: null, offres: null, retours: null }, now);
  dit(p4.aPousser.length === 0 && JSON.stringify(p4.memoApres.vus) === JSON.stringify(p2.memoApres.vus), 'D4 eBay muet (rien lu) : rien ne change, rien ne sonne');
  const beaucoup = { messages: Array.from({ length: 20 }, (_, i) => msg('N' + i)), offres: [], retours: [] };
  const p5 = v.nouveautesEbay(p2.memoApres, beaucoup, now);
  dit(p5.aPousser.length === v.POUSSEES_MAX && Object.keys(p5.memoApres.vus).filter((k) => k.startsWith('m:N')).length === 20, `D5 au plus ${v.POUSSEES_MAX} notifications par passage ; le reste est rangé vu (il est dans l'app)`);
  const o = v.offresVeille([{ id: '1', status: 'Active', expiresAt: new Date(now - H).toISOString(), price: '80', currency: 'EUR' }, { id: '2', status: 'Active', expiresAt: new Date(now + H).toISOString(), price: '80', currency: 'GBP' }], now);
  dit(o[0].vivant === false && o[1].vivant === true && o[1].eur === null, 'D6 une offre expirée ne sonne pas ; une offre en GBP ne dit pas d\'euros (jamais convertie)');
}

// ── E. LA VEILLE CÂBLÉE ──────────────────────────────────────────────────────
const XML_MSG = (id, statut, date) => `<?xml version="1.0"?><GetMemberMessagesResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><MemberMessage><MemberMessageExchange><Item><ItemID>1101</ItemID><Title>Nike Air Max 1 bleu 44</Title></Item><Question><MessageID>${id}</MessageID><SenderID>acheteur_secret_77</SenderID><Subject>Question</Subject><Body>Elle taille grand ?</Body><MessageType>AskSellerQuestion</MessageType></Question><MessageStatus>${statut}</MessageStatus><CreationDate>${date}</CreationDate></MemberMessageExchange></MemberMessage><PaginationResult><TotalNumberOfPages>1</TotalNumberOfPages></PaginationResult></GetMemberMessagesResponse>`;
const XML_OFFRES = (id, exp) => `<?xml version="1.0"?><GetBestOffersResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemBestOffersArray><ItemBestOffers><Item><ItemID>1102</ItemID><Title>Jordan 1 Mid 42</Title></Item><BestOffers><BestOffer><BestOfferID>${id}</BestOfferID><Price currencyID="EUR">95.00</Price><Status>Pending</Status><ExpirationTime>${exp}</ExpirationTime><Quantity>1</Quantity><Buyer><UserID>acheteur_secret_77</UserID></Buyer></BestOffer></BestOffers></ItemBestOffers></ItemBestOffersArray></GetBestOffersResponse>`;
async function sectionE() {
  const v = await imp('api/_lib/ebay-veille.js');
  const now = Date.now();
  const base = new Map(); let memoKo = false, cmdRaison = null, appelsTrading = 0;
  const etat = { msg: 'M1', offre: 'B1', retour: '5000001', annulations: [] };
  const ANN = (cancelId, legacyOrderId, plus = {}) => ({ cancelId, legacyOrderId, buyerLoginName: 'acheteur_secret_77', requestorType: 'BUYER', cancelState: 'CANCEL_REQUESTED', cancelStatus: 'CANCEL_REQUESTED', cancelRequestDate: { value: new Date(now - H).toISOString() }, ...plus });
  const deps = (pousses) => ({
    accessToken: async () => ({ ok: true, token: 'AT' }),
    relireCommandes: async () => (cmdRaison ? { ok: false, reason: cmdRaison } : { ok: true }),
    lireDonnee: async (id) => (base.has(id) ? base.get(id) : null),
    modifierDonnee: async (id, o, fn) => { if (memoKo) { fn(base.has(id) ? base.get(id) : null); return false; } const nv = fn(base.has(id) ? base.get(id) : null); if (nv !== undefined) base.set(id, nv); return true; },
    storeData: async (id, d) => { base.set(id, d); return true; },
    pousser: async (p) => { pousses.push(p); },
    tradingCall: async (t, appel) => { appelsTrading++; return { ok: true, xml: appel === 'GetMemberMessages' ? XML_MSG(etat.msg, 'Unanswered', new Date(now - H).toISOString()) : XML_OFFRES(etat.offre, new Date(now + 40 * H).toISOString()) }; },
    fetcher: async (u) => /\/cancellation\/search\?/.test(String(u)) ? new Response(JSON.stringify({ cancellations: etat.annulations, paginationOutput: { totalEntries: etat.annulations.length } }), { status: 200 }) : new Response(JSON.stringify({ members: [{ returnId: etat.retour, orderId: '12-10001-00000', buyerLoginName: 'acheteur_secret_77', state: 'RETURN_REQUESTED', creationInfo: { creationDate: { value: new Date(now - H).toISOString() }, item: { itemId: '1103', itemTitle: 'Dunk Low 43' }, reason: 'NO_LONGER_NEED_ITEM' }, sellerResponseDue: { respondByDate: { value: new Date(now + 3 * J).toISOString() } } }] }), { status: 200 }),
    maintenant: () => now,
  });
  const pousses = [];
  const veille = v.creerVeilleEbay(deps(pousses));
  const compte = { suffixe: '', pseudo: 'julien-shop' };
  const b1 = await veille.passerCompte({ owner: 'o', compte });
  dit(b1.commandes && pousses.length === 0 && base.get('ebay_messages') && base.get('ebay_messages').nonLus === 1, 'E1 1re veille : rien ne sonne, le résumé « sans réponse » de Ma journée est rangé', JSON.stringify(b1));
  etat.msg = 'M2'; etat.offre = 'B2'; etat.retour = '5000002';
  const b2 = await veille.passerCompte({ owner: 'o', compte });
  const sortes = pousses.map((p) => p.cat).sort().join(',');
  dit(b2.poussees === 3 && sortes === 'message,offre,vente', 'E2 2e veille : un message, une offre, un retour NOUVEAUX ⇒ trois notifications (Messages, Offres, Ventes)', sortes);
  dit(!JSON.stringify(pousses).includes('acheteur_secret_77'), 'E3 jamais le pseudo d\'un acheteur dans une notification');
  const o = pousses.find((p) => p.cat === 'offre'), m = pousses.find((p) => p.cat === 'message'), r = pousses.find((p) => p.cat === 'vente');
  dit(o && /section=offres/.test(o.url) && /site=ebay/.test(o.url) && m && /tab=messages/.test(m.url) && /site=ebay/.test(m.url) && r && /section=agent/.test(r.url), 'E4 chaque notification ouvre SON écran eBay (Offres, Messages · eBay, À traiter)', [o && o.url, m && m.url, r && r.url].join(' '));
  const n0 = pousses.length;
  await veille.passerCompte({ owner: 'o', compte });
  dit(pousses.length === n0, 'E5 la veille suivante ne refait sonner AUCUNE des trois (une fois)');
  // (1er janv. 2027, v24) L'ANNULATION demandée par l'acheteur : « ne poste pas », une fois ; jamais celle du vendeur, ni une
  // déjà close, ni celle que « eBay en direct » a déjà dite (par la commande ou par le n° de la demande).
  await base.set('ebay_veille', { ...base.get('ebay_veille'), vus: { ...base.get('ebay_veille').vus, 'c:12-90003-00000': now, 'c:5400000004': now } });
  etat.annulations = [ANN('5400000001', '12-90001-00000'), ANN('5400000002', '12-90002-00000', { requestorType: 'SELLER' }), ANN('5400000003', '12-90003-00000'), ANN('5400000004', '12-90004-00000'), ANN('5400000005', '12-90005-00000', { cancelState: 'CLOSED' })];
  await veille.passerCompte({ owner: 'o', compte });
  await veille.passerCompte({ owner: 'o', compte });
  const an = pousses.slice(n0);
  dit(an.length === 1 && /Annulation demandée/.test(an[0].title) && /12-90001-00000/.test(an[0].body) && /Ne poste pas/.test(an[0].body) && !JSON.stringify(an).includes('acheteur_secret_77'), 'E5b une annulation demandée par l\'acheteur ⇒ UNE notification « Ne poste pas » ; ni celle du vendeur, ni une close, ni une déjà dite en direct', JSON.stringify(an));
  etat.annulations = []; pousses.length = n0;
  etat.msg = 'M3'; memoKo = true;
  await veille.passerCompte({ owner: 'o', compte });
  dit(pousses.length === n0, 'E6 mémo pas écrit (base en panne) ⇒ RIEN ne part (sinon il sonnerait à chaque heure)');
  memoKo = false; cmdRaison = 'reconnecter'; appelsTrading = 0;
  const b7 = await veille.passerCompte({ owner: 'o', compte });
  const rec = pousses.slice(n0);
  dit(appelsTrading === 0 && b7.raison === 'reconnecter' && rec.length === 1 && rec[0].cat === 'capture' && /Reconnecte eBay/.test(rec[0].title) && /site=ebay/.test(rec[0].url), 'E7 eBay refuse la connexion : rien d\'autre n\'est tenté ; UNE notification « Reconnecte eBay » avec le geste (22 déc.)', JSON.stringify([b7, rec]));
  await veille.passerCompte({ owner: 'o', compte });
  dit(pousses.length === n0 + 1, 'E7b toujours refusé à la veille suivante : rien n\'est redit (une notification par panne)');
  cmdRaison = null; etat.msg = 'M4';
  await veille.passerCompte({ owner: 'o', compte });
  const n7 = pousses.length; cmdRaison = 'refresh-failed';
  await veille.passerCompte({ owner: 'o', compte });
  dit(pousses.length === n7, 'E7d renouvellement raté (eBay ou réseau en panne) : AUCUNE carte « Reconnecte eBay » (rien à faire pour le vendeur, la veille d\'après réessaie)', String(pousses.length - n7));
  cmdRaison = 'reconnecter';
  await veille.passerCompte({ owner: 'o', compte });
  dit(pousses.length === n7 + 1, 'E7c eBay a répondu entre-temps : la panne suivante est redite une fois', String(pousses.length - n7));
  cmdRaison = null;
  // Aucun geste chez eBay : la veille ne fait que lire.
  const src = sansCommentaires(fs.readFileSync(path.join(RACINE, 'api/_lib/ebay-veille.js'), 'utf8'));
  dit(!/RespondToBestOffer|AddMemberMessage|issue_refund|create_from_shipping_quote|EndItem|ReviseItem|method:\s*'POST'/.test(src), 'E8 la veille ne fait que LIRE : aucune réponse, aucune acceptation (§3), aucune étiquette (§2.8)');
}

// ── F, G, H ──────────────────────────────────────────────────────────────────
async function sectionFGH() {
  const v = await imp('api/_lib/ebay-veille.js');
  const l = v.vendeursAvecEbay([{ owner: 'a', id: 'ebay_tokens' }, { owner: 'b', id: 'ebay_tokens_acces' }, { owner: 'c', id: 'ebay_tokens_recherches_jour' }, { owner: 'd', id: 'ebay_comptes' }, { owner: 'z', id: 'ebay_tokens' }], ['z']);
  dit(JSON.stringify(l) === JSON.stringify(['a', 'd']) && v.vendeursAvecEbay(null) === null, 'F1 la veille visite les vendeurs qui ont un jeton principal ou un registre eBay (pas le compteur, pas le neutre) ; liste pas lue ⇒ « pas su »', JSON.stringify(l));
  const srF = sansCommentaires(fs.readFileSync(path.join(RACINE, 'api/ship-reminders.js'), 'utf8'));
  dit(!/like\.ebay_tokens/.test(srF) && /id\.eq\.ebay_tokens,id\.eq\.ebay_comptes/.test(srF), 'F2 la veille lit deux ids EXACTS, jamais un balayage `ebay_tokens*` (le compteur des recherches y vit)');
  const av = await imp('api/_lib/ebay-apres-vente.js');
  const g = await imp('api/_lib/ebay-gestion.js');
  const xml = '<?xml version="1.0"?><GetMyeBayBuyingResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><WatchList><ItemArray><Item><ItemID>2200</ItemID><Title>New Balance 550 blanc 43</Title><ListingType>FixedPriceItem</ListingType><SellingStatus><CurrentPrice currencyID="EUR">89.90</CurrentPrice></SellingStatus><ListingDetails><EndTime>2026-12-10T10:00:00.000Z</EndTime></ListingDetails><Seller><UserID>vendeur_x</UserID></Seller><PictureDetails><GalleryURL>https://i.ebayimg.com/images/g/x/s-l140.jpg</GalleryURL></PictureDetails></Item><Item><ItemID>2201</ItemID><Title>Jordan 1</Title><ListingType>Chinese</ListingType><SellingStatus><CurrentPrice currencyID="GBP">40.00</CurrentPrice><BidCount>3</BidCount></SellingStatus></Item></ItemArray><PaginationResult><TotalNumberOfEntries>2</TotalNumberOfEntries></PaginationResult></WatchList></GetMyeBayBuyingResponse>';
  const f = av.favorisEbay(g.lireXmlEbay(xml, 'GetMyeBayBuying'));
  dit(Array.isArray(f) && f.length === 2 && f[0].prix === 89.9 && f[0].devise === 'EUR' && f[0].photo && f[1].enchere === true && f[1].devise === 'GBP', 'G1 ses favoris eBay (WatchList) lus : titre, prix et devise tels quels (jamais convertis), enchère dite', JSON.stringify(f && f.map((x) => [x.itemId, x.prix, x.devise, x.enchere])));
  dit(av.favorisEbay(null) === null, 'G2 une réponse illisible ⇒ « pas su » (jamais « aucun favori »)');
  const route = sansCommentaires(fs.readFileSync(path.join(RACINE, 'api/ebay.js'), 'utf8'));
  const comm = (/const commerciales=new Set\(\[([^\]]*)\]/.exec(route) || [])[1] || '';
  dit(/favoris:\(ctx\)=>apresVenteEbay\.favoris/.test(route) && !/'favoris'/.test(comm), 'G3 la route `favoris` existe et ne fait que lire (hors des gestes qui engagent)');
  const sr = sansCommentaires(fs.readFileSync(path.join(RACINE, 'api/ship-reminders.js'), 'utf8'));
  // (24 déc.) le passage `ebayauto` a grandi (gestes notifiés, quota, Growth Check) : la veille reste DANS ce bloc, avant sa réponse.
  dit(/moment === 'ebayauto'(?:(?!\n  if \(moment === )[\s\S]){0,6000}passageVeilleEbay\(\)/.test(sr) && /veilleEbayVendeur\(o,/.test(sr), 'H1 la veille tourne chaque heure, app fermée (le passage `ebayauto` du workflow GitHub)');
  const app = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8'));
  // (9 déc., v4) le bloc d'Aujourd'hui s'écrit `{(tab==='journee'||(tab==='messages'&&…))&&…` (alertes en tête de Messages v4) : même bloc.
  const montees = ['journee', 'ventes', 'messages'].filter((t) => new RegExp(`tab==='${t}'(?:\\|\\|\\(tab==='[a-z_]+'[^)\\n]*\\)\\))?&&[^\\n]*<CarteConnexionEbay `).test(app));
  dit(montees.length === 3, 'H2 la carte de connexion eBay est montée dans Aujourd\'hui, Ventes et Messages', montees.join(','));
  const st = (/if \(action === 'status'\)[\s\S]{0,4000}?return;\n    \}/.exec(route) || [''])[0];
  dit(/LIGNE_CONNEXION/.test(st) && /lecture,/.test(st), 'H3 `status` rend, par compte, l\'état de la dernière lecture (relié ≠ lu)');
  const sync = (/async function handleSync[\s\S]*?\n\}/.exec(route) || [''])[0];
  dit(/relireCommandesCompte\(/.test(sync) && !/order\?limit=50/.test(sync), 'H4 la synchro complète lit les commandes par la MÊME lecture (toutes les pages)');
  // (29 déc., revue eBay) la liste complète de la synchro ne fait plus perdre le détail des annonces que les 20 GetItem n'ont pas relues.
  const syncCode = sync.replace(/\/\/.*$/gm, '');
  dit(/\? await modifierDonnee\(ligneDe\('ebay_listings', ctx\)[\s\S]{0,400}?a\.detail && !it\.detail \? \{ detail: a\.detail \}/.test(syncCode) && !/\? await storeData\(ligneDe\('ebay_listings'/.test(syncCode),
    'H5 synchro, liste complète : le détail et la photo d’avant gardés par n° d’annonce (comparer-et-échanger, lecture ratée ⇒ rien écrit)');
}

// ── MUTATIONS ────────────────────────────────────────────────────────────────
function copieArbre() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ebay-lecture-'));
  for (const sous of ['api', 'src', 'scripts']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/node_modules|\/fx\/|\/captures\//.test(s) });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(d, 'package.json'));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
function muter(d, fichier, avant, apres) {
  const f = path.join(d, fichier); const s = fs.readFileSync(f, 'utf8');
  if (!s.includes(avant)) throw new Error('mutation introuvable : ' + fichier + ' :: ' + avant.slice(0, 60));
  fs.writeFileSync(f, s.split(avant).join(apres));
}
function mutations() {
  const M = [
    ['page0', [['api/_lib/ebay-relecture.js', 'order?limit=200`', 'order?limit=50`'], ['api/_lib/ebay-relecture.js', 'export const PAGES_MAX = 5;', 'export const PAGES_MAX = 1;']]],
    ['connexion', [['api/_lib/ebay-relecture.js', '  await rangerEtatConnexion(owner, suffixe, r);\n', '']]],
    ['historique', [['api/_lib/ebay-veille.js', 'if (premiere) { silencieux++; continue; }', 'if (false) { silencieux++; continue; }']]],
    ['carte', [['src/ebay/santeConnexion.js', "if (raison === RAISON_DEFINITIVE && echecs >= 1) return 'reconnecter';", '']]],
    ['annulations', [['api/_lib/ebay-veille.js', '        lireAnnulations(at.token),\n', '']]],
    ['memo', [['api/_lib/ebay-veille.js', "if (w !== true || !choix) { bilan.raison = 'memo'; return bilan; }", "if (!choix) { bilan.raison = 'memo'; return bilan; }"]]],
  ];
  for (const [nom, edits] of M) {
    const d = copieArbre();
    try {
      for (const [f, a, b] of edits) muter(d, f, a, b);
      let rouge = false;
      try { execFileSync(process.execPath, [path.join(d, 'scripts', 'audit-ebay-lecture.cjs'), '--sans-mutations'], { env: { ...process.env, RACINE: d }, stdio: 'pipe', timeout: 120000 }); } catch (_) { rouge = true; }
      dit(rouge, `MUT ${nom} : l'audit devient ROUGE`);
    } catch (e) { dit(false, `MUT ${nom} : appliquée`, String(e.message || e).slice(0, 200)); }
    finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
}

(async () => {
  await essaie('A/B', sectionAB);
  await essaie('C', sectionC);
  await essaie('D', sectionD);
  await essaie('E', sectionE);
  await essaie('F/G/H', sectionFGH);
  if (!process.argv.includes('--sans-mutations')) mutations();
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-lecture : ${n - ko}/${n} — ventes eBay lues en entier, connexion dite en une carte, messages / offres / retours notifiés une fois`);
  process.exit(ko ? 1 : 0);
})();
