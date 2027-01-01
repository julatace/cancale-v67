#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LOT « SERVEUR » DU 7 DÉC. 2026 (docs/passation/2026-12-07-serveur.md)
// ════════════════════════════════════════════════════════════════════════════
// §4.10 : chaque route est EXÉCUTÉE (vrai code de api/) contre une fausse base et
// un faux Stripe / eBay, sur des données INVENTÉES. Une section par bug :
//   S1  Résilier depuis VRM : le webhook du même geste n'est plus « plus-ancien »
//       (l'e-mail de confirmation de résiliation repart) ;
//   S2  1er `invoice.paid` arrivé avant la ligne `abonnements` : rangé chez le
//       vendeur posé par VRM dans la métadonnée de l'abonnement (jamais « sans propriétaire ») ;
//   …   (les sections suivantes s'ajoutent bug par bug).
// Preuve d'échec : `AUDIT_RACINE=<arbre de origin/main>` doit rendre rouge.
//   node scripts/audit-serveur-7dec.cjs            (ou `--seul S1,S2`)
'use strict';
const path = require('path'), crypto = require('crypto');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const SEUL = (() => { const i = process.argv.indexOf('--seul'); return i > 0 ? new Set(String(process.argv[i + 1] || '').split(',')) : null; })();
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + String(d).slice(0, 500) : '')); } };
const essaie = async (nom, f) => { if (SEUL && !SEUL.has(nom.split(' ')[0])) return; console.log('— ' + nom); try { await f(); } catch (e) { dit(false, nom + ' — le contrôle s’exécute', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const importer = (rel) => import('file://' + path.join(R, ...rel.split('/')));
const rep = (corps, status = 200) => new Response(corps == null ? null : (typeof corps === 'string' ? corps : JSON.stringify(corps)), { status, headers: { 'content-type': 'application/json' } });
const faireRes = () => { const r = { code: null, corps: null, entetes: {} }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = (k, v) => { r.entetes[k] = v; }; r.end = () => r; r.send = (o) => { r.corps = o; return r; }; return r; };

// ── Stripe / abonnements (api/compte.js) ────────────────────────────────────
const A = '11111111-1111-4111-8111-111111111111';
const SECRET = 'whsec_banc_serveur';
const JWT_A = 'aa.bb.A';
const reqCompte = ({ method = 'GET', mode, headers = {}, corps = null }) => {
  const buf = corps == null ? null : Buffer.from(corps, 'utf8');
  return { method, query: mode ? { mode } : {}, headers, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
};
const signer = (corps, t = Math.floor(Date.now() / 1000)) => `t=${t},v1=${crypto.createHmac('sha256', SECRET).update(`${t}.${corps}`).digest('hex')}`;
function fauxStripeBase() {
  const S = { abos: {}, appels: [], subs: {} };
  const cond = (u, l) => [...u.matchAll(/[?&](evenement_ts|maj)=(eq\.[^&]*|is\.null)/g)].every(([, k, c]) => (c === 'is.null' ? l[k] == null : String(l[k]) === decodeURIComponent(c.slice(3))));
  S.fetch = async (url, opts = {}) => {
    const u = String(url), m = opts.method || 'GET', h = opts.headers || {};
    const jwt = String(h.Authorization || '').replace('Bearer ', '');
    S.appels.push({ u, m, corps: opts.body || '' });
    if (u.includes('/auth/v1/user')) return jwt === JWT_A ? rep({ id: A, email: 'a@exemple.test' }) : rep({ msg: 'invalid' }, 401);
    if (u.includes('/rest/v1/abonnements')) {
      const service = jwt !== JWT_A;
      if (!service) return rep(S.abos[A] ? [S.abos[A]] : []);
      if (m === 'PATCH') {
        const o = decodeURIComponent((/owner=eq\.([^&]+)/.exec(u) || [])[1] || ''), l = S.abos[o];
        if (!l || !cond(u, l)) return rep([]);
        S.abos[o] = { ...l, ...JSON.parse(opts.body) }; return rep([{ owner: o }]);
      }
      if (m === 'POST') { for (const l of JSON.parse(opts.body)) S.abos[l.owner] = { ...(S.abos[l.owner] || {}), ...l }; return rep('', 201); }
      const own = /owner=eq\.([^&]+)/.exec(u), cli = /client_stripe=eq\.([^&]+)/.exec(u);
      if (own) { const l = S.abos[decodeURIComponent(own[1])]; return rep(l ? [l] : []); }
      if (cli) { const l = Object.values(S.abos).find((x) => x.client_stripe === decodeURIComponent(cli[1])); return rep(l ? [l] : []); }
      return rep([]);
    }
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
      if (chemin.startsWith('subscriptions/')) {
        const id = chemin.split('/')[1], sub = S.subs[id];
        if (!sub) return rep({ error: { message: 'inconnu' } }, 404);
        if (m === 'POST') { const p = new URLSearchParams(opts.body || ''); if (p.has('cancel_at_period_end')) sub.cancel_at_period_end = p.get('cancel_at_period_end') === 'true'; }
        return rep(sub);
      }
      return rep({ object: 'list', data: [] });
    }
    if (m !== 'GET') return rep('', 201);
    return rep([]);
  };
  return S;
}

(async () => {
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  process.env.STRIPE_SECRET_KEY = 'sk_test_banc';
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  process.env.VRM_OWNER_UID = '99999999-9999-4999-8999-999999999999';

  await essaie('S1 résilier depuis VRM puis le webhook du même geste', async () => {
    const S = fauxStripeBase(); global.fetch = S.fetch;
    const compte = (await importer('api/compte.js')).default;
    const T0 = Math.floor(Date.now() / 1000) - 86400;
    S.abos[A] = { owner: A, statut: 'active', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', evenement_ts: T0, maj: null, impaye_depuis: null, annule_fin_periode: false };
    S.subs.sub_A = { id: 'sub_A', object: 'subscription', status: 'active', customer: 'cus_A', cancel_at_period_end: false, livemode: false, metadata: { owner: A }, items: { data: [{ current_period_end: T0 + 40 * 86400 }] } };
    // Stripe crée l'événement AVANT de répondre à la route : S = une seconde avant l'heure de la route.
    const S_EV = Math.floor(Date.now() / 1000) - 1;
    const r = faireRes();
    await compte(reqCompte({ method: 'POST', mode: 'resilier', headers: { authorization: 'Bearer ' + JWT_A } }), r);
    dit(r.code === 200 && S.abos[A].annule_fin_periode === true, 'la route Résilier répond 200 et range tout de suite la résiliation', JSON.stringify({ c: r.code, l: S.abos[A] }));
    const ev = JSON.stringify({ id: 'evt_res', type: 'customer.subscription.updated', created: S_EV, livemode: false,
      data: { object: { ...S.subs.sub_A, cancel_at: T0 + 40 * 86400 }, previous_attributes: { cancel_at_period_end: false } } });
    const w = faireRes(); const avertis = []; const warn = console.warn; console.warn = (...a) => avertis.push(a.join(' '));
    try { await compte(reqCompte({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(ev) }, corps: ev }), w); } finally { console.warn = warn; }
    dit(w.code === 200 && Number(S.abos[A].evenement_ts) === S_EV && !avertis.some((x) => /plus-ancien/.test(x)),
      'le webhook de CE geste (créé avant la réponse) n’est pas écarté « plus-ancien » : il est appliqué (donc l’e-mail de résiliation part)', JSON.stringify({ c: w.code, ts: S.abos[A].evenement_ts, S_EV, avertis }));
    // Un vrai événement plus ancien que celui déjà rangé reste écarté (la garde n'est pas affaiblie).
    const vieux = JSON.stringify({ id: 'evt_vieux', type: 'customer.subscription.updated', created: T0 - 10, livemode: false, data: { object: { ...S.subs.sub_A, cancel_at_period_end: false } } });
    const avertis2 = []; console.warn = (...a) => avertis2.push(a.join(' '));
    try { await compte(reqCompte({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(vieux) }, corps: vieux }), faireRes()); } finally { console.warn = warn; }
    dit(S.abos[A].annule_fin_periode === true && avertis2.some((x) => /plus-ancien/.test(x)), 'un événement réellement plus ancien reste écarté (rien d’écrasé)', JSON.stringify({ l: S.abos[A], avertis2 }));
  });

  await essaie('S2 invoice.paid arrivé avant la ligne abonnements', async () => {
    const S = fauxStripeBase(); global.fetch = S.fetch;
    const compte = (await importer('api/compte.js')).default;
    const facture = (extra) => ({ id: 'in_banc1', object: 'invoice', customer: 'cus_NOUVEAU', billing_reason: 'subscription_create', amount_paid: 1699, currency: 'eur', status: 'paid', livemode: false, ...extra });
    const envoyer = async (obj) => { const c = JSON.stringify({ id: 'evt_inv', type: 'invoice.paid', created: Math.floor(Date.now() / 1000), livemode: false, data: { object: obj } }); const r = faireRes(); const warn = console.warn; console.warn = () => {}; try { await compte(reqCompte({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(c) }, corps: c }), r); } finally { console.warn = warn; } return r; };
    // Forme de l'API récente (`parent.subscription_details.metadata`).
    let r = await envoyer(facture({ parent: { type: 'subscription_details', subscription_details: { subscription: 'sub_N', metadata: { owner: A } } } }));
    const toucheA = S.appels.some((x) => x.u.includes(A) || String(x.corps).includes(A));
    dit(!(r.corps && r.corps.ignore === 'sans-proprietaire') && toucheA, 'sans ligne `abonnements` encore : le propriétaire posé par VRM sur l’abonnement (recopié sur la facture) est pris — jamais « sans propriétaire »', JSON.stringify({ c: r.code, corps: r.corps, toucheA }));
    // Forme de l'API plus ancienne (`subscription_details.metadata`).
    S.appels.length = 0;
    r = await envoyer(facture({ subscription_details: { metadata: { owner: A } } }));
    dit(!(r.corps && r.corps.ignore === 'sans-proprietaire'), 'forme ancienne de la facture (`subscription_details.metadata`) : même chose', JSON.stringify(r.corps));
    // Aucune métadonnée de VRM, aucune ligne : toujours « sans propriétaire » (rien deviné).
    r = await envoyer(facture({}));
    dit(r.code === 200 && r.corps && r.corps.ignore === 'sans-proprietaire', 'ni ligne ni métadonnée de VRM : « sans propriétaire » (rien deviné)', JSON.stringify(r.corps));
    // Une métadonnée qui n'est pas un identifiant de vendeur ne vaut rien.
    r = await envoyer(facture({ parent: { subscription_details: { metadata: { owner: 'pas-un-uuid' } } } }));
    dit(r.corps && r.corps.ignore === 'sans-proprietaire', 'une métadonnée `owner` qui n’est pas un identifiant de vendeur : ignorée', JSON.stringify(r.corps));
  });

  // ── E-mails entrants (api/email-inbound.js), fausse base de scripts/_faux-inbound.cjs ──
  const NEUTRE = '00000000-0000-0000-0000-000000000000', COLLECTIVE = 'vrm.vinted35@gmail.com';
  const APPLE = 'mx.google.com; dkim=pass header.i=@icloud.com header.s=1a1hai; spf=pass smtp.mailfrom=x@gmail.com; dmarc=pass (p=QUARANTINE) header.from=icloud.com';
  let F = null;
  const inbound = () => { if (!F) F = require(path.join(__dirname, '_faux-inbound.cjs')).fauxInbound(R); global.fetch = F.fauxFetch; return F; };
  const venteCollective = { from: 'Vinted <no-reply@vinted.fr>', deliveredTo: COLLECTIVE, headers: { 'delivered-to': COLLECTIVE }, source: 'gmail-shared',
    subject: "Ton article s'est vendu", text: 'acheteur_banc a acheté Paire de banc 45,00 €\nPrépare ton colis.' };

  await essaie('S3 boîte collective, adresse pas encore prouvée, expéditeur non signé', async () => {
    const F = inbound();
    const quar = () => [...F.base.keys()].filter((k) => k.startsWith(NEUTRE + '|email_quarantaine_') && !/_pj\d|_p\d/.test(k)).map((k) => F.base.get(k));
    F.vider();
    let r = await F.recoit({ ...venteCollective, to: 'Sophie <sophie.nouvelle@exemple.test>', messageId: '<s3a@banc>',
      authentification: 'mx.google.com; dkim=pass header.i=@evil.tld header.s=s1; dmarc=pass (p=NONE) header.from=evil.tld' });
    let q = quar();
    dit(r.code === 200 && q.length === 1 && q[0].nonAuthentifie === true && Array.isArray(q[0].adresses) && q[0].adresses.includes('sophie.nouvelle@exemple.test') && !q[0].adresses.some((x) => /vrm\.?vinted35/.test(x)),
      'faux expéditeur vers une adresse pas encore prouvée : mis de côté AVEC la marque « non authentifié » (sa réclamation demandera SA confirmation), jamais la boîte collective', JSON.stringify(q.map((x) => ({ n: x.nonAuthentifie, a: x.adresses, r: x.raison }))));
    dit(q.length === 1 && q[0].authentification && q[0].domaineExpediteur === 'vinted.fr', 'ce que Gmail a dit est gardé (domaines seuls)', JSON.stringify(q[0] && { a: q[0].authentification, d: q[0].domaineExpediteur }));
    F.vider();
    r = await F.recoit({ ...venteCollective, to: 'Sophie <sophie.nouvelle@exemple.test>', messageId: '<s3b@banc>',
      authentification: 'mx.google.com; dkim=pass header.i=@vinted.fr header.s=s1; dmarc=pass (p=REJECT) header.from=vinted.fr' });
    q = quar();
    dit(r.code === 200 && q.length === 1 && q[0].nonAuthentifie === undefined, 'vrai e-mail signé par Vinted vers la même adresse : mis de côté comme avant, SANS la marque', JSON.stringify(q.map((x) => ({ n: x.nonAuthentifie, a: x.adresses }))));
    F.vider();
    r = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', to: 'inconnue@exemple.test', deliveredTo: 'inconnue@exemple.test', subject: "Ton article s'est vendu", text: venteCollective.text, messageId: '<s3c@banc>' });
    q = quar();
    dit(r.code === 200 && q.length === 1 && q[0].nonAuthentifie === undefined, 'livré à une adresse personnelle inconnue (pas la boîte collective) : inchangé, sans la marque', JSON.stringify(q.map((x) => ({ n: x.nonAuthentifie }))));
  });

  await essaie('S4 relais iCloud sans nom affiché', async () => {
    const F = inbound();
    const ventes = () => F.ids(/^email_sale_/);
    for (const [nom, from] of [
      ['S4a sans nom affiché (forme réécrite « alias (vrai expéditeur) ») ⇒ rangé chez son vendeur', 'no-reply_at_vinted_fr_ab12cd34efghij_1abc2345@icloud.com'],
      ['S4b avec nom affiché ⇒ rangé (inchangé)', 'Vinted <no-reply_at_vinted_fr_ab12cd34efghij_1abc2345@icloud.com>'],
    ]) {
      F.vider();
      const r = await F.recoit({ ...venteCollective, to: 'boite@banc.test', from, messageId: '<' + nom.slice(0, 3) + '@banc>', authentification: APPLE });
      const q = [...F.base.keys()].filter((k) => k.startsWith(NEUTRE + '|email_quarantaine_'));
      dit(r.code === 200 && ventes().length === 1 && q.length === 0, nom, `code ${r.code} · ventes ${ventes().length} · quarantaines ${q.length}`);
    }
    F.vider();
    const r = await F.recoit({ ...venteCollective, to: 'boite@banc.test', from: 'no-reply_at_vinted_fr_io_a1b2c3d4e5f6g7_exem0001@icloud.com', messageId: '<s4c@banc>', authentification: APPLE });
    dit(r.code === 200 && ventes().length === 0, 'S4c domaine piégé (vinted.fr.io) sans nom affiché : toujours refusé', `ventes ${ventes().length}`);
  });

  // ── Rappels du matin / du soir, bilan du lundi (api/ship-reminders.js) ──
  await essaie('S5 vente postée par QR puis finalisée : plus « à envoyer » aux rappels', async () => {
    const SR = await importer('api/ship-reminders.js');
    const T = '9100000001', T2 = '9100000002', U = '7700001';
    const d = (preuves) => ({ commandes: { [U]: { txns: [T, T2], orders: [], cap: new Date().toISOString() } }, main: {}, comptes: [{ uid: U }], bords: [], departs: null, preuves });
    const sans = SR._banc.txsAExpedier(d({}));
    dit(sans && sans.vinted.has(T) && sans.vinted.has(T2), 'sans preuve : les deux ventes sont « à envoyer »', JSON.stringify(sans && [...sans.vinted]));
    const fin = SR._banc.txsAExpedier(d({ finalisees: [{ tx: T, at: new Date().toISOString() }] }));
    dit(fin && !fin.vinted.has(T) && fin.vinted.has(T2), 'la vente FINALISÉE (e-mail « commande finalisée », par SON n° de transaction, sans bordereau e-mail) sort du compte — comme au widget', JSON.stringify(fin && [...fin.vinted]));
    const ligne = { id: 'email_track_mondialrelay_X1', status: 'transit', receivedAt: new Date().toISOString(), transaction: T, suivi: '', carrier: 'mondialrelay', subject: 'Votre colis a été déposé' };
    const W = await importer('api/_lib/depart-vente.js');
    const viaWidget = W.ventesPartiesParPreuve({ txs: [T, T2], lignesEmail: [ligne] });
    const viaRappel = SR._banc.txsAExpedier(d({ lignesEmail: [ligne] }));
    dit(viaRappel && viaWidget.has(T) === !viaRappel.vinted.has(T), 'une preuve par n° de transaction (e-mail du transporteur) : le rappel dit la même chose que la règle du widget', JSON.stringify({ widget: viaWidget.has(T), rappel: viaRappel && [...viaRappel.vinted] }));
  });

  // ── eBay : le seuil natif (E7) d'une annonce en page 2 (api/_lib/ebay-automatismes.js) ──
  await essaie('S6 seuil eBay posé par VRM sur une annonce au-delà de la page 1', async () => {
    const mod = await importer('api/_lib/ebay-automatismes.js');
    const balise = (x, t) => (new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(x || '') || [])[1] || '';
    const debut = new Date(Date.now() - 20 * 864e5).toISOString();
    const ITEM = (id, a) => `<Item><ItemID>${id}</ItemID><Title>Paire inventée</Title><SKU>${a.sku}</SKU><Currency>EUR</Currency><StartPrice currencyID="EUR">${a.prix}</StartPrice><ListingType>FixedPriceItem</ListingType><Quantity>1</Quantity>`
      + `<SellingStatus><CurrentPrice currencyID="EUR">${a.prix}</CurrentPrice><QuantitySold>0</QuantitySold><ListingStatus>Active</ListingStatus></SellingStatus>`
      + `<ListingDetails><StartTime>${debut}</StartTime>${a.accepte ? `<BestOfferAutoAcceptPrice currencyID="EUR">${a.accepte}</BestOfferAutoAcceptPrice>` : ''}</ListingDetails><BestOfferDetails><BestOfferEnabled>true</BestOfferEnabled></BestOfferDetails></Item>`;
    const OK = (appel, inner) => `<?xml version="1.0" encoding="UTF-8"?><${appel}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>${inner}</${appel}Response>`;
    const ID1 = '120000000001', ID2 = '120000000777';
    const passer = async ({ page2Ko = false } = {}) => {
      const items = { [ID1]: { sku: 'VRM-42', prix: '90.00' }, [ID2]: { sku: 'VRM-41', prix: '150.00', accepte: '100.00' } };
      const journal = [];
      const client = { trading: async (appel, corps) => {
        journal.push({ appel, corps });
        if (appel === 'GetMyeBaySelling') {
          const p = Number(balise(corps, 'PageNumber') || 1);
          if (p === 2 && page2Ko) return { ok: false, err: 'panne' };
          const id = p === 1 ? ID1 : ID2;
          return { ok: true, xml: OK('GetMyeBaySelling', `<ActiveList><ItemArray>${ITEM(id, items[id])}</ItemArray><PaginationResult><TotalNumberOfPages>2</TotalNumberOfPages><TotalNumberOfEntries>201</TotalNumberOfEntries></PaginationResult></ActiveList>`) };
        }
        const id = balise(corps, 'ItemID');
        if (appel === 'GetItem') return { ok: true, xml: OK('GetItem', items[id] ? ITEM(id, items[id]) : '') };
        if (appel === 'ReviseFixedPriceItem') { if (/<DeletedField>Item\.ListingDetails\.BestOfferAutoAcceptPrice<\/DeletedField>/.test(corps) && items[id]) delete items[id].accepte; return { ok: true, xml: OK('ReviseFixedPriceItem', `<ItemID>${id}</ItemID>`) }; }
        return { ok: true, xml: OK(appel, '') };
      } };
      let data = { comptes: { principal: { reglages: {}, seuils: { [ID2]: { at: Date.now() - 864e5, etat: 'fait', c: 10000, quoi: 'poser' } } } } };
      const k = { client, marche: { devise: 'EUR' }, reglages: {}, planchers: null, maj: null, mk: null, reglesOffre: {}, journalOffres: null, exclus: [],
        etat: mod.etatNormal(data).comptes.principal, maintenant: Date.now(), horloge: () => Date.now(), finA: Date.now() + 60000,
        noterEtat: async (f) => { const x = mod.surCompte('principal', f)(data); if (x !== undefined) data = x; k.etat = mod.etatNormal(data).comptes.principal; return true; },
        noterOffreJournal: async () => true };
      const bilan = await mod.passageCompte(k);
      return { bilan, journal, items, seuils: mod.etatNormal(data).comptes.principal.seuils };
    };
    const r = await passer();
    const retire = r.journal.some((x) => x.appel === 'ReviseFixedPriceItem' && x.corps.includes(ID2) && /DeletedField/.test(x.corps));
    dit(retire && !r.items[ID2].accepte, 'moteur éteint : le seuil que VRM a posé sur l’annonce de la page 2 est RETIRÉ chez eBay (avant : oublié, eBay acceptait seul pour toujours)', JSON.stringify({ appels: r.journal.map((x) => x.appel), seuils: r.seuils, bilan: r.bilan }));
    const r2 = await passer({ page2Ko: true });
    dit(r2.seuils[ID2] && r2.seuils[ID2].c === 10000, 'page 2 illisible : la liste n’est pas complète, VRM n’oublie PAS le seuil qu’il a posé', JSON.stringify(r2.seuils));
  });

  // ── Le widget (api/widget.js), fausse base cloisonnée (forme de scripts/audit-retour-pas-a-retirer.cjs) ──
  let V = null;
  const chemin = (o, p) => p.reduce((x, k) => (x == null ? undefined : x[k]), o);
  const projette = (ligne, select) => {
    if (!select || select === '*') return ligne;
    const out = {};
    for (const item of select.split(',')) {
      const [alias, expr] = item.includes(':') ? item.split(/:(.+)/) : [item, item];
      const morceaux = expr.split(/->>?/); const b0 = morceaux.shift();
      let v = b0 === 'meta' ? (ligne.meta || ligne.data) : b0 === 'data' ? ligne.data : ligne[b0];
      if (morceaux.length) v = chemin(v, morceaux);
      if (/->>/.test(expr) && v != null) v = typeof v === 'object' ? JSON.stringify(v) : String(v);
      out[alias] = v === undefined ? null : v;
    }
    return out;
  };
  const filtreId = (id, q) => {
    const eq = /(?:^|&)id=eq\.([^&]+)/.exec(q), like = /(?:^|&)id=like\.([^&]+)/.exec(q), dans = /(?:^|&)id=in\.\(([^)]*)\)/.exec(q);
    if (eq) return id === eq[1];
    if (dans) return dans[1].split(',').map((x) => x.replace(/^"|"$/g, '')).includes(id);
    if (like) return require(path.join(__dirname, '_like.cjs')).likeRegex(like[1]).test(id);
    return true;
  };
  const fetchWidget = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url)), m = opts.method || 'GET';
    if (!u.includes('/rest/v1/')) return rep({}, 404);
    const [table, q = ''] = u.split('/rest/v1/')[1].split('?');
    const own = (/(?:^|&)owner=eq\.([^&]+)/.exec(q) || [])[1] || null;
    if (m !== 'GET') return rep('', 201);
    const select = (/(?:^|&)select=([^&]+)/.exec(q) || [])[1] || '';
    V.lectures.push({ table, q, select });
    if (table === 'app_data' && /select=owner&limit=1/.test(q)) return rep([{ owner: 'A' }]);
    if (table === 'app_data' && /id=eq\.main/.test(q) && !own) return rep([projette({ owner: 'A', id: 'main', data: V.main }, select)]);
    if (!own) return rep({ message: 'lecture sans vendeur' }, 400);
    if (table === 'vinted_accounts') return rep([projette({ vinted_user_id: '199000001', login: 'compte_a' }, select)]);
    if (table !== 'app_data') return rep([]);
    const L = [{ id: 'main', data: V.main }, ...V.lignes];
    // Les filtres `meta->>champ=eq.x` / `in.(…)` de PostgREST (servir la vraie FORME, §6.3).
    const filtresMeta = [...q.matchAll(/(?:^|&)meta->>([a-zA-Z_]+)=(eq|in)\.([^&]+)/g)].map(([, k, op, v]) => (l) => {
      const x = l.data && l.data[k] != null ? String(l.data[k]) : null;
      return op === 'eq' ? x === v : v.replace(/^\(|\)$/g, '').split(',').includes(x);
    });
    return rep(L.filter((l) => filtreId(l.id, q) && filtresMeta.every((f) => f(l))).map((l) => projette({ ...l, owner: own }, select)));
  };
  const NOW_W = Date.parse('2026-11-15T14:00:00Z');
  const isoW = (t) => new Date(t).toISOString();
  const appelerWidget = async (widget) => { const vrai = Date.now; Date.now = () => NOW_W; try { const r = faireRes(); await widget({ method: 'GET', headers: {}, query: { k: 'tokA' } }, r); return r; } finally { Date.now = vrai; } };

  await essaie('S7 widget : un colis arrivé app fermée vu par l’e-mail ET par Vinted', async () => {
    global.fetch = fetchWidget;
    const widget = (await importer('api/widget.js')).default;
    const UIDw = '199000001', TXw = '23800000002';
    const achat = { transaction_id: Number(TXw), conversation_id: 'conv-' + TXw, title: 'Baskets au point', status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", transaction_user_status: 'needs_action', date: '2026-11-03T10:00:00Z', price: { amount: '32.28' } };
    const pub = { at: NOW_W - 5 * 3600e3, total: 0, prets: 0, sansCode: 0, aVerifier: 0, urgents: 0, enVerification: 0, colis: [], verif: [], vus: [], vusTx: [], finis: [] };
    const base = ({ email = true, vinted = true, suivi = { suivi: '38239999', transporteur: 'Mondial Relay', etapes: [{ code: 'available_for_pickup', at: isoW(NOW_W - 2 * 3600e3) }] } } = {}) => {
      V = { lectures: [], main: { vrm_widget_token: 'tokA', vinted_pickup_done: {}, vinted_ship_done: {}, vinted_bords_shipped: {}, vinted_bords_hidden: {}, vinted_accounts_hidden: [], vrm_colis_collected: [], vrm_colis_retirer: pub },
        lignes: [
          { id: `harvest_${UIDw}_orders_purchased`, data: { capturedAt: isoW(NOW_W - 3600e3), payload: { my_orders: vinted ? [achat] : [] }, resume: { txns: vinted ? [TXw] : [], at: NOW_W - 3600e3 } } },
          { id: `harvest_${UIDw}_orders_sold`, data: { capturedAt: isoW(NOW_W - 3600e3), payload: { my_orders: [] }, resume: { txns: [], at: NOW_W - 3600e3 } } },
          ...(vinted && suivi ? [{ id: `harvest_${UIDw}_suivi_${TXw}`, data: { capturedAt: isoW(NOW_W - 3600e3), ...suivi } }] : []),   // (31 déc.) SA ligne de suivi, comme l'extension la range
          ...(email ? [{ id: 'email_track_mondialrelay_38230009', data: { suivi: '38230009', status: 'available', subject: 'Votre colis 38230009 est disponible', receivedAt: isoW(NOW_W - 2 * 3600e3), limite: '2099-01-01', carrier: 'mondialrelay' } }] : []),
        ] };
    };
    base({ email: true, vinted: false });
    let r = await appelerWidget(widget);
    dit(r.corps && r.corps.pickup === 1 && r.corps.pickupNouveaux === 1, 'e-mail seul : 1 à retirer (inchangé)', JSON.stringify(r.corps && { p: r.corps.pickup, n: r.corps.pickupNouveaux, code: r.code }));
    base({ email: false, vinted: true });
    r = await appelerWidget(widget);
    dit(r.corps && r.corps.pickup === 1 && r.corps.pickupNouveaux === 1, 'achat Vinted seul : 1 à retirer (inchangé)', JSON.stringify(r.corps && { p: r.corps.pickup, n: r.corps.pickupNouveaux }));
    // (31 déc., v19-vrai) Le widget disait « au moins 8 » quand l'app en comptait 6 : sans n° de suivi (décision du 21 déc.) ou au point depuis plus longtemps que la garde.
    base({ email: false, vinted: true, suivi: null }); r = await appelerWidget(widget);
    dit(r.corps && r.corps.pickup === 0 && r.corps.pickupAuMoins === true, 'achat Vinted sans n° de suivi : pas compté, « au moins »', JSON.stringify(r.corps && { p: r.corps.pickup, a: r.corps.pickupAuMoins }));
    base({ email: false, vinted: true, suivi: { suivi: 'XW123456789TS', transporteur: 'Chronopost', etapes: [{ code: 'available_for_pickup', at: isoW(NOW_W - 9 * 864e5) }] } }); r = await appelerWidget(widget);
    dit(r.corps && r.corps.pickup === 0, 'achat Vinted au point depuis 9 jours chez Chronopost (garde de 4) : pas compté comme neuf', JSON.stringify(r.corps && { p: r.corps.pickup }));
    base({ email: false, vinted: true, suivi: { suivi: 'XW123456789TS', transporteur: 'Chronopost', etapes: [{ code: 'delivered', at: isoW(NOW_W - 3600e3) }, { code: 'available_for_pickup', at: isoW(NOW_W - 864e5) }] } }); r = await appelerWidget(widget);
    dit(r.corps && r.corps.pickup === 0, 'achat Vinted que SA dernière étape dit remis : pas compté', JSON.stringify(r.corps && { p: r.corps.pickup }));
    base({ email: true, vinted: true });
    r = await appelerWidget(widget);
    dit(r.corps && r.corps.pickup === 1 && r.corps.pickupAuMoins === true && r.corps.pickupNouveaux === null,
      'les deux moitiés sans identité commune : « au moins 1 », jamais 2 (Ma journée en compte 1)', JSON.stringify(r.corps && { p: r.corps.pickup, auMoins: r.corps.pickupAuMoins, n: r.corps.pickupNouveaux }));
  });

  // ── Widget : les commandes eBay (le résumé « à poster » au lieu de l'historique entier, §4.4) ──
  const CMD = (id, statut) => ({ orderId: id, creationDate: '2026-11-14T10:00:00Z', orderFulfillmentStatus: statut, orderPaymentStatus: 'PAID',
    cancelStatus: { cancelState: 'NONE_REQUESTED' }, fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', shippingStep: { shipTo: { contactAddress: { countryCode: 'FR' } } } }],
    lineItems: [{ title: 'Paire inventée ' + id, sku: 'VRM-12', legacyItemId: '120000000012', lineItemFulfillmentStatus: statut, lineItemFulfillmentInstructions: { shipByDate: '2026-11-17T22:59:59Z' } }] });
  await essaie('S8 widget : les commandes eBay lues par leur résumé', async () => {
    const histoire = Array.from({ length: 300 }, (_, i) => CMD('HIST-' + i, 'FULFILLED'));
    const enCours = CMD('NEUVE-1', 'NOT_STARTED');
    const E = await importer('api/_lib/ebay-a-expedier.js');
    dit(typeof E.commandesAPoster === 'function' && JSON.stringify((E.commandesAPoster([...histoire, enCours]) || []).map((o) => o.orderId)) === '["NEUVE-1"]',
      'le résumé ne garde que les commandes qui comptent pour « à poster » (1 sur 301)', typeof E.commandesAPoster);
    global.fetch = fetchWidget;
    const widget = (await importer('api/widget.js')).default;
    const baseE = (ap) => { V = { lectures: [], main: { vrm_widget_token: 'tokA', vinted_pickup_done: {}, vinted_ship_done: {}, vinted_bords_shipped: {}, vinted_bords_hidden: {}, vinted_accounts_hidden: [], vrm_colis_collected: [] },
      lignes: [{ id: 'ebay_orders', data: { rev: 7, capturedAt: isoW(NOW_W - 3600e3), orders: [...histoire, enCours], ...(ap ? { aPoster: ap } : {}) } }] }; };
    const lourdes = () => V.lectures.filter((l) => /ebay_orders/.test(l.q) && /orders:data->orders/.test(l.select)).length;
    baseE({ rev: 7, orders: [enCours] });
    let r = await appelerWidget(widget);
    dit(r.corps && r.corps.ship && r.corps.ship.ebay && r.corps.ship.ebay.total === 1 && lourdes() === 0,
      'résumé à la version de la ligne : 1 colis eBay, et l’historique entier n’est PAS relu', JSON.stringify({ ebay: r.corps && r.corps.ship && r.corps.ship.ebay, lourdes: lourdes() }));
    baseE({ rev: 6, orders: [] });
    r = await appelerWidget(widget);
    dit(r.corps && r.corps.ship && r.corps.ship.ebay && r.corps.ship.ebay.total === 1 && lourdes() === 1, 'résumé d’une autre version (périmé) : jamais cru, la ligne entière est relue (1 colis)', JSON.stringify({ ebay: r.corps && r.corps.ship && r.corps.ship.ebay, lourdes: lourdes() }));
    baseE(null);
    r = await appelerWidget(widget);
    dit(r.corps && r.corps.ship && r.corps.ship.ebay && r.corps.ship.ebay.total === 1, 'ligne d’avant (sans résumé) : lue entière comme avant (1 colis)', JSON.stringify(r.corps && r.corps.ship && r.corps.ship.ebay));
    // L'écriture (`modifierDonnee`, le seul écrivain de `ebay_orders*`) pose le résumé à la version écrite.
    const L = await importer('api/_lib/ebay.js');
    let ligne = { rev: 3, orders: histoire.slice(0, 5) };
    global.fetch = async (url, opts = {}) => {
      const u = decodeURIComponent(String(url)), m = opts.method || 'GET';
      if (m === 'PATCH') { ligne = JSON.parse(opts.body).data; return rep([{ id: 'ebay_orders' }]); }
      if (m === 'POST') return rep('', 201);
      if (/select=data(&|$)/.test(u)) return rep([{ data: ligne }]);
      return rep([{ rev: ligne.rev }]);
    };
    const w = await L.modifierDonnee('ebay_orders', A, (d) => ({ ...d, orders: [...d.orders, enCours] }));
    dit(w === true && ligne.rev === 4 && ligne.aPoster && ligne.aPoster.rev === 4 && JSON.stringify(ligne.aPoster.orders.map((o) => o.orderId)) === '["NEUVE-1"]',
      'chaque écriture de `ebay_orders` range le résumé à SA version', JSON.stringify({ w, rev: ligne.rev, ap: ligne.aPoster && { rev: ligne.aPoster.rev, n: ligne.aPoster.orders.length } }));
  });

  console.log(`\n${ok} ✅  ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
