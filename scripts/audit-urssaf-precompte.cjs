#!/usr/bin/env node
// audit-urssaf-precompte.cjs (22 déc. 2026) — LES COTISATIONS PRÉLEVÉES PAR eBAY (précompte URSSAF, comptes PRO).
// Exécute la VRAIE règle src/urssafPrecompte.js, la VRAIE prévision src/previsionUrssaf.js avec les VRAIES règles d'argent
// (api/_lib/urssaf-regle.js, jumelle d'App.jsx jugée par audit-rappel-urssaf.cjs), et les VRAIES notifications du serveur
// (api/_lib/rappel-urssaf.js). Faits : docs/passation/2026-12-22-urssaf-precompte.md.
//   A. jamais de double comptage : reste + couvert + à vérifier = total, au centime, mois et période ;
//   B. compte particulier ⇒ aucun changement (pas concerné, prévision et rappel identiques à sans précompte) ;
//   C. « pas lu » ⇒ « — » (null, jamais 0) : prélèvement pas recopié, type pas lu, comptes en lecture ;
//   D. reste à déclarer = total − déjà couvert, par période (mois déjà notés « déclarés » exclus) ;
//   E. « encaissé » interdit dans tout ce que ce lot écrit ; « déjà payé » n'est que du LU (31 déc. : l'estimé est à part, dit « estimé ») ;
//   F. avant janvier 2027 : rien ne change ; le registre « J'ai déclaré » garde le précompte et compare au RESTE.
// `--mutation=X` : double-compte · particulier · passu-zero · type-devine · avant-2027 · periode-sans-averifier · vinted-oublie · pas-su-pro
const fs = require('fs'), path = require('path');
const ICI = path.join(__dirname, '..');
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
let src = fs.readFileSync(path.join(ICI, 'src', 'urssafPrecompte.js'), 'utf8');
const muter = (a, b) => { if (!src.includes(a)) { console.error('ancre absente :', a); process.exit(2); } src = src.replace(a, b); };
if (mut === 'double-compte') muter('resteC: totalC - couvertC - aVerifierC,', 'resteC: totalC - aVerifierC,');
if (mut === 'particulier') muter("if (!rel && !comptes.some((c) => c.statut !== 'particulier')) return null;", '');
if (mut === 'passu-zero') muter('const dejaPayeC = payes.length ? payes.reduce((t, r) => t + r.dejaPayeC, 0) : null;', 'const dejaPayeC = payes.reduce((t, r) => t + r.dejaPayeC, 0);');
if (mut === 'type-devine') muter("(typesP[q.ref] === undefined ? null : typesP[q.ref])", "(typesP[q.ref] === undefined ? 'pro' : typesP[q.ref])");
if (mut === 'vinted-oublie') muter("export const DEBUT_PRECOMPTE = Object.freeze({ eBay: '2027-01', Vinted: '2027-01' });", "export const DEBUT_PRECOMPTE = Object.freeze({ eBay: '2027-01' });");
if (mut === 'pas-su-pro') muter("type === 'pro' ? (rel ? 'couvert' : 'aVerifier') : 'aVerifier';", "(rel ? 'couvert' : 'aVerifier');");
if (mut === 'avant-2027') muter("if (!ym || ym < DEBUT_PRECOMPTE.eBay) return { concerne: false, ym };", 'if (!ym) return { concerne: false, ym };');
if (mut === 'avant-2027') muter('  if (ym < DEBUT_PRECOMPTE[p]) return null;\n', '');
if (mut === 'periode-sans-averifier') muter("resteC: s('resteC'),", "resteC: s('totalC') - s('couvertC'),");
const tmp = path.join(ICI, 'src', `.audit-precompte-${process.pid}.mjs`);
fs.writeFileSync(tmp, src);
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${!ok && d !== undefined ? ' — ' + d : ''}`); };
const J = (x) => JSON.stringify(x);
(async () => {
  try {
    const M = await import(tmp);
    const PV = await import(path.join(ICI, 'src', 'previsionUrssaf.js'));
    const R = await import(path.join(ICI, 'api', '_lib', 'urssaf-regle.js'));
    const regle = { nextUrssafDeadline: R.nextUrssafDeadline, moisPeriodeUrssaf: R.moisPeriodeUrssaf, montantPeriodeUrssaf: R.montantPeriodeUrssaf, moisDeclare: R.moisDeclare, aPayerUrssaf: R.aPayerUrssaf };
    // Les comptes : registre `ebay_comptes` (type LU).
    const REG = { comptes: [{ principal: true, pseudo: 'pro_fr', type: 'pro' }, { cle: 'k2', pseudo: 'perso', type: 'particulier' }, { cle: 'k3', pseudo: 'nouveau', type: '' }] };
    const T = M.typesEbayDuRegistre(REG);
    // (22 déc., Vinted comme eBay) Les comptes Vinted : profils projetés (src/comptePro.js), 111 particulier, 222 pro, 333 pas su.
    const CP = await import(path.join(ICI, 'src', 'comptePro.js'));
    const TV = CP.typesVintedDesProfils([{ id: 'harvest_111_profile', uid: '111', business: false, business_account: null, business_account_id: null }, { id: 'harvest_222_profile', uid: '222', business: true, business_account: { id: 9 }, business_account_id: 9 }, { id: 'harvest_333_profile', uid: '333' }]);
    dit(TV['111'] === 'particulier' && TV['222'] === 'pro' && TV['333'] === null && CP.typesVintedDesProfils(undefined) === undefined && CP.typesVintedDesProfils('x') === null, 'Vinted : business LU ⇒ pro / particulier ; champ absent ⇒ null (pas su) ; en lecture ⇒ undefined', J(TV));
    { const app = fs.readFileSync(path.join(ICI, 'src', 'App.jsx'), 'utf8'), cp = fs.readFileSync(path.join(ICI, 'src', 'comptePro.js'), 'utf8'); const corps = (x) => { const i = x.indexOf('function typeCompteVinted('); return i < 0 ? null : x.slice(i, x.indexOf('\n}\n', i) + 2); };
      dit(!!corps(app) && corps(app) === corps(cp), 'Vinted : `typeCompteVinted` de src/comptePro.js est le MÊME texte que celui d’App.jsx (une règle)'); }
    dit(T.principal === 'pro' && T.k2 === 'particulier' && T.k3 === null, 'types LUS : Commercial ⇒ pro, Private ⇒ particulier, absent ⇒ null (jamais « particulier » par défaut)', J(T));
    dit(M.typesEbayDuRegistre(undefined) === undefined && M.typesEbayDuRegistre('x') === null, 'registre en lecture ⇒ undefined ; illisible ⇒ null');
    const REL = M.lireReleve({ '2027-01': { eBay: { ca: 900, cot: 111.6, at: 1 } }, '2026-12': { eBay: { ca: 1, cot: 0.12 } }, '2027-02': { eBay: { ca: 10, cot: 50 } }, '2027-03': { Leboncoin: { cot: 5 } } });
    dit(J(Object.keys(REL)) === '["2027-01"]' && REL['2027-01'].eBay.cotC === 11160 && REL['2027-01'].eBay.caC === 90000,
      'relevé : avant 2027, cotisations > CA, plateforme pas confirmée (Leboncoin) ⇒ écartés', J(REL));
    // ── Un mois de 2027 : 1 000 € au total, dont eBay pro 400, eBay particulier 100, Vinted 500.
    const E = { ym: '2027-01', ca: 1000, par: { eBay: { ca: 500 }, Vinted: { ca: 500 } }, ebay: { principal: { n: 2, ca: 400 }, k2: { n: 1, ca: 100 } }, vinted: { '111': { n: 3, ca: 500 } } };
    let p = M.partageMois({ entree: E, types: T, typesVinted: TV, releve: REL });
    dit(p.concerne && p.etat === 'lu' && p.couvertC === 40000 && p.aVerifierC === 0 && p.resteC === 60000 && p.dejaPayeC === 11160 && p.caDeclareParEbayC === 90000,
      'pro + particulier : déjà déclaré par eBay 400 €, reste 600 € (Vinted 500 + eBay particulier 100), déjà payé 111,60 € LU', J(p));
    dit(p.resteC + p.couvertC + p.aVerifierC === p.totalC, 'A. reste + couvert + à vérifier = total (rien compté deux fois)', J(p));
    dit(p.caDeclareParEbayC !== p.couvertC && p.resteC === 100000 - 40000, 'A. l’assiette d’eBay (900 €) est montrée, jamais soustraite (reste = total − CA VRM couvert)', J(p));
    // Prélèvement pas recopié ⇒ « à vérifier », pas couvert, reste « au moins », déjà payé null.
    p = M.partageMois({ entree: E, types: T, typesVinted: TV, releve: {} });
    dit(p.concerne && p.etat === 'lu' && p.couvertC === 0 && p.aVerifierC === 0 && p.resteC === 100000 && p.dejaPayeC === null,
      'C. prélèvement pas recopié ⇒ déjà payé « — » (null, jamais 0), eBay pro à déclarer tant que rien n’est lu (décision du 31 déc.)', J(p));
    dit(p.resteC + p.couvertC + p.aVerifierC === p.totalC, 'A. invariant aussi sans relevé', J(p));
    // Type pas lu (k3) ⇒ à vérifier, jamais couvert.
    p = M.partageMois({ entree: { ...E, ebay: { k3: { n: 2, ca: 400 }, k2: { n: 1, ca: 100 } } }, types: T, typesVinted: TV, releve: REL });
    dit(p.concerne && p.couvertC === 0 && p.aVerifierC === 40000 && p.etat === 'partiel', 'C. compte au type pas lu ⇒ « à vérifier », jamais compté couvert', J(p));
    p = M.partageMois({ entree: { ...E, ebay: { k9: { n: 2, ca: 400 }, k2: { n: 1, ca: 100 } } }, types: T, typesVinted: TV, releve: REL });
    dit(p.concerne && p.couvertC === 0 && p.aVerifierC === 40000, 'C. compte absent du registre ⇒ « à vérifier », jamais supposé pro', J(p));
    // Types en lecture ⇒ en cours.
    p = M.partageMois({ entree: E, types: undefined, typesVinted: TV, releve: REL });
    dit(p.concerne && p.etat === 'encours', 'C. comptes eBay en lecture ⇒ « en cours » (aucun montant affirmé)', J(p));
    // Détail par compte absent (ligne d'avant) ⇒ tout eBay à vérifier.
    p = M.partageMois({ entree: { ym: '2027-01', ca: 1000, par: E.par, vinted: E.vinted }, types: T, typesVinted: TV, releve: REL });
    dit(p.concerne && p.aVerifierC === 50000 && p.couvertC === 0, 'C. ligne publiée sans détail par compte ⇒ tout eBay « à vérifier »', J(p));
    // ── VINTED PRO, comme eBay : 1 000 € = eBay particulier 100 + Vinted pro (222) 600 + Vinted particulier (111) 300.
    const EV = { ym: '2027-01', ca: 1000, par: { eBay: { ca: 100 }, Vinted: { ca: 900 } }, ebay: { k2: { n: 1, ca: 100 } }, vinted: { '222': { n: 4, ca: 600 }, '111': { n: 2, ca: 300 } } };
    const RELV = M.lireReleve({ '2027-01': { Vinted: { ca: 610, cot: 74.4, at: 2 } } });
    p = M.partageMois({ entree: EV, types: T, typesVinted: TV, releve: RELV });
    dit(p.concerne && p.etat === 'lu' && p.couvertC === 60000 && p.resteC === 40000 && p.dejaPayeC === 7440 && p.parPlateforme.Vinted.couvertC === 60000 && !p.parPlateforme.eBay,
      'Vinted pro : déjà payé par Vinted 74,40 € LU, reste 400 € (eBay particulier 100 + Vinted particulier 300), rien compté deux fois', J(p));
    p = M.partageMois({ entree: EV, types: T, typesVinted: TV, releve: {} });
    dit(p.concerne && p.etat === 'lu' && p.couvertC === 60000 && p.aVerifierC === 0 && p.dejaPayeC === null && p.resteC === 40000, 'Vinted pro (lu) ⇒ Vinted s’en occupe, sans question (décision de Julien) ; déjà payé « — » tant que rien n’est lu', J(p));
    p = M.partageMois({ entree: { ...EV, vinted: { '333': { n: 4, ca: 600 }, '111': { n: 2, ca: 300 } } }, types: T, typesVinted: TV, releve: RELV });
    dit(p.concerne && p.couvertC === 0 && p.aVerifierC === 60000, 'Vinted pas su (333) ⇒ « à vérifier », jamais deviné pro (ni par le volume)', J(p));
    p = M.partageMois({ entree: EV, types: T, typesVinted: undefined, releve: RELV });
    dit(p.concerne && p.etat === 'encours', 'Vinted : profils en lecture ⇒ « en cours »', J(p));
    const both = M.partageMois({ entree: { ...EV, par: { eBay: { ca: 100 }, Vinted: { ca: 900 } } }, types: T, typesVinted: TV, releve: { ...RELV, '2027-01': { ...RELV['2027-01'] } } });
    dit(both.resteC + both.couvertC + both.aVerifierC === both.totalC, 'A. invariant avec deux plateformes', J(both));
    // ── B. Particulier seul ⇒ rien ne change.
    const EP = { ym: '2027-01', ca: 600, par: { eBay: { ca: 100 }, Vinted: { ca: 500 } }, ebay: { k2: { n: 1, ca: 100 } }, vinted: { '111': { n: 3, ca: 500 } } };
    dit(M.partageMois({ entree: EP, types: T, typesVinted: TV, releve: {} }).concerne === false, 'B. compte eBay particulier seul ⇒ pas concerné (rien ne change)');
    dit(M.partageMois({ entree: { ym: '2027-01', ca: 500, par: { Vinted: { ca: 500 } }, vinted: { '111': { n: 2, ca: 500 } } }, types: T, typesVinted: TV, releve: {} }).concerne === false, 'B. aucune vente eBay, Vinted particulier seul ⇒ pas concerné');
    // ── F. Avant 2027 : rien.
    dit(M.partageMois({ entree: { ...E, ym: '2026-12' }, types: T, typesVinted: TV, releve: REL }).concerne === false, 'F. décembre 2026 ⇒ pas concerné (précompte à compter du 1er janvier 2027)');
    // ── D. La prévision d'une échéance : reste = total − couvert, mois déjà déclarés exclus.
    const now = new Date(2027, 1, 3, 12);   // 3 février 2027 : janvier se déclare
    const L = (mois) => ({ mois, at: new Date(2027, 1, 2, 12).getTime() });
    const sans = PV.previsionUrssaf({ regle, taux: 12.4, regime: 'micro', rythme: 'mensuel', now, declare: {}, ligne: L([E]) });
    const avec = PV.previsionUrssaf({ regle, taux: 12.4, regime: 'micro', rythme: 'mensuel', now, declare: {}, ligne: L([E]), precompte: M.precomptePour({ ligne: L([E]), types: T, typesVinted: TV, releve: REL }) });
    dit(sans.ca === 1000 && avec.ca === 600 && avec.apayer === R.aPayerUrssaf(600, 12.4) && !avec.partiel && avec.precompte && avec.precompte.couvertC === 40000,
      'D. échéance de janvier : 1 000 € reçus, 400 € déjà déclarés par eBay ⇒ 600 € à recopier, cotisations sur 600 €', J({ sans: sans.ca, avec: avec.ca, ap: avec.apayer }));
    const avecP = PV.previsionUrssaf({ regle, taux: 12.4, regime: 'micro', rythme: 'mensuel', now, declare: {}, ligne: L([EP]), precompte: M.precomptePour({ ligne: L([EP]), types: T, typesVinted: TV, releve: {} }) });
    const sansP = PV.previsionUrssaf({ regle, taux: 12.4, regime: 'micro', rythme: 'mensuel', now, declare: {}, ligne: L([EP]) });
    dit(J(avecP) === J({ ...sansP, precompte: null }), 'B. particulier seul : la prévision est IDENTIQUE à celle sans précompte', J({ avecP, sansP }));
    const enLect = PV.previsionUrssaf({ regle, taux: 12.4, regime: 'micro', rythme: 'mensuel', now, declare: {}, ligne: L([E]), precompte: M.precomptePour({ ligne: L([E]), types: undefined, typesVinted: TV, releve: REL }) });
    dit(enLect.ca === null && enLect.apayer === null, 'C. comptes en lecture ⇒ montant « — », jamais le total qui recompterait eBay', J(enLect));
    // Trimestre : T1 2027, janvier déjà noté « déclaré » ⇒ son précompte ne se retire plus.
    const E2 = { ym: '2027-02', ca: 300, par: { eBay: { ca: 300 } }, ebay: { principal: { n: 1, ca: 300 } } };
    const nowT = new Date(2027, 3, 3, 12);
    const LT = { mois: [E, E2], at: new Date(2027, 3, 2, 12).getTime() };
    const tri = PV.previsionUrssaf({ regle, taux: 12.4, regime: 'micro', rythme: 'trimestriel', now: nowT, declare: { '2027-01': { ids: ['x'], ca: 1000 } }, ligne: LT, precompte: M.precomptePour({ ligne: LT, types: T, typesVinted: TV, releve: REL }) });
    dit(tri.ca === 300 && !tri.partiel && tri.precompte && tri.precompte.aVerifierC === 0 && tri.precompte.couvertC === 0,
      'D. T1 2027, janvier déjà déclaré : seul février compte ; eBay pro de février sans prélèvement lu ⇒ à déclarer, 300 €', J(tri));
    const per = M.resteDePeriode({ yms: ['2027-01', '2027-02'], ligne: LT, types: T, typesVinted: TV, releve: REL });
    dit(per.concerne && per.resteC + per.couvertC + per.aVerifierC === per.totalC && per.resteC === 90000 && per.dejaPayeC === 11160 && J(per.moisSansReleve) === '["2027-02"]',
      'A/D. période de deux mois : invariant, déjà payé = mois recopiés, mois sans relevé NOMMÉ', J(per));
    // ── Statistiques
    const S = M.statsPrecompte({ ligne: LT, types: T, typesVinted: TV, releve: REL, annee: 2027 });
    dit(S.concerne && S.cumulCotC === 11160 && S.parPlateforme.eBay.cotC === 11160 && S.parMois.length === 2 && S.parMois[1].cotC === null && Math.abs(S.partCouverte - 400 / 1300) < 1e-9 && S.partiel,
      'statistiques : cumul de l’année LU, par plateforme, par mois (« — » sans relevé), part couverte 400/1 300', J(S));
    dit(M.statsPrecompte({ ligne: { mois: [EP] }, types: T, typesVinted: TV, releve: {}, annee: 2027 }).concerne === false, 'B. statistiques : particulier seul ⇒ rien à montrer');
    // ── Registre « J'ai déclaré ce mois »
    const pd = M.precompteDeDeclaration(M.partageMois({ entree: E, types: T, typesVinted: TV, releve: REL }));
    dit(pd && pd.couvert === 400 && pd.reste === 600 && pd.dejaPaye === 111.6, 'F. la déclaration notée garde le précompte (couvert, reste, déjà payé)', J(pd));
    dit(M.montantAComparer({ ca: 1000, precompte: pd }) === 600 && M.montantAComparer({ ca: 1000 }) === 1000, 'F. le montant tapé se compare au RESTE avec précompte, au total sans');
    dit(M.precompteDeDeclaration(M.partageMois({ entree: E, types: undefined, typesVinted: TV, releve: REL })) === null, 'F. comptes en lecture ⇒ rien de noté sur le précompte');
    const el = M.entreeDeLignes('2027-01', [{ plateforme: 'eBay', sell: 400, compteEbay: 'principal' }, { plateforme: 'eBay', sell: 100, compteEbay: 'k2' }, { plateforme: 'Vinted', sell: 500, compteVinted: '111' }], 1000);
    const sn = (x) => J(x).replace(/"n":\d+/g, ''); dit(sn(M.partageMois({ entree: el, types: T, typesVinted: TV, releve: REL })) === sn(M.partageMois({ entree: E, types: T, typesVinted: TV, releve: REL })), 'F. le rapport du mois (lignes) et la ligne publiée donnent le MÊME partage', J(el));
    // Saisie : pose et retrait sur SON geste, refus d'une entrée illisible.
    dit(M.poserReleve({}, '2027-01', 'eBay', { cotisations: NaN }) === null && M.poserReleve({}, '2026-12', 'eBay', { cotisations: 3 }) === null && M.poserReleve({}, '2027-01', 'Leboncoin', { cotisations: 3 }) === null,
      'saisie refusée : montant illisible, avant 2027, plateforme pas confirmée');
    const pose = M.poserReleve({}, '2027-01', 'eBay', { ca: 900, cotisations: 111.6 }, 7);
    dit(pose && pose['2027-01'].eBay.cot === 111.6 && J(M.retirerReleve(pose, '2027-01', 'eBay')) === '{}', 'saisie posée puis retirée (rien d’autre touché)', J(pose));
    // ── (29 déc., revue argent n° 6) L'EXPORT « À recopier » (src/exportUrssaf.js) : le RESTE, comme la prévision — jamais le CA entier.
    { const EU = await import(path.join(ICI, 'src', 'exportUrssaf.js'));
      const D = { periode: '2027-01', libelle: 'janvier 2027', regime: 'micro', caDeclare: 1500, partielCa: false, taux: 12.3, urssaf: R.aPayerUrssaf(1500, 12.3), caParMois: [], couverture: [] };
      const pcX = { concerne: true, etat: 'partiel', totalC: 150000, couvertC: 100000, aVerifierC: 5000, resteC: 45000 };
      const U = EU.donneesExportUrssaf(D, { rythme: 'mensuel', precompte: pcX, aPayer: R.aPayerUrssaf }), U0 = EU.donneesExportUrssaf(D, { rythme: 'mensuel' });
      const Ue = EU.donneesExportUrssaf(D, { rythme: 'mensuel', precompte: { ...pcX, etat: 'encours' }, aPayer: R.aPayerUrssaf });
      const lg = EU.lignesARecopier(U).map((l) => l[2]);
      dit(U.montant === 450 && U.partiel === true && U.cotisation === R.aPayerUrssaf(450, 12.3) && U.couvert === 1000 && U.aVerifier === 50 && lg.includes('couvert') && lg.includes('averifier')
        && U0.montant === 1500 && U0.couvert === null && Ue.montant === null && Ue.cotisation === null, 'export URSSAF : le reste après précompte (« au moins » s’il reste à vérifier) ; sans précompte inchangé ; en lecture ⇒ « — »', J([U.montant, U.partiel, U.cotisation, U.couvert, U.aVerifier, U0.montant, Ue.montant])); }
    // ── Le serveur : la VRAIE notification (rappel du 1er), particulier inchangé, pro au reste.
    const PROFILS = [{ id: 'harvest_111_profile', uid: '111', business: false }, { id: 'harvest_222_profile', uid: '222', business: true, business_account: { id: 9 } }];
    const S2 = await import(path.join(ICI, 'api', '_lib', 'rappel-urssaf.js'));
    const main = (extra) => ({ vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vrm_urssaf_declare: {}, vinted_urssaf_mois: L([E]), ...extra });
    const nPro = S2.notificationUrssaf({ today: '2027-02-01', main: main({ vrm_urssaf_precompte: { '2027-01': { eBay: { ca: 900, cot: 111.6 } } } }), comptesEbay: REG, profilsVinted: PROFILS });
    dit(nPro.envoyer && nPro.montant === R.aPayerUrssaf(600, 12.4) && nPro.ca === 600 && /hors précompte des plateformes/.test(nPro.corps), 'serveur : rappel du 1er au RESTE (600 €) pour un compte pro, dit « hors eBay pro »', J(nPro));
    const mainP = { vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vrm_urssaf_declare: {}, vinted_urssaf_mois: L([EP]) };
    const nPart = S2.notificationUrssaf({ today: '2027-02-01', main: mainP, comptesEbay: REG, profilsVinted: PROFILS });
    const nPartSans = S2.notificationUrssaf({ today: '2027-02-01', main: mainP, comptesEbay: { comptes: [{ cle: 'k2', type: 'particulier' }] }, profilsVinted: PROFILS });
    dit(nPart.envoyer && nPart.ca === 600 && J(nPart) === J(nPartSans) && !/eBay pro/.test(nPart.corps), 'B. serveur : particulier seul ⇒ rappel inchangé (600 € reçus)', J(nPart));
    const nLect = S2.notificationUrssaf({ today: '2027-02-01', main: main({}), comptesEbay: undefined, profilsVinted: PROFILS });
    dit(nLect.envoyer && nLect.montant === null, 'C. serveur : registre eBay pas lu ⇒ rappel SANS montant (jamais le total)', J(nLect));
    // ── E. Textes
    const lot = ['src/urssafPrecompte.js', 'src/UrssafPrecompte.jsx', ...['fr', 'en', 'es', 'it', 'de'].map((l) => `src/i18n/langues/${l}/urssafPrecompte.js`), 'docs/passation/2026-12-22-urssaf-precompte.md'];
    const enc = lot.filter((f) => /encaiss/i.test(fs.readFileSync(path.join(ICI, f), 'utf8').replace(/Jamais « encaissé »|jamais « encaissé »/g, '')));
    dit(!enc.length, 'E. « encaissé » n’apparaît dans aucun texte de ce lot', enc.join(', '));
    const code = src.replace(/\/\/.*$/gm, '');
    // (31 déc., cotisations 2027, « tout doit être calculé ») L'estimation existe, à part : `dejaPayeC` reste du LU seul, et aucun taux n'est écrit en dur.
    dit(!/\* ?0\.1|12[.,][34]/.test(code) && M.partageMois({ entree: E, types: T, typesVinted: TV, releve: {}, taux: 12.4, reglage: { 'eBay:principal': { '2027-01': { e: 'oui' } } } }).dejaPayeC === null, 'E. « déjà payé » n’est que du LU : une estimation n’y entre jamais, aucun taux en dur dans la règle');
    dit(!/TAX_DEDUCTION_AT_SOURCE|SOCIAL_SECURITY|URSSAF_WITHHOLDING/.test(code), 'E. aucun nom de champ eBay inventé (pas confirmé par la doc officielle)');
    const jsx = fs.readFileSync(path.join(ICI, 'src', 'declare', 'EcranCotisations.jsx'), 'utf8');
    dit(/const eur = \(c\) => \(c == null \? '—'/.test(jsx) && /const ecrit = \(x\) => \(x == null \? '—' : `\$\{x\.approx \? '≈ '/.test(jsx) && /const regle = |, regle = p\.etat === 'declaree' && !enPlus/.test(jsx), 'C. l’écran écrit « — » pour un déjà-payé pas recopié');
  } catch (e) { dit(false, 'la règle s’exécute', String(e && e.stack || e).slice(0, 400)); }
  finally { try { fs.unlinkSync(tmp); } catch (_) {} }
  console.log(`\n${n - ko}/${n} contrôles${mut ? ' (mutation ' + mut + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
