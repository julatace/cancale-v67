// ════════════════════════════════════════════════════════════════════════════
//  LE MONDE DU PAIEMENT, COMPLÉTÉ POUR LES OFFRES (24 déc., extrait tel quel de scripts/bancs/offre-999-parcours.cjs pour être
//  partagé avec scripts/bancs/parcours-client.cjs) : ce que la vraie base a et que scripts/_monde-paiement.cjs n'a pas
//  (063 essai sans carte, 064 places, 065 places libérées, quotas du Gratuit) et le changement d'offre chez Stripe.
//  Aucune donnée réelle, aucun hôte réel.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const { SERVICE } = require('./_monde-paiement.cjs');
const rep = (corps, status = 200) => new Response(corps === null || status === 204 ? null : typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const formulaire = (s) => { const o = {}; for (const [k, v] of new URLSearchParams(s || '')) o[k] = v; return o; };

// ── LE MONDE, COMPLÉTÉ : ce que la vraie base a et que le monde du paiement n'a pas (063 essai sans carte, 064 places,
//    065 places libérées, quotas du Gratuit), et le changement d'offre chez Stripe (le prix de l'article change).
function completerMonde(M) {
  const X = { essais: {}, places: {}, liberations: [], quotas: {}, cles: new Set(), supprimes: 0, appelsIa: 0 };
  M.x = X;
  const avant = M.fetch;
  const essaiVivant = (id) => { const e = X.essais[id]; return !!(e && Date.parse(e.debut) <= Date.now() && Date.now() < Date.parse(e.fin)); };
  M.fetch = async (url, opts = {}) => {
    const brut = String(url), u = decodeURIComponent(brut), m = opts.method || 'GET', h = opts.headers || {};
    const service = String(h.apikey || '') === SERVICE && !h.Authorization;
    const corps = () => { try { return JSON.parse(opts.body || 'null'); } catch (_) { return null; } };
    const owner = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
    if (/\/rest\/v1\//.test(u) && m === 'DELETE') X.supprimes++;
    // L'e-mail confirmé (l'essai l'exige) : la vraie forme de /auth/v1/user.
    if (u.includes('/auth/v1/user')) { const r = await avant(url, opts); if (r.status !== 200) return r; const j = await r.json(); return rep({ ...j, email_confirmed_at: '2026-12-01T00:00:00Z' }); }
    // `vrm_acces` : l'essai sans carte ouvre la base (migration 068 : `vrm_acces_pour` n'exclut plus l'essai à 9,99 €).
    if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) {
      const r = await avant(url, opts); if (r.status !== 200) return r; const j = await r.json();
      const moi = M.users[String(h.Authorization || h.authorization || '').replace('Bearer ', '')];
      return rep(moi && essaiVivant(moi.id) ? { ...j, acces: true } : j);
    }
    if (u.includes('/rest/v1/essais_sans_carte')) {
      if (!service) return rep({ message: 'RLS' }, 403);
      if (m === 'POST') { const l = (corps() || [])[0]; if (!l || X.essais[l.owner]) return rep({ code: '23505' }, 409); X.essais[l.owner] = l; return rep('', 201); }
      return rep(owner && X.essais[owner] ? [X.essais[owner]] : []);
    }
    // 064 : la MÊME règle que `vrm_compte_offre_prendre` (le rang gardé s'il existe ; -1 au-delà ; jamais une place volée).
    if (u.includes('/rest/v1/rpc/vrm_compte_offre_prendre')) {
      if (!service) return rep({ message: 'permission denied' }, 403);
      const c = corps() || {}; const k = `${c.p_owner}|${c.p_plateforme}`; const l = X.places[k] || (X.places[k] = []);
      const moi = l.find((x) => x.compte === String(c.p_compte));
      if (moi) return rep(moi.rang <= c.p_plafond ? moi.rang : -1);
      if (l.length >= c.p_plafond) return rep(-1);
      l.push({ compte: String(c.p_compte), rang: l.length + 1, cree: new Date().toISOString() });
      return rep(l.length);
    }
    if (u.includes('/rest/v1/comptes_offre_liberations')) return service ? rep(X.liberations.filter((x) => x.owner === owner)) : rep({}, 403);
    if (u.includes('/rest/v1/comptes_offre')) {
      if (!service) return rep({}, 403);
      if (m === 'DELETE') { for (const k of Object.keys(X.places)) if (!owner || k.startsWith(owner + '|')) delete X.places[k]; return rep('', 204); }
      const pf = (/plateforme=eq\.([a-z]+)/.exec(u) || [])[1] || 'vinted';
      return rep((X.places[`${owner}|${pf}`] || []).map((x) => ({ ...x })));
    }
    if (u.includes('/rest/v1/rpc/vrm_quota_prendre')) {
      if (!service) return rep({ message: 'permission denied' }, 403);
      const c = corps() || {}, k = `${c.p_owner}|${c.p_action}|${c.p_periode}`, n = X.quotas[k] || 0;
      if (c.p_cle && X.cles.has(`${k}|${c.p_cle}`)) return rep(n);
      if (n >= c.p_plafond) return rep(-1);
      X.quotas[k] = n + 1; if (c.p_cle) X.cles.add(`${k}|${c.p_cle}`);
      return rep(n + 1);
    }
    if (u.includes('/rest/v1/quotas_gratuits')) {
      if (!service) return rep({}, 403);
      return rep(Object.entries(X.quotas).filter(([k]) => k.startsWith(owner + '|')).map(([k, n]) => { const [, action, periode] = k.split('|'); return { action, periode, n }; }));
    }
    // Stripe : changer d'offre = changer le PRIX de l'article (api/compte.js `changerPlan`), Stripe prévient par webhook.
    const sx = /^https:\/\/api\.stripe\.com\/v1\/subscriptions\/([^/?]+)$/.exec(brut.split('?')[0]);
    if (sx && m === 'POST') {
      const f = formulaire(opts.body || ''); const s = M.stripe.subs[decodeURIComponent(sx[1])];
      if (s && f['items[0][price]']) {
        const p = M.stripe.prix.find((x) => x.id === f['items[0][price]']);
        if (!p) return rep({ error: { message: 'No such price' } }, 400);
        s.items.data[0].price = p;
        for (const [kk, v] of Object.entries(f)) { const mm = /^metadata\[(.+)\]$/.exec(kk); if (mm) s.metadata[mm[1]] = v; }
        M.file.push(['customer.subscription.updated', JSON.parse(JSON.stringify(s))]);
        return rep(s);
      }
    }
    // (24 déc.) LA DESCENTE À LA FIN DE LA PÉRIODE (23 déc., lancement — Julien : « si je redescends, je perds ce que j'avais » :
    // la descente part à la fin de la période payée, par un calendrier Stripe — api/_lib/changement-offre.js). Le calendrier, à la
    // forme de Stripe (`subscription_schedules`) : créé depuis l'abonnement, ses deux phases posées, relâché ; `X.finDePeriode()`
    // joue la bascule de Stripe (la 2e phase : son prix et ses metadata) et la prévient par webhook.
    X.calendriers = X.calendriers || {};
    const chemin = brut.split('?')[0];
    if (chemin === 'https://api.stripe.com/v1/subscription_schedules' && m === 'POST') {
      const f = formulaire(opts.body || ''); const s = M.stripe.subs[f.from_subscription];
      if (!s) return rep({ error: { message: 'No such subscription' } }, 400);
      if (s.schedule) return rep({ error: { message: 'You cannot migrate a subscription that is already attached to a schedule' } }, 400);
      const id = M.id('sub_sched'), debut = Math.floor(Date.now() / 1000) - 864e2, fin = s.items.data[0].current_period_end;
      X.calendriers[id] = { id, object: 'subscription_schedule', subscription: s.id, status: 'active', current_phase: { start_date: debut, end_date: fin }, phases: [{ start_date: debut, end_date: fin, items: [{ price: s.items.data[0].price.id, quantity: 1 }] }] };
      s.schedule = id;
      return rep(X.calendriers[id]);
    }
    const cx = /^https:\/\/api\.stripe\.com\/v1\/subscription_schedules\/([^/]+)(\/release)?$/.exec(chemin);
    if (cx) {
      const c = X.calendriers[decodeURIComponent(cx[1])];
      if (!c) return rep({ error: { message: 'No such subscription_schedule' } }, 404);
      if (cx[2] && m === 'POST') { c.status = 'released'; const s = M.stripe.subs[c.subscription]; if (s && s.schedule === c.id) s.schedule = null; return rep(c); }
      if (m === 'POST') {
        const f = formulaire(opts.body || '');
        const phases = [];
        for (const [k, v] of Object.entries(f)) {
          const mm = /^phases\[(\d+)\]\[(.+)\]$/.exec(k); if (!mm) continue;
          const i = Number(mm[1]); phases[i] = phases[i] || { items: [], metadata: {} };
          let q;
          if ((q = /^items\]\[(\d+)\]\[price$/.exec(mm[2])) || (q = /^items\[(\d+)\]\[price$/.exec(mm[2]))) phases[i].items[Number(q[1])] = { price: v, quantity: 1 };
          else if ((q = /^metadata\]\[(.+)$/.exec(mm[2])) || (q = /^metadata\[(.+)$/.exec(mm[2]))) phases[i].metadata[q[1].replace(/\]$/, '')] = v;
          else if (mm[2] === 'start_date' || mm[2] === 'end_date') phases[i][mm[2]] = Number(v);
        }
        if (phases.length < 2 || !phases[1].items[0] || !M.stripe.prix.find((x) => x.id === phases[1].items[0].price)) return rep({ error: { message: 'phases invalides' } }, 400);
        c.phases = phases;
        return rep(c);
      }
      return rep(c);
    }
    return avant(url, opts);
  };
  X.finDePeriode = (subId) => {
    const s = M.stripe.subs[subId]; const c = s && s.schedule ? X.calendriers[s.schedule] : null;
    if (!c || !c.phases[1]) return false;
    const p = M.stripe.prix.find((x) => x.id === c.phases[1].items[0].price);
    s.items.data[0].price = p;
    s.items.data[0].current_period_end = Math.floor(Date.now() / 1000) + 30 * 86400;
    Object.assign(s.metadata, c.phases[1].metadata);
    c.status = 'released'; s.schedule = null;
    M.file.push(['customer.subscription.updated', JSON.parse(JSON.stringify(s))]);
    return true;
  };
  return X;
}

module.exports = { completerMonde };
