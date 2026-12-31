#!/usr/bin/env node
// audit-cotisations-2027.cjs (31 déc. 2026) — VINTED ET eBAY PRÉLÈVENT LES COTISATIONS SOCIALES DÈS LE 1er JANVIER 2027.
// Exécute les VRAIES règles : src/retenueLue.js, src/urssafPrecompte.js, src/previsionUrssaf.js, `ventesDeclarables`
// (api/_lib/ventes-regle.js, refabriquée d'App.jsx), `caDeclarableParMois` (App.jsx), la copie de l'app portée par le panneau (vrm-gestion-regles.js : bénéfice, échéances,
// suivi) et la vraie notification du serveur. Horloges FIXÉES : 31 déc. 2026, 1er janv., 1er févr., 1er avr. 2027.
// Faits et sources : docs/passation/2026-12-31-cotisations-2027.md.
// `--mutation=X` (doit rougir) : double · oubli · avant · melange · sans-couvert · charge-double · lu-faux · reporte-sans · acheteur
const fs = require('fs'), path = require('path'), vm = require('vm');
const ICI = path.join(__dirname, '..'), lire = (p) => fs.readFileSync(path.join(ICI, p), 'utf8');
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
let RP = lire('src/urssafPrecompte.js'), RL = lire('src/retenueLue.js'), PAN = lire('vinted-sync-extension/vrm-gestion-regles.js'), BG = lire('vinted-sync-extension/background.js');
const muter = (t, a, b) => { if (!t.includes(a)) { console.error('ancre absente :', a); process.exit(2); } return t.replace(a, b); };
if (mut === 'double') RP = muter(RP, 'resteC: totalC - couvertC - aVerifierC,', 'resteC: totalC - aVerifierC,');
if (mut === 'oubli') RP = muter(RP, "(et.e === 'oui' ? 'couvert' : 'aDeclarer')", "'couvert'");
if (mut === 'avant') { RP = muter(RP, '  if (ym < DEBUT_PRECOMPTE[p]) return null;\n', ''); RP = muter(RP, 'if (!ym || ym < DEBUT_PRECOMPTE.eBay)', 'if (!ym)'); }
if (mut === 'melange') RP = muter(RP, 'dejaPayeC: rel ? rel.cotC : lus.length ? lus.reduce((t, c) => t + c.luC, 0) : null,', 'dejaPayeC: rel ? rel.cotC : couverts.length ? couverts.reduce((t, c) => t + (c.luC || 0) + (c.estimeC || 0), 0) : null,');
if (mut === 'sans-couvert') RP = muter(RP, "type === 'pro' ? (rel ? 'couvert' : 'aVerifier') : 'aVerifier';", "type === 'pro' ? 'couvert' : 'aVerifier';");
if (mut === 'charge-double') RP = muter(RP, 'cotC += (p.dejaPayeC || 0) + p.estimeC + partDe(c - p.couvertC, tauxDe(m.ym));', 'cotC += (p.dejaPayeC || 0) + p.estimeC + partDe(c, tauxDe(m.ym));');
if (mut === 'lu-faux') RL = muter(RL, 'if (t != null && Math.abs(c - (prixC * t) / 100) > 1.5) return null;', '');
if (mut === 'reporte-sans') RP = muter(RP, "if (m !== ym && x.e === 'sans') return null;", '');
if (mut === 'acheteur') BG = muter(BG, "if (!m || !/^(?:action|status)_message$/.test(String(m.entity_type || '')) || !m.entity", 'if (!m || !m.entity');
const tP = path.join(ICI, 'src', `.audit-c27-p-${process.pid}.mjs`), tL = path.join(ICI, 'src', `.audit-c27-l-${process.pid}.mjs`);
fs.writeFileSync(tP, RP); fs.writeFileSync(tL, RL);
let ko = 0, n = 0; const J = (x) => JSON.stringify(x);
const dit = (ok, l, d) => { n++; if (!ok) ko++; if (!ok || process.argv.includes('--tout')) console.log(`${ok ? '✅' : '❌'} ${l}${!ok && d !== undefined ? ' — ' + (typeof d === 'string' ? d : J(d)) : ''}`); };
(async () => {
  try {
    const M = await import(tP), L = await import(tL), PV = await import(path.join(ICI, 'src/previsionUrssaf.js')), R = await import(path.join(ICI, 'api/_lib/urssaf-regle.js')), V = await import(path.join(ICI, 'api/_lib/ventes-regle.js')), S = await import(path.join(ICI, 'api/_lib/rappel-urssaf.js'));
    const regle = { nextUrssafDeadline: R.nextUrssafDeadline, moisPeriodeUrssaf: R.moisPeriodeUrssaf, montantPeriodeUrssaf: R.montantPeriodeUrssaf, moisDeclare: R.moisDeclare, aPayerUrssaf: R.aPayerUrssaf };
    // ── 1. LIRE la retenue, sans inventer de nom ───────────────────────────────────────────────────────────────────
    const lj = L.retenueDansJson, lt = L.retenueDansTexte;
    dit(J(lj({ order: { social_contributions: { withheld: { amount: '6.0', currency_code: 'EUR' }, rate: '15.0' } } }, 4000)) === J({ c: 600, taux: 15 }), 'lu : 40 € à 15 % ⇒ 6 € (l’exemple de Vinted), quel que soit le nom exact du champ');
    dit(lj({ social_contribution_amount: 6 }, 4000).c === 600 && lj({ withholding: { amount: '6.00', currency_code: 'EUR' } }, 4000).c === 600, 'lu : montant nu, ou objet montant + devise');
    dit(lj({ social_contributions: { amount: { amount: '6', currency_code: 'EUR' }, rate: 12 } }, 4000) === null, 'pas lu : le montant contredit le taux écrit ⇒ null, la vente reste estimée', lj({ social_contributions: { amount: { amount: '6', currency_code: 'EUR' }, rate: 12 } }, 4000));
    dit(lj({ social_contributions: { base_amount: 40, amount: 6 } }, 4000) === null && lj({ social_contributions: { amount: { amount: '6', currency_code: 'GBP' } } }, 4000) === null && lj({ social_contributions: { amount: 39 } }, 4000) === null, 'pas lu : deux montants, une autre devise, ou plus de 35 % du prix');
    dit(lj({ income_tax_withholding: { amount: '6', currency_code: 'EUR' }, service_fee: { amount: '2.7' }, offer: { price: { amount: '40', currency_code: 'EUR' } } }, 4000) === null, 'pas lu : l’impôt, la protection acheteurs et le prix ne sont pas une cotisation');
    dit(lj({ social_contributions: { amount: 0 } }, 4000) === null && J(lj({ social_contributions: { amount: 0, rate: 0 } }, 4000)) === J({ c: 0, taux: 0 }), '0 € sans taux ⇒ pas lu (« aucun taux » n’est pas « 0 % ») ; 0 € à 0 % ⇒ lu');
    dit(J(lt('Prix de l’article : 40,00 €\nCotisations sociales (15 %) : 6,00 €\n\nVersé sur ton solde : 34,00 €', 4000)) === J({ c: 600, taux: 15 }), 'texte de Vinted : le montant de la ligne des cotisations, jamais le prix ni le versé');
    dit(lt('Cotisations sociales : 6,00 € sur 40,00 €', 4000) === null && lt('Ton argent est arrivé : 40,00 €') === null && lt('Social contributions withheld: €6.00 (15%)', 4000).c === 600, 'texte : deux montants ⇒ pas lu ; rien sur les cotisations ⇒ pas lu ; anglais lu');
    // ── 2. L'EXTENSION : la même règle, et jamais ce qu'un acheteur écrit ──────────────────────────────────────────
    { const { fabriquer, bloc } = require('./recopier-retenue-extension.cjs'); const b = bloc(BG); dit(!!b && b.texte === fabriquer(lire('src/retenueLue.js')), 'extension : <retenue-regle> est la copie de src/retenueLue.js');
      const a = BG.indexOf('function versementDeConversation'), f = BG.indexOf('// Une petite ligne par vente, de la famille `_versement_`');
      const X = vm.runInNewContext(`${BG.slice(a, f)}\n({ retenueDeConversation, retenueDeTransaction })`, { Date, JSON, Math, Set, String, Number, Array, Intl, isNaN });
      const conv = (at, msgs) => ({ conversation: { id: 5, transaction: { id: 77, current_user_side: 'seller', status: 450, offer: { price: { amount: '40.0', currency_code: 'EUR' } } }, messages: [{ entity_type: 'action_message', event_type: 'completed', event_group: 'completion', created_at_ts: at, entity: { title: 'Ta vente est finalisée.' } }, ...msgs] } });
      const sys = { entity_type: 'action_message', entity: { subtitle: 'Cotisations sociales retenues : 6,00 € (15 %)' } }, ach = { entity_type: 'message', entity: { body: 'cotisations sociales : 1,00 €' } };
      dit(J(X.retenueDeConversation(conv('2027-01-05T10:00:00+01:00', [sys]))) === J({ tx: '77', at: '2027-01-05T10:00:00+01:00', r: { c: 600, taux: 15 } }), 'extension : lue dans le message système de SA vente');
      dit(X.retenueDeConversation(conv('2027-01-05T10:00:00+01:00', [ach])) === null, 'extension : ce qu’un acheteur écrit n’est jamais une cotisation');
      dit(X.retenueDeConversation(conv('2026-12-31T22:00:00+01:00', [sys])) === null, 'extension : avant le 1er janvier 2027 (jour de Paris), rien n’est lu');
      const tx = (o) => ({ transaction: { id: 77, status: 450, user_side: 'seller', status_updated_at: '2027-01-01T00:10:00+01:00', offer: { price: { amount: '40.0', currency_code: 'EUR' } }, social_contributions: { amount: 6, rate: 15 }, ...o } });
      dit(X.retenueDeTransaction(tx({})).r.c === 600 && X.retenueDeTransaction(tx({ status: 230 })) === null && X.retenueDeTransaction(tx({ user_side: 'buyer' })) === null, 'extension : détail d’une vente finalisée ; pas un achat, pas une vente en cours');
      dit((BG.match(/await retenueAuPassage\(/g) || []).length >= 5, 'extension : la retenue est cherchée partout où un détail de vente est rangé'); }
    dit(L.retenuesParTx([{ tx: '1', r: { c: 600, taux: null } }, { tx: '1', r: { c: 600, taux: 15 } }, { tx: '2', r: { c: 5 } }, { tx: '2', r: { c: 6 } }]).size === 1, 'deux lectures d’accord = une retenue ; en désaccord ⇒ pas su');
    // ── 3. LES VENTES : vendue en décembre, payée en janvier ; remboursée après retenue ─────────────────────────────
    const vente = (tx, prix, extra) => ({ transaction_id: tx, status: 'Commande finalisée', transaction_user_status: 'completed', price: { amount: String(prix), currency_code: 'EUR' }, date: '2026-12-28T10:00:00+01:00', _acc: { vinted_user_id: 222 }, ...extra });
    const versements = { 1: '2027-01-04T10:00:00+01:00', 2: '2026-12-30T10:00:00+01:00', 3: '2027-01-06T10:00:00+01:00', 4: '2027-01-07T10:00:00+01:00' };
    Object.defineProperty(versements, '__vrmRetenues', { value: new Map([['1', { c: 600, taux: 15 }], ['2', { c: 999, taux: null }], ['4', { c: 300, taux: 15 }]]), enumerable: false });
    const D = V.ventesDeclarables({ vinted: [vente(1, 40), vente(2, 100), vente(3, 60), vente(4, 20, { status: 'Commande remboursée', transaction_user_status: 'failed' })], versements, declare: {} });
    const APP = lire('src/App.jsx'), iC = APP.indexOf('const caLigne = '), caDeclarableParMois = vm.runInNewContext(APP.slice(iC, APP.indexOf("// Heure locale d'une vente", iC)) + '\ncaDeclarableParMois', { Number, isFinite });
    const P = caDeclarableParMois(D.lignes);
    dit(P['2027-01'].ca === 100 && J(P['2027-01'].vinted['222'].ret) === J({ n: 1, ca: 40, c: 600 }) && P['2026-12'].ca === 100 && !P['2026-12'].vinted['222'].ret, 'vendue en décembre, payée en janvier ⇒ janvier, avec sa retenue lue ; payée en décembre ⇒ aucune retenue', P);
    dit(J(D.retenuesRendues) === J([{ id: 'vinted:4', c: 300 }]), 'remboursée après la retenue : hors du CA, rendue à part (l’URSSAF régularise)', D.retenuesRendues);
    // ── 4. À DÉCLARER : rien deux fois, rien d'oublié ───────────────────────────────────────────────────────────────
    const TV = { 111: 'particulier', 222: 'pro', 333: 'pro', 444: null }, T = { principal: 'pro' }, base = { types: T, typesVinted: TV, releve: {}, taux: 12.4 };
    const E = (ym, v, eb, autre = 0) => { const s = (o) => Object.values(o || {}).reduce((t, x) => t + x.ca, 0), ca = s(v) + s(eb) + autre; return { ym, n: 1, ca, par: { ...(v ? { Vinted: { ca: s(v) } } : {}), ...(eb ? { eBay: { ca: s(eb) } } : {}), ...(autre ? { Leboncoin: { ca: autre } } : {}) }, ...(v ? { vinted: v } : {}), ...(eb ? { ebay: eb } : {}) }; };
    const rep = (k, ym, e, taux) => M.poserRetenue(null, { plateforme: k.split(':')[0], ref: k.split(':')[1], ym, e, taux }, 1), somme = (p) => p.resteC + p.couvertC + p.aVerifierC === p.totalC;
    const jan = E('2027-01', { 222: { n: 3, ca: 600 }, 111: { n: 1, ca: 100 } }, null, 50);
    let p = M.partageMois({ ...base, entree: jan });
    dit(p.aVerifierC === 60000 && p.resteC === 15000 && p.dejaPayeC === null && p.estimeC === 0 && somme(p), 'sans réponse ni lecture : le compte pro est « à vérifier », jamais supposé prélevé, jamais chiffré', p);
    p = M.partageMois({ ...base, entree: jan, reglage: rep('Vinted:222', '2027-01', 'oui') });
    dit(p.couvertC === 60000 && p.resteC === 15000 && p.dejaPayeC === null && p.estimeC === 7440 && p.etat === 'lu' && somme(p), '« Vinted prélève » : 600 € plus à déclarer, reste 150 € (compte particulier + Leboncoin), prélevé ESTIMÉ 74,40 €, rien de « lu »', p);
    p = M.partageMois({ ...base, entree: jan, reglage: rep('Vinted:222', '2027-01', 'oui', 6.2) });
    dit(p.estimeC === 3720, 'ACRE ou versement libératoire : SON taux du compte prime sur le taux des réglages', p.estimeC);
    p = M.partageMois({ ...base, entree: jan, reglage: rep('Vinted:222', '2027-01', 'oui', 0) });
    dit(p.couvertC === 60000 && p.estimeC === 0, 'taux 0 % : rien n’est retenu, mais le CA est transmis ⇒ pas à redéclarer', p);
    for (const e of ['sans', 'non']) { p = M.partageMois({ ...base, entree: jan, reglage: rep('Vinted:222', '2027-01', e) }); dit(p.couvertC === 0 && p.aVerifierC === 0 && p.resteC === 75000 && p.estimeC === 0 && p.etat === 'lu', `« ${e === 'sans' ? 'aucun taux ce mois-ci' : 'pas concerné'} » ⇒ tout reste à déclarer soi-même`, p); }
    const retJ = E('2027-01', { 222: { n: 3, ca: 600, ret: { n: 2, ca: 400, c: 6000 } }, 111: { n: 1, ca: 100 } });
    p = M.partageMois({ ...base, entree: retJ });
    dit(p.couvertC === 60000 && p.dejaPayeC === 6000 && p.estimeC === 3000 && somme(p), 'deux ventes lues sur trois : LU 60 €, ESTIMÉ 30 € au taux constaté (15 %), jamais additionnés', p);
    p = M.partageMois({ ...base, entree: retJ, releve: M.lireReleve({ '2027-01': { Vinted: { ca: 600, cot: 88 } } }) });
    dit(p.dejaPayeC === 8800 && p.estimeC === 0, 'le total de SON espace URSSAF fait foi : 88 € lus, plus rien d’estimé', p);
    const deux = E('2027-01', { 222: { n: 1, ca: 600 }, 333: { n: 1, ca: 200 } });
    p = M.partageMois({ ...base, entree: deux, reglage: rep('Vinted:333', '2027-01', 'sans'), releve: M.lireReleve({ '2027-01': { Vinted: { cot: 74.4 } } }) });
    dit(p.couvertC === 60000 && p.resteC === 20000 && somme(p), 'deux comptes pro, un sans taux : le relevé ne couvre que l’autre', p);
    p = M.partageMois({ ...base, types: undefined, entree: E('2027-01', null, { principal: { n: 1, ca: 80 } }), reglage: rep('eBay:principal', '2027-01', 'oui') });
    dit(p.couvertC === 8000 && p.etat === 'lu', 'eBay comme Vinted : SA réponse suffit, même avant la lecture du type');
    // Les mois suivants : « oui » et « non » tiennent, « aucun taux » ne vaut que son mois.
    const g = rep('Vinted:222', '2027-01', 'oui', 12.3), gs = rep('Vinted:222', '2027-01', 'sans');
    dit(M.etatRetenue(g, 'Vinted', '222', '2027-03').reporte === true && M.etatRetenue(g, 'Vinted', '222', '2026-12') === null && M.etatRetenue(gs, 'Vinted', '222', '2027-02') === null && M.etatRetenue(gs, 'Vinted', '222', '2027-01').e === 'sans', 'réponse : « oui » reporté (dit), rien avant 2027, « aucun taux » jamais reporté');
    dit(M.poserRetenue({}, { plateforme: 'Vinted', ref: '222', ym: '2026-12', e: 'oui' }) === null && M.poserRetenue({}, { plateforme: 'Leboncoin', ref: '1', ym: '2027-01', e: 'oui' }) === null && M.poserRetenue({}, { plateforme: 'Vinted', ref: '222', ym: '2027-01', e: 'oui', taux: 120 }) === null, 'réponse refusée : avant 2027, site pas concerné, taux impossible');
    // UNE vente.
    const et = M.etatRetenue(g, 'Vinted', '222', '2027-01');
    dit(J(M.retenueDeVente({ prixC: 4000, ym: '2027-01', plateforme: 'Vinted', lu: { c: 600, taux: 15 } })) === J({ prixC: 4000, cotC: 600, taux: 15, netC: 3400, source: 'lu' }) && M.retenueDeVente({ prixC: 4000, ym: '2027-01', plateforme: 'Vinted', etat: et }).source === 'estime' && M.retenueDeVente({ prixC: 4000, ym: '2027-01', plateforme: 'Vinted', etat: et }).netC === 3508 && M.retenueDeVente({ prixC: 4000, ym: '2026-12', plateforme: 'Vinted', lu: { c: 600 } }) === null && M.retenueDeVente({ prixC: 4000, ym: '2027-01', plateforme: 'Vinted' }) === null, 'une vente : prix 40 €, retenu 6 €, versé 34 € (lu) ; estimée au taux du mois ; rien avant 2027, rien sans savoir');
    // ── 5. LES ÉCHÉANCES, horloge fixée ─────────────────────────────────────────────────────────────────────────────
    const dec = E('2026-12', { 222: { n: 2, ca: 500 } }), fev = E('2027-02', { 222: { n: 1, ca: 300 } }), mar = E('2027-03', { 222: { n: 1, ca: 200 } }, null, 90);
    const ligne = (mois, at) => ({ at: +at, mois, sources: { Vinted: 'lu' } });
    const prev = (rythme, now, li, reglage) => PV.previsionUrssaf({ regime: 'micro', rythme, now, ligne: li, declare: {}, taux: 12.4, regle, precompte: M.precomptePour({ ligne: li, ...base, reglage }) });
    const d31 = new Date(2026, 11, 31, 12), j1 = new Date(2027, 0, 1, 12), f1 = new Date(2027, 1, 1, 12), a1 = new Date(2027, 3, 1, 12);
    dit(prev('mensuel', d31, ligne([dec], d31), g).ca !== undefined && J({ ...prev('mensuel', j1, ligne([dec], j1), g), precompte: 0 }) === J({ ...prev('mensuel', j1, ligne([dec], j1), null), precompte: 0 }) && prev('mensuel', j1, ligne([dec], j1), g).ca === 500, '1er janvier : décembre se déclare en entier (500 €), même avec « Vinted prélève »', prev('mensuel', j1, ligne([dec], j1), g).ca);
    dit(prev('trimestriel', j1, ligne([dec], j1), g).ca === 500, '1er janvier, au trimestre : T4 2026 en entier');
    const pf = prev('mensuel', f1, ligne([dec, jan], f1), g); dit(pf.ca === 150 && pf.apayer === 18.6 && !pf.partiel, '1er février, au mois : janvier ⇒ 150 € à déclarer, 18,60 € (pas 750 €)', { ca: pf.ca, a: pf.apayer });
    const pa = prev('trimestriel', a1, ligne([dec, jan, fev, mar], a1), g); dit(pa.ca === 240 && pa.precompte.couvertC === 110000 && !pa.partiel, '1er avril, au trimestre : T1 ⇒ 240 € à déclarer, 1 100 € déjà déclarés par Vinted', { ca: pa.ca });
    const pv = prev('trimestriel', a1, ligne([jan, fev, mar], a1), gs); dit(pv.ca === 840 && pv.partiel === true, '« aucun taux » en janvier : janvier entier à déclarer ; février et mars « à vérifier », « au moins »', { ca: pv.ca, p: pv.partiel });
    // Le serveur : la même règle, les mêmes réponses.
    const profils = [{ uid: '222', business: true, business_account: { id: 1 }, business_account_id: 1 }, { uid: '111', business: false, business_account: null, business_account_id: null }];
    const nf = S.notificationUrssaf({ today: '2027-02-01', main: { vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vinted_urssaf_taux: 12.4, vrm_urssaf_declare: {}, vinted_urssaf_mois: ligne([jan], f1), vrm_urssaf_retenues: g }, comptesEbay: { comptes: [] }, profilsVinted: profils });
    dit(nf.envoyer && nf.ca === 150 && nf.montant === 18.6 && !nf.partiel, 'serveur, rappel du 1er février : 150 €, comme l’écran', nf);
    const ns = S.notificationUrssaf({ today: '2027-02-01', main: { vinted_regime: 'societe', vinted_urssaf_mois: ligne([jan], f1), vrm_urssaf_retenues: g }, comptesEbay: { comptes: [] }, profilsVinted: profils }); dit(ns.envoyer === false, 'société : aucun rappel de cotisations');
    // ── 6. LE PANNEAU ET L'APP (la même règle recopiée) : bénéfice, échéances, 2026 intact ───────────────────────────
    const G = (() => { const c = { console, Intl, Date, Math, JSON }; vm.createContext(c); vm.runInContext(PAN + '\n;this.G = __vrmGestionRegles;', c); return c.G; })();
    const jour = (ca, cout) => [1, ca, 0, 1, cout, ca, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const main = (mois, at, vers, plus) => ({ vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vinted_urssaf_taux: 12.4, vrm_urssaf_declare: {}, vinted_urssaf_mois: ligne(mois, at), vrm_benefice_jours: { v: 2, at: +at, jours: vers, versees: vers }, vrm_compta: {}, ...plus });
    const pub = { pc: { types: {}, typesVinted: TV } };
    const compta = (m, at) => G.modeleCompta({ main: m, pub, maintenant: +at });
    const V26 = { '2026-12-10': jour(50000, 20000) }, V27 = { '2027-01-10': jour(75000, 30000) };
    for (const [nom, at] of [['31 déc.', d31], ['1er janv.', j1]]) { const a = compta(main([dec], at, V26, {}), at), b = compta(main([dec], at, V26, { vrm_urssaf_retenues: g, vrm_urssaf_precompte: { '2026-12': { Vinted: { ca: 1, cot: 0.1 } } } }), at); dit(J(a) === J(b), `2026 au centime près : tout l’écran est identique le ${nom}, réponse posée ou non`); }
    const sans = compta(main([jan], f1, V27, {}), f1), avec = compta(main([jan], f1, V27, { vrm_urssaf_retenues: g }), f1), avecT = compta(main([jan], f1, V27, { vrm_urssaf_retenues: rep('Vinted:222', '2027-01', 'oui', 12.4) }), f1);
    const b1 = (m) => G.modeleMois({ main: m, pub, ym: '2027-01', maintenant: +f1 });
    dit(J(sans.total) === J(avec.total) && J(sans.seuils) === J(avec.seuils) && J(sans.dac7) === J(avec.dac7), 'le CA de l’année, les plafonds micro et TVA, DAC7 : inchangés par la retenue');
    dit(avecT.prevision.ca === 150 && avec.prevision.ca === 150, 'l’échéance du panneau = 150 €', avec.prevision && avec.prevision.ca);
    const moisDe = (m) => { const c = b1(m).cascade; return c; };
    const Sg = (m) => J(moisDe(m));
    dit(Sg(main([jan], f1, V27, {})) === Sg(main([jan], f1, V27, { vrm_urssaf_retenues: rep('Vinted:222', '2027-01', 'oui', 12.4) })), 'bénéfice : prélevée au même taux, la cotisation n’est retirée qu’UNE fois (le bénéfice ne bouge pas)');
    const tE = M.tauxEffectif({ yms: ['2027-01'], ligne: ligne([jan], f1), ...base, reglage: rep('Vinted:222', '2027-01', 'oui', 12.4) }); dit(Math.abs(tE - 12.4) < 0.001, 'bénéfice : au même taux, le taux effectif EST ce taux', tE);
    const tLu = M.tauxEffectif({ yms: ['2027-01'], ligne: ligne([retJ], f1), ...base }); dit(Math.abs(tLu - ((6000 + 3000 + 1240) / 70000) * 100) < 1e-9, 'bénéfice : la cotisation LUE (15 %) remplace la part estimée de ces ventes, le reste au taux des réglages', tLu);
    dit(M.tauxEffectif({ yms: ['2026-12'], ligne: ligne([dec], j1), ...base, reglage: g }) === null && M.tauxEffectif({ yms: ['2027-01'], ligne: ligne([jan], f1), ...base }) === null, 'bénéfice : 2026, ou rien de prélevé ⇒ aucun taux effectif (le taux des réglages, comme avant)');
    // Le suivi : déclarer le reste n'est pas un oubli.
    const mh = M.montantHorsPrecompte({ montant: { ca: 750, apayer: 93, partiel: false }, precompte: M.resteDePeriode({ yms: ['2027-01'], ligne: ligne([jan], f1), ...base, reglage: g }), payer: R.aPayerUrssaf, taux: 12.4 }); dit(mh.ca === 150 && mh.apayer === 18.6, 'une échéance à payer (clôture, carte, suivi) : le reste seul');
    const intact = { ca: 5, apayer: 1, partiel: false }; dit(M.montantHorsPrecompte({ montant: intact, precompte: { concerne: false } }) === intact, 'rien de prélevé : le montant est LE MÊME objet');
    const sv = compta(main([jan], f1, V27, { vrm_urssaf_retenues: g, vrm_urssaf_declare: { '2027-01': { ids: ['a'], ca: 750, montant: 150, at: +f1 } } }), new Date(2027, 1, 2, 12)); const ls = sv.suivi && sv.suivi.lignes.find((x) => x.yms.includes('2027-01')); dit(!!ls && ls.ecart === 0 && sv.suivi.aRegulariser === 0, 'suivi : 150 € déclarés sur 750 € reçus ⇒ rien à régulariser (jamais « il manque 600 € »)', ls);
    dit(/'vrm_urssaf_retenues'/.test(BG.slice(BG.indexOf('const GESTION_MAIN = ['), BG.indexOf('const GESTION_MAIN = [') + 700)) && (lire('src/App.jsx').match(/'vrm_urssaf_retenues'/g) || []).length === 2, 'SA réponse est synchronisée et lue par le panneau');
  } catch (e) { dit(false, 'les règles s’exécutent', String((e && e.stack) || e).slice(0, 700)); }
  finally { for (const f of [tP, tL]) try { fs.unlinkSync(f); } catch (_) {} }
  console.log(`${ko ? '❌' : '✅'} cotisations-2027 : ${n - ko}/${n}${mut ? ' (mutation ' + mut + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
