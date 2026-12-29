#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════
//  audit-robot-conseils — LE ROBOT QUI GUIDE ET CE QUI NE VA PAS (19 déc. 2026, app-intelligente)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (19 déc.) : « bravo, je vois que tu as 4 comptes Vinted connectés… je vois que tu es sur Kops… un compte
//  professionnel… » ; « il faut pas que ce soit du spamming, et il faut que ça soit expliqué ».
//  Ce banc EXÉCUTE src/robot/profil.js, guide.js, anomalies.js (purs) sur des profils INVENTÉS :
//   1. la matrice des profils (nouveau · Vinted 1 compte · 4 comptes · pro · Kops · Leboncoin seul · tous les sites · anglais) :
//      le BON message, et aucun autre ;
//   2. aucune affirmation sans preuve (pas su ⇒ silence) ;
//   3. le rythme : un seul à la fois, jamais la nuit, jamais pendant un geste, un par jour, « Non merci » = jamais,
//      « Plus tard » = pas avant 7 jours, sorte refusée deux fois = plus rare, coupé = seules les anomalies ;
//   4. les anomalies : chacune UNE fois par événement, la grâce d'un compte coupé, « Ignorer » pour de bon, une nouvelle
//      coupure redite, la ligne du robot qui conseille ne redit pas la même coupure ;
//   5. les textes : 5 langues, ≤ 8 mots visibles, un « Pourquoi », UN geste, « article » jamais « paire ».
//  `--prouve` : chaque règle est réaffaiblie dans une copie (mutation) ⇒ le banc doit virer au rouge.
//  Aucune donnée réelle (dépôt public) : tout est inventé ici.
// ══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.resolve(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

async function verifier(racine, { bavard = true } = {}) {
  let ko = 0, ok = 0;
  const dit = (cond, quoi, detail = '') => { if (cond) ok++; else { ko++; if (bavard) console.log(`  ✗ ${quoi}${detail ? ' — ' + detail : ''}`); } if (cond && bavard) console.log(`  ✓ ${quoi}`); };
  const imp = async (rel) => import(pathToFileURL(path.join(racine, rel)).href + '?t=' + Date.now() + Math.random());
  let P, G, A, R;
  try {
    P = await imp('src/robot/profil.js'); G = await imp('src/robot/guide.js'); A = await imp('src/robot/anomalies.js');
  } catch (e) { dit(false, 'les modules du robot se chargent (src/robot/profil.js, guide.js, anomalies.js)', e.message); return { ok, ko }; }
  try { R = await imp('src/conseils/regles.js'); } catch (_) { R = null; }

  // Un jeudi à 14 h, heure de Paris (13 h UTC) ; la nuit : 23 h 30.
  const MAINT = Date.parse('2026-12-17T13:00:00Z');
  const NUIT = Date.parse('2026-12-17T22:30:00Z');
  const J = 86400e3;
  const site = (etat, n = 1) => ({ etat, n });
  const SITES_RIEN = { vinted: site('pasrelie', 0), leboncoin: site('pasrelie', 0), vestiaire: site('pasrelie', 0), ebay: site('pasrelie', 0) };
  const base = (o = {}) => ({ vinted: [], sites: SITES_RIEN, outils: { kops: { etat: 'jamais' }, vtools: { etat: 'jamais' } }, ext: 'ok', telephone: false,
    inscritLe: MAINT - 90 * J, prixAchat: { connus: 5, total: 5 }, plateformes: [], langue: 'fr', usage: {}, ...o });
  const comptes = (n, pro = false) => Array.from({ length: n }, (_, i) => ({ uid: String(9000 + i), login: 'vendeur' + i, pro }));
  const vintedSeul = { ...SITES_RIEN, vinted: site('relie') };
  const PROFILS = {
    nouveau: base({ inscritLe: MAINT - 3600e3, prixAchat: { connus: 0, total: 0 } }),
    vinted1: base({ vinted: comptes(1), sites: vintedSeul, inscritLe: MAINT - 2 * J }),
    vinted4: base({ vinted: comptes(4), sites: vintedSeul }),
    pro: base({ vinted: [{ uid: '9100', login: 'boutique', pro: true }], sites: vintedSeul, plateformes: ['leboncoin', 'vestiaire', 'ebay'] }),
    kops: base({ vinted: comptes(1), sites: vintedSeul, outils: { kops: { etat: 'relie', achats: 12 }, vtools: { etat: 'jamais' } }, plateformes: ['leboncoin', 'vestiaire', 'ebay'] }),
    lbcSeul: base({ vinted: [], sites: { ...SITES_RIEN, leboncoin: site('relie') } }),
    tous: base({ vinted: comptes(2), sites: { vinted: site('relie', 2), leboncoin: site('relie'), vestiaire: site('relie'), ebay: site('relie') } }),
    anglais: base({ vinted: comptes(4), sites: vintedSeul, langue: 'en' }),
  };
  const ids = (cs) => cs.map((c) => c.id).sort();
  const cand = (f, entree = null, t = MAINT) => G.candidats({ profil: P.profilVendeur(f, t), anomaliesEntree: entree, maintenant: t });
  const choix = (f, { ecran = 'journee', memoire = null, t = MAINT, calme = true, entree = null } = {}) =>
    G.choisir({ candidats: cand(f, entree, t), memoire, ecran, maintenant: t, calme });

  const titre = (t) => { if (bavard) console.log(t); };
  titre('── 1. La matrice des profils : le bon message, et aucun autre');
  dit(ids(cand(PROFILS.nouveau)).length === 0, 'nouveau, rien de relié : le robot se tait', JSON.stringify(ids(cand(PROFILS.nouveau))));
  dit(JSON.stringify(ids(cand(PROFILS.vinted1))) === JSON.stringify(['vinted-1']), 'un compte Vinted, première semaine : « premier compte » seul', JSON.stringify(ids(cand(PROFILS.vinted1))));
  const c4 = cand(PROFILS.vinted4);
  const v4 = c4.find((c) => c.id === 'vinted-n');
  dit(!!v4 && v4.vars.n === 4 && v4.evenement === 'n4', '4 comptes Vinted : « bravo, 4 comptes » (nombre LU, événement n4)', JSON.stringify(v4));
  dit(['relier-leboncoin', 'relier-vestiaire', 'relier-ebay'].every((i) => c4.some((c) => c.id === i)), '4 comptes, Vinted seul, un habitué : les autres sites proposés (facultatif)');
  // (26 déc., <robot-parle-vrai>) Trouvé vrai ⇒ lisible dans « Demander au robot » ; POUSSÉ seulement si c'est utile (src/robot/parole.js).
  dit(choix(PROFILS.vinted4) === null, '4 comptes, un habitué : ni bravo ni suggestion poussés', JSON.stringify(choix(PROFILS.vinted4)));
  const neuf = (p) => ({ ...p, inscritLe: MAINT - 2 * J });
  const cpro = cand(PROFILS.pro);
  dit(cpro.some((c) => c.id === 'pro' && c.vars.compte === 'boutique' && c.geste && c.geste.tab === 'invoices'), 'compte pro LU : « tes factures se préparent » (le compte nommé, geste Factures)');
  dit(!cpro.some((c) => c.id === 'particulier'), 'compte pro : aucun conseil de particulier');
  dit(!cpro.some((c) => /^relier-/.test(c.id)), 'les sites qu’il a choisis dans « Où vends-tu ? » : pas reproposés (Mes sites les dit déjà)');
  dit(choix(PROFILS.pro, { ecran: 'compta' }) === null && (choix(neuf(PROFILS.pro), { ecran: 'compta' }) || {}).id !== 'pro' && (choix(neuf(PROFILS.pro), { ecran: 'journee' }) || {}).id !== 'pro', 'pro : jamais dit de lui-même (27 déc., « c’est une fois » : la feuille le dit), seulement quand on demande au robot');
  const ck = cand(PROFILS.kops);
  dit(ck.some((c) => c.id === 'kops' && c.geste && c.geste.tab === 'achats') && !ck.some((c) => c.id === 'vtools'), 'Kops lu : « tes achats Kops arrivent dans Achats », pas VTools');
  dit(choix(PROFILS.kops, { ecran: 'achats' }) === null && (choix(neuf(PROFILS.kops), { ecran: 'achats' }) || {}).id === 'kops', 'Kops : dit sur Achats la première semaine, plus ensuite');
  const cl = cand(PROFILS.lbcSeul);
  dit(!cl.some((c) => /vinted|republier|favoris|relier-/.test(c.id)), 'Leboncoin seul : rien sur Vinted (ni bravo, ni republier, ni favoris)', JSON.stringify(ids(cl)));
  const ct = cand(PROFILS.tous);
  const s4 = ct.find((c) => c.id === 'sites-n');
  dit(!!s4 && s4.vars.n === 4 && !ct.some((c) => /^relier-/.test(c.id)), 'tous les sites : « bravo, 4 sites », aucun site proposé', JSON.stringify(ids(ct)));
  dit(JSON.stringify(ids(cand(PROFILS.anglais))) === JSON.stringify(ids(c4)), 'interface en anglais : les mêmes messages (la langue ne change que les mots)');
  const tel = cand({ ...PROFILS.vinted4, telephone: true });
  dit(!tel.some((c) => c.id === 'republier' || c.id === 'favoris'), 'au téléphone : pas d’astuce qui demande l’extension');
  const orion = cand({ ...PROFILS.vinted4, telephone: true, orion: true });
  dit(orion.some((c) => c.id === 'orion'), 'Orion entendu sur l’iPhone : « bravo » Orion');

  titre('── 2. Aucune affirmation sans preuve (pas su ⇒ silence)');
  const pasSu = base({ vinted: [{ uid: '9200', login: 'x', pro: null }], sites: { vinted: site('relie'), leboncoin: site('passu'), vestiaire: site('lecture'), ebay: site('passu') },
    outils: undefined, inscritLe: null, ext: undefined });
  const cps = cand(pasSu);
  dit(!cps.some((c) => ['pro', 'particulier'].includes(c.id)), 'profil Vinted pas lu (pro: null) : ni « pro » ni « particulier »');
  dit(!cps.some((c) => /^relier-|sites-n/.test(c.id)), 'sites pas sus : ni suggestion ni bravo de sites');
  dit(!cps.some((c) => c.id === 'kops' || c.id === 'vtools'), 'outils pas lus : rien sur Kops/VTools');
  dit(!cps.some((c) => ['vinted-1', 'republier', 'favoris', 'particulier'].includes(c.id)), 'date d’inscription pas lue : ni première semaine ni astuce d’habitué');
  const mix = P.profilVendeur(base({ vinted: [{ uid: '1', pro: false }, { uid: '2', pro: null }] }), MAINT);
  dit(mix.pro === null, 'un compte particulier et un pas lu : « pro » pas su (jamais « particulier »)', String(mix.pro));
  dit(P.profilVendeur(base({ vinted: undefined }), MAINT).nVinted === undefined && P.profilVendeur(base({ vinted: null }), MAINT).nVinted === null, 'comptes en lecture ⇒ undefined, pas lus ⇒ null (jamais 0)');
  dit(cand(base({ vinted: undefined, sites: undefined })).length === 0, 'tout en lecture : silence');
  dit(cand(base({ vinted: comptes(1), sites: vintedSeul, outils: { kops: { etat: 'marche', achats: 0 }, vtools: { etat: 'passu' } } })).every((c) => c.id !== 'kops'), 'Kops installé mais aucun achat lu : pas « relié »');

  titre('── 3. Le rythme : un seul, au calme, ni la nuit, un par jour, « Non merci », « Plus tard »');
  // Le rythme se juge sur des messages UTILES (la porte des autres est jugée par audit-robot-parle-vrai).
  const utiles = c4.map((c) => ({ ...c, utile: 'evenement' }));
  const choix3 = ({ ecran = 'journee', t = MAINT, memoire = null, calme = true } = {}) => G.choisir({ candidats: utiles, memoire, ecran, maintenant: t, calme });
  const un = choix3();
  dit(un && !Array.isArray(un) && typeof un.id === 'string', 'choisir rend UN message (jamais une liste)');
  dit(choix3({ calme: false }) === null, 'pendant un geste (pas calme) : rien');
  dit(choix3({ t: NUIT }) === null && G.estNuit(NUIT) && !G.estNuit(MAINT), 'la nuit (23 h 30 à Paris) : rien');
  dit(choix3({ ecran: 'parametres' }) === null, 'un écran sans rapport : rien');
  let m = G.repondre(null, un, 'dit', MAINT);
  dit(choix3({ memoire: m, t: MAINT + 3600e3 }) === null, 'un conseil dit aujourd’hui : plus rien aujourd’hui (plafond 1)');
  const lendemain = choix3({ memoire: m, t: MAINT + J });
  dit(lendemain && lendemain.id !== un.id, 'le lendemain : le suivant, jamais le même redit', lendemain && lendemain.id);
  dit(G.raisonSilence(un, { memoire: m, ecran: 'journee', maintenant: MAINT + 30 * J }) === 'deja-dit', 'un message dit : plus jamais pour le même événement');
  const cinq = { ...un, evenement: 'n5', vars: { n: 5 } };
  dit(G.raisonSilence(cinq, { memoire: m, ecran: 'journee', maintenant: MAINT + J }) === null, 'un 5e compte (événement neuf) : le bravo peut repartir');
  m = G.repondre(null, un, 'non', MAINT);
  dit(G.raisonSilence(un, { memoire: m, ecran: 'journee', maintenant: MAINT + 400 * J }) === 'non' && G.raisonSilence(cinq, { memoire: m, ecran: 'journee', maintenant: MAINT + J }) === 'non', '« Non merci » : jamais, même un an après, même pour un événement neuf');
  m = G.repondre(null, un, 'plustard', MAINT);
  dit(G.raisonSilence(un, { memoire: m, ecran: 'journee', maintenant: MAINT + 6 * J }) === 'plustard' && G.raisonSilence(un, { memoire: m, ecran: 'journee', maintenant: MAINT + 400 * J }) === 'plustard', '« Plus tard » : plus jamais pour cet événement (23 déc. : une fois, pas tout le temps)');
  const [rl, rv, re] = ['leboncoin', 'vestiaire', 'ebay'].map((s) => utiles.find((c) => c.id === 'relier-' + s));
  m = G.repondre(G.repondre(null, rl, 'non', MAINT), rv, 'non', MAINT);
  dit(G.raisonSilence(re, { memoire: m, ecran: 'annonces', maintenant: MAINT + J }) === 'freine' && G.raisonSilence(re, { memoire: m, ecran: 'journee', maintenant: MAINT + J }) === null, 'deux « Non merci » sur une sorte : elle ne parle plus que sur Ma journée');
  const coupe = { ...G.normaliserGuide(null), coupe: true };
  dit(G.raisonSilence(un, { memoire: coupe, ecran: 'journee', maintenant: MAINT }) === 'coupe', 'conseils coupés (Réglages → Le robot) : silence');
  const z = G.remettreAZero(G.repondre({ ...coupe }, un, 'non', MAINT));
  dit(z.coupe === true && !Object.keys(z.m).length, '« Tout remettre à zéro » : les réponses effacées, son choix « coupé » gardé');
  let u = G.normaliserGuide(null);
  for (let i = 0; i < 4; i++) u = G.noterEcran(u, 'annonces');
  dit(u.u.f.annonces === 4 && G.noterEcran(u, '<script>').u.f['<script>'] === undefined, 'il apprend : les écrans ouverts comptés (un nom d’écran seulement)');
  let fl = G.normaliserGuide(null);
  for (let i = 0; i < 3; i++) fl = G.retenirFiltre(fl, 'annonces', 'vinted', MAINT + i);
  dit(G.filtreHabituel(fl, 'annonces') === 'vinted' && G.filtreHabituel(G.retenirFiltre(fl, 'annonces', 'ebay', MAINT), 'annonces') === null, 'un filtre posé 3 fois : habituel ; un autre posé : on repart');

  titre('── 4. Ce qui ne va pas : une fois par événement, expliqué, avec un geste');
  const tuple = (arrivee, ident) => ['2026-12-20', arrivee, 'Mondial Relay', ident, 1, '', 0, 'Article'];
  const retirer = (colis) => ({ total: colis.length, prets: 0, urgents: 0, colis, at: MAINT });
  const vieux = retirer([tuple(MAINT - 25 * J, 'MR111'), tuple(MAINT - 2 * J, 'MR222')]);
  const an = A.anomaliesDe({ retirer: vieux }, MAINT);
  const cg = an.find((a) => a.id === 'colis-garde');
  dit(!!cg && cg.vars.n === 1 && cg.vars.j === 25 && cg.evenement === 'MR111' && cg.geste && cg.geste.tab === 'cat_bord', 'un colis « à retirer » arrivé il y a 25 jours : dit, avec son geste (Colis → à retirer)', JSON.stringify(cg));
  dit(!A.anomaliesDe({ retirer: retirer([tuple(MAINT - 20 * J, 'MR3')]) }, MAINT).length, 'arrivé il y a 20 jours (dans la garde) : rien');
  const comptesLus = (lu, achats = lu) => [{ uid: '9300', login: 'julie', lu, achats }];
  const coupee = A.anomaliesDe({ comptes: comptesLus(MAINT - 75 * 3600e3) }, MAINT).find((a) => a.id === 'lecture-arretee');
  dit(!!coupee && coupee.vars.j === 3 && coupee.grace > 0 && coupee.utile === 'geste', 'plus aucun compte lu depuis 75 h : l’arrêt de la lecture (3 jours)');
  dit(!A.anomaliesDe({ comptes: [...comptesLus(MAINT - 75 * 3600e3), { uid: '9302', login: 'autre', lu: MAINT - 3600e3, achats: MAINT - 3600e3 }] }, MAINT).length, 'un compte pas ouvert alors qu’un autre est lu : pas une coupure');
  dit(!A.anomaliesDe({ comptes: comptesLus(MAINT - 20 * 3600e3) }, MAINT).length, 'lu il y a 20 h : rien');
  dit(!A.anomaliesDe({ comptes: [{ uid: '9301', login: 'neuf', lu: null }] }, MAINT).length, 'jamais lu : pas une coupure (Mes sites le dit)');
  const av = A.anomaliesDe({ comptes: comptesLus(MAINT - 3600e3, MAINT - 5 * J) }, MAINT).find((a) => a.id === 'achats-vieux');
  dit(!!av && av.vars.j === 5, 'compte lu mais achats pas relus depuis 5 jours : dit');
  const liste = [{ num: '12', uid: '9300', jour: '2026-12-18', bord: false, estimee: false }, { num: '13', uid: '9300', jour: '2026-12-18', estimee: false }, { num: '14', uid: '9300', jour: '2026-12-25', bord: false }];
  const vsb = A.anomaliesDe({ aposter: { total: 3, vinted: 3, liste, at: MAINT }, comptes: [{ uid: '9300', login: 'julie', lu: MAINT - 3600e3, achats: MAINT - 3600e3, ventes: MAINT - 3600e3 }] }, MAINT).find((a) => a.id === 'vente-sans-bordereau');
  dit(!!vsb && vsb.vars.n === 1 && vsb.evenement === '12', 'une vente sans bordereau PROUVÉE (bord:false) qui doit partir demain : dite ; « pas su » et la semaine prochaine : rien', JSON.stringify(vsb));
  // Une fois par événement, la grâce, « Ignorer », une nouvelle coupure.
  const prof4 = P.profilVendeur(PROFILS.vinted4, MAINT);
  const entree = { comptes: comptesLus(MAINT - 75 * 3600e3) };
  let mem = G.normaliserGuide(null);
  const tourA = (t, ecran = 'journee') => { const cs = G.candidats({ profil: prof4, anomaliesEntree: entree, maintenant: t }); mem = G.noterVu(mem, cs, t); const x = G.choisir({ candidats: cs, memoire: mem, ecran, maintenant: t }); if (x) mem = G.repondre(mem, x, 'dit', t); return x; };
  const t0 = tourA(MAINT);
  dit(!t0 || t0.id !== 'lecture-arretee', 'la coupure vue à l’instant : pas dite (grâce de 30 min)', t0 && t0.id);
  const memGrace = G.normaliserGuide(null);
  const cs1 = G.candidats({ profil: prof4, anomaliesEntree: entree, maintenant: MAINT });
  const m1 = G.noterVu(memGrace, cs1, MAINT);
  const x1 = G.choisir({ candidats: cs1, memoire: m1, ecran: 'journee', maintenant: MAINT + 31 * 60e3 });
  dit(!!x1 && x1.id === 'lecture-arretee', 'après la grâce : la coupure passe AVANT tout conseil', x1 && x1.id);
  let m2 = G.repondre(m1, x1, 'dit', MAINT + 31 * 60e3);
  let redit = 0;
  for (let h = 1; h < 72; h++) { const t = MAINT + 31 * 60e3 + h * 3600e3; const y = G.choisir({ candidats: G.candidats({ profil: prof4, anomaliesEntree: entree, maintenant: t }), memoire: m2, ecran: 'journee', maintenant: t }); if (y && y.id === 'lecture-arretee') redit++; if (y) m2 = G.repondre(m2, y, 'dit', t); }
  dit(redit === 0, 'la même coupure : dite UNE fois en trois jours (jamais redite)', 'redite ' + redit + ' fois');
  const reco = { comptes: comptesLus(MAINT + 4 * J - 60 * 3600e3) };
  const tR = MAINT + 4 * J;
  const csR = G.candidats({ profil: prof4, anomaliesEntree: reco, maintenant: tR });
  const mR = G.noterVu(m2, csR, tR);
  const xR = G.choisir({ candidats: csR, memoire: mR, ecran: 'journee', maintenant: tR + 31 * 60e3 });
  dit(!!xR && xR.id === 'lecture-arretee' && xR.evenement !== x1.evenement, 'reconnecté puis recoupé : une NOUVELLE coupure, dite une fois', xR && xR.evenement);
  const mI = G.repondre(m1, x1, 'ignore', MAINT + 31 * 60e3);
  dit(G.raisonSilence(x1, { memoire: mI, ecran: 'journee', maintenant: MAINT + 10 * J }) === 'ignore', '« Ignorer » : cet événement, pour de bon');
  dit(G.choisir({ candidats: [x1], memoire: m1, ecran: 'journee', maintenant: NUIT + 3600e3 }) === null, 'une anomalie la nuit : attend le matin');
  const mCoupe = { ...m1, coupe: true };
  dit(G.raisonSilence(x1, { memoire: mCoupe, ecran: 'journee', maintenant: MAINT + 31 * 60e3 }) === null, 'conseils coupés : ce qui ne va pas est quand même dit (une fois)');
  let mP = G.normaliserGuide(null);
  const a1 = { ...x1, id: 'colis-garde', evenement: 'A', grace: 0 }, a2 = { ...x1, id: 'vente-sans-bordereau', evenement: 'B', grace: 0 }, a3 = { ...x1, id: 'achats-vieux', evenement: 'C', grace: 0 };
  mP = G.repondre(G.repondre(mP, a1, 'dit', MAINT), a2, 'dit', MAINT);
  dit(G.raisonSilence(a3, { memoire: mP, ecran: 'journee', maintenant: MAINT + 60e3 }) === 'plafond', 'deux anomalies dites aujourd’hui : la troisième attend demain (pas de rafale)');
  // La ligne du robot qui conseille ne redit pas une coupure déjà dite.
  if (R && Array.isArray(R.REGLES)) {
    const r = R.REGLES.find((x) => x.id === 'compte-a-relire');
    const v0 = [{ uid: '9300', login: 'julie', jours: 2 }];
    const sans = r && r.juger(v0, { ecran: 'achats', contexte: {} });
    const avec = r && r.juger(v0, { ecran: 'achats', contexte: { guideComptes: new Set(['9300']) } });
    dit(!!sans && !(sans && sans.ailleurs) && !!avec && avec.ailleurs === true, 'la coupure dite par le robot qui guide : la ligne de conseils ne la redit pas (une seule voix)');
  } else dit(false, 'src/conseils/regles.js se charge (la règle compte-a-relire)');

  titre('── 5. Les textes : 5 langues, ≤ 8 mots, un « Pourquoi », UN geste, « article »');
  const dicos = {};
  for (const l of LANGUES) { try { dicos[l] = (await imp(`src/i18n/langues/${l}/robotGuide.js`)).default; } catch (e) { dicos[l] = null; } }
  dit(LANGUES.every((l) => dicos[l]), 'robotGuide.js existe dans les 5 langues');
  const idsMsg = [...G.IDS_CATALOGUE, 'colis-garde', 'lecture-arretee', 'achats-vieux', 'vente-sans-bordereau'];
  const formes = (v) => (v && typeof v === 'object' ? Object.values(v) : [v]).map((s) => String(s || '').replace(/\{\w+\}/g, '9'));
  const mots = (s) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  for (const l of LANGUES) {
    const d = dicos[l] || {};
    const manque = idsMsg.filter((id) => !['t0', 't1', 'p', 'g'].every((k) => d[`rg.${id}.${k}`] != null));
    dit(!manque.length, `${l} : chaque message a son titre, sa phrase, son « Pourquoi » et son geste`, manque.join(', '));
    const longs = idsMsg.flatMap((id) => formes(d[`rg.${id}.t1`]).filter((s) => mots(s) > 8).map((s) => id + ' « ' + s + ' »'));
    dit(!longs.length, `${l} : la phrase visible fait 8 mots au plus`, longs.join(' · '));
    dit(['rg.pourquoi', 'rg.plusTard', 'rg.nonMerci', 'rg.ignorer'].every((k) => d[k]), `${l} : Pourquoi, Plus tard, Non merci, Ignorer`);
  }
  const fr = dicos.fr || {};
  const paires = Object.entries(fr).filter(([, v]) => formes(v).some((s) => /\bpaires?\b/i.test(s)));
  dit(!paires.length, '« article », jamais « paire »', paires.map(([k]) => k).join(', '));
  const enTxt = formes((dicos.en || {})['rg.vinted-n.t1']).join(' ');
  dit(/Vinted/.test(enTxt) && !/comptes|Bravo,/.test(enTxt), 'en anglais : le bravo des comptes est en anglais', enTxt);
  // L'île : UN geste plein, un « Pourquoi », et la réponse (Plus tard / Non merci, ou Ignorer).
  let src = '';
  try { src = fs.readFileSync(path.join(racine, 'src/robot/Intelligence.jsx'), 'utf8') + '\n' + fs.readFileSync(path.join(racine, 'src/robot/ileMessage.js'), 'utf8'); } catch (_) {}
  const corps = (src.match(/export function ileDuMessage[\s\S]*?\n}\n/) || [''])[0];
  dit((corps.match(/forme: 'plein'/g) || []).length === 1 && /rg\.pourquoi/.test(corps) && /'ignore'/.test(corps) && /'non'/.test(corps) && /'plustard'/.test(corps), 'l’île du robot : UN geste plein, « Pourquoi je te dis ça », Plus tard / Non merci (Ignorer pour ce qui ne va pas)');
  dit(/__vrmBancSansConseils/.test(src) && /export default function Intelligence[\s\S]*?return null;/.test(src), 'le robot ne dessine rien lui-même (l’île seule) et se tait dans les bancs');
  return { ok, ko };
}

// ── Les mutations : chaque règle réaffaiblie ⇒ rouge ──
const MUTATIONS = [
  ['src/robot/guide.js', "if (r && r.etat === 'non') return 'non';", '', '« Non merci » oublié'],
  ['src/robot/guide.js', "if (r.etat === 'plustard') return 'plustard';", "if (r.etat === 'plustard') { if (maintenant - Number(r.at) < PLUS_TARD_MS) return 'plustard'; }", '« Plus tard » qui revient'],
  ['src/robot/guide.js', "if (m.ign[cle]) return 'ignore';", '', '« Ignorer » oublié'],
  ['src/robot/guide.js', "if (estNuit(maintenant)) return 'nuit';", '', 'la nuit'],
  ['src/robot/guide.js', "if (!calme) return 'pas-calme';", '', 'pendant un geste'],
  ['src/robot/guide.js', 'export const PLAFOND_JOUR = 1;', 'export const PLAFOND_JOUR = 9;', 'plafond du jour'],
  ['src/robot/parole.js', 'export const PAROLES_JOUR = 2;', 'export const PAROLES_JOUR = 9;', 'plafond des anomalies'],
  ['src/robot/guide.js', "if (m.coupe && msg.sorte !== 'anomalie') return 'coupe';", "if (m.coupe) return 'coupe';", 'coupé ⇒ anomalies tues'],
  ['src/robot/guide.js', "else return 'deja-dit';", '', 'redit'],
  ['src/robot/guide.js', 'p.outils.kops === true', 'p.outils.kops !== false', 'Kops sans preuve'],
  ['src/robot/guide.js', "p.pro === false && p.anciennete", "p.pro !== true && p.anciennete", 'particulier sans preuve'],
  ['src/robot/profil.js', 'p.every((x) => x === false) ? false : null', 'false', 'pro pas su = particulier'],
  ['src/robot/guide.js', "!(p.plateformes || []).includes(s)", 'true', 'site choisi reproposé'],
  ['src/robot/anomalies.js', 'export const GRACE_COMPTE_MS = 30 * 60000;', 'export const GRACE_COMPTE_MS = 0;', 'sans grâce'],
  ['src/robot/anomalies.js', 'evenement: String(dernier)', "evenement: 'x'", 'nouvelle coupure jamais redite'],
  ['src/robot/anomalies.js', '.filter((x) => x != null);', '.map((x) => x || 1);', 'jamais lu = coupure'],
  ['src/robot/anomalies.js', 'x.bord === false', 'x.bord !== true', 'bordereau pas su = manquant'],
  ['src/conseils/regles.js', '!dejaDit(c) && !ditGuide(c)', '!dejaDit(c)', 'deux voix sur une coupure'],
  ['src/fiabilite/verdict.js', 'maintenant - c.arrivee > GARDE_MAX_MS', 'maintenant - c.arrivee > 0', 'garde ignorée'],
  ['src/i18n/langues/fr/robotGuide.js', '"rg.ignorer": "Ignorer"', '"rg.ignorerX": "Ignorer"', 'texte manquant'],
];

(async () => {
  if (process.argv.includes('--prouve')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'robot-prouve-'));
    let rouges = 0;
    try {
      fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      for (const [f, de, vers, nom] of MUTATIONS) {
        const p = path.join(tmp, f);
        const avant = fs.readFileSync(p, 'utf8');
        if (!avant.includes(de)) { console.log(`  ✗ mutation « ${nom} » : texte introuvable dans ${f}`); rouges--; continue; }
        fs.writeFileSync(p, avant.replace(de, vers));
        // Un processus neuf par mutation : les modules importés en cascade ne sont jamais ceux d'avant (cache d'import).
        const enfant = require('child_process').spawnSync(process.execPath, [__filename, '--racine', tmp], { encoding: 'utf8' });
        const r = { ko: enfant.status === 0 ? 0 : 1 };
        fs.writeFileSync(p, avant);
        console.log(`  ${r.ko > 0 ? '✓' : '✗'} mutation « ${nom} » ⇒ ${r.ko > 0 ? 'rouge' : 'VERT : le banc ne la voit pas'}`);
        if (r.ko > 0) rouges++;
      }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    const total = MUTATIONS.length;
    console.log(`\n${rouges}/${total} mutations attrapées`);
    process.exit(rouges === total ? 0 : 1);
  }
  const iR = process.argv.indexOf('--racine');
  const r = await verifier(iR > 0 ? process.argv[iR + 1] : RACINE, { bavard: iR < 0 });
  console.log(`\n${r.ok} vert(s), ${r.ko} rouge(s)`);
  process.exit(r.ko ? 1 : 0);
})();
