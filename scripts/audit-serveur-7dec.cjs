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

  console.log(`\n${ok} ✅  ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
