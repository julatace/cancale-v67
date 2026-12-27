// ════════════════════════════════════════════════════════════════════════════
//  UN STRIPE SIMULÉ QUI SAIT COMPTER (26 déc. 2026, ro-prorata)
// ════════════════════════════════════════════════════════════════════════════
//  Utilisé par scripts/audit-prorata.cjs. Aucun appel réel, aucune donnée réelle, aucune clé. La base est celle de
//  scripts/_banc-abonnements.cjs (PostgREST, comparer-et-échanger), complétée de l'accès (006 + 068), de l'essai et des places.
//  Ce qu'il reproduit, d'après la documentation de Stripe lue le 26 déc. (prorations, pending-updates, subscription-schedules,
//  billing-mode/compare, invoices/create_preview) :
//   · le prorata À LA SECONDE, à `proration_date` (sinon : maintenant), remise comprise ; l'avoir du client déduit ;
//   · `invoices/create_preview` : le même calcul, rien d'écrit ; la facture immédiate seule, ou suivie du renouvellement
//     (`S.apercuAvecRenouvellement`) — les deux formes sont lues par le code ;
//   · `pending_if_incomplete` : carte refusée OU à confirmer ⇒ 200 avec `pending_update`, rien appliqué ; annulé avec sa facture,
//     périmé au bout de 23 h ; un changement d'articles ultérieur le remplace ;
//   · facturation « flexible » (défaut de notre version d'API) : passer du mois à l'an SANS `billing_cycle_anchor: now` garde
//     l'ancienne échéance ; la page de Stripe résilie par une DATE (`cancel_at`) ;
//   · un seul calendrier par abonnement ; pas de résiliation directe sous un calendrier.
//  Le TEMPS est simulé (`S.avancer(jours)`) : renouvellements, échecs de carte, fin de période, descentes.
'use strict';
const B = require('./_banc-abonnements.cjs');
const JOUR = 86400;
const VraieDate = Date;
let decalage = 0;
class DateSimulee extends VraieDate { constructor(...a) { if (a.length) super(...a); else super(VraieDate.now() + decalage); } static now() { return VraieDate.now() + decalage; } }
globalThis.Date = DateSimulee;
const s0 = () => Math.floor(Date.now() / 1000);
const clone = (x) => JSON.parse(JSON.stringify(x));
const rep = (c, status = 200, entetes = {}) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status, headers: { 'content-type': 'application/json', ...entetes } });
const PLANS = { extension: ['vrm_extension', 999, 9999], pro: ['vrm_toutes', 1999, 19999], illimite: ['vrm_illimite', 2499, 24999] };
// « subscription_details[items][0][price] » → objet.
function lireForm(texte) {
  const o = {};
  for (const [k, v] of new URLSearchParams(texte || '')) {
    const p = k.replace(/\]/g, '').split('['); let c = o;
    p.forEach((x, i) => { if (i === p.length - 1) c[x] = v; else c = c[x] && typeof c[x] === 'object' ? c[x] : (c[x] = {}); });
  }
  return o;
}
const liste = (x) => (x && typeof x === 'object' ? Object.keys(x).sort((a, b) => a - b).map((k) => x[k]) : []);
const plusUn = (sec, iv) => { const d = new VraieDate(sec * 1000); if (iv === 'year') d.setUTCFullYear(d.getUTCFullYear() + 1); else d.setUTCMonth(d.getUTCMonth() + 1); return Math.floor(d.getTime() / 1000); };

function monde() {
  decalage = 0;
  const m = B.monde(), base = m.fetch;
  let n = 0; const id = (p) => `${p}_banc${++n}`;
  const S = { subs: {}, clients: {}, sessions: {}, factures: {}, calendriers: {}, configs: [], file: [], ecritures: [], idem: new Map(), carte: {}, apercuAvecRenouvellement: false, apercuKO: false, calendrierKO: false, m };
  const prix = [];
  for (const [plan, [cle, mois, an]] of Object.entries(PLANS)) for (const [iv, montant, suf] of [['month', mois, 'mensuel'], ['year', an, 'annuel']]) prix.push({ id: `price_${plan}_${iv}`, object: 'price', active: true, product: 'prod_' + plan, lookup_key: `${cle}_${suf}`, unit_amount: montant, currency: 'eur', recurring: { interval: iv, interval_count: 1 } });
  const P = (x) => prix.find((p) => p.id === x);
  const coupons = { vrm_premiers_vie: { id: 'vrm_premiers_vie', valid: true, percent_off: 30, duration: 'forever' }, vrm_lancement_vie: { id: 'vrm_lancement_vie', valid: true, percent_off: 10, duration: 'forever' }, vrm_bienvenue_mois: { id: 'vrm_bienvenue_mois', valid: true, percent_off: 10, duration: 'once' } };
  Object.assign(m, { essais: {}, rangs: {}, quotas: {} });
  const evt = (type, objet) => S.file.push({ type, objet: clone(objet), created: s0() });
  const remisesDe = (sub) => sub.discounts.map((d) => S.remises[d]).filter(Boolean);
  S.remises = {};
  const ligne = (sub, p, montant, debut, fin, prorata) => {
    let reste = Math.abs(montant); const da = [];
    for (const d of remisesDe(sub)) { const x = Math.round(reste * d.coupon.percent_off / 100); reste -= x; if (x) da.push({ amount: montant < 0 ? -x : x, discount: d.id }); }
    return { id: id('il'), amount: montant, currency: 'eur', discount_amounts: da, period: { start: debut, end: fin }, pricing: { price_details: { price: p.id } }, parent: { type: 'subscription_item_details', subscription_item_details: { proration: prorata, subscription: sub.id } } };
  };
  const net = (l) => l.amount - l.discount_amounts.reduce((s, d) => s + d.amount, 0);
  const item = (sub) => sub.items.data[0];
  // Le calcul d'un changement : { lignes, periode } — le même pour l'aperçu et pour le vrai.
  function calcul(sub, nouveau, { date = s0(), ancre = '' }) {
    const it = item(sub), a = it.price, d0 = it.current_period_start, f0 = it.current_period_end, frac = (f0 - date) / (f0 - d0);
    if (!(date >= d0 && date <= f0)) return { erreur: 'proration_date must be within the current subscription period' };
    const lignes = [ligne(sub, a, -Math.round(a.unit_amount * frac), date, f0, true)];
    if (ancre === 'now') { const deb = s0(), fin = plusUn(deb, nouveau.recurring.interval); lignes.push(ligne(sub, nouveau, nouveau.unit_amount, deb, fin, false)); return { lignes, periode: [deb, fin] }; }
    lignes.push(ligne(sub, nouveau, Math.round(nouveau.unit_amount * (f0 - date) / (plusUn(d0, nouveau.recurring.interval) - d0)), date, f0, true));
    return { lignes, periode: [d0, f0] };
  }
  function facture(sub, lignes, raison, { apercu = false } = {}) {
    const total = lignes.reduce((s, l) => s + net(l), 0), av = S.clients[sub.customer].balance;
    const du = Math.max(0, total + av);
    return { id: apercu ? 'upcoming_in_banc' : id('in'), object: 'invoice', customer: sub.customer, currency: 'eur', billing_reason: raison, status: 'open', total, subtotal: total, starting_balance: av, ending_balance: apercu ? null : Math.min(0, total + av), amount_due: du, amount_paid: 0, created: s0(),
      discounts: sub.discounts.slice(), total_discount_amounts: [], parent: { type: 'subscription_details', subscription_details: { subscription: sub.id, metadata: clone(sub.metadata) } }, lines: { data: lignes, has_more: false }, hosted_invoice_url: 'https://invoice.stripe.com/i/banc' };
  }
  function encaisser(f) {
    const c = S.clients[f.customer];
    c.balance = f.ending_balance;
    if (f.amount_due > 0 && f.amount_due < 50) { c.balance += f.amount_due; f.amount_due = 0; }   // sous le minimum : reporté
    f.amount_paid = f.amount_due; f.status = 'paid'; f.paiement = f.amount_due ? 'succeeded' : null; f.pi = id('pi');
    evt('invoice.paid', f);
  }
  // Tente la carte. true = payé.
  function tenter(f) {
    S.factures[f.id] = f;
    const carte = S.carte[f.customer] || 'ok';
    if (f.amount_due === 0 || carte === 'ok') { encaisser(f); return true; }
    f.pi = id('pi'); f.paiement = carte === '3ds' ? 'requires_action' : 'requires_payment_method'; f.attempt_count = 1;
    evt('invoice.payment_failed', f); return false;
  }
  const maj = (sub) => evt('customer.subscription.updated', vue(sub));
  const vue = (sub) => { const x = clone(sub); x.items.data[0].price = P(x.items.data[0].price.id); return x; };
  const developpe = (sub, u) => { const x = vue(sub); if (/expand/.test(u) && /discounts/.test(u)) x.discounts = remisesDe(sub).map(clone); return x; };
  const appliquer = (sub, pr, periode) => { const it = item(sub); it.price = pr; [it.current_period_start, it.current_period_end] = periode; };
  const oubliePending = (sub) => { if (!sub.pending_update) return; const f = S.factures[sub.pending_update.facture]; if (f && f.status === 'open') f.status = 'void'; delete sub.pending_update; };
  function creerSub(client, pr, metadata, coupon) {
    const sub = { id: id('sub'), object: 'subscription', customer: client, status: 'active', schedule: null, created: s0(), cancel_at_period_end: false, cancel_at: null, metadata: clone(metadata), discounts: [], items: { data: [{ id: id('si'), quantity: 1, price: pr, current_period_start: s0(), current_period_end: plusUn(s0(), pr.recurring.interval) }] } };
    if (coupon) poserRemise(sub, coupon);
    S.subs[sub.id] = sub; return sub;
  }
  const poserRemise = (sub, c) => { const d = { id: id('di'), object: 'discount', coupon: coupons[c], start: s0(), end: null, subscription: sub.id }; S.remises[d.id] = d; sub.discounts = [d.id]; };

  function stripe(meth, chemin, f, u) {
    const err = (message, status = 400, plus = {}) => [{ error: { message, ...plus } }, status];
    let x;
    if (chemin === 'prices') { const k = (/lookup_keys(?:\[\d*\]){1,2}=([a-z_]+)/.exec(u) || [])[1]; return [{ data: prix.filter((p) => p.lookup_key === k) }]; }
    if ((x = /^prices\/(.+)$/.exec(chemin))) return P(x[1]) ? [P(x[1])] : err('No such price', 404);
    if ((x = /^coupons\/(.+)$/.exec(chemin))) return coupons[x[1]] ? [coupons[x[1]]] : err('No such coupon', 404);
    if (chemin === 'customers' && meth === 'GET') { const e = (/[?&]email=([^&]+)/.exec(u) || [])[1]; return [{ data: Object.values(S.clients).filter((c) => c.email === e) }]; }
    if (chemin === 'customers') { const c = { id: id('cus'), email: f.email, metadata: f.metadata || {}, balance: 0 }; S.clients[c.id] = c; return [c]; }
    if ((x = /^customers\/([^/]+)$/.exec(chemin))) return S.clients[x[1]] ? [S.clients[x[1]]] : err('No such customer', 404);
    if (chemin === 'checkout/sessions' && meth === 'GET') return [{ data: Object.values(S.sessions) }];
    if (chemin === 'checkout/sessions') { const c = { id: id('cs'), object: 'checkout.session', mode: 'subscription', status: 'open', customer: f.customer, client_reference_id: f.client_reference_id, metadata: f.metadata || {}, created: s0(), demande: f, url: 'https://checkout.stripe.com/c/banc' }; S.sessions[c.id] = c; return [c]; }
    if ((x = /^checkout\/sessions\/([^/]+)\/expire$/.exec(chemin))) { S.sessions[x[1]].status = 'expired'; return [S.sessions[x[1]]]; }
    if (chemin === 'invoice_payments') { const i = (/[?&]invoice=([^&]+)/.exec(u) || [])[1], fa = S.factures[i]; const pi = fa && fa.pi ? (/expand/.test(u) ? { id: fa.pi, status: fa.paiement } : fa.pi) : null; return [{ data: pi ? [{ status: fa.status === 'paid' ? 'paid' : 'open', payment: { type: 'payment_intent', payment_intent: pi } }] : [] }]; }
    if (chemin === 'invoices/create_preview') {
      if (S.apercuKO) return err('panne', 500);
      const sub = S.subs[f.subscription], d = f.subscription_details || {}, pr = P((liste(d.items)[0] || {}).price);
      if (!sub || !pr) return err('invalid preview');
      const c = calcul(sub, pr, { date: Number(d.proration_date) || s0(), ancre: d.billing_cycle_anchor });
      if (c.erreur) return err(c.erreur);
      const l = c.lignes.slice();
      if (S.apercuAvecRenouvellement) l.push(ligne(sub, pr, pr.unit_amount, c.periode[1], plusUn(c.periode[1], pr.recurring.interval), false));
      return [facture(sub, l, 'upcoming', { apercu: true })];
    }
    if ((x = /^invoices\/([^/]+)\/void$/.exec(chemin))) { const fa = S.factures[x[1]]; if (!fa || fa.status !== 'open') return err('not open'); fa.status = 'void'; for (const s of Object.values(S.subs)) if (s.pending_update && s.pending_update.facture === fa.id) { delete s.pending_update; maj(s); } return [fa]; }
    if ((x = /^invoices\/([^/]+)$/.exec(chemin))) return S.factures[x[1]] ? [S.factures[x[1]]] : err('No such invoice', 404);
    if (chemin === 'invoices') return [{ data: Object.values(S.factures) }];
    if (chemin === 'refunds') return [{ id: id('re') }];
    if (chemin === 'subscriptions') { const c = (/[?&]customer=([^&]+)/.exec(u) || [])[1]; return [{ data: Object.values(S.subs).filter((s) => s.customer === c).map(vue) }]; }
    if ((x = /^subscriptions\/([^/]+)$/.exec(chemin))) {
      const sub = S.subs[x[1]]; if (!sub) return err('No such subscription', 404);
      if (meth === 'GET') return [developpe(sub, u)];
      if (meth === 'DELETE') { sub.status = 'canceled'; evt('customer.subscription.deleted', vue(sub)); return [vue(sub)]; }
      if ((f.cancel_at_period_end != null || f.cancel_at != null) && sub.schedule) return err('The subscription is managed by the subscription schedule, and updating any cancelation behavior directly is not allowed.');
      if (f.cancel_at_period_end != null) { sub.cancel_at_period_end = f.cancel_at_period_end === 'true'; if (sub.cancel_at_period_end) sub.cancel_at = item(sub).current_period_end; }
      if (f.cancel_at === '') { sub.cancel_at = null; sub.cancel_at_period_end = false; }
      else if (f.cancel_at_period_end === 'false' && !S.parDate.has(sub.id)) sub.cancel_at = null;
      if (f.cancel_at === '') S.parDate.delete(sub.id);
      for (const [k, v] of Object.entries(f.metadata || {})) { if (v === '') delete sub.metadata[k]; else sub.metadata[k] = v; }
      if (f.discounts === '') sub.discounts = []; else if (f.discounts) poserRemise(sub, liste(f.discounts)[0].coupon);
      const it = liste(f.items)[0];
      if (it) {
        const pr = P(it.price); oubliePending(sub);
        const c = calcul(sub, pr, { date: Number(f.proration_date) || s0(), ancre: f.billing_cycle_anchor });
        if (c.erreur) return err(c.erreur);
        const fa = facture(sub, f.proration_behavior === 'always_invoice' ? c.lignes : [], 'subscription_update');
        const paye = tenter(fa); sub.latest_invoice = fa.id;
        if (!paye && f.payment_behavior === 'pending_if_incomplete') sub.pending_update = { expires_at: s0() + 23 * 3600, subscription_items: [{ price: pr.id }], facture: fa.id, periode: c.periode };
        else appliquer(sub, pr, c.periode);
        maj(sub); const v = vue(sub); v.latest_invoice = clone(fa); return [v];
      }
      maj(sub); return [vue(sub)];
    }
    if (chemin === 'subscription_schedules') {
      const sub = S.subs[f.from_subscription];
      if (S.calendrierKO) return err('panne', 500);
      if (sub.schedule) return err('You cannot migrate a subscription that is already attached to a schedule');
      const c = { id: id('sub_sched'), object: 'subscription_schedule', subscription: sub.id, status: 'active', current_phase: { start_date: item(sub).current_period_start, end_date: item(sub).current_period_end }, phases: [{ start_date: item(sub).current_period_start, end_date: item(sub).current_period_end, items: [{ price: item(sub).price.id }], metadata: {}, discounts: [] }] };
      S.calendriers[c.id] = c; sub.schedule = c.id; return [c];
    }
    if ((x = /^subscription_schedules\/([^/]+)(\/release)?$/.exec(chemin))) {
      const c = S.calendriers[x[1]]; if (!c) return err('No such schedule', 404);
      if (x[2]) { if (c.status !== 'active') return err('released'); c.status = 'released'; S.subs[c.subscription].schedule = null; return [c]; }
      if (meth === 'POST') { let av = null; c.phases = liste(f.phases).map((p) => { const r = { start_date: Number(p.start_date) || av, end_date: Number(p.end_date) || null, items: liste(p.items).map((i) => ({ price: i.price })), metadata: p.metadata || {}, discounts: liste(p.discounts).map((d) => d.discount) }; av = r.end_date; return r; }); return [c]; }
      return [/expand/.test(u) ? { ...c, phases: c.phases.map((p) => ({ ...p, items: p.items.map((i) => ({ price: P(i.price) })) })) } : c];
    }
    if (chemin === 'billing_portal/configurations') { if (meth === 'GET') return [{ data: S.configs }]; const c = { id: id('bpc'), metadata: f.metadata || {} }; S.configs.push(c); return [c]; }
    if (chemin === 'billing_portal/sessions') return [{ url: 'https://billing.stripe.com/p/banc' }];
    if (chemin === 'payment_methods' || chemin === 'transfers' || chemin === 'webhook_endpoints') return [{ data: [] }];
    return err('inconnu ' + chemin, 404);
  }
  S.parDate = new Set();

  // ── Les gestes hors de VRM ─────────────────────────────────────────────────────────────────────────────────────────
  S.payer = (url) => {
    const c = Object.values(S.sessions).filter((x) => x.status === 'open').pop(); if (!c) throw new Error('aucune session ouverte');
    const d = c.demande, pr = P(liste(d.line_items)[0].price), r = liste(d.discounts)[0];
    const sub = creerSub(c.customer, pr, d.subscription_data.metadata, r && r.coupon);
    const fa = facture(sub, [ligne(sub, pr, pr.unit_amount, item(sub).current_period_start, item(sub).current_period_end, false)], 'subscription_create');
    evt('customer.subscription.created', vue(sub)); tenter(fa); sub.latest_invoice = fa.id;
    for (const di of sub.discounts.slice()) if (S.remises[di].coupon.duration === 'once') sub.discounts = sub.discounts.filter((y) => y !== di);
    Object.assign(c, { status: 'complete', subscription: sub.id, invoice: fa.id, consent: { terms_of_service: 'accepted' }, amount_total: fa.amount_paid, customer_details: { address: { country: 'FR' }, tax_ids: [] } });
    evt('checkout.session.completed', c); maj(sub);
    return { sub, facture: fa };
  };
  // Il confirme un paiement en attente (3-D Secure) sur la page de la facture.
  S.confirmer = (subId) => { const sub = S.subs[subId], pu = sub.pending_update, fa = S.factures[pu.facture]; encaisser(fa); appliquer(sub, P(pu.subscription_items[0].price), pu.periode); delete sub.pending_update; maj(sub); return fa; };
  // Il résilie sur la page de Stripe : en facturation « flexible », une DATE.
  S.resilierPortail = (subId) => { const sub = S.subs[subId]; sub.cancel_at = item(sub).current_period_end; sub.cancel_at_period_end = false; S.parDate.add(subId); maj(sub); };
  S.rembourser = (factureId) => { const fa = S.factures[factureId]; evt('charge.refunded', { id: id('ch'), object: 'charge', customer: fa.customer, payment_intent: fa.pi, invoice: factureId, amount: fa.amount_paid, amount_refunded: fa.amount_paid, refunded: true }); };
  // Le temps passe : renouvellements, descentes, fins, demandes en attente périmées.
  S.avancer = (jours) => {
    const but = s0() + Math.round(jours * JOUR);
    for (;;) {
      const vifs = Object.values(S.subs).filter((s) => ['active', 'past_due'].includes(s.status));
      const dates = vifs.flatMap((s) => [item(s).current_period_end, s.pending_update ? s.pending_update.expires_at : Infinity]).filter((t) => t <= but);
      if (!dates.length) break;
      const t = Math.min(...dates); decalage += (t - s0()) * 1000 + 1000;
      for (const sub of vifs) {
        if (sub.pending_update && sub.pending_update.expires_at <= t) { oubliePending(sub); evt('customer.subscription.pending_update_expired', vue(sub)); }
        const it = item(sub); if (it.current_period_end > t) continue;
        oubliePending(sub);
        if (sub.cancel_at_period_end || (sub.cancel_at && sub.cancel_at <= t)) { sub.status = 'canceled'; evt('customer.subscription.deleted', vue(sub)); continue; }
        const c = sub.schedule ? S.calendriers[sub.schedule] : null;
        if (c && c.phases[1] && c.phases[1].start_date <= t) { it.price = P(c.phases[1].items[0].price); sub.discounts = c.phases[1].discounts.slice(); Object.assign(sub.metadata, c.phases[1].metadata); c.status = 'released'; sub.schedule = null; }
        const deb = it.current_period_end; it.current_period_start = deb; it.current_period_end = plusUn(deb, it.price.recurring.interval);
        const fa = facture(sub, [ligne(sub, it.price, it.price.unit_amount, deb, it.current_period_end, false)], 'subscription_cycle');
        evt('invoice.created', { ...fa, status: 'draft' });
        sub.status = tenter(fa) ? 'active' : 'past_due'; sub.latest_invoice = fa.id; maj(sub);
      }
    }
    decalage += Math.max(0, but - s0()) * 1000;
  };
  // La carte est changée et la facture due réglée.
  S.regler = (subId) => { const sub = S.subs[subId]; S.carte[sub.customer] = 'ok'; const fa = S.factures[sub.latest_invoice]; if (fa.status === 'open') { encaisser(fa); sub.status = 'active'; maj(sub); } };
  S.derniereFacture = (subId) => S.factures[S.subs[subId].latest_invoice];

  // ── La base et l'aiguillage ────────────────────────────────────────────────────────────────────────────────────────
  const acces = (o) => { if (o === B.PROP) return true; const a = m.abos[o], e = m.essais[o]; if (e && Date.parse(e.debut) <= Date.now() && Date.now() < Date.parse(e.fin)) return true; return !!a && (['active', 'trialing'].includes(a.statut) || (a.statut === 'past_due' && (!a.impaye_depuis || Date.now() - Date.parse(a.impaye_depuis) < 14 * JOUR * 1e3))); };
  m.acces = acces;
  m.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url)), meth = String(o.method || 'GET').toUpperCase(), h = o.headers || {};
    const qui = m.jetons[String(h.Authorization || h.authorization || '').replace('Bearer ', '')], owner = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
    const j = () => { try { return JSON.parse(o.body || '{}'); } catch (_) { return {}; } };
    if (u.startsWith('https://api.stripe.com/v1/')) {
      if (S.panne) return rep({ error: { message: 'panne' } }, 500);
      const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0], cle = h['Idempotency-Key'];
      if (meth !== 'GET' && chemin !== 'invoices/create_preview') S.ecritures.push({ meth, chemin, corps: lireForm(o.body) });
      if (cle && S.idem.has(cle)) { const v = S.idem.get(cle); return v.corps === String(o.body || '') ? rep(v.r, v.status) : rep({ error: { type: 'idempotency_error', message: 'idempotency' } }, 400); }
      const [r, status = 200] = stripe(meth, chemin, lireForm(o.body), u);
      if (cle && status < 500) S.idem.set(cle, { corps: String(o.body || ''), r: clone(r), status });
      return rep(r, status);
    }
    if (u.includes('/rpc/vrm_acces_pour')) return rep(acces(j().u));
    if (u.includes('/rpc/vrm_acces')) return qui ? rep({ obligatoire: true, proprietaire: qui.id === B.PROP, acces: acces(qui.id), lecture: true }) : rep({}, 401);
    if (u.includes('/rpc/vrm_compte_offre_prendre')) return rep(1);
    if (u.includes('/rpc/vrm_quota_prendre')) return rep(1);
    if (u.includes('/rpc/vrm_lancement_place')) { const o1 = j().p_owner; if (m.rangs[o1] == null) m.rangs[o1] = Object.keys(m.rangs).length + (m.rangDepart || 200); return rep(m.rangs[o1] <= 100 ? m.rangs[o1] : null); }
    if (u.includes('/rest/v1/offre_lancement')) return rep([], 200, { 'content-range': `0-0/${(m.rangDepart || 200) - 1}` });
    if (u.includes('/rest/v1/essais_sans_carte')) { if (meth === 'POST') { const l = j()[0]; if (m.essais[l.owner]) return rep({}, 409); m.essais[l.owner] = l; return rep('', 201); } return rep(m.essais[owner] ? [m.essais[owner]] : []); }
    if (u.includes('/rest/v1/essais_gratuits')) return meth === 'POST' ? rep([], 201) : rep([]);
    return base(url, o);
  };
  S.prixId = (plan, iv = 'month') => `price_${plan}_${iv}`;
  return { m, S };
}
module.exports = { monde, JOUR, B, remettreHeure: () => { decalage = 0; } };
