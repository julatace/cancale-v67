require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// Audit « abonnement propre » (8 nov.) — Julien : « des vendeurs vont payer,
// fais tout ». Exécute le VRAI api/compte.js (faux Stripe, fausse base) et le
// VRAI src/abonnement/etatAbonnement.js, et lit la migration 027 :
//   1. l'essai : la fin de l'essai est rendue (trialing), les jours restants et
//      la ligne de la coque à J-3 et J-1, jamais à J-5 ;
//   2. sans abonnement — ⚠️ 21 déc. (Julien : « tu peux aller sur VRM, mais en gros, tout sera flouté,
//      quoi. Ça montrera pas les vraies informations », remplace l'extrait du 8 nov.) : la VRAIE règle
//      src/abonnement/apercu.js, jouée sur un petit DOM inventé, ne laisse AUCUNE ligne nette (les 3
//      premières non plus), aucun montant, aucun code de retrait, aucun nom en gras ; un titre sans chiffre reste net ; la base laisse LIRE (027 : USING true, WITH CHECK et DELETE
//      gardés), le serveur dit `lectureSeule` (l'aperçu), l'app montre l'aperçu
//      au lieu de la porte, la garde refuse les ÉCRITURES, l'export est fermé
//      (le flou lui-même est jugé au banc abonnement-propre) ;
//   3. le portail Stripe s'ouvre sur le client de SA ligne, jamais sur un
//      identifiant envoyé par le navigateur ; Stripe absent ⇒ 503 calme, rien
//      n'est appelé ;
//   4. le parrainage : pas soi-même, une fois par filleul, compte neuf, éteint
//      par défaut, un mois offert à chacun au PREMIER paiement réel, jamais
//      doublé par un webhook rejoué, plafond de 12 par an, rien sur les filleuls.
// Aucune donnée réelle : tout est inventé ici.
require('./_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const RACINE = path.join(__dirname, '..');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const N = '33333333-3333-4333-8333-333333333333';     // un compte neuf (filleul)
const SECRET = 'whsec_banc_propre';
const RECENT = new Date(Date.now() - 2 * 864e5).toISOString();
const ANCIEN = new Date(Date.now() - 90 * 864e5).toISOString();
const JETONS = {
  'aa.bb.A': { id: A, email: 'a@exemple.test', created_at: ANCIEN },
  'aa.bb.B': { id: B, email: 'b@exemple.test', created_at: ANCIEN },
  'aa.bb.N': { id: N, email: 'n@exemple.test', created_at: RECENT },
};

// ── Le monde inventé ────────────────────────────────────────────────────────
let abos, acces, lecture, stripe, codes, parr, reglages, essais, vinted, balance, sansStripeTable, cartes, cartesMuettes;
const reset = () => {
  abos = {}; acces = {}; lecture = undefined; stripe = []; codes = {}; parr = {}; reglages = { parrainage: '1' };
  essais = []; vinted = { [N]: ['555'] }; balance = {}; sansStripeTable = false; cartes = {}; cartesMuettes = false;   // (13 nov., lot 54) le filleul porte un compte Vinted neuf
};
const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
const q = (u, k) => { const m = new RegExp('[?&]' + k + '=([^&]+)').exec(u); return m ? decodeURIComponent(m[1]) : null; };
global.fetch = async (url, opts = {}) => {
  const u = String(url), m = opts.method || 'GET', h = opts.headers || {};
  const jwt = String(h.Authorization || '').replace('Bearer ', '');
  const service = !jwt.startsWith('aa.bb.');
  // (13 nov., lot 54) l'adresse d'un compte (pas soi-même par l'e-mail) ; les lectures `harvest_…` d'un autre compte.
  if (u.includes('/auth/v1/admin/users/')) { const id = decodeURIComponent(u.split('/auth/v1/admin/users/')[1].split('?')[0]); const j = Object.values(JETONS).find((x) => x.id === id); return j ? rep({ id, email: j.email }) : rep({ msg: 'introuvable' }, 404); }
  if (u.includes('/rest/v1/app_data')) return m === 'GET' ? rep([]) : rep('', 201);
  if (u.includes('/auth/v1/user')) return JETONS[jwt] ? rep(JETONS[jwt]) : rep({ msg: 'invalid' }, 401);
  if (u.includes('/rest/v1/rpc/vrm_acces')) {
    const qui = JETONS[jwt]; if (!qui) return rep({}, 401);
    const o = { obligatoire: true, proprietaire: false, acces: acces[qui.id] !== false };
    if (lecture !== undefined) o.lecture = lecture;
    return rep(o);
  }
  if (u.includes('/rest/v1/abonnements')) {
    if (m === 'POST') { for (const l of JSON.parse(opts.body)) abos[l.owner] = { ...(abos[l.owner] || {}), ...l }; return rep('', 201); }
    if (!service) { const qui = JETONS[jwt]; return rep(qui && abos[qui.id] ? [abos[qui.id]] : []); }
    const o = q(u, 'owner'), c = q(u, 'client_stripe');
    if (o) { const id = o.replace(/^eq\./, ''); return rep(abos[id] ? [{ ...abos[id], owner: id }] : []); }
    if (c) { const cl = c.replace(/^eq\./, ''); const e = Object.entries(abos).find(([, l]) => l.client_stripe === cl); return rep(e ? [{ owner: e[0] }] : []); }
    return rep([]);
  }
  if (u.includes('/rest/v1/vrm_reglages')) return rep(reglages.parrainage != null ? [{ valeur: reglages.parrainage }] : []);
  if (u.includes('/rest/v1/parrainage_codes')) {
    if (sansStripeTable) return rep({ message: 'relation does not exist' }, 404);
    if (m === 'POST') { for (const l of JSON.parse(opts.body)) if (!codes[l.owner]) codes[l.owner] = l.code; return rep('', 201); }
    const o = q(u, 'owner'), c = q(u, 'code');
    if (o) { const id = o.replace(/^eq\./, ''); return rep(codes[id] ? [{ code: codes[id] }] : []); }
    if (c) { const cc = c.replace(/^eq\./, ''); const e = Object.entries(codes).find(([, v]) => v === cc); return rep(e ? [{ owner: e[0] }] : []); }
    return rep([]);
  }
  // (29 nov.) Les tables de la 049 servies, vides : sans elles le webhook refuse (503) la facture d'un
  // filleul — à raison (l'acquitter perdait les 20 %), mais ce contrôle juge la semaine offerte.
  if (/\/rest\/v1\/parrainage_(gains|annulations|choix|iban|versements)\b/.test(u)) return m === 'GET' ? rep([]) : rep([], 201);
  if (u.includes('/rest/v1/parrainages')) {
    if (sansStripeTable) return rep({ message: 'relation does not exist' }, 404);
    if (m === 'POST') {
      const rendus = [];
      for (const l of JSON.parse(opts.body)) { if (parr[l.filleul]) continue; parr[l.filleul] = { ...l }; rendus.push(l); }
      return rep(rendus, 201);
    }
    if (m === 'PATCH') { const f = q(u, 'filleul').replace(/^eq\./, ''); parr[f] = { ...parr[f], ...JSON.parse(opts.body) }; return new Response(null, { status: 204 }); }
    const f = q(u, 'filleul'), p = q(u, 'parrain');
    let l = Object.values(parr);
    if (f) l = l.filter((x) => x.filleul === f.replace(/^eq\./, ''));
    if (p) l = l.filter((x) => x.parrain === p.replace(/^eq\./, ''));
    if (/paye_le=not\.is\.null/.test(u)) l = l.filter((x) => x.paye_le);
    if (/credit_filleul_le=not\.is\.null/.test(u)) l = l.filter((x) => x.credit_filleul_le);
    if (/credit_parrain_le=is\.null/.test(u)) l = l.filter((x) => !x.credit_parrain_le);
    return rep(l.map((x) => ({ paye_le: null, credit_filleul_le: null, credit_parrain_le: null, ...x })));
  }
  if (u.includes('/rest/v1/vinted_accounts')) { const o = (q(u, 'owner') || '').replace(/^eq\./, ''); return rep((vinted[o] || []).map((v) => ({ vinted_user_id: v }))); }
  if (u.includes('/rest/v1/essais_gratuits')) { if (m === 'POST') return rep('', 201); return rep(essais.some((c) => u.includes(encodeURIComponent(c))) ? [{ cle: 'x' }] : []); }
  if (u.startsWith('https://api.stripe.com/v1/')) {
    const chemin = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
    const corps = new URLSearchParams(opts.body || u.split('?')[1] || '');
    stripe.push({ m, chemin, corps, cle: h['Idempotency-Key'] || '' });

    if (chemin === 'billing_portal/sessions') return rep({ url: 'https://billing.stripe.com/p/session/banc' });
    if (chemin === 'prices') return rep({ data: [{ id: 'price_banc', unit_amount: 1699, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } }] });
    const bt = /^customers\/([^/]+)\/balance_transactions$/.exec(chemin);
    if (bt) {
      const c = bt[1]; balance[c] = balance[c] || [];
      if (m === 'GET') return rep({ object: 'list', data: balance[c] });
      const t = { id: 'cbtxn_' + balance[c].length, amount: Number(corps.get('amount')), metadata: { vrm_parrainage: corps.get('metadata[vrm_parrainage]') } };
      balance[c].push(t); return rep(t);
    }
    // (11 nov.) Les cartes d'un client : `card.fingerprint` (la même pour une même carte).
    if (chemin === 'payment_methods') {
      if (cartesMuettes) return rep({ error: { message: 'muet' } }, 500);
      const c = corps.get('customer');
      return rep({ object: 'list', data: (cartes[c] || []).map((f, i) => ({ id: 'pm_' + c + i, type: 'card', card: { fingerprint: f, last4: '4242' } })) });
    }
    if (chemin.startsWith('subscriptions/')) return rep({ id: chemin.split('/')[1], status: 'active', customer: 'cus_A', items: { data: [{ quantity: 1, price: { unit_amount: 1699, currency: 'eur', recurring: { interval: 'month' } } }] } });
    return rep({ error: { message: 'inconnu' } }, 404);
  }
  return rep({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };
const req = ({ method = 'GET', mode, headers = {}, corps = null, query = {} }) => {
  const buf = corps == null ? null : Buffer.from(typeof corps === 'string' ? corps : JSON.stringify(corps), 'utf8');
  return { method, query: { mode, ...query }, headers, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
};
const signer = (c) => { const t = Math.floor(Date.now() / 1000); return `t=${t},v1=${crypto.createHmac('sha256', SECRET).update(`${t}.${c}`).digest('hex')}`; };
const evt = (type, objet, created) => JSON.stringify({ id: 'evt_' + created, type, created, livemode: false, data: { object: objet } });

(async () => {
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  process.env.STRIPE_SECRET_KEY = 'sk_test_banc';
  process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  let compte;
  try { compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default; }
  catch (e) { dit(false, 'api/compte.js se charge', e.message); console.log(`\n❌ ${ko} rouge(s)`); process.exit(1); }
  try { await import('file://' + path.join(RACINE, 'public', 'legal', 'editeur.js')); } catch (_) {}
  if (globalThis.VRM_EDITEUR) for (const k of Object.keys(globalThis.VRM_EDITEUR)) globalThis.VRM_EDITEUR[k] = 'valeur d’essai ' + k;
  let E = {};
  try { E = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'etatAbonnement.js')); } catch (e) { dit(false, 'src/abonnement/etatAbonnement.js se charge', e.message); }
  const appel = async (o) => { const r = faireRes(); await compte(req(o), r); return r; };

  console.log('── 1. L’essai : sa fin est rendue, les jours se comptent, la coque parle à J-3 et J-1');
  await essaie('fin d’essai', async () => {
    reset(); const fin = new Date(Date.now() + 5 * 864e5).toISOString();
    abos[A] = { statut: 'trialing', client_stripe: 'cus_A', abonnement_stripe: 'sub_A', fin_periode: fin, annule_fin_periode: false };
    const r = await appel({ mode: 'abonnement', headers: { authorization: 'Bearer aa.bb.A' } });
    dit(r.code === 200 && r.corps.finEssai === fin, 'essai en cours : le serveur rend la fin de l’essai (`finEssai` = fin de la période)', `HTTP ${r.code} · ${r.corps && r.corps.finEssai}`);
    abos[A].statut = 'active';
    const r2 = await appel({ mode: 'abonnement', headers: { authorization: 'Bearer aa.bb.A' } });
    dit(r2.corps && r2.corps.finEssai === null, '  abonné payant : aucune fin d’essai inventée', String(r2.corps && r2.corps.finEssai));
  });
  const T0 = Date.parse('2026-11-08T10:00:00Z');
  const srv = (jours, extra = {}) => ({ ok: true, configure: true, proprietaire: false, statut: 'trialing', acces: true, finPeriode: new Date(T0 + jours * 864e5 - 3600e3).toISOString(), prixAbonnement: { texte: '16,99 € / mois' }, ...extra });
  await essaie('états', async () => {
    const e5 = E.etatAbonnement(srv(5), T0), e3 = E.etatAbonnement(srv(3), T0), e1 = E.etatAbonnement(srv(1), T0);
    dit(e5.etat === 'essai' && e5.jours === 5 && E.rappelEssai(e5) === null, 'J-5 : « essai », 5 jours, aucune ligne dans la coque', JSON.stringify({ etat: e5.etat, j: e5.jours, r: E.rappelEssai(e5) }));
    const r3 = E.rappelEssai(e3), r1 = E.rappelEssai(e1);
    dit(r3 && r3.seuil === 'j3' && /dans 3 jours/.test(r3.texte) && /16,99 € \/ mois/.test(r3.texte) && /résilies avant/.test(r3.texte), 'J-3 : la ligne dit quand, combien, et qu’on peut résilier avant', r3 && r3.texte);
    dit(r1 && r1.seuil === 'j1' && /demain/.test(r1.texte), 'J-1 : « demain »', r1 && r1.texte);
    // (1er janv.) L'essai sans carte terminé, jamais abonné ensuite ⇒ « essai terminé » ; un vrai ancien abonné, un essai en cours ⇒ non.
    { const J = 864e5, iso = (t) => new Date(t).toISOString(), g = { ok: true, acces: true, plan: 'gratuit', finAncien: iso(T0 - J) }, ess = (f) => ({ plan: 'pro', debut: iso(f - 3 * J), fin: iso(f) });
      dit(E.etatAbonnement({ ...g, essaiServeur: ess(T0 - J) }, T0).essaiFini === true && !E.etatAbonnement({ ...g, statut: 'canceled', peutGerer: true, essaiServeur: ess(T0 - 9 * J) }, T0).essaiFini
        && !E.etatAbonnement({ ...g, finAncien: null, plan: 'pro', essaiServeur: ess(T0 + J) }, T0).essaiFini, 'essai sans carte terminé ⇒ « Ton essai est terminé », jamais « Ton abonnement a pris fin »'); }
    const er = E.etatAbonnement(srv(1, { annuleFinPeriode: true }), T0), rr = E.rappelEssai(er);
    dit(er.etat === 'essai-resilie' && rr && /Rien ne sera prélevé/.test(rr.texte), 'essai résilié, J-1 : « rien ne sera prélevé »', rr && rr.texte);
    const sansPrix = E.rappelEssai(E.etatAbonnement(srv(2, { prixAbonnement: null }), T0));
    dit(sansPrix && !/€/.test(sansPrix.texte), '  prix de SON abonnement pas su : aucun montant deviné', sansPrix && sansPrix.texte);
    const actif = E.etatAbonnement({ ok: true, configure: true, statut: 'active', acces: true }, T0);
    const resilie = E.etatAbonnement({ ok: true, configure: true, statut: 'active', annuleFinPeriode: true, acces: true }, T0);
    const impaye = E.etatAbonnement({ ok: true, configure: true, statut: 'past_due', acces: true }, T0);
    const impayeLong = E.etatAbonnement({ ok: true, configure: true, statut: 'past_due', acces: false, lecture: true }, T0);
    const expire = E.etatAbonnement({ ok: true, configure: true, statut: 'canceled', acces: false, lecture: true, peutGerer: true }, T0);
    const expireSans027 = E.etatAbonnement({ ok: true, configure: true, statut: 'canceled', acces: false }, T0);
    const absent = E.etatAbonnement({ ok: true, configure: false, statut: null, acces: true }, T0);
    dit(actif.etat === 'actif' && resilie.etat === 'resilie' && impaye.etat === 'impaye' && absent.etat === 'non-branche', 'actif · résilié · impayé · Stripe absent : chacun son état', [actif.etat, resilie.etat, impaye.etat, absent.etat].join(' · '));
    dit(expire.etat === 'expire' && expire.lectureSeule === true && impayeLong.etat === 'expire' && impayeLong.impaye === true && impayeLong.lectureSeule, 'expiré (essai fini, abonnement arrêté, impayé > 14 j) : lecture seule quand la base laisse lire', JSON.stringify({ expire, impayeLong }));
    dit(expireSans027.lectureSeule === false, '  sans la 027 (la base ferme aussi la lecture) : PAS de lecture seule promise', JSON.stringify(expireSans027));
    dit(E.rappelEssai(actif) === null && E.rappelEssai(expire) === null, '  hors essai : aucune ligne de rappel');
    // (29 déc., revue compte) L'essai SANS CARTE (`essaiServeur`, aucun statut Stripe) : le rappel J-3 / J-1 promis par les CGV.
    const sc = (j, extra = {}) => ({ ok: true, configure: true, proprietaire: false, statut: '', plan: 'pro', acces: true, essaiServeur: { plan: 'pro', debut: new Date(T0 - 864e5).toISOString(), fin: new Date(T0 + j * 864e5 - 3600e3).toISOString() }, ...extra });
    const rs1 = E.rappelEssai(E.etatAbonnement(sc(1), T0)), rs5 = E.rappelEssai(E.etatAbonnement(sc(5), T0)), rsFini = E.rappelEssai(E.etatAbonnement(sc(-1), T0));
    dit(rs1 && rs1.sansCarte === true && rs1.seuil === 'j1' && /rien ne sera prélevé/.test(rs1.texte) && !/résilies/.test(rs1.texte) && rs5 === null && rsFini === null, 'essai sans carte, J-1 : la ligne le dit (rien prélevé, jamais « résilie ») ; J-5 et fini : rien', JSON.stringify({ rs1, rs5, rsFini }));
    // (29 déc., revue compte) En PAUSE (la base ferme l'accès, laisse lire) : jamais « ton abonnement a pris fin » (refus d'écriture, export).
    E.publierAbonnement({ ok: true, statut: 'en_pause', acces: false, lecture: true, pause: { debut: '2026-12-01T00:00:00Z', reprise: '2027-02-01T00:00:00Z', prelevement: '2027-02-01T00:00:00Z', mois: 2, enCours: true } });
    const enPause = [E.EXPORT_FERME, E.PHRASE_LECTURE_SEULE];
    E.publierAbonnement({ ok: true, statut: 'canceled', acces: false, lecture: true, peutGerer: true });
    const fini = [E.EXPORT_FERME, E.PHRASE_LECTURE_SEULE];
    E.publierAbonnement(undefined);
    dit(enPause.every((t) => /pause/.test(t) && !/pris fin/.test(t)) && fini.every((t) => /pris fin/.test(t)), 'en pause : l’export fermé et le refus parlent de la pause, jamais « a pris fin » (un abonnement fini, si)', JSON.stringify({ enPause, fini }));
    dit(E.etatAbonnement(undefined).etat === 'chargement' && E.etatAbonnement(null).etat === 'pas-su', '  trois états : en cours · pas su');
  });

  console.log('── 2. L’expiration : lisible, pas inscriptible');
  await essaie('serveur lecture seule', async () => {
    reset(); acces[A] = false; lecture = true; abos[A] = { statut: 'canceled', client_stripe: 'cus_A', abonnement_stripe: 'sub_A' };
    const r = await appel({ mode: 'abonnement', headers: { authorization: 'Bearer aa.bb.A' } });
    dit(r.corps && r.corps.acces === false && r.corps.lecture === true && r.corps.lectureSeule === true, 'accès coupé + la base laisse lire (027) ⇒ `lectureSeule: true`', JSON.stringify(r.corps && { acces: r.corps.acces, lecture: r.corps.lecture, ls: r.corps.lectureSeule }));
    lecture = undefined;
    const r2 = await appel({ mode: 'abonnement', headers: { authorization: 'Bearer aa.bb.A' } });
    dit(r2.corps && r2.corps.lectureSeule === false, '  base sans la 027 : `lectureSeule: false` (la porte reste, jamais une app vide)', JSON.stringify(r2.corps && r2.corps.lectureSeule));
  });
  await essaie('garde', async () => {
    const base = 'https://projet.supabase.co'; const vus = [];
    let actif = true;
    const f = E.creerGardeEcriture(async (u, o) => { vus.push((o && o.method || 'GET') + ' ' + u); return new Response('[]'); }, base, () => actif);
    const ecr = await f(base + '/rest/v1/app_data?on_conflict=owner,id', { method: 'POST', body: '[]' });
    const j = await ecr.json();
    dit(ecr.status === 403 && j.code === E.CODE_LECTURE_SEULE && /reprends l'abonnement/.test(j.message) && vus.length === 0, 'lecture seule : une écriture vers la base est refusée SANS partir, avec une phrase', `${ecr.status} · ${JSON.stringify(j)} · parti=${vus.length}`);
    await f(base + '/rest/v1/app_data?id=eq.x', { method: 'DELETE' });
    await f(base + '/storage/v1/object/photos/x.jpg', { method: 'PUT' });
    dit(vus.length === 0, '  … DELETE et dépôt de fichier aussi');
    await f(base + '/rest/v1/app_data?select=id'); await f(base + '/rest/v1/rpc/vrm_acces', { method: 'POST' }); await f('/api/compte?mode=checkout', { method: 'POST' });
    dit(vus.length === 3, '  les LECTURES, les fonctions rpc/ et /api/ (le paiement) passent', vus.join(' | '));
    actif = false; await f(base + '/rest/v1/app_data', { method: 'POST' });
    dit(vus.length === 4, '  abonnement actif : rien n’est retenu');
  });
  await essaie('migration 027', async () => {
    const sql = lire('supabase/migrations/027-abonnement-apercu-et-parrainage.sql').replace(/--[^\n]*/g, '');
    dit(/alter policy abonnement_requis on public\.%I using \(true\)/.test(sql), '027 : la restrictive laisse LIRE (USING true)');
    dit(!/with check\s*\(\s*true\s*\)/i.test(sql) && !/alter policy abonnement_requis[^;]*with check/i.test(sql), '  … sans toucher au WITH CHECK (écrire exige toujours l’accès)');
    dit(/as restrictive for delete to authenticated[\s\S]*vrm_acces_ok\(\)/.test(sql), '  … et une restrictive DELETE (USING seul ne garderait plus l’effacement)');
    dit(/'lecture', true/.test(sql) && !/drop /i.test(sql), '  `vrm_acces()` dit `lecture: true` ; aucun DROP');
  });
  // (21 déc.) La règle de l'aperçu, EXÉCUTÉE : un DOM minimal (balises, classes, attributs, sélecteurs simples).
  await essaie('aperçu tout flou', async () => {
    const ap = await import('file://' + path.join(RACINE, 'src', 'abonnement', 'apercu.js'));
    const unSel = (el, sel) => {
      const m = /^([a-zA-Z0-9]*)((?:\.[\w-]+)*)((?:\[[^\]]+\])*)$/.exec(sel.trim());
      if (!m) return false;
      if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
      for (const c of (m[2].match(/\.[\w-]+/g) || [])) if (!el.classList.includes(c.slice(1))) return false;
      for (const a of (m[3].match(/\[[^\]]+\]/g) || [])) { const [k, v] = a.slice(1, -1).split('='); if (!el.hasAttribute(k)) return false; if (v != null && el.getAttribute(k) !== v.replace(/^"|"$/g, '')) return false; }
      return true;
    };
    const correspond = (el, sel) => sel.split(',').some((x) => unSel(el, x));
    class El {
      constructor(tag, attrs = {}, enfants = []) {
        this.nodeType = 1; this.tagName = tag.toUpperCase(); this.attrs = { ...attrs }; this.parentElement = null; this.childNodes = [];
        this.classList = String(attrs.class || '').split(/\s+/).filter(Boolean);
        for (const e of enfants) { const n = typeof e === 'string' ? { nodeType: 3, nodeValue: e } : e; n.parentElement = this; this.childNodes.push(n); }
      }
      get className() { return this.attrs.class || ''; }
      get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
      get textContent() { return this.childNodes.map((n) => n.nodeType === 3 ? n.nodeValue : n.textContent).join(''); }
      getAttribute(k) { return k in this.attrs ? String(this.attrs[k]) : null; }
      hasAttribute(k) { return k in this.attrs; }
      setAttribute(k, v) { this.attrs[k] = String(v); }
      removeAttribute(k) { delete this.attrs[k]; }
      matches(sel) { return correspond(this, sel); }
      closest(sel) { for (let e = this; e; e = e.parentElement) if (e.matches(sel)) return e; return null; }
      contains(x) { for (let e = x; e; e = e.parentElement) if (e === this) return true; return false; }
      querySelectorAll(sel) { const out = []; const m = (e) => { for (const c of e.children) { if (c.matches(sel)) out.push(c); m(c); } }; m(this); return out; }
    }
    const h = (t, a, ...e) => new El(t, a || {}, e);
    const ligne = (i) => h('div', { class: 'n-v3-ligne', role: 'listitem' }, h('span', { class: 'n-v3-ligne-titre' }, 'Article inventé ' + 'ABC'[i % 3]), h('span', null, (40 + i) + ',00 €'));
    const racine = h('div', { 'data-attente-ecran': 'ventes' },
      h('h1', null, 'Ventes'),
      h('p', { class: 'n-v4-lab-section' }, 'À envoyer · 2'),
      h('div', { class: 'n-v3-liste' }, ligne(0), ligne(1)),
      h('p', { class: 'n-v4-lab-section' }, 'En route'),
      h('div', { class: 'n-v3-liste' }, ligne(2)),
      h('div', { class: 'carte' }, h('b', null, 'Relais inventé'), h('div', null, 'Code K4829')),
      h('div', { class: 'code' }, ...'582913'.split('').map((c) => h('span', { class: 'case' }, c))));
    ap.marquerApercu(racine, () => 700);
    const nets = []; const marche = (e) => { if (e.hasAttribute('data-apercu-floute')) return; for (const n of e.childNodes) { if (n.nodeType === 3) { if (n.nodeValue.trim()) nets.push(n.nodeValue.trim()); } else marche(n); } }; marche(racine);
    const rangees = racine.querySelectorAll('[data-apercu-rang]');
    const declarees = rangees.filter((e) => e.getAttribute('role') === 'listitem');
    dit(ap.LIGNES_NETTES_APERCU === 0 && declarees.length === 3 && rangees.every((e) => e.closest('[data-apercu-floute]')), 'aperçu (21 déc.) : les 3 lignes d’une liste par groupes (et les cases du code) sont rangées ET floutées, la 1re aussi', JSON.stringify({ n: ap.LIGNES_NETTES_APERCU, declarees: declarees.length, rangees: rangees.length, nettes: rangees.filter((e) => !e.closest('[data-apercu-floute]')).length }));
    dit(nets.length === 2 && nets.includes('Ventes') && nets.includes('En route'), '  seuls les titres sans chiffre restent nets : ni montant, ni « À envoyer · 2 », ni code de retrait, ni nom en gras', JSON.stringify(nets));
  });
  await essaie('porte', async () => {
    const app = lire('src/App.jsx');
    const p = (/function PorteAbonnement[\s\S]*?\n}\n/.exec(app) || [''])[0];
    dit(/x\.acces === false && x\.lecture !== true/.test(p) && /publierAbonnement\(x\)/.test(p), 'la porte ne ferme l’app QUE si la base ferme aussi la lecture ; elle publie l’état (garde, coque)');
    dit(/installerGardeEcriture\(SUPABASE_URL\)/.test(app) && /<BandeauAbonnement setTab=\{setTab\}\/>/.test(app) && /<ApercuSansAbonnement tab=\{tab\} setTab=\{setTab\}\/>/.test(app), '  la garde est posée ; la ligne de l’abonnement et l’aperçu flouté sont sur la coque');
    const reg = lire('src/ecrans/Reglages.jsx');
    dit(/onExport=\{async\(\)=>\{ if\(lectureSeuleActive\(\)\)\{ toast\(EXPORT_FERME\); return; \}/.test(app), '  sans abonnement, la sauvegarde complète est fermée');
    // (11 déc., confiance-argent) L'export COMPTABLE (CSV, tableau d'import, zip « Pour mon comptable ») est fermé sans
    // abonnement dans le CODE, pas seulement par l'écran voilé : chaque fonction d'export commence par la garde.
    const cpt = lire('src/ecrans/Compta.jsx');
    const gardee = (nom) => new RegExp('const ' + nom + ' = async \\([^)]*\\) => \\{\\n    if \\(!D \\|\\| enCours\\) return;\\n    if \\(lectureSeuleActive\\(\\)\\) \\{ toast\\(EXPORT_FERME\\); return; \\}').test(cpt);
    dit(gardee('telecharger') && gardee('preparerZip'), '  sans abonnement, l’export comptable (CSV, import, zip) est fermé');
    // (9 nov., Julien + RGPD art. 20) L'export de SES données reste ouvert sans abonnement.
    dit(/async function exporterMesDonnees\(\) \{/.test(reg) && !/async function exporterMesDonnees\(\) \{[^}]*lectureSeuleActive/.test(reg), '  sans abonnement, « Exporter mes données » reste ouvert (portabilité)');
  });

  console.log('── 3. Le portail Stripe : SON client, et rien sans Stripe');
  await essaie('portail', async () => {
    reset(); abos[A] = { statut: 'active', client_stripe: 'cus_A', abonnement_stripe: 'sub_A' };
    const r = await appel({ method: 'POST', mode: 'portail', headers: { authorization: 'Bearer aa.bb.A' }, corps: { customer: 'cus_B', client: 'cus_B' }, query: { customer: 'cus_B' } });
    const s = stripe.find((x) => x.chemin === 'billing_portal/sessions');
    dit(r.code === 200 && s && s.corps.get('customer') === 'cus_A', 'le portail s’ouvre sur le client de SA ligne — un `customer` envoyé par le navigateur est ignoré', `HTTP ${r.code} · ${s && s.corps.get('customer')}`);
    dit(s && /^https:\/\/vrm\.center\//.test(s.corps.get('return_url') || ''), '  retour FIXE sur vrm.center', s && s.corps.get('return_url'));
    reset(); abos[B] = { statut: 'active', client_stripe: 'cus_B' };
    const r2 = await appel({ method: 'POST', mode: 'portail', headers: { authorization: 'Bearer aa.bb.A' }, corps: { customer: 'cus_B' } });
    dit(r2.code === 404 && !stripe.some((x) => x.chemin === 'billing_portal/sessions'), '  sans abonnement à lui : 404, Stripe n’est pas appelé (jamais celui d’un autre)', `HTTP ${r2.code}`);
    const r3 = await appel({ method: 'POST', mode: 'portail', corps: {} });
    dit(r3.code === 401, '  sans session : 401');
    process.env.STRIPE_SECRET_KEY = ''; reset(); abos[A] = { statut: 'active', client_stripe: 'cus_A' };
    const r4 = await appel({ method: 'POST', mode: 'portail', headers: { authorization: 'Bearer aa.bb.A' } });
    const r5 = await appel({ mode: 'abonnement', headers: { authorization: 'Bearer aa.bb.A' } });
    process.env.STRIPE_SECRET_KEY = 'sk_test_banc';
    dit(r4.code === 503 && /pas encore branché/.test(r4.corps.message) && stripe.length === 0, 'Stripe absent : 503 avec une phrase, aucun appel', `HTTP ${r4.code}`);
    dit(r5.code === 200 && r5.corps.configure === false, '  … et la page sait que le paiement n’est pas branché (`configure: false`)');
  });

  console.log('── 4. Le parrainage');
  const get = (j) => appel({ mode: 'parrainage', headers: { authorization: 'Bearer ' + j } });
  const post = (j, code) => appel({ method: 'POST', mode: 'parrainage', headers: { authorization: 'Bearer ' + j }, corps: { action: 'rattacher', code } });
  await essaie('lien', async () => {
    reset();
    const r = await get('aa.bb.A');
    dit(r.code === 200 && r.corps.installe && /^[A-HJ-NP-Z2-9]{8}$/.test(r.corps.code) && r.corps.suivi.inscrits === 0, 'un code personnel de 8 signes, et un suivi en nombres', JSON.stringify(r.corps));
    const r2 = await get('aa.bb.A');
    dit(r2.corps.code === r.corps.code, '  le même code à chaque fois');
    dit(!JSON.stringify(r.corps).match(/[0-9a-f]{8}-[0-9a-f]{4}/), '  aucun identifiant de vendeur dans la réponse');
    dit(E.lienParrainage(r.corps.code) === `https://vrm.center/r/${r.corps.code}` && E.codeParrainDuChemin(`/r/${r.corps.code}`) === r.corps.code && E.codeParrainDuChemin(`/r/x<script>`) === "" && E.codeParrainDe('?parrain=' + r.corps.code.toLowerCase()) === r.corps.code && E.codeParrainDe('?parrain=x<script>') === '', '  le lien, et sa lecture (un code mal formé n’est pas gardé)');
    reset(); sansStripeTable = true;
    const r3 = await get('aa.bb.A');
    dit(r3.code === 200 && r3.corps.installe === false && !r3.corps.code, '  027 pas passée : « pas installé », aucun lien promis', JSON.stringify(r3.corps));
  });
  await essaie('règles', async () => {
    reset(); const code = (await get('aa.bb.A')).corps.code;
    let r = await post('aa.bb.A', code); dit(r.code === 400 && r.corps.raison === 'soi-meme', 'pas soi-même', JSON.stringify(r.corps));
    r = await post('aa.bb.B', code); dit(r.code === 409 && r.corps.raison === 'ancien', 'un compte de plus de 30 jours n’est pas un filleul', JSON.stringify(r.corps));
    reglages.parrainage = '0'; r = await post('aa.bb.N', code); dit(r.code === 409 && r.corps.raison === 'ferme' && !parr[N], 'éteint par défaut (`parrainage` = 0) : rien n’est rattaché', JSON.stringify(r.corps));
    reglages.parrainage = '1'; essais = ['email:n@exemple.test']; r = await post('aa.bb.N', code); dit(r.corps.raison === 'deja-essaye' && !parr[N], 'un essai déjà consommé (e-mail ou compte Vinted) : pas un filleul', JSON.stringify(r.corps));
    essais = []; vinted[A] = ['777']; vinted[N] = ['777']; r = await post('aa.bb.N', code); dit(r.corps.raison === 'soi-meme' && !parr[N], 'un compte Vinted en commun avec le parrain : c’est soi-même', JSON.stringify(r.corps));
    vinted[N] = ['888']; abos[N] = { statut: 'canceled', client_stripe: 'cus_N' }; r = await post('aa.bb.N', code); dit(r.corps.raison === 'deja-client', 'déjà client Stripe : pas un premier abonnement', JSON.stringify(r.corps));
    delete abos[N]; r = await post('aa.bb.N', 'ZZZZZZZZ'); dit(r.code === 404, 'code inconnu : 404');
    r = await post('aa.bb.N', code); dit(r.code === 200 && r.corps.ok && parr[N] && parr[N].parrain === A, 'compte neuf, code du parrain : rattaché', JSON.stringify(r.corps));
    const codeB = (await get('aa.bb.B')).corps.code;
    r = await post('aa.bb.N', codeB); dit(r.corps.raison === 'deja-parraine' && parr[N].parrain === A, 'UNE fois par filleul : un second parrain ne prend pas sa place', JSON.stringify(r.corps));
    const s = (await get('aa.bb.A')).corps.suivi;
    dit(s.inscrits === 1 && s.payes === 0, '  le parrain lit « 1 inscrit, 0 a payé »', JSON.stringify(s));
  });
  const facture = (client, montant, n) => evt('invoice.paid', { id: 'in_' + n, object: 'invoice', customer: client, amount_paid: montant, subscription: 'sub_x' }, 1000 + n);
  const webhook = async (c) => { const r = faireRes(); await compte(req({ method: 'POST', mode: 'webhook', headers: { 'stripe-signature': signer(c) }, corps: c }), r); return r; };
  await essaie('récompense', async () => {
    reset(); const code = (await get('aa.bb.A')).corps.code; await post('aa.bb.N', code);
    abos[N] = { statut: 'trialing', client_stripe: 'cus_N' }; abos[A] = { statut: 'active', client_stripe: 'cus_A' };
    let r = await webhook(facture('cus_N', 0, 1));
    dit(r.code === 200 && !(balance.cus_N || []).length && !(balance.cus_A || []).length && !parr[N].paye_le, 'la facture à 0 € de l’essai : rien n’est offert', `HTTP ${r.code}`);
    r = await webhook(facture('cus_N', 1699, 2));
    const fN = balance.cus_N || [], fA = balance.cus_A || [];
    // (22 déc., Julien : « c'est juste les 20 %, c'est déjà énorme ») Plus aucune semaine offerte.
    dit(r.code === 200 && fN.length === 0 && fA.length === 0, '(22 déc.) premier paiement réel : AUCUN jour offert, ni au filleul ni au parrain', JSON.stringify({ fN, fA }));
    dit(parr[N].paye_le && parr[N].credit_filleul_le && parr[N].credit_parrain_le, '  le paiement, la vérification et la comparaison des cartes sont rangés (aucun crédit)');
    await webhook(facture('cus_N', 1699, 2)); await webhook(facture('cus_N', 1699, 3));
    dit(!(balance.cus_N || []).length && !(balance.cus_A || []).length, 'webhook rejoué, mois suivant : toujours aucun crédit', `${(balance.cus_N || []).length} / ${(balance.cus_A || []).length}`);
    const s = (await get('aa.bb.A')).corps.suivi;
    dit(s.payes === 1 && s.enAttente === 0, '  le parrain lit « 1 a payé », rien en attente', JSON.stringify(s));
  });
  await essaie('parrain sans abonnement, programme éteint', async () => {
    reset(); const code = (await get('aa.bb.A')).corps.code; await post('aa.bb.N', code);
    abos[N] = { statut: 'active', client_stripe: 'cus_N' };
    await webhook(facture('cus_N', 1699, 1));
    dit(!(balance.cus_N || []).length && !parr[N].credit_parrain_le && parr[N].credit_filleul_le, 'parrain jamais abonné : rien n’attend, rien n’est crédité (le filleul est vérifié)', JSON.stringify(parr[N]));
    abos[A] = { statut: 'trialing', client_stripe: 'cus_A' };
    await webhook(facture('cus_A', 0, 2));
    dit(!(balance.cus_A || []).length && parr[N].credit_parrain_le && !parr[N].refus, '  il prend un client Stripe : cartes comparées, toujours aucun crédit', JSON.stringify(balance.cus_A || []));
    reset(); reglages.parrainage = '0'; parr[N] = { filleul: N, parrain: A, code: 'X' }; abos[N] = { statut: 'active', client_stripe: 'cus_N' }; abos[A] = { statut: 'active', client_stripe: 'cus_A' };
    const r = await webhook(facture('cus_N', 1699, 1));
    dit(r.code === 200 && !(balance.cus_N || []).length && !parr[N].credit_filleul_le, 'programme éteint : rien n’est noté, Stripe ne boucle pas (200)', `HTTP ${r.code}`);
  });
  // (11 nov., agent2-argent-parrainage) PAS SOI-MÊME, PAR LA CARTE.
  await essaie('même carte', async () => {
    reset(); let code = (await get('aa.bb.A')).corps.code; await post('aa.bb.N', code);
    abos[N] = { statut: 'active', client_stripe: 'cus_N' }; abos[A] = { statut: 'active', client_stripe: 'cus_A' };
    cartes.cus_N = ['fp_meme']; cartes.cus_A = ['fp_autre', 'fp_meme'];
    let r = await webhook(facture('cus_N', 1699, 1));
    dit(r.code === 200 && !(balance.cus_N || []).length && !(balance.cus_A || []).length && parr[N].refus === 'meme-carte', 'même carte chez le filleul et le parrain : aucun mois offert, refus rangé', JSON.stringify({ p: parr[N], N: balance.cus_N, A: balance.cus_A }));
    await webhook(facture('cus_N', 1699, 2));
    dit(!(balance.cus_N || []).length && !(balance.cus_A || []).length, '  rejoué, mois suivant : toujours rien');
    dit((await get('aa.bb.A')).corps.suivi.enAttente === 0, '  le parrain ne lit pas « en attente » pour un refus');
    reset(); code = (await get('aa.bb.A')).corps.code; await post('aa.bb.N', code);
    abos[N] = { statut: 'active', client_stripe: 'cus_N' }; abos[A] = { statut: 'active', client_stripe: 'cus_A' };
    cartes.cus_N = ['fp_n']; cartes.cus_A = ['fp_a'];
    r = await webhook(facture('cus_N', 1699, 1));
    dit(r.code === 200 && !(balance.cus_N || []).length && !(balance.cus_A || []).length && !parr[N].refus && parr[N].credit_filleul_le, 'cartes différentes : vérifié (aucun crédit depuis le 22 déc.)', JSON.stringify(parr[N]));
    reset(); code = (await get('aa.bb.A')).corps.code; await post('aa.bb.N', code);
    abos[N] = { statut: 'active', client_stripe: 'cus_N' }; abos[A] = { statut: 'active', client_stripe: 'cus_A' };
    cartesMuettes = true;
    r = await webhook(facture('cus_N', 1699, 1));
    dit(r.code === 503 && !(balance.cus_N || []).length && !(balance.cus_A || []).length, 'cartes pas lues chez Stripe : 503 (Stripe rejoue), rien crédité', `HTTP ${r.code}`);
    // Le parrain jamais abonné, qui s'abonne PLUS TARD avec la carte du filleul : son mois en attente n'est pas crédité.
    reset(); code = (await get('aa.bb.A')).corps.code; await post('aa.bb.N', code);
    abos[N] = { statut: 'active', client_stripe: 'cus_N' }; cartes.cus_N = ['fp_meme'];
    await webhook(facture('cus_N', 1699, 1));
    abos[A] = { statut: 'trialing', client_stripe: 'cus_A' }; cartes.cus_A = ['fp_meme'];
    await webhook(facture('cus_A', 0, 2));
    dit(!(balance.cus_A || []).length && parr[N].refus === 'meme-carte', '  parrain abonné plus tard avec la même carte : le filleul est refusé (ses 20 % ne partent pas)', JSON.stringify({ A: balance.cus_A, p: parr[N] }));
    const g = (await get('aa.bb.A')).corps;
    dit(g.modeTest === true, 'Stripe en clé de test : la route le dit (`modeTest`), l’écran l’écrit', JSON.stringify(g.modeTest));
  });
  await essaie('textes légaux', async () => {
    const cgv = lire('public/legal/cgv.html');
    dit(/Parrainage/.test(cgv) && !/semaine est offerte|12 semaines|7\/30/.test(cgv) && /Aucun autre avantage \(jour, semaine ou mois offert\)/.test(cgv) && /3 jours d’essai gratuit, puis une réduction de 10 % sur son premier mois/.test(cgv) && /20 %/.test(cgv) && /10 %/.test(cgv) && /se parrainer soi-même/.test(cgv) && /même carte de paiement/.test(cgv), 'CGV : le parrainage et ses règles sont écrits (dont « même carte de paiement », 11 nov.)');
    // (20 déc., Julien : « quand une personne résilie son abonnement, elle a encore ses anciennes données, mais ses
    //    nouvelles sont floutées ») : « lecture seule » n'est permis QUE pour les données d'avant la fin de la période
    //    payée ; jamais abonné ⇒ l'aperçu du 8 nov. ; date inconnue ⇒ aperçu.
    const ls = [...cgv.matchAll(/lecture seule/g)].map((m) => cgv.slice(Math.max(0, m.index - 160), m.index));
    dit(/un aperçu de tes données/.test(cgv) && /conservé et masqué/.test(cgv) && /rien n’est supprimé/.test(cgv) && ls.length >= 1 && ls.every((avant) => /jusqu’à la fin de ta période payée/.test(avant))
      && /après cette date, ou dont la date n’est pas connue, s’affichent en aperçu/.test(cgv),
      'CGV (8 nov. + 20 déc.) : sans abonnement, un aperçu ; résilié : l’avant lisible en lecture seule, l’après (ou sans date) en aperçu ; rien supprimé');
    // (15 déc., essai de 3 jours) Le rappel de J-3 tombe le premier jour : les CGV disent « pendant l’essai, puis la veille de sa fin ».
    dit(/un rappel y apparaît pendant l’essai, puis la veille de sa fin/.test(cgv) && /Paramètres → Abonnement → Résilier, puis confirmer/.test(cgv), 'CGV : les rappels d’essai et le chemin de résiliation (deux gestes)');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-abonnement-propre : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
