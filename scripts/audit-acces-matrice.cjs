// ════════════════════════════════════════════════════════════════════════════
//  QUI A LE DROIT À QUOI — LA MATRICE FIGÉE (26 déc. 2026, acces-matrice)
//  Le tableau lisible : docs/passation/2026-12-26-acces-matrice.md.
// ════════════════════════════════════════════════════════════════════════════
//  Chaque situation d'un client (gratuit, essais, 9,99, 19,99, 24,99, impayé, résilié, expiré, plan pas lu, propriétaire) est
//  JOUÉE, rien n'est recopié de la règle :
//    · le SERVEUR : le VRAI api/compte.js (webhook Stripe SIGNÉ, `mode=abonnement`, `mode=permis`, `mode=lignes-geste`), le VRAI
//      api/ebay.js (sa porte d'offre), le VRAI api/ai.js?mode=en-ligne (droits du mois), la règle du widget ;
//    · l'APP : les vraies fonctions de src/abonnement/ nourries de la réponse de `mode=abonnement` ;
//    · l'EXTENSION : le vrai background.js (scripts/_fond-vm.cjs), dont chaque demande va à ce même api/compte.js.
//  Supabase et Stripe sont simulés (scripts/_banc-abonnements.cjs) ; l'accès de la base suit `vrm_regle_acces` (006) et
//  l'essai (068). Aucune donnée réelle, aucun appel réel.
//    node scripts/audit-acces-matrice.cjs              la matrice et les transitions
//    node scripts/audit-acces-matrice.cjs --tableau    imprime le tableau lu (Markdown)
//    node scripts/audit-acces-matrice.cjs --mutation   chaque règle réaffaiblie doit rendre l'audit ROUGE
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const path = require('path');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const B = require('./_banc-abonnements.cjs');
const { faireFond } = require('./_fond-vm.cjs');

// ── LA MATRICE ATTENDUE ─────────────────────────────────────────────────────────────────────────────────────────────
// o = ouvert · - = fermé · q = compté (quota du Gratuit) · ? = refusé le temps d'une lecture ratée (« réessaie »)
const SITUATIONS = ['gratuit', 'essai-999-vinted', 'essai-1999-ebay', '999-vinted', '999-ebay', '1999-vinted', '1999-ebay', '2499', 'impaye', 'impaye-15j', 'resilie-paye', 'expire', 'plan-inconnu', 'ligne-pas-lue', 'proprietaire'];
//                                   grat e9v e19e 9v  9e 19v 19e 24  imp i15 res exp inc pas pro
const MATRICE = {
  // Serveur, un geste de l'extension sur Vinted (`mode=permis`)
  'vinted.republier':                 'q o - o - o - o o q o q o ? o',
  'vinted.favori':                    'q o - o - o - o o q o q o ? o',
  'vinted.offre-acceptee-seule':      'q o - o - o - o o q o q o ? o',
  'vinted.negocier-par-paliers':      '- - - - - o - o o - o - o ? o',
  'vinted.baisse-de-prix':            '- o - o - o - o o - o - o ? o',
  'vinted.automatisation':            '- o - o - o - o o - o - o ? o',
  'vinted.geste-a-la-main':           'o o - o - o - o o o o o o ? o',
  'vinted.relier-un-achat':           '- - - - - o - o o - o - o ? o',
  // Un bordereau n'est jamais refusé (obligation d'envoi), même pour l'autre site ; seule une lecture ratée fait réessayer.
  'vinted.bordereau':                 'o o o o o o o o o o o o o ? o',
  'filigrane':                        '- - o - - o o o o - o - o ? o',
  'bots-achat':                       '- - o - - o o o o - o - o ? o',
  // Serveur, les sites
  'site.vinted':                      'o o - o - o - o o o o o o ? o',
  'site.ebay':                        '- - o - o - o o - - - - o ? o',
  'site.leboncoin':                   '- - - - - - - - - - - - - - o',
  'site.vestiaire':                   '- - - - - - - - - - - - - - o',
  // Serveur, la route eBay
  'ebay.geste':                       '- - o - o - o o - - - - o ? o',
  'ebay.automatisation':              '- - o - - - o o - - - - o ? o',
  'ebay.fiche-acheteur':              '- - o - - - o o - - - - o ? o',
  'ebay.analyses':                    '- - o - - - o o - - - - o ? o',
  'ebay.moteur-de-fond':              '- - o - - - o o - - - - o o o',
  // Serveur, l'IA en ligne (abonné PAYÉ : jamais pendant l'essai ni un impayé)
  'ia.annonce':                       '- - - o o o o o - - o - - ? o',
  'ia.reponse':                       '- - - - - o o o - - o - - ? o',
  // « À distance » (Vinted) : la commande acceptée à l'entrée — par la route, ou l'écriture directe d'une offre complète (sur une
  // offre eBay, l'ordinateur la refuse ensuite : `extension.republier`)
  'distance':                         '- o o o - o o o o - o - o o o',
  // Le widget de l'iPhone (accès, portée, sommes)
  'widget':                           '- - o - o o o o o - o - o o o',
  'widget.sommes':                    '- - o - - o o o o - o - o o o',
  // L'app, d'après la réponse de `mode=abonnement`
  'app.ventes':                       'o - o - o o o o o o o o o o o',
  'app.stock':                        '- - o - - o o o o - o - o o o',   // réponse ratée : l'écran reste (un abonné n'est pas bridé), le serveur décide
  'app.sommes':                       '- - o - - o o o o - o - o - o',
  'app.site-vinted':                  'o o - o - o - o o o o o o o o',
  'app.site-ebay':                    '- - o - o - o o - - - - o o o',
  // L'extension : ce qu'elle fait avant un geste, l'offre qu'elle affiche
  'extension.republier':              'o o - o - o - o o o o o o - o',
  'extension.automatisation':         '- o - o - o - o o - o - o - o',
  'extension.ebay':                   '- - o - o - o o - - - - o - o',
  'extension.offre-lue':              'o o o o o o o o o o o o - - o',
};

const T = Math.floor(Date.now() / 1000), JOUR = 86400;
const CLES = { extension: 'vrm_extension_mensuel', pro: 'vrm_toutes_mensuel', illimite: 'vrm_illimite_mensuel' }, PRIX = { extension: 999, pro: 1999, illimite: 2499 };
const prix = (p) => (CLES[p] ? { id: 'price_' + p, active: true, lookup_key: CLES[p], unit_amount: PRIX[p], currency: 'eur', recurring: { interval: 'month', interval_count: 1 } }
  : { id: 'price_inconnu', active: true, lookup_key: null, unit_amount: 1234, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } });
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });

// Le monde du banc, complété : l'accès de la base (006 + 068), l'essai sans carte, les places, les quotas, les prix.
function monde() {
  const m = B.monde(), base = m.fetch;
  Object.assign(m, { vinted: [], essais: {}, quotas: {}, ligneKO: new Set(), monteeKO: false, moteur: [] });
  const acces = (id) => {
    if (id === B.PROP || m.obligatoire === false) return true;
    const a = m.abos[id], e = m.essais[id];
    if (e && Date.parse(e.debut) <= Date.now() && Date.now() < Date.parse(e.fin)) return true;
    if (!a) return false;
    return ['active', 'trialing'].includes(a.statut) || (a.statut === 'past_due' && (!a.impaye_depuis || Date.now() - Date.parse(a.impaye_depuis) < 14 * JOUR * 1e3));
  };
  m.fetch = async (url, o = {}) => {
    const brut = String(url), u = decodeURIComponent(brut), meth = String(o.method || 'GET').toUpperCase(), h = o.headers || {};
    const qui = m.jetons[String(h.Authorization || h.authorization || '').replace('Bearer ', '')];
    const corps = () => { try { return JSON.parse(o.body || '{}'); } catch (_) { return {}; } };
    const owner = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
    if (u.includes('/rest/v1/vrm_reglages?cle=eq.abonnement_obligatoire')) return m.reglageKO ? rep('<html>522</html>', 522) : rep([{ valeur: m.obligatoire === false ? '0' : '1' }]);
    if (u.includes('/rpc/vrm_acces_pour')) return rep(acces(corps().u));
    if (u.includes('/rpc/vrm_acces')) return qui ? rep({ obligatoire: m.obligatoire, proprietaire: qui.id === B.PROP, acces: acces(qui.id), lecture: true }) : rep({}, 401);
    if (u.includes('/rpc/vrm_compte_offre_prendre')) return rep(1);
    if (u.includes('/rpc/vrm_quota_prendre')) { const c = corps(), k = [c.p_owner, c.p_action, c.p_periode].join('|'); const n = m.quotas[k] || 0; if (n >= c.p_plafond) return rep(-1); m.quotas[k] = n + 1; return rep(n + 1); }
    if (u.includes('/rpc/vrm_ecritures_prendre')) return rep(1);
    { const v = /vinted_accounts\?vinted_user_id=eq\.(\d+)/.exec(u); if (v && meth === 'GET') return rep(m.vinted.filter((x) => x.vinted_user_id === v[1])); }
    if (u.includes('/rest/v1/essais_gratuits') && meth === 'POST') { for (const l of [].concat(corps())) if (!m.essais[l.cle]) m.essais[l.cle] = l; return rep('', 201); }
    { const g = /essais_gratuits\?cle=eq\.([\w:-]+)/.exec(u); if (g) return rep(m.essais[g[1]] ? [{ owner: m.essais[g[1]].owner }] : []); }
    if (u.includes('/rest/v1/essais_sans_carte')) return rep(m.essais[owner] ? [m.essais[owner]] : []);
    if (u.includes('/rest/v1/abonnements') && meth === 'GET' && (m.ligneKO.has(owner) || (qui && m.ligneKO.has(qui.id)))) return rep('<html>522</html>', 522);
    if (u.startsWith('https://api.stripe.com/v1/prices?')) { const k = (/lookup_keys\[\]=([a-z_]+)/.exec(u) || [])[1]; const p = Object.keys(CLES).find((x) => CLES[x] === k); return rep({ data: p ? [prix(p)] : [] }); }
    const s = /v1\/subscriptions\/([^/?]+)$/.exec(u);
    if (s && meth === 'POST') { const np = new URLSearchParams(o.body || '').get('items[0][price]'); if (np) { // (26 déc., ro-prorata) la FORME de Stripe : une carte refusée sous `pending_if_incomplete` rend 200 + `pending_update` (rien appliqué).
      if (m.monteeKO) return rep({ ...m.subs[s[1]], pending_update: { expires_at: T + 82800 }, latest_invoice: { id: 'in_refusee', status: 'open', hosted_invoice_url: 'https://invoice.stripe.com/i/banc' } }); m.subs[s[1]].items.data[0].price = prix(np.replace('price_', '')); return rep(m.subs[s[1]]); } }
    if (/v1\/invoice_payments/.test(u)) return rep({ data: [{ id: 'inpay_1', status: 'open', payment: { type: 'payment_intent', payment_intent: { id: 'pi_1', status: 'requires_payment_method' } } }] });
    if (/v1\/invoices\/in_refusee\/void/.test(u)) { m.annulee = true; return rep({ id: 'in_refusee', status: 'void' }); }
    // Les calendriers (descente prévue) : lus, créés depuis l'abonnement, puis leurs phases posées.
    const lc = /v1\/subscription_schedules(?:\/([^/?]+))?(?:\?.*)?$/.exec(u);
    if (lc && (lc[1] || meth === 'POST')) {
      const P = new URLSearchParams(o.body || ''); m.cal = m.cal || {};
      if (!lc[1]) { const id = 'sub_sched_remise', de = P.get('from_subscription'); m.subs[de].schedule = id; m.cal[id] = { id, subscription: de, status: 'active', current_phase: { start_date: T - JOUR, end_date: T + 20 * JOUR }, phases: [{ start_date: T - JOUR, end_date: T + 20 * JOUR, items: [{ price: m.subs[de].items.data[0].price.id }] }] }; return rep(m.cal[id]); }
      const cal = m.cal[lc[1]]; if (!cal) return rep({ error: { message: 'No such schedule' } }, 404);
      if (meth === 'POST' && P.get('phases[1][items][0][price]')) cal.phases = [cal.phases[0], { start_date: T + 20 * JOUR, items: [{ price: P.get('phases[1][items][0][price]') }], metadata: {} }];
      return rep(cal);
    }
    const c = /v1\/subscription_schedules\/([^/?]+)\/release/.exec(u);
    if (c) { for (const x of Object.values(m.subs)) if (x.schedule === c[1]) x.schedule = null; return rep({ id: c[1], status: 'released' }); }
    return base(url, o);
  };
  return m;
}

let N = 0;
function client(m, plan, site, plus = {}) {
  const n = ++N, id = plus.id || B.uid(n), j = `a.b.${n}`;
  m.jetons[j] = { id, email: `client${n}@exemple.test`, email_confirmed_at: '2026-12-01T00:00:00Z' };
  const c = { id, j, n, compte: String(700000 + n) };
  if (plan) c.sub = m.subs[`sub_${n}`] = { id: `sub_${n}`, object: 'subscription', customer: `cus_${n}`, status: 'active', current_period_end: T + 20 * JOUR, items: { data: [{ id: `si_${n}`, quantity: 1, price: prix(plan) }] },
    metadata: { owner: id, cgv_version: '2026-12-26.11', ...(CLES[plan] ? { vrm_plan: plan } : {}), ...(site ? { vrm_plateforme_solo: site } : {}) }, ...(plus.sub || {}) };
  return c;
}
const essai = (plan, plateforme) => ({ plan, plateforme, debut: new Date(Date.now() - 3600e3).toISOString(), fin: new Date(Date.now() + 40 * 3600e3).toISOString() });

async function poser(m, webhook, quoi) {
  const w = (c, type, objet, created) => webhook({ type, objet, created });
  const cree = async (...a) => { const c = client(m, ...a); await w(c, 'customer.subscription.created', c.sub, T - 100); return c; };
  switch (quoi) {
    case 'gratuit': return client(m, null);
    case 'essai-999-vinted': { const c = client(m, null); m.essais[c.id] = essai('extension', 'vinted'); return c; }
    case 'essai-1999-ebay': { const c = client(m, null); m.essais[c.id] = essai('pro', 'ebay'); return c; }
    case '999-vinted': return cree('extension', 'vinted');
    case '999-ebay': return cree('extension', 'ebay');
    case '1999-vinted': return cree('pro', 'vinted');
    case '1999-ebay': return cree('pro', 'ebay');
    case '2499': return cree('illimite', '');
    case 'impaye': { const c = await cree('pro', 'vinted'); c.sub.status = 'past_due'; await w(c, 'customer.subscription.updated', c.sub, T - 2 * JOUR + 200000); return c; }
    case 'impaye-15j': { const c = await cree('pro', 'vinted'); c.sub.status = 'past_due'; await w(c, 'customer.subscription.updated', c.sub, T - 50); m.abos[c.id].impaye_depuis = new Date(Date.now() - 15 * JOUR * 1e3).toISOString(); return c; }
    case 'resilie-paye': { const c = await cree('pro', 'vinted'); c.sub.cancel_at_period_end = true; await w(c, 'customer.subscription.updated', c.sub, T - 50); return c; }
    case 'expire': { const c = await cree('pro', 'vinted'); c.sub.status = 'canceled'; c.sub.current_period_end = T - 5 * JOUR; await w(c, 'customer.subscription.deleted', c.sub, T - 50); return c; }
    case 'plan-inconnu': return cree('autre', '');
    case 'ligne-pas-lue': { const c = await cree('pro', 'vinted'); m.ligneKO.add(c.id); return c; }
    case 'proprietaire': return client(m, null, '', { id: B.PROP });
    default: throw new Error(quoi);
  }
}

const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; r.send = (x) => { r.corps = x; return r; }; return r; };
const importer = (f) => import('file://' + path.join(RACINE, f));

(async () => {
  if (process.argv.includes('--mutation') || process.argv.includes('--prouve')) return muter();
  const m = monde();
  const { appel, webhook } = await B.charger(RACINE, m);
  process.env.EBAY_CLIENT_ID = 'banc'; process.env.EBAY_CLIENT_SECRET = 'banc';
  const ebay = (await importer('api/ebay.js')).default, ai = (await importer('api/ai.js')).default;
  const regle = await importer('api/_lib/plan-regle.js'), pv = await importer('api/_lib/plan-vendeur.js'), ab = await importer('api/_lib/abonnement.js');
  const porteApp = await importer('src/abonnement/porteApp.js'), pf = await importer('src/abonnement/plateformeOffre.js'), calculs = await importer('src/abonnement/calculsOffre.js'), stock = await importer('src/abonnement/stockOffre.js');
  console.warn = () => {};
  const H = (c) => ({ authorization: 'Bearer ' + c.j });
  const oui = (x) => (x ? 'o' : '-');

  const jouer = async (c) => {
    const R = {};
    const permis = async (sorte, site, cle) => {
      const r = await appel({ method: 'POST', mode: 'permis', headers: H(c), corps: { sorte, site, compte: c.compte, ...(cle ? { cle } : {}) } });
      return r.code === 503 ? '?' : r.corps.ok !== true ? '-' : r.corps.quota ? 'q' : 'o';
    };
    R['vinted.republier'] = await permis('republier', 'vinted', 'repub:1');
    R['vinted.favori'] = await permis('favori', 'vinted', 'fav:1');
    R['vinted.offre-acceptee-seule'] = await permis('offre', 'vinted', 'accepte:1');
    R['vinted.negocier-par-paliers'] = await permis('negocier', 'vinted');   // (26 déc., Julien) la contre-offre AUTOMATIQUE : 19,99 € et +
    R['vinted.baisse-de-prix'] = await permis('baisse_prix', 'vinted');
    R['vinted.automatisation'] = await permis('auto', 'vinted');
    R['vinted.geste-a-la-main'] = await permis('clic', 'vinted');
    R['vinted.relier-un-achat'] = await permis('achat', 'vinted');
    R['vinted.bordereau'] = await permis('bordereau', 'vinted');
    R.filigrane = await permis('filigrane', 'vinted');
    R['bots-achat'] = await permis('kops', 'vinted');
    for (const s of ['vinted', 'ebay', 'leboncoin', 'vestiaire']) R['site.' + s] = await permis('plateforme', s);
    // La route eBay : refusée par SA porte d'offre (402, 403, 503 « pas su »), ou passée au-delà (elle échoue plus loin : aucun eBay ici).
    const re = async (action) => {
      const r = faireRes();
      await ebay({ method: 'POST', query: {}, headers: H(c), body: { action } }, r);
      const raison = String((r.corps && r.corps.reason) || '');
      return raison === 'pas-su' ? '?' : (['abonnement', 'offre', 'offre-plateforme', 'offre-crm', 'offre-compta', 'offre-deux', 'bientot', 'pas-proprietaire'].includes(raison) ? '-' : 'o');
    };
    R['ebay.geste'] = await re('offreinfo');
    R['ebay.automatisation'] = await re('autoregler');
    R['ebay.fiche-acheteur'] = await re('crmacheteur');
    R['ebay.analyses'] = await re('stats');
    pv.oublierPlans(); ab.oublierAcces();
    R['ebay.moteur-de-fond'] = oui((await ab.accesVendeur(c.id)) !== false && (typeof pv.moteurEbayOuvert !== 'function' || await pv.moteurEbayOuvert(c.id)));   // avant le 26 déc. : l'accès seul
    // L'IA en ligne : la route `etat` (droits du mois lus de la ligne payée).
    { const r = faireRes(); await ai({ method: 'POST', query: { mode: 'en-ligne' }, headers: H(c), body: { action: 'etat' } }, r);
      const k = r.corps || {}; const f = (x) => (r.code === 503 ? '?' : oui(x && x.total > 0)); R['ia.annonce'] = f(k.annonces); R['ia.reponse'] = f(k.reponses); }
    // « À distance » : une vraie commande, par la route ; 409 « ecriture-directe » ⇒ l'offre écrit elle-même, si la base l'ouvre.
    { const cmd = adistCreer(c);
      const r = await appel({ method: 'POST', mode: 'lignes-geste', headers: H(c), corps: { lignes: [cmd] } });
      R.distance = r.code === 503 ? '?' : r.code === 409 ? oui((await ab.accesVendeur(c.id)) === true) : oui(r.code === 200 && (r.corps.acceptees || []).length === 1); }
    // Le widget : les portes de api/widget.js, dans leur ordre (accès, portée, sommes).
    { pv.oublierPlans(); const rp = await pv.regleDuVendeur(c.id);
      const ouvert = (await ab.accesVendeur(c.id)) !== false && !(rp && !regle.routeAppOuverte(regle.porteeApp(rp.plan, rp.plateforme), 'widget'));
      R.widget = oui(ouvert); R['widget.sommes'] = oui(ouvert && regle.masquerCalculs({ moneyMonth: 1 }, rp && rp.plan).moneyMonth === 1); }
    // L'app.
    const ra = await appel({ mode: 'abonnement', headers: H(c) }); const x = ra.code === 200 ? ra.corps : null;
    const portee = porteApp.porteeAppLue(x, c.id, null);
    R['app.ventes'] = oui(porteApp.porteEcranApp(portee, 'ventes') === 'ouvert');
    R['app.stock'] = oui(porteApp.porteEcranApp(portee, 'stock') === 'ouvert' && stock.stockDansOffreApp(x).etat === 'oui');
    R['app.sommes'] = oui(porteApp.porteEcranApp(portee, 'dashboard') === 'ouvert' && calculs.calculsOuvertsApp(x));
    R['app.site-vinted'] = oui(!pf.siteFermeIci('vinted', x)); R['app.site-ebay'] = oui(!pf.siteFermeIci('ebay', x));
    // L'extension : le vrai background.js, dont `https://vrm.center/api/…` est CE serveur.
    const f = faireFond({ src: path.join(RACINE, 'vinted-sync-extension', 'background.js'), store: { vrmSession: { access_token: c.j, refresh_token: 'r', user_id: c.id, email: 'c@exemple.test', expires_at: Date.now() + 9e8 } },
      vrm: async (e) => { const r = await appel({ method: e.methode, mode: e.mode, headers: H(c), corps: e.corps }); return { status: r.code, body: r.corps }; } });
    const pg = async (sorte, site) => oui((await f.ctx.permisGeste(sorte, site, { compte: c.compte, cle: 'ext:1' })).ok === true);
    R['extension.republier'] = await pg('republier', 'vinted');
    R['extension.automatisation'] = await pg('auto', 'vinted');
    R['extension.ebay'] = await pg('plateforme', 'ebay');
    const op = await f.ctx.offrePanneau({ frais: true });
    R['extension.offre-lue'] = oui(op && op.etat === 'lu');
    if (op && op.etat === 'lu' && x && op.plan !== x.plan) R['extension.offre-lue'] = 'x';
    return { R, x };
  };

  const adist = await importer('src/aDistance.js');
  const adistCreer = (c) => { const l = adist.nouvelleCommandeDistance({ geste: 'pauseTout', site: 'vinted', compte: c.compte, args: { on: true }, owner: c.id, alea: 'bancbanc' }); return { id: l.id, data: l.data }; };
  const lu = {}, reponses = {};
  for (const s of SITUATIONS) { const c = await poser(m, webhook, s); const { R, x } = await jouer(c); lu[s] = R; reponses[s] = x; }

  if (process.argv.includes('--tableau')) {
    console.log('| | ' + SITUATIONS.join(' | ') + ' |\n|---|' + SITUATIONS.map(() => '---').join('|') + '|');
    for (const k of Object.keys(MATRICE)) console.log(`| ${k} | ` + SITUATIONS.map((s) => lu[s][k]).join(' | ') + ' |');
  }
  let ok = 0, ko = 0;
  const dit = (c, t, d) => { if (c) ok++; else ko++; if (!c || !process.env.AUDIT_SILENCE) console.log(`${c ? '✅' : '❌'} ${t}${!c && d ? ' — ' + d : ''}`); };
  const lignesVues = Object.keys(lu.gratuit);
  dit(lignesVues.every((k) => MATRICE[k]) && Object.keys(MATRICE).every((k) => lignesVues.includes(k)), 'M0 la matrice couvre exactement ce qui est joué');
  for (const [k, l] of Object.entries(MATRICE)) {
    const att = l.split(' ');
    const ecarts = SITUATIONS.map((s, i) => (att[i] === lu[s][k] ? null : `${s} : attendu ${att[i]}, lu ${lu[s][k]}`)).filter(Boolean);
    dit(att.length === SITUATIONS.length && !ecarts.length, `M ${k}`, ecarts.join(' · '));
  }

  // ── LES TRANSITIONS ───────────────────────────────────────────────────────────────────────────────────────────────
  const demande = async (c, sorte, site) => { const r = await appel({ method: 'POST', mode: 'permis', headers: H(c), corps: { sorte, site, compte: c.compte } }); return r.corps.ok === true; };
  const abonne = async (plan, site, plus) => { const c = client(m, plan, site, plus); await webhook({ type: 'customer.subscription.created', objet: c.sub, created: T - 100 }); return c; };
  { // T1 : le site de l'offre, Stripe muet compris (« pas su » ne change pas le site d'un abonné).
    let bons = true, d = '';
    for (const [plan, site, app] of [['extension', 'ebay', 'ebay'], ['pro', 'ebay', 'complete'], ['extension', 'vinted', 'extension']]) {
      const c = await abonne(plan, site);
      for (const muet of [false, true]) {
        m.panne = muet ? (u) => (/api\.stripe\.com\/v1\/subscriptions/.test(u) ? rep({}, 500) : null) : null;
        const r = await appel({ mode: 'abonnement', headers: H(c) }); m.panne = null;
        const x = r.corps || {}; const bon = x.plateformeSolo && x.plateformeSolo.id === site && x.droits.app === app && x.plateformes[site] === true;
        if (!bon) { bons = false; d += ` ${plan} ${site}${muet ? ' (Stripe muet)' : ''} : ${JSON.stringify({ pf: x.plateformeSolo, app: x.droits && x.droits.app })}`; }
      }
    }
    dit(bons, 'T1 l’abonné voit le site qu’il a payé (Vinted ou eBay), même quand Stripe ne répond pas', d);
  }
  { // T2 : deux événements de la même seconde, dans le désordre ; T3 : un événement plus ancien ; T4 : en double.
    const c = client(m, 'pro', 'vinted');
    await webhook({ type: 'customer.subscription.updated', objet: c.sub, created: T });
    const r = await webhook({ type: 'customer.subscription.created', objet: { ...c.sub, status: 'incomplete' }, created: T });
    dit(r.code === 200 && m.abos[c.id].statut === 'active' && await demande(c, 'auto', 'vinted'), 'T2 « incomplete » arrivé après « active » dans la même seconde : le payeur garde son offre', m.abos[c.id].statut);
    m.panne = (u) => (/api\.stripe\.com\/v1\/subscriptions/.test(u) ? rep({}, 500) : null);
    const r2 = await webhook({ type: 'customer.subscription.created', objet: { ...c.sub, status: 'incomplete' }, created: T }); m.panne = null;
    dit(r2.code === 503 && m.abos[c.id].statut === 'active', 'T2b … Stripe muet : rien d’écrit, 503 (Stripe rejoue)', `${r2.code} ${m.abos[c.id].statut}`);
    await webhook({ type: 'customer.subscription.deleted', objet: { ...c.sub, status: 'canceled' }, created: T + 10 });
    await webhook({ type: 'customer.subscription.updated', objet: c.sub, created: T + 5 });
    dit(m.abos[c.id].statut === 'canceled' && !(await demande(c, 'auto', 'vinted')), 'T3 un vieux « active » arrivé après la fin ne rouvre rien', m.abos[c.id].statut);
    const avant = JSON.stringify({ ...m.abos[c.id], maj: 0 });
    await webhook({ type: 'customer.subscription.deleted', objet: { ...c.sub, status: 'canceled' }, created: T + 10 });
    dit(JSON.stringify({ ...m.abos[c.id], maj: 0 }) === avant, 'T4 le même événement en double ne change rien');
  }
  { // T5 : montée payée ⇒ ouverte avant le webhook ; T6 : montée refusée ⇒ rien d'ouvert, la descente prévue est REMISE (26 déc.).
    const c = await abonne('extension', 'vinted');
    const r = await appel({ method: 'POST', mode: 'changer-plan', headers: H(c), corps: { plan: 'pro', cgv: true } });
    dit(r.code === 200 && r.corps.effet === 'immediat' && await demande(c, 'filigrane', 'vinted'), 'T5 9,99 → 19,99 payé : ouvert tout de suite, sans attendre le webhook', JSON.stringify(r.corps));
    const c2 = await abonne('pro', 'vinted', { sub: { schedule: 'sub_sched_banc' } });
    m.cal = { sub_sched_banc: { id: 'sub_sched_banc', subscription: c2.sub.id, status: 'active', current_phase: { start_date: T - JOUR, end_date: T + 20 * JOUR }, phases: [{ start_date: T - JOUR, end_date: T + 20 * JOUR, items: [{ price: 'price_pro' }] }, { start_date: T + 20 * JOUR, items: [{ price: 'price_extension' }], metadata: {} }] } };
    m.monteeKO = true; const r2 = await appel({ method: 'POST', mode: 'changer-plan', headers: H(c2), corps: { plan: 'illimite', cgv: true } }); m.monteeKO = false;
    const remise = m.cal.sub_sched_remise;
    dit(r2.code === 402 && r2.corps.descenteRemise === true && m.annulee === true && !(await demande(c2, 'plateforme', 'ebay')), 'T6 montée refusée par la banque : rien d’ouvert, la facture annulée', JSON.stringify(r2.corps));
    dit(!!remise && c2.sub.schedule === remise.id && remise.phases.length === 2 && remise.phases[1].items[0].price === 'price_extension', 'T6b … et la descente qu’il avait demandée est de nouveau prévue', JSON.stringify(remise || r2.corps));
  }
  { // T7 : changement de site ⇒ les portes suivent ; un second changement avant 30 jours est refusé.
    const c = await abonne('pro', 'vinted');
    const r = await appel({ method: 'POST', mode: 'compte-vendeur', headers: H(c), corps: { plateforme: 'ebay', confirme: true } });
    dit(r.code === 200 && await demande(c, 'plateforme', 'ebay') && !(await demande(c, 'plateforme', 'vinted')), 'T7 Vinted → eBay : eBay s’ouvre, Vinted se ferme, tout de suite', JSON.stringify(m.abos[c.id].comptes_vendeurs));
    const r2 = await appel({ method: 'POST', mode: 'compte-vendeur', headers: H(c), corps: { plateforme: 'vinted', confirme: true } });
    dit(r2.code === 429, 'T7b un second changement de site avant 30 jours : refusé', String(r2.code));
  }
  { // T8 : impayé puis payé ; T9 : le quota du Gratuit suit le compte Vinted, abonnement ou nouveau compte VRM compris.
    const c = await abonne('pro', 'vinted');
    await webhook({ type: 'customer.subscription.updated', objet: { ...c.sub, status: 'past_due' }, created: T });
    m.abos[c.id].impaye_depuis = new Date(Date.now() - 15 * JOUR * 1e3).toISOString();
    const coupe = !(await demande(c, 'auto', 'vinted'));
    await webhook({ type: 'customer.subscription.updated', objet: c.sub, created: T + 20 });
    dit(coupe && m.abos[c.id].impaye_depuis === null && await demande(c, 'auto', 'vinted'), 'T8 impayé depuis 15 jours puis payé : tout revient, l’horloge repart de zéro');
    const g1 = client(m, null), g2 = client(m, null); g2.compte = g1.compte;
    let n = 0; for (let k = 0; k < 7; k++) if (await demande(g1, 'republier', 'vinted')) n++;
    dit(n === 5 && !(await demande(g2, 'republier', 'vinted')), 'T9 Gratuit : 5 republications par mois, et un autre compte VRM ne remet pas le compteur du même compte Vinted à zéro', String(n));
  }
  { // T11 (26 déc.) : un compte Vinted relié APRÈS le début de l'essai compte aussi : délié puis relié à un autre compte VRM, l'essai ne
    // recommence pas pour lui. Une simple vérification ne note rien ; le premier compte garde son essai.
    const a = client(m, null), b = client(m, null); b.compte = a.compte;
    m.essais[a.id] = essai('extension', 'vinted'); m.essais[b.id] = essai('extension', 'vinted');
    m.vinted.push({ owner: a.id, vinted_user_id: a.compte, login: 'compte_essai' });
    await appel({ method: 'POST', mode: 'permis', headers: H(a), corps: { sorte: 'auto', site: 'vinted', compte: a.compte, verifier: true } });
    const rienNote = !m.essais['vinted:' + a.compte];
    const un = await demande(a, 'auto', 'vinted'), encore = await demande(a, 'auto', 'vinted');
    m.vinted.splice(m.vinted.findIndex((x) => x.vinted_user_id === a.compte), 1);   // délié
    m.vinted.push({ owner: b.id, vinted_user_id: b.compte, login: 'compte_essai' });
    dit(rienNote && un && encore && !(await demande(b, 'auto', 'vinted')), 'T11 l’essai ne recommence pas pour un compte Vinted délié puis relié ailleurs', JSON.stringify({ rienNote, un, encore, note: m.essais['vinted:' + a.compte] }));
  }
  { // T10 : un site ou un plan envoyé par le navigateur ne décide de rien.
    const g = client(m, null);
    const r = await appel({ method: 'POST', mode: 'permis', headers: H(g), corps: { sorte: 'auto', site: 'vinted', compte: g.compte, plan: 'illimite', proprietaire: true, plateforme: 'ebay' } });
    dit(r.corps.ok === false && r.corps.plan === 'gratuit', 'T10 un plan écrit dans la demande n’ouvre rien', JSON.stringify(r.corps));
  }
  { // T12 (26 déc., promesses n° 2) : abonnement PAS exigé (réglage à 0, la production) ⇒ un abonné ou un essai n'a JAMAIS moins qu'un
    // compte sans abonnement, porte par porte ; son offre reste dite (`planPaye`) et ses annonces IA payées restent.
    const ob = await importer('api/_lib/offres-serveur.js'), oublier = () => { if (ob.oublierAccesBase) ob.oublierAccesBase(); pv.oublierPlans(); ab.oublierAcces(); };
    m.obligatoire = false; oublier();
    const rang = { '-': 0, x: 0, '?': 1, q: 2, o: 3 };
    const sans = (await jouer(client(m, null))).R, moins = [], dits = [];
    for (const s of ['essai-999-vinted', 'essai-1999-ebay', '999-vinted', '999-ebay', '1999-vinted', '1999-ebay', '2499', 'impaye', 'resilie-paye']) {
      const { R, x } = await jouer(await poser(m, webhook, s));
      for (const k of Object.keys(sans)) if (rang[R[k]] < rang[sans[k]]) moins.push(`${s} ${k} : ${R[k]} au lieu de ${sans[k]}`);
      const veut = /999-|^999/.test(s) && !/1999/.test(s) ? 'extension' : s === '2499' ? 'illimite' : 'pro';
      if (!x || x.plan !== null || x.planPaye !== veut || (/ebay/.test(s) && !(x.plateformeSolo && x.plateformeSolo.id === 'ebay'))) dits.push(`${s} : ${JSON.stringify(x && { plan: x.plan, paye: x.planPaye, pf: x.plateformeSolo })}`);
      if (/^(999|1999|2499)/.test(s) && R['ia.annonce'] !== 'o') dits.push(s + ' : ses annonces IA');
    }
    dit(!moins.length, 'T12 réglage à 0 : aucune porte plus fermée pour un abonné que pour un compte sans abonnement', moins.slice(0, 12).join(' · ') + (moins.length > 12 ? ` … (${moins.length})` : ''));
    dit(!dits.length, 'T12b … et l’app sait toujours quelle offre est payée', dits.join(' · '));
    m.obligatoire = true; oublier();
    const c = await abonne('extension', 'vinted');
    const sienne = async () => { oublier(); const r = await pv.regleDuVendeur(c.id); return !!r && r.plan === 'extension'; };   // les moteurs de fond n'ont pas l'accès du vendeur : ils LISENT le réglage
    m.reglageKO = true; const ferme = !(await demande(c, 'filigrane', 'vinted')) && await sienne(); m.reglageKO = false; const lu1 = await sienne(); oublier();
    dit(ferme && lu1 && !(await demande(c, 'filigrane', 'vinted')), 'T12c réglage à 1, ou pas lu : les droits de SON offre, comme décidé');
  }
  console.log(`${ko ? '❌' : '✅'} audit-acces-matrice : ${ok} vert(s), ${ko} rouge(s) (${SITUATIONS.length} situations × ${Object.keys(MATRICE).length} lignes)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error('❌ audit-acces-matrice : le banc a cassé —', e && e.stack || e); process.exit(1); });

function muter() {
  const R = 'api/_lib/plan-regle.js', C = 'api/compte.js', O = 'api/_lib/offres-serveur.js';
  const rem = (a, b) => (t) => t.replace(a, b);
  const restees = B.prouverMutations(__filename, RACINE, [
    ['le site de l’offre n’est plus lu dans la réponse', C, (t) => t.replace("lire(COLS + ',comptes_vendeurs')", 'lire(COLS)').replace('plateformeStripe: lu ? lu.plateforme : undefined, ', '')],
    ['deux événements de la même seconde : le dernier arrivé gagne', C, rem("if (avant && !provisoire && typeof relire === 'function'", 'if (false')],
    ['un vieil événement écrase le récent', C, rem('if (avant && !provisoire && Number(avant.evenement_ts) > evenementTs)', 'if (false)')],
    ['la montée payée attend le webhook', C, rem('await ecrireStatut(u.id, ligneDeLAbonnement(ch.sub', 'if (0) await ecrireStatut(u.id, ligneDeLAbonnement(ch.sub')],
    ['le Gratuit reçoit les automatisations', R, rem("return q ? Object.freeze({ ok: true, quota: q, raison: null }) : Object.freeze({ ok: false, quota: null, raison: 'plan' });", 'return Object.freeze({ ok: true, quota: q || null, raison: null });')],
    ['un abonné bridé quand VRM est ouvert à tous', R, rem("&& base === 'offert'; }", '&& false; }')],
    ['tout ouvert sur un réglage pas lu', R, rem("&& base === 'offert'; }", "&& base !== 'jamais'; }")],
    ['9,99 € ouvre les fiches acheteurs, le stock et la compta', R, (t) => t.replace('crm: PLAN_PRO,', 'crm: PLAN_EXTENSION,').replace('stock: PLAN_PRO,', 'stock: PLAN_EXTENSION,').replace('calculs: PLAN_PRO,', 'calculs: PLAN_EXTENSION,')],
    ['9,99 € et 19,99 € ouvrent les deux sites', R, rem('return p === plateformeExtension(plan.plateforme);', 'return true;')],
    ['9,99 € négocie par paliers', R, rem('negociation: PLAN_PRO,', 'negociation: PLAN_EXTENSION,')],
    ['l’impayé garde l’accès sans fin', R, rem('maintenant - d < IMPAYE_ACCES_MS', 'true')],
    ['une ligne pas lue vaut « libre »', O, rem('const pasSu = obligatoire === true && statut === undefined;', 'const pasSu = false;')],
    ['l’essai ne compte plus pour le widget et les moteurs', 'api/_lib/plan-vendeur.js', rem('v = p.plan ? p.regle : regleVentes(null);', 'v = p.ligne ? p.regle : regleVentes(null);')],
    ['un moteur eBay de fond ignore l’offre', 'api/_lib/plan-vendeur.js', rem('return !r || !r.plan ? true : decisionEbayPlan(r, action).ok;', 'return true;')],
    ['les automatismes eBay ouverts à 9,99 €', R, rem("if (r.plan === PLAN_EXTENSION && ACTIONS_EBAY_AUTOMATISMES.includes(String(action || '')))", 'if (false)')],
    ['l’IA en ligne pendant un impayé', R, rem("return String(statut || '') === 'active' && Number.isFinite(f)", 'return Number.isFinite(f)')],
    ['le compte Vinted relié pendant l’essai n’est plus noté', O, rem('await noterEssaiVinted(compte, owner);', '{}')],
    ['le quota ne suit plus le compte Vinted', O, rem('const ownerV = vintedDit ? ownerCompteVinted(compte) : null;', 'const ownerV = null;')],
  ]);
  if (restees.length) { console.log('❌ mutations restées vertes : ' + restees.join(' ; ')); process.exit(1); }
  console.log('✅ toutes les mutations sont vues'); process.exit(0);
}
