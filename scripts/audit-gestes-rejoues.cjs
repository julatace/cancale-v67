#!/usr/bin/env node
// Audit « UN GESTE REDEMANDÉ EST VRAIMENT FAIT, UN GESTE DOUBLÉ NE COMPTE QU'UNE FOIS » (31 déc. 2026).
// Exécute le VRAI api/compte.js et les vraies règles sur un Stripe simulé qui se comporte comme le vrai pour les clés
// d'idempotence : une clé déjà vue rend la PREMIÈRE réponse SANS rien exécuter ; la même clé avec d'autres paramètres est une
// erreur. Aucun appel réel, tout est inventé ici.
//   A résilier → reprendre → résilier dans la même minute : l'abonnement est bien résilié chez Stripe ;
//   B pause demandée → annulée → redemandée : la collecte est bien en pause chez Stripe ; une reprise EN COURS de pause doublée ne
//     facture qu'une fois ;
//   D deux touchers simultanés sur « Payer » : UNE seule page de paiement ouverte ; un nouvel essai dans la même minute rend une page
//     encore ouverte, jamais une page expirée ;
//   F « Payé » d'un créateur : daté au jour de PARIS ; deux fois au même instant ⇒ un seul versement ; un vrai 2e versement passe ;
//   G le seuil réglé dans l'Administration est celui de la liste des virements.
// AUDIT_RACINE=<arbre> : le même audit sur un autre arbre (le code d'avant ⇒ rouge).
'use strict';
const path = require('path');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const { creerMonde, appeler, brancherEnv, remplirMentions, SERVICE } = require('./_monde-paiement.cjs');
const importer = (f) => import('file://' + path.join(RACINE, f));
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 260) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); } };
const rep = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
const VraiDate = Date;
const figer = (ms) => { global.Date = class extends VraiDate { constructor(...a) { super(...(a.length ? a : [ms])); } static now() { return ms; } }; };

(async () => {
  const M = creerMonde({ parrainageOuvert: false });
  brancherEnv(M);
  // Les clés d'idempotence, comme chez Stripe, devant le monde simulé ; et ce qu'il ne sait pas servir : la pause, le client.
  const cles = new Map(), enCours = new Set(), clients = {}; let nCli = 0, factures = 0, attente = null;
  const monde = M.fetch;
  const servir = async (u, o, m, ch) => {
    const f = Object.fromEntries(new URLSearchParams(o.body || ''));
    if (ch === 'customers' && m === 'GET') return rep({ data: Object.values(clients).filter((c) => u.includes(encodeURIComponent(c.email))) });
    if (ch === 'customers' && m === 'POST') { const c = { id: 'cus_c' + (++nCli), email: f.email, metadata: { owner: f['metadata[owner]'] } }; clients[c.id] = c; return rep(c); }
    const s = /^subscriptions\/([^/]+)$/.exec(ch);
    if (s && m === 'POST') {
      const x = M.stripe.subs[s[1]];
      if (f['pause_collection[behavior]']) x.pause_collection = { behavior: f['pause_collection[behavior]'], resumes_at: Number(f['pause_collection[resumes_at]']) };
      if (f.pause_collection === '') x.pause_collection = null;
      if (f.billing_cycle_anchor === 'now') factures++;
    }
    return monde(u, o);
  };
  global.fetch = async (url, o = {}) => {
    const u = String(url), m = o.method || 'GET';
    if (!u.startsWith('https://api.stripe.com/v1/')) return monde(u, o);
    const ch = u.slice('https://api.stripe.com/v1/'.length).split('?')[0], cle = m === 'POST' && (o.headers || {})['Idempotency-Key'];
    // Deux touchers simultanés : les deux requêtes ont fini leurs lectures avant que l'une n'ouvre la page.
    if (attente && ch === 'checkout/sessions' && m === 'POST') await attente();
    if (!cle) return servir(u, o, m, ch);
    const vu = cles.get(cle), sig = ch + '|' + (o.body || '');
    if (vu) return vu.sig === sig ? rep(JSON.parse(vu.corps), vu.status) : rep({ error: { type: 'idempotency_error', message: 'Keys for idempotent requests can only be used with the same parameters' } }, 400);
    // La même clé pendant que la première requête est encore traitée : 409, comme chez Stripe.
    if (enCours.has(cle)) return rep({ error: { type: 'invalid_request_error', code: 'idempotency_key_in_use', message: 'There is currently another in-progress request using this Idempotent Key' } }, 409);
    enCours.add(cle);
    const r = await servir(u, o, m, ch), corps = await r.text();
    if (attente) await new Promise((x) => setTimeout(x, 150));
    enCours.delete(cle); cles.set(cle, { sig, corps, status: r.status });
    return rep(JSON.parse(corps), r.status);
  };
  const compte = (await importer('api/compte.js')).default;
  const DEB = await importer('api/_lib/debit-vendeur.js');
  await remplirMentions(RACINE);
  const poster = (U, mode, corps) => { DEB._viderDebits(); return appeler(compte, { method: 'POST', mode, headers: { authorization: 'Bearer ' + U.jeton }, corps: corps || {} }); };
  // Un abonné au mois, sa période finit dans 20 jours.
  const abonne = (n) => {
    const U = M.ajouterUtilisateur(n, `client${n}@exemple.test`), id = 'sub_t' + n, cus = 'cus_t' + n, fin = Math.floor(Date.now() / 1000) + 20 * 86400;
    M.stripe.subs[id] = { id, object: 'subscription', status: 'active', customer: cus, metadata: { owner: U.id, vrm_plan: 'pro' }, cancel_at_period_end: false, pause_collection: null, livemode: false,
      items: { data: [{ id: 'si_' + n, quantity: 1, price: M.stripe.prix[1], current_period_start: fin - 30 * 86400, current_period_end: fin }] } };
    M.base.abonnements[U.id] = { owner: U.id, statut: 'active', client_stripe: cus, abonnement_stripe: id, plan: 'pro', fin_periode: new Date(fin * 1000).toISOString() };
    return { U, sub: M.stripe.subs[id] };
  };
  // Au milieu d'une minute : les gestes d'un cas tombent tous dans la même.
  figer(Math.floor(VraiDate.now() / 60000) * 60000 + 20000);

  await essaie('A', async () => {
    const { U, sub } = abonne(1);
    const r1 = await poster(U, 'resilier'), a1 = sub.cancel_at_period_end;
    const r2 = await poster(U, 'reprendre'), a2 = sub.cancel_at_period_end;
    const r3 = await poster(U, 'resilier');
    dit(r1.code === 200 && a1 === true && r2.code === 200 && a2 === false, 'A1 résilier puis reprendre : fait chez Stripe', JSON.stringify([r1.corps, r2.corps]));
    dit(r3.code === 200 && sub.cancel_at_period_end === true, 'A2 résilier de nouveau dans la même minute : l’abonnement est vraiment résilié chez Stripe', `HTTP ${r3.code} ${JSON.stringify(r3.corps)} · Stripe cancel_at_period_end=${sub.cancel_at_period_end}`);
    await poster(U, 'reprendre');
    dit(sub.cancel_at_period_end === false, 'A3 et reprendre de nouveau : vraiment repris');
  });

  await essaie('B', async () => {
    const { U, sub } = abonne(2);
    const r1 = await poster(U, 'pause', { mois: 1 }), p1 = !!sub.pause_collection;
    const r2 = await poster(U, 'reprendre-pause'), p2 = !!sub.pause_collection;
    dit(r1.code === 200 && p1 && r2.code === 200 && !p2, 'B1 pause prévue puis annulée : fait chez Stripe', JSON.stringify([r1.corps, r2.corps]));
    const r3 = await poster(U, 'pause', { mois: 1 });
    dit(r3.code === 200 && !!sub.pause_collection, 'B2 la même pause redemandée : la collecte est vraiment en pause chez Stripe', `HTTP ${r3.code} ${JSON.stringify(r3.corps)} · pause_collection=${JSON.stringify(sub.pause_collection)}`);
    const r4 = await poster(U, 'reprendre-pause');
    dit(r4.code === 200 && !sub.pause_collection, 'B3 et annulée de nouveau : la pause est vraiment levée', JSON.stringify(sub.pause_collection));
    // Une reprise EN COURS de pause facture le nouveau mois : deux touchers ⇒ une facture.
    const { U: V, sub: s2 } = abonne(3);
    await poster(V, 'pause', { mois: 2 });
    const avant = Date.now(); figer(avant + 25 * 86400e3); factures = 0;
    const copie = JSON.parse(JSON.stringify(s2));
    const e1 = await poster(V, 'reprendre-pause');
    M.stripe.subs[s2.id] = copie;   // la 2e requête avait lu l'abonnement AVANT que la 1re n'écrive
    const e2 = await poster(V, 'reprendre-pause');
    dit(e1.code === 200 && e2.code === 200 && factures === 1, 'B4 reprise en cours de pause touchée deux fois : UN seul mois facturé', `${e1.code} ${e2.code} · ${factures} facture(s)`);
    figer(avant);
  });

  await essaie('D', async () => {
    const PAYER = { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'pro' };
    const U = M.ajouterUtilisateur(4, 'client4@exemple.test');
    const ouvertes = () => Object.values(M.stripe.sessions).filter((s) => s.f.client_reference_id === U.id && (s.status || 'open') === 'open');
    let ici = 0, lacher; const porte = new Promise((r) => { lacher = r; });
    attente = async () => { if (++ici >= 2) lacher(); await Promise.race([porte, new Promise((r) => setTimeout(r, 3000))]); };
    const t0 = Date.now();
    const un = poster(U, 'checkout', PAYER);
    figer(t0 + 7);   // le 2e toucher, 7 ms plus tard
    const [a, b] = await Promise.all([un, poster(U, 'checkout', PAYER)]);
    attente = null;
    dit(a.code === 200 && b.code === 200 && ouvertes().length === 1 && a.corps.url === b.corps.url, 'D1 deux touchers simultanés : UNE seule page de paiement', `${a.code} ${JSON.stringify(a.corps)} · ${b.code} ${JSON.stringify(b.corps)} · ${ouvertes().length} ouverte(s)`);
    const c = await poster(U, 'checkout', PAYER), d = await poster(U, 'checkout', PAYER);
    const viv = ouvertes();
    dit(c.code === 200 && d.code === 200 && viv.length === 1 && viv[0].url === d.corps.url, 'D2 de nouveaux essais dans la même minute : la page rendue est ouverte, et c’est la seule', `${d.code} ${JSON.stringify(d.corps)} · ouvertes ${viv.map((x) => x.id)}`);
  });

  const { routeAffiliation } = await importer('api/_lib/affiliation-route.js');
  const P = await importer('api/_lib/partenaires.js'), PR = await importer('api/_lib/partenaires-regle.js');
  const { virementsDuMois } = await importer('api/_lib/affiliation.js');
  void virementsDuMois; void PR;
  const CREA = 'cccccccc-1111-4111-8111-000000000001';
  // Une base à la forme PostgREST : le créateur, ses versements (clé primaire `id`, comme la 043), le journal.
  let versements, dues, seuil, lectures;
  const poserBase = () => {
    versements = []; dues = { '2026-11': 6000 }; seuil = 5000; lectures = null;
    global.fetch = async (url, o = {}) => {
      const u = decodeURIComponent(String(url)), m = o.method || 'GET', t = (/\/rest\/v1\/([a-z_]+)/.exec(u) || [])[1];
      if (t === 'partenaires') return rep([{ id: CREA, code: 'NINA', nom: 'Nina', compte: null, contact: null, pause_le: null, coupon: null, type: 'createur' }]);
      if (t === 'partenaire_versements' && m === 'GET') return rep(versements.filter((v) => { const x = /mois=eq\.([\d-]+)/.exec(u); return !x || v.mois === x[1]; }));
      if (t === 'partenaire_versements' && m === 'POST') {
        for (const l of JSON.parse(o.body)) { const id = l.id || crypto.randomUUID(); if (versements.some((v) => v.id === id)) return rep({ code: '23505', message: 'duplicate key value' }, 409); versements.push({ ...l, id }); }
        return new Response(null, { status: 201 });
      }
      return m === 'GET' ? rep([]) : new Response(null, { status: 201 });
    };
  };
  const liste = () => ({ http: 200, corps: { ok: true, installe: true, seuilCentimes: seuil, partenaires: [{ id: CREA, code: 'NINA', nom: 'Nina', type: 'createur', acces_compte: null, chiffres: { mois: Object.entries(dues).map(([mois, d]) => {
    const v = versements.filter((x) => x.mois === mois).reduce((s, x) => s + x.montant_centimes, 0); return { mois, dueCentimes: d, verseCentimes: v, resteCentimes: d - v }; }) } }] } });
  const deps = {
    repondre: (res, c, x) => res.status(c).json(x), utilisateurDe: async () => ({ id: M.proprio }), proprio: async () => M.proprio, lireCorpsJson: async (r) => r.corps,
    listeAdmin: async () => { const l = liste(); if (lectures) await lectures(); return l; }, listeAVerser: async () => ({ http: 200, corps: { installe: true, parrains: [] } }),
    actionAdmin: P.actionAdmin, envoyerMailCompte: async () => false,
  };
  const aff = async (method, corps, query = {}) => { const r = { setHeader() {}, status(n) { r.code = n; return r; }, json(x) { r.corps = x; return r; } }; await routeAffiliation({ method, corps, query, headers: {} }, r, deps); return r; };
  const paye = (centimes) => aff('POST', { action: 'virement-paye', sorte: 'createur', id: CREA, centimes });

  await essaie('F', async () => {
    process.env.SUPABASE_SERVICE_KEY = SERVICE;
    poserBase();
    figer(VraiDate.parse('2026-12-31T23:30:00Z'));   // 1er janvier, 0 h 30 à Paris
    const r = await paye(6000);
    dit(r.code === 200 && versements.length === 1 && versements[0].verse_le === '2027-01-01', 'F1 « Payé » le 1er janvier à 0 h 30 (Paris) : daté du 1er janvier', `${r.code} ${JSON.stringify(r.corps)} ${JSON.stringify(versements)}`);
    poserBase(); figer(VraiDate.parse('2026-12-15T10:00:00Z'));
    let n = 0, lacher; const porte = new Promise((x) => { lacher = x; });
    lectures = async () => { if (++n >= 2) lacher(); await porte; };
    const [a, b] = await Promise.all([paye(6000), paye(6000)]);
    lectures = null;
    dit(versements.length === 1 && [a.code, b.code].sort().join() === '200,409', 'F2 « Payé » touché deux fois au même instant : UN seul versement noté, l’autre refusé', `${a.code} ${b.code} · ${versements.length} versement(s)`);
    dues['2026-11'] = 12000;
    const c = await paye(6000);
    dit(c.code === 200 && versements.length === 2, 'F3 un vrai second versement du même mois (même montant) passe', `${c.code} ${JSON.stringify(c.corps)}`);
    const d = await P.actionAdmin({ action: 'verse', id: CREA, mois: '2026-10', centimes: 1000, le: '2026-12-15' }), e = await P.actionAdmin({ action: 'verse', id: CREA, mois: '2026-10', centimes: 1000, le: '2026-12-15' });
    dit(d.http === 200 && e.http === 200 && versements.length === 4, 'F4 « Versé » noté à la main deux fois de suite, exprès : les deux restent', `${d.http} ${e.http}`);
  });

  await essaie('G', async () => {
    poserBase(); seuil = 10000;
    const v = await aff('GET', null, { quoi: 'virements' });
    const l = v.corps || {};
    dit(v.code === 200 && l.seuilCentimes === 10000 && Array.isArray(l.aPayer) && l.aPayer.length === 0, 'G1 seuil réglé à 100 € : 60 € ne sont pas « à payer »', `${v.code} ${JSON.stringify(l).slice(0, 200)}`);
  });

  global.Date = VraiDate;
  console.log(`\n${ok} vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
