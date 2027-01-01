// Audit « GÉRER SON ABONNEMENT SOI-MÊME » (23 déc., lancement — Julien : « pouvoir upgrader, pouvoir descendre
// d'abonnement ; si j'augmente, je dois avoir toutes les fonctionnalités que j'ai payées ; si je redescends à 10 €, je perds
// ce que j'avais et je n'ai que celles à 10 € »). Exécute le VRAI api/compte.js sur un Stripe SIMULÉ (aucun appel réel) :
//   1. 9,99 → 19,99 : changement IMMÉDIAT, prorata facturé tout de suite (`always_invoice`) et appliqué SEULEMENT si payé
//      (`pending_if_incomplete`) ; le webhook range `pro` ; rejoué ⇒ rien ne change, aucun appel de plus ;
//      paiement à confirmer (3-D Secure) ⇒ « en attente », le plan reste 9,99 € ;
//   2. 19,99 → 9,99 : AUCUN changement de prix maintenant ; un calendrier Stripe à deux phases (19,99 jusqu'à la fin de
//      période, puis 9,99) ; la route `abonnement` dit « tu passes à 9,99 le … » ; le plan reste `pro` jusqu'au webhook de
//      la nouvelle phase, puis `extension` ; « Garder » libère le calendrier, sans case CGV ;
//   3. le portail : configuration limitée aux prix OUVERTS de la grille (jamais 24,99 tant qu'eBay est fermé), descentes en
//      fin de période ; retrouvée au 2e passage (pas de seconde création) ;
//   4. (la pause : celle du train 7, api/_lib/pause-regle.js — audit-pause-abonnement)
//   5. résilier avec une descente prévue : le calendrier est libéré d'abord.
// `--prouve` : rejoue des MUTATIONS de api/_lib/changement-offre.js (chacune doit rendre du rouge).
// Aucune donnée réelle : tout est inventé ici.
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const path = require('path'), fs = require('fs'), crypto = require('crypto'), os = require('os');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0, silencieux = false;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!silencieux) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

const A = '11111111-1111-4111-8111-111111111111', PROP = '99999999-9999-4999-8999-999999999999';
const JETONS = { 'aa.bb.A': { id: A, email: 'a@exemple.test' }, 'aa.bb.P': { id: PROP, email: 'p@exemple.test' } };
const MOIS = { interval: 'month', interval_count: 1 }, AN = { interval: 'year', interval_count: 1 };
const FIN = Math.floor(Date.now() / 1000) + 20 * 86400, DEBUT = FIN - 30 * 86400;
let abos, stripe, sub, prix, idem, schedules, configs, payeEchoue;
const reset = () => {
  abos = { [A]: { statut: 'active', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', fin_periode: new Date(FIN * 1000).toISOString(), annule_fin_periode: false } };
  stripe = []; idem = new Map(); schedules = {}; configs = []; payeEchoue = false;
  prix = {
    vrm_extension_mensuel: { id: 'price_ext', product: 'prod_ext', lookup_key: 'vrm_extension_mensuel', unit_amount: 999, currency: 'eur', recurring: MOIS, active: true },
    vrm_extension_annuel: { id: 'price_ext_an', product: 'prod_ext', lookup_key: 'vrm_extension_annuel', unit_amount: 9999, currency: 'eur', recurring: AN, active: true },
    vrm_toutes_mensuel: { id: 'price_pro', product: 'prod_pro', lookup_key: 'vrm_toutes_mensuel', unit_amount: 1999, currency: 'eur', recurring: MOIS, active: true },
    vrm_toutes_annuel: { id: 'price_pro_an', product: 'prod_pro', lookup_key: 'vrm_toutes_annuel', unit_amount: 19999, currency: 'eur', recurring: AN, active: true },
    vrm_illimite_mensuel: { id: 'price_ill', product: 'prod_ill', lookup_key: 'vrm_illimite_mensuel', unit_amount: 2499, currency: 'eur', recurring: MOIS, active: true },
  };
  sub = { id: 'sub_A', status: 'active', customer: 'cus_A', schedule: null, metadata: { owner: A, cgv_version: '2026-12-23' }, items: { data: [{ id: 'si_A', quantity: 1, current_period_end: FIN, price: { ...prix.vrm_extension_mensuel } }] } };
};
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const prixParId = (id) => Object.values(prix).find((x) => x.id === id);
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = opts.method || 'GET', h = opts.headers || {};
  const jwt = String(h.Authorization || h.authorization || '').replace('Bearer ', '');
  const qui = JETONS[jwt];
  if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({ msg: 'invalid' }, 401);
  if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
  if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: true, proprietaire: qui.id === PROP, acces: true, lecture: true }) : rep({}, 401);
  if (u.includes('/rest/v1/abonnements')) {
    if (m === 'POST') { for (const l of JSON.parse(opts.body)) abos[l.owner] = { ...(abos[l.owner] || {}), ...l }; return rep('', 201); }
    if (m === 'PATCH') {
      const c = JSON.parse(opts.body);
      const o = decodeURIComponent((/owner=eq\.([^&]+)/.exec(u) || [])[1] || ''), l = abos[o];
      const cond = [...u.matchAll(/[?&](evenement_ts|maj)=(eq\.[^&]*|is\.null)/g)].every(([, k, v]) => (v === 'is.null' ? !l || l[k] == null : String(l[k]) === decodeURIComponent(v.slice(3))));
      if (!l || !cond) return rep([]);
      abos[o] = { ...l, ...c }; return rep([{ owner: o }]);
    }
    if (qui) return rep(abos[qui.id] ? [abos[qui.id]] : []);
    const o = (/owner=eq\.([^&]+)/.exec(u) || [])[1], c = (/client_stripe=eq\.([^&]+)/.exec(u) || [])[1];
    if (o) { const id = decodeURIComponent(o); return rep(abos[id] ? [{ ...abos[id], owner: id }] : []); }
    if (c) { const e = Object.entries(abos).find(([, l]) => l.client_stripe === decodeURIComponent(c)); return rep(e ? [{ owner: e[0] }] : []); }
    return rep([]);
  }
  if (u.includes('/rest/v1/')) return rep([]);
  if (u.startsWith('https://api.stripe.com/v1/')) {
    const [chemin, qs = ''] = u.slice('https://api.stripe.com/v1/'.length).split('?');
    const corps = new URLSearchParams(opts.body || '');
    stripe.push({ m, chemin, corps });
    const cle = h['Idempotency-Key'];
    if (m === 'POST' && cle) { if (idem.has(cle) && idem.get(cle).corps !== String(opts.body || '')) return rep({ error: { type: 'idempotency_error' } }, 400); if (idem.has(cle)) return rep(idem.get(cle).rep); }
    const garder = (r) => { if (m === 'POST' && cle) idem.set(cle, { corps: String(opts.body || ''), rep: r }); return rep(r); };
    if (chemin === 'prices') { const q = new URLSearchParams(qs); const k = q.get('lookup_keys[]') || q.get('lookup_keys[0]'); const p = prix[k]; return rep({ data: p ? [p] : [] }); }
    if (chemin.startsWith('prices/')) { const p = prixParId(decodeURIComponent(chemin.slice(7))); return p ? rep(p) : rep({ error: {} }, 404); }
    if (chemin === 'subscriptions/sub_A') {
      if (m === 'POST') {
        const np = corps.get('items[0][price]');
        if (np && corps.get('payment_behavior') === 'pending_if_incomplete' && payeEchoue) return garder({ ...sub, pending_update: { subscription_items: [{ price: np }] } });
        if (np && sub.schedule) return rep({ error: { message: 'The subscription is managed by the subscription schedule' } }, 400);
        if (corps.get('cancel_at_period_end') && sub.schedule) return rep({ error: { message: 'The subscription is managed by the subscription schedule' } }, 400);
        const meta = {}; for (const [k, v] of corps) { const mm = /^metadata\[(.+)\]$/.exec(k); if (mm) meta[mm[1]] = v; }
        sub = { ...sub, metadata: { ...sub.metadata, ...meta } };
        if (np) { const p = prixParId(np); if (p) sub.items.data[0].price = { ...p }; }
        if (corps.has('pause_collection[behavior]')) sub.pause_collection = { behavior: corps.get('pause_collection[behavior]'), resumes_at: Number(corps.get('pause_collection[resumes_at]')) };
        if (corps.has('pause_collection') && corps.get('pause_collection') === '') sub.pause_collection = null;
        if (corps.get('cancel_at_period_end')) sub.cancel_at_period_end = corps.get('cancel_at_period_end') === 'true';
        return garder(sub);
      }
      return rep(sub);
    }
    if (chemin === 'subscriptions') return rep({ data: [sub], has_more: false });
    if (chemin === 'subscription_schedules' && m === 'POST') {
      if (corps.get('from_subscription') !== 'sub_A') return rep({ error: {} }, 400);
      const s = { id: 'sub_sched_1', subscription: 'sub_A', status: 'active', current_phase: { start_date: DEBUT, end_date: FIN }, phases: [{ start_date: DEBUT, end_date: FIN, items: [{ price: sub.items.data[0].price.id, quantity: 1 }] }] };
      schedules[s.id] = s; sub.schedule = s.id; return garder(s);
    }
    const ms = /^subscription_schedules\/([^/]+)(\/release)?$/.exec(chemin);
    if (ms) {
      const s = schedules[decodeURIComponent(ms[1])];
      if (!s) return rep({ error: { message: 'No such schedule' } }, 404);
      if (ms[2]) { s.status = 'released'; sub.schedule = null; return garder(s); }
      if (m === 'POST') {
        const ph = [];
        for (let i = 0; i < 4; i++) {
          const p = corps.get(`phases[${i}][items][0][price]`); if (!p) break;
          // Les remises de la phase (forme officielle : `phases[i][discounts][j][discount]`). Absentes ⇒ Stripe prend celle du
          // CLIENT (docs `phases.discounts`) ; le client du banc n'en a aucune ⇒ [].
          const rem = []; for (let j = 0; j < 5; j++) { const d = corps.get(`phases[${i}][discounts][${j}][discount]`) || corps.get(`phases[${i}][discounts][${j}][coupon]`); if (!d) break; rem.push(d); }
          ph.push({ start_date: Number(corps.get(`phases[${i}][start_date]`)) || (ph[i - 1] && ph[i - 1].end_date) || null, end_date: Number(corps.get(`phases[${i}][end_date]`)) || null, items: [{ price: p, quantity: 1 }], metadata: {} , discounts: rem });
        }
        s.phases = ph; s.end_behavior = corps.get('end_behavior'); return garder(s);
      }
      const expand = /expand/.test(qs);
      return rep({ ...s, phases: s.phases.map((x) => ({ ...x, items: x.items.map((it) => ({ ...it, price: expand ? prixParId(it.price) : it.price })) })) });
    }
    if (chemin === 'billing_portal/configurations' && m === 'GET') return rep({ data: configs, has_more: false });
    if (chemin === 'billing_portal/configurations' && m === 'POST') {
      const c = { id: 'bpc_' + (configs.length + 1), metadata: { vrm_grille: corps.get('metadata[vrm_grille]') }, corps };
      configs.push(c); return garder(c);
    }
    if (chemin === 'billing_portal/sessions' && m === 'POST') return rep({ url: 'https://billing.stripe.com/p/session/banc' });
    if (chemin.startsWith('customers')) return rep({ id: 'cus_A', data: [] });
    if (chemin.startsWith('invoices')) return rep({ data: [] });
    return rep({ error: { message: 'inconnu ' + chemin } }, 404);
  }
  return rep({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; r.send = () => r; return r; };
const req = ({ method = 'GET', mode, headers = {}, corps = null }) => {
  const buf = corps == null ? null : Buffer.from(typeof corps === 'string' ? corps : JSON.stringify(corps), 'utf8');
  return { method, query: { mode }, headers, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
};
const SECRET = 'whsec_banc_changer';
process.env.STRIPE_WEBHOOK_SECRET = SECRET; process.env.STRIPE_SECRET_KEY = 'sk_test_banc'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
process.env.VRM_OWNER_UID = PROP;
delete process.env.STRIPE_PRIX_PRO; delete process.env.STRIPE_PRICE_LOOKUP;
const A_ = { authorization: 'Bearer aa.bb.A' };
const posts = (p) => stripe.filter((x) => x.m === 'POST' && x.chemin.startsWith(p));

async function controles(racine) {
  const mod = await import('file://' + path.join(racine, 'api', 'compte.js') + '?v=' + Math.random());
  // Les remises, à la forme officielle de l'objet Subscription : ids (défaut), objets développés (`expand[]=discounts`).
  const co = await import('file://' + path.join(racine, 'api', '_lib', 'changement-offre.js') + '?v=' + Math.random());
  const rz = typeof co.remisesAbonnement === 'function' ? co.remisesAbonnement : () => [];
  dit(JSON.stringify(rz({ discounts: ['di_1', { id: 'di_2', object: 'discount', coupon: { id: 'vrm_lancement_vie' } }] })) === JSON.stringify([{ discount: 'di_1' }, { discount: 'di_2' }])
    && JSON.stringify(rz({ discounts: [] })) === '[]' && JSON.stringify(rz(null)) === '[]',
    'les remises de l’abonnement lues sous leurs deux formes (ids, objets développés), reprises par leur id');
  const compte = mod.default;
  // (train app 7, frein par vendeur de charge-24dec) le banc rejoue la route des dizaines de fois : le frein vidé avant chaque appel.
  const DEB = await import('file://' + path.join(racine, 'api', '_lib', 'debit-vendeur.js'));
  const appel = async (o) => { if (DEB._viderDebits) DEB._viderDebits(); const r = faireRes(); await compte(req(o), r); return r; };
  const signer = (c) => { const t = Math.floor(Date.now() / 1000); return `t=${t},v1=${crypto.createHmac('sha256', SECRET).update(`${t}.${c}`).digest('hex')}`; };
  const webhook = async (objet, ts, id = 'evt_' + ts) => { const c = JSON.stringify({ id, type: 'customer.subscription.updated', created: ts, livemode: false, data: { object: objet } }); return appel({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(c) }, corps: c }); };

  await essaie('montée', async () => {
    reset();
    let r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'pro', cgv: true, plateforme: 'vinted' } });
    const p = posts('subscriptions/sub_A').find((x) => x.corps.get('items[0][price]'));
    dit(!!p && ![...p.corps.keys()].some((k) => /^discounts/.test(k)), 'montée : aucun `discounts` envoyé — Stripe laisse les remises de l’abonnement telles quelles (coupon à vie gardé)', p ? p.corps.toString() : 'aucun');
    dit(r.code === 200 && r.corps.effet === 'immediat' && p && p.corps.get('items[0][price]') === 'price_pro', '9,99 → 19,99 : le prix change TOUT DE SUITE chez Stripe', JSON.stringify(r.corps));
    dit(!!p && p.corps.get('proration_behavior') === 'always_invoice' && p.corps.get('payment_behavior') === 'pending_if_incomplete', 'montée : prorata facturé maintenant, appliqué seulement s’il est PAYÉ', p ? p.corps.toString().slice(0, 200) : '');
    dit(posts('subscription_schedules').length === 0, 'montée : aucun calendrier (rien n’attend la fin de période)');
    r = await webhook(sub, 1000);
    dit(r.code === 200 && abos[A].plan === 'pro' && abos[A].statut === 'active', 'webhook : le plan rangé est `pro` (les droits de 19,99 € tout de suite)', JSON.stringify({ c: r.code, plan: abos[A].plan }));
    const nPosts = stripe.filter((x) => x.m === 'POST').length, avant = { ...abos[A] };
    r = await webhook(sub, 1000);
    const apres = { ...abos[A] };
    const diff = Object.keys({ ...avant, ...apres }).filter((k) => !['maj', 'updated_at'].includes(k) && JSON.stringify(avant[k]) !== JSON.stringify(apres[k]));
    dit(r.code === 200 && apres.plan === 'pro' && diff.length === 0 && stripe.filter((x) => x.m === 'POST').length === nPosts, 'webhook REJOUÉ : rien ne change (plan, statut, dates), aucune écriture Stripe de plus', JSON.stringify({ c: r.code, diff }));
    // 3-D Secure : la facture du prorata n'est pas payée ⇒ le plan ne change pas.
    reset(); payeEchoue = true;
    r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'pro', cgv: true, plateforme: 'vinted' } });
    dit(r.code === 202 && r.corps.effet === 'en-attente' && sub.items.data[0].price.id === 'price_ext', 'paiement à confirmer : « en attente », l’offre reste 9,99 € (rien ouvert sans paiement)', JSON.stringify(r.corps));
  });

  await essaie('descente', async () => {
    reset(); sub.items.data[0].price = { ...prix.vrm_toutes_mensuel }; abos[A].plan = 'pro';
    sub.discounts = ['di_vie'];   // le coupon « à vie » de lancement, posé à la souscription (forme par défaut : des ids)
    let r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'extension', cgv: true, plateforme: 'vinted' } });
    {
      const phx = posts('subscription_schedules/sub_sched_1').find((x) => x.corps.get('phases[1][items][0][price]'));
      const g = (k) => (phx ? phx.corps.get(k) : null);
      dit(g('phases[0][discounts][0][discount]') === 'di_vie' && g('phases[1][discounts][0][discount]') === 'di_vie' && !g('phases[0][discounts][1][discount]') && !g('phases[1][discounts][0][coupon]'),
        'descente : la remise « à vie » de SON abonnement est reprise (même remise, `discount`) dans CHAQUE phase', phx ? phx.corps.toString().slice(0, 400) : 'aucun calendrier');
      // Le passage à la phase 2 tel que Stripe le fait : les remises de l'abonnement deviennent celles de la phase.
      const ph1 = schedules.sub_sched_1 && schedules.sub_sched_1.phases[1];
      dit(!!ph1 && JSON.stringify(ph1.discounts) === JSON.stringify(['di_vie']), 'à la fin de période, l’abonnement à 9,99 € garde sa remise à vie', JSON.stringify(ph1 && ph1.discounts));
    }
    const changePrix = posts('subscriptions/sub_A').some((x) => x.corps.get('items[0][price]'));
    const ph = posts('subscription_schedules/sub_sched_1').find((x) => x.corps.get('phases[1][items][0][price]'));
    dit(r.code === 200 && r.corps.effet === 'fin-periode' && !changePrix && sub.items.data[0].price.id === 'price_pro', '19,99 → 9,99 : AUCUN changement de prix maintenant (il garde ce qu’il a payé)', JSON.stringify(r.corps));
    dit(!!ph && ph.corps.get('phases[0][items][0][price]') === 'price_pro' && Number(ph.corps.get('phases[0][end_date]')) === FIN && ph.corps.get('phases[1][items][0][price]') === 'price_ext' && ph.corps.get('end_behavior') === 'release',
      'un calendrier Stripe : 19,99 jusqu’à la fin de période, puis 9,99', ph ? ph.corps.toString().slice(0, 240) : 'aucun');
    dit(r.corps.prochainChangement && r.corps.prochainChangement.plan === 'extension' && Date.parse(r.corps.prochainChangement.le) === FIN * 1000, 'la réponse dit la date du passage à 9,99 €', JSON.stringify(r.corps.prochainChangement));
    r = await appel({ mode: 'abonnement', headers: A_ });
    dit(r.code === 200 && r.corps.plan === 'pro' && r.corps.prochainChangementOffre && r.corps.prochainChangementOffre.plan === 'extension' && Date.parse(r.corps.prochainChangementOffre.le) === FIN * 1000
      && r.corps.prochainChangementOffre.montant === 999 && r.corps.prochainChangementOffre.intervalle === 'month',   // (23 déc.) le prix dit = le prix Stripe de la phase
      'la route `abonnement` : plan `pro` aujourd’hui, « tu passes à 9,99 € le … »', JSON.stringify({ plan: r.corps.plan, pc: r.corps.prochainChangementOffre }));
    // (train 7) La pause d'abonnement (api/_lib/pause-regle.js) commencerait à la fin de période, là où la descente bascule :
    // tant qu'une descente est prévue, la pause n'est ni proposée ni posée (rien écrit chez Stripe).
    dit(r.corps.pausePossible && r.corps.pausePossible.ok === false && r.corps.pausePossible.raison === 'prevu', 'descente prévue : la pause n’est pas proposée', JSON.stringify(r.corps.pausePossible));
    const nAvantPause = stripe.filter((x) => x.m === 'POST').length;
    r = await appel({ method: 'POST', mode: 'pause', headers: A_, corps: { mois: 1 } });
    dit(r.code === 409 && r.corps.raison === 'prevu' && stripe.filter((x) => x.m === 'POST').length === nAvantPause, 'descente prévue : une pause demandée est refusée, rien écrit', `HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    await webhook(sub, 2000);
    dit(abos[A].plan === 'pro', 'webhook pendant la période payée : le plan reste `pro`');
    // La fin de période : Stripe passe à la phase 2 (le prix de l'article devient 9,99 €), puis le webhook.
    sub = { ...sub, items: { data: [{ ...sub.items.data[0], price: { ...prix.vrm_extension_mensuel } }] } };
    await webhook(sub, 3000);
    dit(abos[A].plan === 'extension', 'fin de période : le webhook range `extension` — EXACTEMENT les droits de 9,99 €', JSON.stringify(abos[A].plan));
    await webhook({ ...sub, items: { data: [{ ...sub.items.data[0], price: { ...prix.vrm_toutes_mensuel } }] } }, 2500, 'evt_vieux');
    dit(abos[A].plan === 'extension', 'un événement plus ANCIEN rejoué après coup ne rend pas 19,99 €');
    // Garder son offre (annuler la descente) : sans case CGV, calendrier libéré.
    reset(); sub.items.data[0].price = { ...prix.vrm_toutes_mensuel };
    await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'extension', cgv: true, plateforme: 'vinted' } });
    r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'pro', garder: true } });
    dit(r.code === 200 && r.corps.effet === 'annule-prevu' && posts('subscription_schedules/sub_sched_1/release').length === 1 && !sub.schedule, '« Garder 19,99 € » : la descente prévue est annulée (calendrier libéré), sans redemander les CGV', JSON.stringify(r.corps));
    r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'extension', garder: true } });
    dit(r.code === 400, '« garder » vers une AUTRE offre : refusé (rien ne change sans les CGV)', `HTTP ${r.code}`);
    // Monter pendant une descente prévue : le calendrier est libéré, puis la montée s'applique.
    reset(); sub.items.data[0].price = { ...prix.vrm_extension_mensuel };
    sub.schedule = 'sub_sched_9'; schedules.sub_sched_9 = { id: 'sub_sched_9', status: 'active', phases: [] };
    r = await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'pro', cgv: true, plateforme: 'vinted' } });
    dit(r.code === 200 && r.corps.effet === 'immediat' && sub.items.data[0].price.id === 'price_pro', 'monter alors qu’un calendrier existe : libéré d’abord, puis 19,99 € tout de suite', JSON.stringify(r.corps));
    // Résilier pendant une descente prévue.
    reset(); sub.items.data[0].price = { ...prix.vrm_toutes_mensuel };
    await appel({ method: 'POST', mode: 'changer-plan', headers: A_, corps: { plan: 'extension', cgv: true, plateforme: 'vinted' } });
    r = await appel({ method: 'POST', mode: 'resilier', headers: A_, corps: {} });
    dit(r.code === 200 && sub.cancel_at_period_end === true && !sub.schedule, 'résilier avec une descente prévue : calendrier libéré, puis résiliation en fin de période', `HTTP ${r.code} ${JSON.stringify(r.corps).slice(0, 120)}`);
  });

  await essaie('portail', async () => {
    reset();
    let r = await appel({ method: 'POST', mode: 'portail', headers: A_, corps: {} });
    const c = configs[0];
    const prixC = c ? [...c.corps.entries()].filter(([k]) => /\[prices\]/.test(k)).map(([, v]) => v).sort() : [];
    // (24 déc., train app 7) eBay est OUVERT à tous (ebay-ouvert) : 24,99 € (`price_ill`) entre au portail ; fermé, il n'y serait pas.
    const PO = await import('file://' + path.join(racine, 'api', '_lib', 'plateformes-ouvertes.js'));
    const ebayOuvert = (PO.PLATEFORMES_POUR_TOUS || []).includes('ebay');
    const attenduPortail = ebayOuvert ? ['price_ext', 'price_ext_an', 'price_ill', 'price_pro', 'price_pro_an'] : ['price_ext', 'price_ext_an', 'price_pro', 'price_pro_an'];
    dit(r.code === 200 && !!c && JSON.stringify(prixC) === JSON.stringify(attenduPortail), 'portail : seulement les prix OUVERTS de la grille (9,99 et 19,99, mois et an ; 24,99 quand eBay est ouvert)', JSON.stringify(prixC));
    const conds = c ? [...c.corps.entries()].filter(([k]) => /schedule_at_period_end/.test(k)).map(([, v]) => v) : [];
    dit(conds.includes('decreasing_item_amount') && conds.includes('shortening_interval') && c.corps.get('features[subscription_update][proration_behavior]') === 'always_invoice' && c.corps.get('features[subscription_cancel][mode]') === 'at_period_end',
      'portail : descente et annuel → mensuel en FIN de période ; montée facturée tout de suite ; résiliation en fin de période', JSON.stringify(conds));
    const s = posts('billing_portal/sessions').pop();
    dit(!!s && s.corps.get('configuration') === c.id && s.corps.get('customer') === 'cus_A', 'la session du portail : SON client, CETTE configuration');
    r = await appel({ method: 'POST', mode: 'portail', headers: A_, corps: {} });
    dit(configs.length === 1 && posts('billing_portal/sessions').pop().corps.get('configuration') === 'bpc_1', '2e ouverture : la même configuration, aucune seconde création');
    const r2 = await appel({ method: 'POST', mode: 'portail', headers: {}, corps: {} });
    dit(r2.code === 401, 'portail sans session : 401');
  });

}

(async () => {
  console.log('── Gérer son abonnement soi-même (Stripe simulé)');
  await controles(RACINE);
  if (PROUVE) {
    console.log('── Mutations (chacune doit être rouge)');
    const src = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'changement-offre.js'), 'utf8');
    const MUT = [
      ['descente immédiate (comme une montée)', (s) => s.replace("if (c < a) return 'descend';", "if (c < a) return 'monte';")],
      ['montée sans exiger le paiement', (s) => s.replace("      payment_behavior: 'pending_if_incomplete',\n", '')],
      ['portail : descente sans fin de période', (s) => s.replace("schedule_at_period_end: { conditions: [{ type: 'decreasing_item_amount' }, { type: 'shortening_interval' }] },", '')],
      ['pause permise sous une descente prévue', (s) => s, 'api/_lib/pause-regle.js', (s) => s.replace("if (sub.schedule) return Object.freeze({ ok: false, raison: 'prevu', prochaine: null });", '')],
      ['descente : la phase 2 sans les remises', (s) => s.replace("{ items: [{ price: prixCible, quantity: 1 }], metadata, ...avecRemises }", "{ items: [{ price: prixCible, quantity: 1 }], metadata }")],
      ['descente : aucune phase ne reprend les remises', (s) => s.replace("remises: remisesAbonnement(sub), remisesArticle", "remises: [], remisesArticle")],
      ['remises développées (objets) ignorées', (s) => s.replace("(d && typeof d === 'object' && typeof d.id === 'string' ? d.id : '')", "''")],
      ['montée : les remises effacées', (s) => s.replace("quantity: 1 }],\n      proration_behavior: 'always_invoice',\n", "quantity: 1 }],\n      proration_behavior: 'always_invoice',\n      discounts: '',\n")],
      ['« même offre » ne libère pas la descente', (s) => s.replace("return (await liberer()) ? { ok: true, effet: 'annule-prevu' } : { ok: false, erreur: 'stripe' };", "return { ok: true, effet: 'inchange' };")],
    ];
    for (const [nom, f, fic = 'api/_lib/changement-offre.js', g = null] of MUT) {
      const base = g ? fs.readFileSync(path.join(RACINE, fic), 'utf8') : src;
      const m = g ? g(base) : f(src);
      if (m === base) { dit(false, `mutation « ${nom} » applicable`, 'le texte visé a changé'); continue; }
      // Un arbre neuf par mutation (le cache des modules ES est tenu par l'adresse) : api/ copié, le reste lié.
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'changer-offre-mut-'));
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
      for (const d of ['src', 'public', 'node_modules', 'package.json', 'supabase']) { try { fs.symlinkSync(path.join(RACINE, d), path.join(tmp, d)); } catch (_) {} }
      fs.writeFileSync(path.join(tmp, fic), m);
      const avant = ko; silencieux = true;
      try { await controles(tmp); } catch (_) { ko++; }
      silencieux = false;
      const rouges = ko - avant; ko = avant;
      dit(rouges > 0, `mutation « ${nom} » ⇒ rouge`, `${rouges} rouge(s)`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-changer-offre : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
