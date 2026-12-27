#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE PAYS ET LA TVA DU CLIENT QUI S'ABONNE (22 déc. 2026)
//        node scripts/audit-tva-clients.cjs [--prouve]
//  Règles : api/_lib/fiscalite-client.js ; branchées dans api/compte.js (checkout, webhook, abonnement).
//   T1  règles pures : particulier GB refusé, pro GB (gb_vat) accepté, pays pas lu ⇒ jamais un refus ;
//       « Autoliquidation » SEULEMENT si VRM a SON n° de TVA (editeur.tvaIntracom) ET le n° UE du client est vérifié
//       par VIES ; sinon 293 B.
//   T2  la VRAIE route checkout : adresse de facturation obligatoire, n° de TVA proposé, mise à jour du client.
//   T3  le VRAI webhook (monde simulé) : particulier GB ⇒ remboursé, annulé, rangé « refus », dit par mode=abonnement ;
//       pro GB et particulier FR ⇒ rien d'annulé ; pied des factures 293 B, ou « Autoliquidation » aux deux conditions ;
//       la facture brouillon (invoice.created) reçoit le pied relu.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
if (process.argv.includes('--prouve')) {
  const { prouver } = require('./_mutations-audit.cjs');
  prouver(__filename, path.join(__dirname, '..'), {
    'particulier GB accepté': [['api/_lib/fiscalite-client.js', "export const PAYS_PARTICULIERS_FERMES = Object.freeze(['GB']);", 'export const PAYS_PARTICULIERS_FERMES = Object.freeze([]);']],
    'autoliquidation sans le n° de VRM': [['api/_lib/fiscalite-client.js', 'if (vrm && p && p !== \'FR\'', 'if (p && p !== \'FR\'']],
    'n° du client non vérifié accepté': [['api/_lib/fiscalite-client.js', "&& t.verification && String(t.verification.status || '') === 'verified');", ');']],
    'adresse de facturation facultative': [['api/compte.js', "    billing_address_collection: 'required',\n", '']],
    'refus sans remboursement': [['api/compte.js', '      const rb = await rembourserPremiereFacture(obj);', '      const rb = { ok: true };']],
    'refus sans annulation': [['api/compte.js', "      const d = await stripeApi('DELETE', `subscriptions/${encodeURIComponent(sub.id)}`, null, `vrm-refus-annule-${sub.id}`);", '      const d = { ok: true, data: {} };']],
    'client créé sans pied': [['api/compte.js', "invoice_settings: { footer: MENTION_293B }, tax_exempt: 'none' }, `vrm-client-${u.id}`", "tax_exempt: 'none' }, `vrm-client-${u.id}`"]],
    'client d’un autre compte repris': [['api/compte.js', "c.metadata && c.metadata.owner === u.id);", "c.email === email);"]],
    'facture brouillon sans pied': [['api/compte.js', "await stripeApi('POST', `invoices/${encodeURIComponent(obj.id)}`, { footer: piedFacture(rg) });", 'void rg;']],
  }, ['public', 'scripts']);
  return;
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); } };
const fin = () => { console.log(`\n${ko ? '❌' : '✅'} audit-tva-clients : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); };

(async () => {
  // ── T1 · règles pures ─────────────────────────────────────────────────────────────────────────────────────────
  let F;
  try { F = await import('file://' + path.join(R, 'api', '_lib', 'fiscalite-client.js')); } catch (e) { dit(false, 'T1 la règle se charge', e.message); return fin(); }
  const V = (status) => ({ verification: { status } });
  const AVEC = { tvaIntracom: 'FR12345678901' }, SANS = { tvaIntracom: null };
  await essaie('T1', async () => {
    dit(F.decisionPays({ pays: 'GB', taxIds: [] }).ok === false && F.decisionPays({ pays: 'gb' }).raison === 'pays-particulier', 'T1a particulier du Royaume-Uni (sans n° de TVA) : refusé');
    dit(F.decisionPays({ pays: 'GB', taxIds: [{ type: 'gb_vat', value: 'GB123456789' }] }).ok === true, 'T1b pro britannique (n° gb_vat) : accepté');
    dit(F.decisionPays({ pays: 'GB', taxIds: [{ type: 'eu_vat', value: 'DE123456789' }] }).ok === false && F.decisionPays({ pays: 'GB', taxIds: [{ type: 'gb_vat', value: ' ' }] }).ok === false, 'T1c un autre type de n°, ou un n° vide : toujours un particulier');
    dit(['FR', 'DE', 'US', 'CH'].every((p) => F.decisionPays({ pays: p }).ok) && F.decisionPays({}).ok && F.decisionPays({ pays: 'XYZ' }).ok, 'T1d France, UE, hors UE, pays pas lu : jamais refusé (pas de refus deviné)');
    const de = [{ type: 'eu_vat', value: 'DE 123456789', ...V('verified') }];
    dit(F.regimeFacture({ pays: 'DE', taxIds: de, editeur: SANS }).regime === '293B', 'T1e n° UE vérifié MAIS VRM sans n° de TVA intracom (aujourd’hui) : 293 B');
    dit(F.regimeFacture({ pays: 'DE', taxIds: de, editeur: { tvaIntracom: 'valeur d’essai' } }).regime === '293B', 'T1f un n° de VRM mal formé ne compte pas : 293 B');
    for (const st of ['pending', 'unverified', 'unavailable', undefined]) {
      dit(F.regimeFacture({ pays: 'DE', taxIds: [{ type: 'eu_vat', value: 'DE123456789', ...(st ? V(st) : {}) }], editeur: AVEC }).regime === '293B', `T1g VRM avec n°, client « ${st || 'sans vérification'} » : 293 B`);
    }
    const a = F.regimeFacture({ pays: 'DE', taxIds: de, editeur: AVEC });
    dit(a.regime === 'autoliquidation' && a.tvaVrm === 'FR12345678901' && a.tvaClient === 'DE123456789', 'T1h les DEUX conditions : autoliquidation, avec les deux n°');
    dit(/^Autoliquidation\. .*FR12345678901.*DE123456789/.test(F.piedFacture(a)) && F.exemptionStripe(a) === 'reverse', 'T1i pied « Autoliquidation » + les deux n°, client « reverse »');
    dit(F.regimeFacture({ pays: 'FR', taxIds: [{ type: 'eu_vat', value: 'FR99999999999', ...V('verified') }], editeur: AVEC }).regime === '293B'
      && F.regimeFacture({ pays: 'US', taxIds: de, editeur: AVEC }).regime === '293B', 'T1j client français ou hors UE : 293 B');
    dit(F.piedFacture({ regime: '293B' }) === 'TVA non applicable, art. 293 B du CGI' && F.exemptionStripe({ regime: '293B' }) === 'none', 'T1k pied 293 B, client « none »');
  });

  // ── T4 · les CGV le disent ───────────────────────────────────────────────────────────────────────────────────────
  const cgv = require('fs').readFileSync(path.join(R, 'public', 'legal', 'cgv.html'), 'utf8');
  dit(/pas encore proposé aux particuliers résidant au Royaume-Uni/.test(cgv) && /annulé et intégralement remboursé/.test(cgv) && /adresse de facturation est demandée/.test(cgv), 'T4 les CGV disent : adresse demandée, particuliers du Royaume-Uni pas encore, remboursés');
  const ed = require('fs').readFileSync(path.join(R, 'public', 'legal', 'editeur.js'), 'utf8');
  dit(/\n  tvaIntracom: null,/.test(ed) && !/VRM_EDITEUR_OBLIGATOIRES = \[[^\]]*tvaIntracom/.test(ed), 'T5 editeur.js : tvaIntracom vide aujourd’hui (rien d’inventé), facultatif pour ouvrir le paiement');

  // ── T2, T3 · la VRAIE route dans un monde simulé ──────────────────────────────────────────────────────────────
  const { creerMonde, appeler, livrer, brancherEnv, remplirMentions } = require(path.join(R, 'scripts', '_monde-paiement.cjs'));
  const M = creerMonde();
  brancherEnv(M);
  // Ce que le monde ne sait pas encore servir : le client (adresse, n° de TVA et leur vérification), ses mises à jour,
  // les paiements d'une facture, les remboursements, le pied d'une facture brouillon.
  const T = { clients: {}, majClients: [], remb: [], factures: [], suppr: [], crees: {}, creations: [], cles: {}, nCree: 0 };
  const formulaire = (s) => { const o = {}; for (const [k, v] of new URLSearchParams(s || '')) o[k] = v; return o; };
  const rep = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  const fetchMonde = M.fetch;
  global.fetch = async (url, o = {}) => {
    const u = String(url), m = o.method || 'GET';
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const ch = u.slice('https://api.stripe.com/v1/'.length).split('?')[0];
      if (ch === 'customers' && m === 'GET') { const q = formulaire(u.split('?')[1]); return rep({ object: 'list', data: Object.values(T.crees).filter((c) => c.email === q.email) }); }
      if (ch === 'customers' && m === 'POST') {
        const f = formulaire(o.body); const cle = (o.headers || {})['Idempotency-Key'];
        if (cle && T.cles[cle]) return rep(T.cles[cle]);
        const c = { id: 'cus_cree_' + (++T.nCree), email: f.email, metadata: { owner: f['metadata[owner]'] }, invoice_settings: { footer: f['invoice_settings[footer]'] || null } };
        T.crees[c.id] = c; T.creations.push(f); if (cle) T.cles[cle] = c; return rep(c);
      }
      let x = /^customers\/([^/]+)$/.exec(ch);
      if (x && m === 'GET' && /expand/.test(u)) { const c = T.clients[decodeURIComponent(x[1])] || {}; return rep({ id: x[1], address: { country: c.pays || null }, tax_ids: { object: 'list', data: c.ids || [] } }); }
      if (x && m === 'POST') { T.majClients.push({ id: decodeURIComponent(x[1]), f: formulaire(o.body) }); return rep({ id: x[1] }); }
      if (ch === 'invoice_payments') { const q = formulaire(u.split('?')[1]); return rep({ object: 'list', data: [{ status: 'paid', payment: { type: 'payment_intent', payment_intent: 'pi_' + q.invoice } }] }); }
      if (ch === 'refunds' && m === 'POST') { T.remb.push(formulaire(o.body)); return rep({ id: 're_' + T.remb.length, status: 'succeeded' }); }
      x = /^invoices\/([^/]+)$/.exec(ch);
      if (x && m === 'POST') { T.factures.push({ id: decodeURIComponent(x[1]), f: formulaire(o.body) }); return rep({ id: x[1] }); }
      if (/^subscriptions\//.test(ch) && m === 'DELETE') T.suppr.push(ch);
    }
    return fetchMonde(u, o);
  };
  let compte;
  try { compte = (await import('file://' + path.join(R, 'api', 'compte.js'))).default; } catch (e) { dit(false, 'api/compte.js se charge', e.message); return fin(); }
  const restaurer = await remplirMentions(R);
  const E = globalThis.VRM_EDITEUR || {};
  let n = 1;
  const nouveau = () => { if (++n === 9) ++n; return M.ajouterUtilisateur(n, `client${n}@exemple.test`); };   // 9 = le propriétaire du monde

  // Un client paie, puis Stripe envoie checkout.session.completed avec SON adresse et SES n°.
  const souscrire = async (pays, ids) => {
    const U = nouveau();
    const r = await appeler(compte, { method: 'POST', mode: 'checkout', headers: { authorization: 'Bearer ' + U.jeton }, corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'pro' } });
    const sid = Object.keys(M.stripe.sessions).pop();
    if (r.code !== 200) throw new Error(`checkout ${pays} : HTTP ${r.code} ${JSON.stringify(r.corps)}`);
    const p = M.payer(sid);
    T.clients[p.client] = { pays, ids };
    const [cs, ...reste] = p.evenements;
    cs[1].invoice = 'in_premiere_' + p.sub;
    cs[1].amount_total = 1999;
    cs[1].customer_details = { address: { country: pays }, tax_ids: (ids || []).map((t) => ({ type: t.type, value: t.value })) };
    const rr = await livrer(compte, M, [cs]);
    return { U, r, p, rep: rr[0], session: M.stripe.sessions[sid], reste };
  };

  await essaie('T2', async () => {
    const s = await souscrire('FR', []);
    const f = (s.session && s.session.f) || {};
    dit(s.r.code === 200 && f.billing_address_collection === 'required', 'T2a la session exige l’adresse de facturation (le pays du client)', `HTTP ${s.r.code} ${JSON.stringify(s.r.corps).slice(0, 120)}`);
    dit(f['tax_id_collection[enabled]'] === 'true', 'T2b le n° de TVA d’un professionnel est proposé (facultatif)');
    const cree = T.crees[f.customer];
    dit(!!cree && cree.invoice_settings.footer === 'TVA non applicable, art. 293 B du CGI' && cree.metadata.owner === s.U.id && !f.customer_email, 'T2c le client Stripe est créé AVANT la session, pied 293 B : la 1re facture le porte (aucun geste dans le tableau de bord)', JSON.stringify({ customer: f.customer, cree }));
    dit(f['customer_update[name]'] === 'auto' && f['customer_update[address]'] === 'auto', 'T2d client passé à la session avec customer_update name/address « auto » (exigé par tax_id_collection)');
    // Un second clic du même vendeur : le MÊME client, retrouvé (e-mail + owner), pas un second.
    const Z = nouveau();
    const ra = await appeler(compte, { method: 'POST', mode: 'checkout', headers: { authorization: 'Bearer ' + Z.jeton }, corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'pro' } });
    const fa = (M.stripe.sessions[Object.keys(M.stripe.sessions).pop()] || {}).f || {};
    const avant = T.creations.length;
    const r2 = await appeler(compte, { method: 'POST', mode: 'checkout', headers: { authorization: 'Bearer ' + Z.jeton }, corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'pro' } });
    const f2 = (M.stripe.sessions[Object.keys(M.stripe.sessions).pop()] || {}).f || {};
    dit(ra.code === 200 && r2.code === 200 && T.creations.length === avant && f2.customer === fa.customer && !!fa.customer, 'T2e second clic : le même client retrouvé, aucun doublon', `HTTP ${r2.code} · ${T.creations.length - avant} · ${f2.customer}`);
    // Un client Stripe au même e-mail mais d'un AUTRE compte VRM n'est jamais repris.
    const W = nouveau();
    T.crees.cus_autre = { id: 'cus_autre', email: W.email, metadata: { owner: 'un-autre-compte' }, invoice_settings: {} };
    const r3 = await appeler(compte, { method: 'POST', mode: 'checkout', headers: { authorization: 'Bearer ' + W.jeton }, corps: { cgv: true, plateforme: 'vinted', accesImmediat: true, risques: true, plan: 'pro' } });
    const f3 = (M.stripe.sessions[Object.keys(M.stripe.sessions).pop()] || {}).f || {};
    dit(r3.code === 200 && f3.customer && f3.customer !== 'cus_autre' && T.crees[f3.customer].metadata.owner === W.id, 'T2f un client au même e-mail mais d’un autre compte VRM n’est jamais repris', JSON.stringify({ c: f3.customer }));
  });

  await essaie('T3 GB particulier', async () => {
    const avant = T.remb.length;
    const s = await souscrire('GB', []);
    const l = M.base.abonnements[s.U.id] || {};
    dit(s.rep.code === 200 && T.remb.length === avant + 1 && T.remb[T.remb.length - 1].payment_intent === 'pi_in_premiere_' + s.p.sub, 'T3a particulier GB : la première facture est remboursée', `HTTP ${s.rep.code} ${JSON.stringify(s.rep.corps)}`);
    dit(T.suppr.some((c) => c.includes(s.p.sub)) && M.stripe.subs[s.p.sub].status === 'canceled' && M.stripe.subs[s.p.sub].metadata.vrm_refus === 'pays-particulier', 'T3b … l’abonnement est annulé chez Stripe et marqué');
    dit(l.statut === 'canceled' && l.comptes_vendeurs && l.comptes_vendeurs.refus === 'pays-particulier', 'T3c … la ligne rangée est « annulé », avec le refus', JSON.stringify(l));
    const a = await appeler(compte, { mode: 'abonnement', headers: { authorization: 'Bearer ' + s.U.jeton } });
    dit(a.corps && a.corps.refusPays === 'pays-particulier' && a.corps.acces === false, 'T3d mode=abonnement dit le refus (l’app affiche le message traduit)', JSON.stringify(a.corps && { refusPays: a.corps.refusPays, acces: a.corps.acces }));
    const r2 = await livrer(compte, M, [['checkout.session.completed', { ...JSON.parse(JSON.stringify({ id: 'cs_rejeu', object: 'checkout.session', mode: 'subscription', subscription: s.p.sub, client_reference_id: s.U.id, customer: s.p.client, invoice: 'in_premiere_' + s.p.sub, customer_details: { address: { country: 'GB' }, tax_ids: [] } })) }]]);
    dit(r2[0].code === 200 && T.remb.length === avant + 1, 'T3e un rejeu du webhook ne rembourse pas deux fois', `${r2[0].code} · ${T.remb.length - avant}`);
  });

  await essaie('T3 GB pro', async () => {
    const avant = T.remb.length;
    const s = await souscrire('GB', [{ type: 'gb_vat', value: 'GB123456789', verification: { status: 'verified' } }]);
    const l = M.base.abonnements[s.U.id] || {};
    dit(s.rep.code === 200 && T.remb.length === avant && M.stripe.subs[s.p.sub].status === 'active' && l.statut === 'active' && !(l.comptes_vendeurs && l.comptes_vendeurs.refus), 'T3f pro britannique (n° gb_vat) : abonné, rien de remboursé', JSON.stringify(l));
  });

  const pied = (client) => { const x = T.majClients.filter((c) => c.id === client).pop(); return x ? x.f : null; };
  await essaie('T3 pieds', async () => {
    const fr = await souscrire('FR', []);
    const pf = pied(fr.p.client);
    dit(pf && pf['invoice_settings[footer]'] === 'TVA non applicable, art. 293 B du CGI' && pf.tax_exempt === 'none' && M.stripe.subs[fr.p.sub].status === 'active', 'T3g particulier français : abonné, pied 293 B', JSON.stringify(pf));
    E.tvaIntracom = null;
    const de0 = await souscrire('DE', [{ type: 'eu_vat', value: 'DE123456789', verification: { status: 'verified' } }]);
    dit((pied(de0.p.client) || {})['invoice_settings[footer]'] === 'TVA non applicable, art. 293 B du CGI', 'T3h pro allemand vérifié, VRM SANS n° de TVA intracom : 293 B (condition a)', JSON.stringify(pied(de0.p.client)));
    E.tvaIntracom = 'FR12345678901';
    const de1 = await souscrire('DE', [{ type: 'eu_vat', value: 'DE123456789', verification: { status: 'pending' } }]);
    dit((pied(de1.p.client) || {})['invoice_settings[footer]'] === 'TVA non applicable, art. 293 B du CGI', 'T3i VRM avec n°, n° du client « en attente » chez VIES : 293 B (condition b)', JSON.stringify(pied(de1.p.client)));
    const de2 = await souscrire('DE', [{ type: 'eu_vat', value: 'DE123456789', verification: { status: 'verified' } }]);
    const p2 = pied(de2.p.client) || {};
    dit(/^Autoliquidation\./.test(p2['invoice_settings[footer]'] || '') && p2.tax_exempt === 'reverse', 'T3j les deux conditions : pied « Autoliquidation », client « reverse »', JSON.stringify(p2));
    // La facture suivante : le n° du client devenu vérifié entre-temps compte (relu à invoice.created).
    T.clients[de1.p.client].ids[0].verification.status = 'verified';
    const r = await livrer(compte, M, [['invoice.created', { id: 'in_suivante', object: 'invoice', status: 'draft', customer: de1.p.client, subscription: de1.p.sub }]]);
    const fa = T.factures.filter((x) => x.id === 'in_suivante').pop();
    dit(r[0].code === 200 && fa && /^Autoliquidation\./.test(fa.f.footer || ''), 'T3k facture brouillon : pied relu (n° vérifié depuis) ⇒ « Autoliquidation »', JSON.stringify(fa));
    E.tvaIntracom = null;
    await livrer(compte, M, [['invoice.created', { id: 'in_sans_vrm', object: 'invoice', status: 'draft', customer: de1.p.client, subscription: de1.p.sub }]]);
    const fb = T.factures.filter((x) => x.id === 'in_sans_vrm').pop();
    dit(fb && fb.f.footer === 'TVA non applicable, art. 293 B du CGI', 'T3l … et 293 B dès que VRM n’a plus de n° de TVA', JSON.stringify(fb));
  });
  restaurer();
  fin();
})().catch((e) => { dit(false, 'audit', String(e && e.stack || e)); fin(); });
