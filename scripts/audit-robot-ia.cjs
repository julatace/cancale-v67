#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════
//  audit-robot-ia — LE ROBOT, VISAGE DE L'IA (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) : « le robot devient l'IA du site » ; « il vient donner des conseils » ; « il faut que ce soit
//  intelligent ». Ce banc EXÉCUTE les modules purs sur des données INVENTÉES (dépôt public : aucune donnée réelle) :
//   A. « Demander au robot » : chaque chiffre de l'assistant = `valeurChiffre` (la carte des chiffres de Ma journée et
//      d'Argent) sur des tirages de sources ; question inconnue ⇒ AUCUN chiffre ; lecture ratée ⇒ « — » (null) jamais 0 ;
//      le choix de l'IA est validé contre la liste fermée ; une phrase d'IA qui porte un chiffre est refusée ;
//   B. aucune action ne part de l'assistant ni des conseils (aucune écriture réseau, aucune commande à l'extension,
//      aucune modification d'annonce) ;
//   C. `robotDit` nourrit le journal (refus hors liste, fusion ×n, cloisonné par compte, notification signée du robot) ;
//   D. le conseil du jour : un seul par jour (même écarté, même avec le robot qui guide), liste noire jamais dite, pas de
//      chiffre ⇒ pas de conseil, « Plus tard » 7 jours, « Ne plus me le dire » pour toujours, mémoire pas lue ⇒ rien ;
//   E. la saison : pas assez de données ⇒ rien ; un écart net et mesuré ⇒ le conseil ;
//   F. prix trop bas : moins de N ventes ⇒ rien ; le geste ne règle que les PROCHAINES annonces ;
//   G. le bilan du lundi (ses chiffres = l'e-mail : scripts/audit-ma-semaine.cjs) : passe les chiffres de `maSemaine` et
//      l'action de `gestesSemaine` (la règle de l'e-mail), lu ⇒ disparaît.
//  `--prouve` : chaque règle est réaffaiblie dans une copie (mutation) ⇒ le banc doit virer au rouge.
// ══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.resolve(__dirname, '..');
const J = 86400e3;

async function verifier(racine, { bavard = true } = {}) {
  let ko = 0, ok = 0;
  const dit = (cond, quoi, detail = '') => { if (cond) ok++; else { ko++; if (bavard) console.log(`  ✗ ${quoi}${detail ? ' — ' + detail : ''}`); } if (cond && bavard) console.log(`  ✓ ${quoi}`); };
  const imp = async (rel) => import(pathToFileURL(path.join(racine, rel)).href + '?t=' + Date.now() + Math.random());
  let C, O, RD, JR, SA, PB, CC, MO;
  try {
    C = await imp('src/robot/assistant/comprendre.js'); O = await imp('src/robot/assistant/outils.js'); RD = await imp('src/robot/ia/robotDit.js');
    JR = await imp('src/robot/conseils/jour.js'); SA = await imp('src/robot/conseils/saison.js'); PB = await imp('src/robot/conseils/prixBas.js');
    MO = await imp('src/robot/ia/moteur.js');
    CC = await import(pathToFileURL(path.join(RACINE, 'src/design/carteChiffres.js')).href);
  } catch (e) { dit(false, 'les modules du robot IA se chargent', e.message); return { ok, ko }; }

  // ── A. L'ASSISTANT : LE CHIFFRE DE L'APP, JAMAIS UN AUTRE ─────────────────────────────────────────────────────────
  const MAINT = Date.parse('2026-12-17T13:00:00Z');
  // Des tirages de « valeurChiffre » (la forme de ses résultats) : l'assistant doit rendre EXACTEMENT la valeur.
  let alea = 7; const hasard = () => { alea = (alea * 9301 + 49297) % 233280; return alea / 233280; };
  const ids = ['vendu', 'ventes', 'recu', 'benefice', 'declarer', 'urssafapayer', 'aposter', 'retirer', 'attente', 'enligne', 'dorment', 'stock'];
  let egal = 0, total = 0, faux = [];
  for (let k = 0; k < 60; k++) {
    const id = ids[k % ids.length];
    const forme = hasard();
    const x = forme < 0.15 ? null : forme < 0.3 ? { valeur: null, raison: 'encours' } : { valeur: Math.round(hasard() * 500000) / 100, partiel: hasard() < 0.3 };
    const lu = [];
    const r = O.repondre({ outil: id, periode: 'mois', jours: null, mot: '' }, { lire: (i, p) => { lu.push([i, p]); return x; } }, MAINT);
    total++;
    const attendu = x && x.valeur != null ? x.valeur : null;
    if (r.valeur === attendu && lu.length === 1 && lu[0][0] === id && (attendu == null ? r.etat === 'passu' : r.etat === 'ok' && r.partiel === !!x.partiel)) egal++; else faux.push(`${id}:${JSON.stringify(x)}→${r.valeur}`);
  }
  dit(egal === total, `assistant = le chiffre de la carte, sur ${total} tirages (valeur, « au moins », pas su)`, faux.slice(0, 3).join(' · '));
  // Le VRAI `valeurChiffre` : l'assistant branché dessus rend le chiffre de la carte (Argent l'appelle avec la même sélection).
  {
    const S = { ventesAp: undefined };
    const sel = { site: 'toutes', compte: null, periode: null };
    const lire = (id, p) => CC.valeurChiffre(id, { id, p: p || 'mois' }, S, sel, {});
    let memes = 0;
    for (const id of ['vendu', 'recu', 'benefice', 'aposter', 'enligne', 'dorment']) {
      let carte; try { carte = CC.valeurChiffre(id, { id, p: 'mois' }, S, sel, {}); } catch (_) { carte = null; }
      const r = O.repondre({ outil: id, periode: 'mois' }, { lire }, MAINT);
      const vc = carte && carte.valeur != null ? carte.valeur : null;
      if (r.valeur === vc) memes++;
    }
    dit(memes === 6, 'branché sur le vrai `valeurChiffre` (sources vides) : la même valeur que la carte, « — » quand elle ne sait pas', String(memes));
  }
  // Lecture ratée (exception) ⇒ « — », jamais 0.
  const rx = O.repondre({ outil: 'vendu', periode: 'mois' }, { lire: () => { throw new Error('ko'); } }, MAINT);
  dit(rx.valeur === null && rx.etat === 'passu', 'lecture ratée ⇒ « — » (null), jamais 0', JSON.stringify(rx.valeur));
  const r0 = O.repondre({ outil: 'vendu', periode: 'mois' }, { lire: () => ({ valeur: 0 }) }, MAINT);
  dit(r0.valeur === 0 && r0.etat === 'ok', 'un vrai 0 lu reste 0 (pas « — »)');
  // Question inconnue ⇒ aucun chiffre, des questions possibles.
  const inc = ['quelle heure est-il', 'raconte une blague', 'qui a gagné le match', ''].map((q) => O.repondre(C.comprendreMots(q), { lire: () => ({ valeur: 42 }) }, MAINT));
  dit(inc.every((r) => r.etat === 'inconnu' && r.valeur === null && Array.isArray(r.propositions) && r.propositions.length > 0), 'question inconnue ⇒ « Je ne sais pas encore » + questions possibles, AUCUN chiffre', JSON.stringify(inc.map((r) => r.etat)));
  // Les quatre questions de Julien.
  const q = (t) => C.comprendreMots(t);
  dit(q('combien j’ai vendu ce mois ?').outil === 'vendu' && q('combien j\'ai vendu ce mois ?').periode === 'mois', '« combien j’ai vendu ce mois ? » ⇒ vendu, mois');
  dit(q('où en est le colis de la veste ?').outil === 'colis-article' && q('où en est le colis de la veste ?').mot === 'veste', '« où en est le colis de la veste ? » ⇒ colis, « veste »');
  dit(q('quels articles dorment depuis 30 jours ?').outil === 'dorment', '« quels articles dorment depuis 30 jours ? » ⇒ dorment');
  dit(q('combien je dois à l’URSSAF ?').outil === 'urssafapayer', '« combien je dois à l’URSSAF ? » ⇒ URSSAF à payer');
  dit(q('comment republier ?').outil === 'aide', '« comment republier ? » ⇒ les fiches d’aide');
  // Le colis cherché : la liste publiée, fraîche ; périmée ⇒ pas su.
  const pub = { at: MAINT - 3600e3, liste: [{ nom: 'Veste en jean Levi’s', num: '12', jour: '2026-12-18' }, { nom: 'Nike Dunk', num: '13', jour: '2026-12-19' }] };
  const rc = O.repondre({ outil: 'colis-article', mot: 'veste' }, { colisPub: pub }, MAINT);
  dit(rc.etat === 'ok' && rc.valeur === 1 && rc.colis[0].num === '12', 'le colis de la veste : le N° 12 de la liste publiée par Colis');
  const rp = O.repondre({ outil: 'colis-article', mot: 'veste' }, { colisPub: { ...pub, at: MAINT - 13 * 3600e3 } }, MAINT);
  dit(rp.etat === 'passu' && rp.valeur === null, 'liste des colis périmée (> 12 h) ⇒ « — »');
  // Dorment à 60 jours : le seuil publié par Annonces ; absent ⇒ « — ».
  const st = { at: MAINT - J, dort: { total: 10, datesConnues: 10, seuils: { 30: { n: 6 }, 60: { n: 4 }, 90: { n: 1 } } } };
  dit(O.repondre({ outil: 'dorment', jours: 60 }, { stockPub: st }, MAINT).valeur === 4, 'dorment depuis 60 jours : le seuil publié (4)');
  dit(O.repondre({ outil: 'dorment', jours: 60 }, { stockPub: null }, MAINT).valeur === null, 'dorment 60 jours sans publication ⇒ « — »');
  // L'IA : son choix est validé ; une phrase avec un chiffre est refusée.
  dit(C.validerChoixIA({ outil: 'vendu', periode: 'mois' }) && !C.validerChoixIA({ outil: 'supprimer', periode: 'mois' }) && C.validerChoixIA({ outil: 'inconnu', periode: 'mois' }).outil === null && !C.validerChoixIA(null),
    'l’IA choisit dans la liste fermée (hors liste, « inconnu », vide ⇒ refusé)');
  dit(!C.phraseIAValide('Tu as vendu 340 € ce mois') && !C.phraseIAValide('trois ventes') && C.phraseIAValide('Voici ce que tu as vendu ce mois'), 'une phrase d’IA qui porte un chiffre est refusée');
  dit(MO.choisirMoteur({ chrome: 'disponible' }) === 'chrome' && MO.choisirMoteur({ chrome: 'absente', enLigne: null }) === 'regles', 'le moteur : Chrome prêt ⇒ IA de Chrome ; sinon les mots-clés');

  // ── B. AUCUNE ACTION ──────────────────────────────────────────────────────────────────────────────────────────────
  const FICHIERS = ['src/robot/assistant/DemanderRobot.jsx', 'src/robot/assistant/ZoneRobot.jsx', 'src/robot/assistant/outils.js', 'src/robot/assistant/comprendre.js',
    'src/robot/conseils/jour.js', 'src/robot/conseils/saison.js', 'src/robot/conseils/prixBas.js', 'src/robot/conseils/ventesRobot.js'];
  const INTERDIT = /\bfetch\s*\(|method\s*:\s*['"](POST|PUT|PATCH|DELETE)|vrmCmd|envoyerCommande|commandeExtension|chrome\.runtime|postMessage\s*\(|withOwner|modifierDonnee|modifierCas|peutAgir|ECRITURES_|robotAgit|apiEnLigne/;
  const fautifs = [];
  for (const f of FICHIERS) {
    let t = ''; try { t = fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { fautifs.push(f + ' (absent)'); continue; }
    const sans = t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
    if (INTERDIT.test(sans)) fautifs.push(f + ' : ' + (sans.match(INTERDIT) || [''])[0]);
  }
  dit(!fautifs.length, 'aucune action ne part de l’assistant ni des conseils (ni écriture réseau, ni commande, ni modification d’annonce)', fautifs.join(' · '));

  // ── C. robotDit NOURRIT LE JOURNAL ────────────────────────────────────────────────────────────────────────────────
  const boite = {}; const notifs = [];
  const off = RD.brancherJournal({ uid: () => 'compte-aaaa', stockage: { lire: (k) => boite[k] || null, ecrire: (k, v) => { boite[k] = v; } }, notifier: (n) => notifs.push(n), signature: () => 'Robot VRM' });
  const e1 = RD.robotDit({ type: 'negociation', texte: 'Je négocie sur ta veste : 54 €, mon minimum', conversation: '123', gravite: 'geste' }, { maintenant: MAINT });
  const e2 = RD.robotDit({ type: 'negociation', texte: 'Je négocie sur ta veste : 54 €, mon minimum', conversation: '123', gravite: 'geste' }, { maintenant: MAINT + 60e3 });
  const e3 = RD.robotDit({ type: 'pirater', texte: 'x' }, { maintenant: MAINT });
  const e4 = RD.robotDit({ type: 'annonce', texte: '' }, { maintenant: MAINT });
  const jl = RD.lireJournalIA(MAINT + 120e3);
  dit(!!e1 && jl.length === 1 && jl[0].x === 2, 'robotDit écrit dans le journal ; le même fait en 10 min compte ×2', JSON.stringify(jl.map((x) => x.x)));
  dit(e3 === null && e4 === null, 'un type hors liste ou un texte vide est refusé');
  dit(notifs.length === 1 && notifs[0].t0 === 'Robot VRM' && notifs[0].robot, 'la notification est signée du robot, une seule fois', JSON.stringify(notifs.map((n) => n.t0)));
  dit(!!boite['vrm_robot_ia_journal:compte-aaaa'] && Object.keys(boite).every((k) => k.endsWith(':compte-aaaa')), 'le journal est rangé sous CE compte');
  off();
  RD.brancherJournal({ uid: () => 'compte-bbbb', stockage: { lire: (k) => boite[k] || null, ecrire: (k, v) => { boite[k] = v; } }, notifier: () => {}, signature: () => 'Robot VRM' });
  dit(RD.lireJournalIA(MAINT).length === 0, 'un autre compte ne lit pas ce journal');
  RD.robotDit({ type: 'reponse', texte: 'J’ai répondu à une acheteuse', gravite: 'info' }, { maintenant: MAINT });
  dit(notifs.length === 1, 'gravité « info » : le journal seul, aucune notification');

  // ── D. LE CONSEIL DU JOUR ─────────────────────────────────────────────────────────────────────────────────────────
  const colisDemain = { at: MAINT - 3600e3, liste: [{ uid: '7', jour: '2026-12-18', estimee: false }, { uid: '7', jour: '2026-12-18', estimee: false }, { uid: '7', jour: '2026-12-18', estimee: true }] };
  // (26 déc.) `ventesFraiches` : les ventes de ce compte sont relues du jour (sinon l'état « à envoyer » est vieux).
  const D0 = { ventesFraiches: () => true, colis: colisDemain, republier: { n: 5, at: MAINT - 3600e3 }, stock: { at: MAINT - 3600e3, dort: { total: 9, datesConnues: 9, seuils: { 60: { n: 4 } } } } };
  const c1 = JR.choisirConseil({ donnees: D0, memoire: {}, maintenant: MAINT });
  dit(c1.conseil && c1.conseil.id === 'colis-demain' && c1.conseil.v.n === 2, 'colis à déposer avant demain : 2 (l’estimée ne compte pas)', JSON.stringify(c1.conseil));
  const c2 = JR.choisirConseil({ donnees: D0, memoire: c1.memoire, maintenant: MAINT + 3 * 3600e3 });
  dit(c2.conseil && c2.conseil.id === 'colis-demain', 'le même conseil toute la journée (aucun autre)');
  const m3 = JR.repondreConseil(c1.memoire, 'colis-demain', 'plustard', MAINT + 3600e3);
  const c3 = JR.choisirConseil({ donnees: D0, memoire: m3, maintenant: MAINT + 4 * 3600e3 });
  dit(c3.conseil === null, 'écarté aujourd’hui : AUCUN autre conseil ce jour-là (un par jour)');
  const c4 = JR.choisirConseil({ donnees: D0, memoire: m3, maintenant: MAINT + 2 * J });
  dit(c4.conseil && c4.conseil.id !== 'colis-demain', '« Plus tard » : pas avant 7 jours (un autre conseil le surlendemain)', JSON.stringify(c4.conseil && c4.conseil.id));
  const T8 = MAINT + 8 * J;
  const D8 = { colis: { at: T8 - 3600e3, liste: [{ uid: '7', jour: '2026-12-26', estimee: false }] }, ventesFraiches: () => true };
  const c5 = JR.choisirConseil({ donnees: D8, memoire: { ...m3, jour: {} }, maintenant: T8 });
  dit(c5.conseil && c5.conseil.id === 'colis-demain', '« Plus tard » + 8 jours : il revient', JSON.stringify(c5.conseil));
  // Des colis frais pour un jour donné (la limite = le lendemain de ce jour).
  const colisDu = (t) => ({ ventesFraiches: () => true, colis: { at: t - 3600e3, liste: [{ uid: '7', jour: new Date(t + J).toISOString().slice(0, 10), estimee: false }] } });
  const c6 = JR.choisirConseil({ donnees: colisDu(MAINT + 3 * J), memoire: { ...m3, jour: {} }, maintenant: MAINT + 3 * J });
  dit(c6.conseil === null, '« Plus tard » : pas le revoir 3 jours après, même avec de nouveaux colis', JSON.stringify(c6.conseil));
  const mj = JR.repondreConseil(c1.memoire, 'colis-demain', 'jamais', MAINT);
  let revient = false;
  for (let d = 1; d < 400; d += 13) { const t = MAINT + d * J; const c = JR.choisirConseil({ donnees: colisDu(t), memoire: { ...mj, jour: {} }, maintenant: t }); if (c.conseil && c.conseil.id === 'colis-demain') revient = true; }
  const mjj = JR.repondreConseil(mj, 'colis-demain', 'plustard', MAINT + J);
  dit(!revient && mjj.m['colis-demain'].etat === 'jamais', '« Ne plus me le dire » : jamais plus, même un an après, même « Plus tard » ensuite');
  dit(JR.choisirConseil({ donnees: D0, memoire: undefined, maintenant: MAINT }).conseil === null, 'mémoire pas encore lue (nuage) ⇒ rien');
  dit(JR.choisirConseil({ donnees: D0, memoire: {}, maintenant: MAINT, autreDitAujourdhui: true }).conseil === null, 'le robot qui guide a déjà conseillé aujourd’hui ⇒ rien (un par jour au total)');
  dit(JR.choisirConseil({ donnees: D0, memoire: {}, maintenant: MAINT, lundi: true }).conseil === null, 'le lundi, le bilan tient lieu de conseil du jour');
  // Pas de chiffre ⇒ pas de conseil.
  const vides = [{}, { colis: { at: MAINT - 13 * 3600e3, liste: colisDemain.liste } }, { republier: { n: 5, at: MAINT - 3 * J } }, { republier: { n: null, at: MAINT } }, { stock: { at: MAINT, dort: { seuils: {} } } }, { saison: null, prixBas: null }];
  dit(vides.every((d) => JR.choisirConseil({ donnees: d, memoire: {}, maintenant: MAINT }).conseil === null), 'pas de chiffre (absent, périmé, illisible) ⇒ pas de conseil');
  // La liste noire : jamais dite, même ajoutée au catalogue.
  const intrus = JR.LISTE_NOIRE.map((id) => ({ id, geste: 'journee', juger: () => ({ ev: 'x', v: { n: 9 } }) }));
  const cn = JR.choisirConseil({ donnees: {}, memoire: {}, maintenant: MAINT, catalogue: intrus });
  dit(cn.conseil === null && JR.LISTE_NOIRE.includes('messages-sans-reponse') && JR.LISTE_NOIRE.includes('argent-bloque') && JR.LISTE_NOIRE.includes('bonne-affaire') && JR.LISTE_NOIRE.includes('achat-jamais-arrive') && JR.LISTE_NOIRE.includes('evaluations'),
    'la liste noire (refus du 11 oct.) n’est jamais dite, même glissée dans le catalogue');
  dit(!JR.IDS_CONSEILS.some((id) => JR.LISTE_NOIRE.includes(id)), 'aucun conseil du catalogue n’est sur la liste noire');
  dit(JR.CONSEILS_JOUR.every((c) => ['cat_bord', 'republier', 'annonces', 'prix-prochaines', 'cat_ventes'].includes(c.geste)), 'chaque conseil a SON geste (un écran, ou le réglage des prochaines annonces)');

  // ── E. LA SAISON ──────────────────────────────────────────────────────────────────────────────────────────────────
  const ventesSaison = [];
  const OCT = Date.parse('2026-10-15T12:00:00Z');
  // deux ans : 12 manteaux en octobre (6 par an), 10 répartis sur les autres mois.
  for (let a = 0; a < 2; a++) for (let i = 0; i < 6; i++) ventesSaison.push({ ts: OCT - a * 365 * J + i * J, famille: 'vetements', jours: 3 });
  for (let i = 0; i < 10; i++) ventesSaison.push({ ts: Date.parse('2025-01-10T12:00:00Z') + i * 60 * J, famille: 'vetements', jours: 12 });
  const S1 = SA.saisonDe(ventesSaison, Date.parse('2026-10-20T12:00:00Z'));
  dit(S1 && S1.famille === 'vetements' && S1.mois === 9 && S1.ratio >= 1.6, 'un écart net sur deux ans : « tes vêtements partent plus en octobre »', JSON.stringify(S1));
  const NOW_S = Date.parse('2026-10-20T12:00:00Z');
  // 10 ventes seulement (8 en octobre sur deux ans + 2) : l'écart est net, l'historique d'un an, mais trop peu de ventes.
  const peu = [];
  for (let a = 0; a < 2; a++) for (let i = 0; i < 4; i++) peu.push({ ts: OCT - a * 365 * J + i * J, famille: 'vetements', jours: 3 });
  peu.push({ ts: Date.parse('2026-02-10T12:00:00Z'), famille: 'vetements' }, { ts: Date.parse('2026-06-10T12:00:00Z'), famille: 'vetements' });
  dit(SA.saisonDe(peu, NOW_S) === null, 'moins de 15 ventes de la catégorie ⇒ rien');
  // Neuf mois de données (janvier → octobre 2026) : 10 en octobre, 8 avant — écart net, assez de ventes, mais < 1 an.
  const court = [];
  for (let i = 0; i < 10; i++) court.push({ ts: OCT + i * 3600e3, famille: 'vetements' });
  for (let i = 0; i < 8; i++) court.push({ ts: Date.parse('2026-01-20T12:00:00Z') + i * 30 * J, famille: 'vetements' });
  dit(SA.saisonDe(court, NOW_S) === null, 'moins d’un an de données ⇒ rien');
  // Deux ans de ventes régulières (une tous les 10 jours) : aucun écart net.
  const plat = []; for (let i = 0; i < 73; i++) plat.push({ ts: Date.parse('2024-10-21T12:00:00Z') + i * 10 * J, famille: 'vetements', jours: 5 });
  dit(SA.saisonDe(plat, NOW_S) === null, 'des ventes régulières (aucun écart net) ⇒ rien, jamais un lieu commun');
  dit(SA.saisonDe(ventesSaison.map((v) => ({ ...v, famille: '' })), Date.parse('2026-10-20T12:00:00Z')) === null, 'catégorie inconnue (jamais devinée du titre) ⇒ rien');

  // ── F. PRIX TROP BAS ──────────────────────────────────────────────────────────────────────────────────────────────
  const N0 = Date.parse('2026-12-17T12:00:00Z');
  const vend = (i, marque, famille, jours, taille = '') => ({ ts: N0 - (i + 1) * 3 * J, marque, famille, taille, jours });
  const ventesPB = [];
  for (let i = 0; i < 6; i++) ventesPB.push(vend(i, 'Nike', 'chaussures', 0.4, '42'));
  for (let i = 0; i < 14; i++) ventesPB.push(vend(i, 'Zara', 'vetements', 9));
  const g1 = PB.partentTropVite(ventesPB, N0);
  dit(g1 && g1.marque === 'Nike' && g1.n === 6 && g1.mediane <= 1, 'Nike chaussures vendues en moins d’un jour (6 ventes) ⇒ « prix trop bas ? »', JSON.stringify(g1));
  dit(PB.partentTropVite(ventesPB.filter((v, i) => !(v.marque === 'Nike' && i >= 4)), N0) === null, `moins de ${PB.PB_MIN_VENTES} ventes du groupe ⇒ rien`);
  dit(PB.partentTropVite(ventesPB.map((v) => ({ ...v, jours: null })), N0) === null, 'délais inconnus ⇒ rien');
  dit(PB.partentTropVite(ventesPB.map((v) => (v.marque === 'Nike' ? { ...v, ts: N0 - 200 * J } : v)), N0) === null, 'des ventes anciennes (hors 90 jours) ⇒ rien');
  const cpb = JR.choisirConseil({ donnees: { prixBas: g1 }, memoire: {}, maintenant: N0 });
  dit(cpb.conseil && cpb.conseil.id === 'prix-bas' && cpb.conseil.geste === 'prix-prochaines', 'le conseil « prix trop bas » : son geste est un réglage des PROCHAINES annonces');
  const mh = PB.hausseProchaines({}, g1, N0);
  dit(PB.prixDepartSuggere(mh, { marque: 'Nike', famille: 'chaussures' }) === 10 && PB.prixDepartSuggere(mh, { marque: 'Adidas', famille: 'chaussures' }) === 0, '`prixDepartSuggere` : +10 % pour une NOUVELLE annonce Nike chaussures, rien ailleurs');
  dit(Object.keys(mh).join(',') === 'prixDepart', 'le geste n’écrit QUE le réglage des prochaines (aucune annonce en ligne touchée)', Object.keys(mh).join(','));
  dit(JR.choisirConseil({ donnees: { prixBas: g1 }, memoire: c1.memoire, maintenant: MAINT + 3600e3 }).conseil.id === 'colis-demain', 'prix trop bas compte dans le conseil du jour (un seul par jour)');

  // ── G. LE BILAN DU LUNDI (passage des chiffres ; l'égalité avec l'e-mail : audit-ma-semaine) ─────────────────────
  const LUN = Date.parse('2026-12-21T09:00:00Z');
  const Mfaux = { lundi: '2026-12-14', chiffres: { ventes: { valeur: 4 }, vendu: { valeur: 210 }, brut: { n: 4, nCout: 2 } }, dorment: { etat: 'su', n: 7, auMoins: false } };
  const L = JR.carteLundi({ M: Mfaux, colis: { n: 2, auMoins: false }, memoire: {}, maintenant: LUN });
  const GS = await import(pathToFileURL(path.join(RACINE, 'src/gestesSemaine.js')).href);
  const gE = GS.gestesSemaine({ colis: { n: 2, auMoins: false }, prix: 2, dorment: Mfaux.dorment });
  dit(L && L.ventes.valeur === 4 && L.vendu.valeur === 210 && L.dorment.n === 7, 'bilan du lundi : les chiffres de `maSemaine`, tels quels');
  dit(L && L.action && gE[0] && L.action.id === gE[0].id, 'bilan du lundi : l’action = la première de `gestesSemaine` (la règle de l’e-mail)', JSON.stringify(L && L.action));
  const Lp = JR.carteLundi({ M: { ...Mfaux, chiffres: { ventes: { valeur: null }, vendu: { valeur: null }, brut: null }, dorment: { etat: 'pas-su', n: null } }, colis: null, memoire: {}, maintenant: LUN });
  dit(Lp && Lp.ventes.valeur === null && Lp.vendu.valeur === null && Lp.dorment.n === null, 'pas su ⇒ « — » (null), jamais 0');
  dit(JR.carteLundi({ M: Mfaux, memoire: undefined, maintenant: LUN }) === null, 'mémoire pas lue ⇒ pas de carte');
  dit(JR.carteLundi({ M: Mfaux, memoire: JR.lireCarteLundi({}, LUN), maintenant: LUN + 3600e3 }) === null, 'lue ⇒ elle disparaît');
  dit(JR.carteLundi({ M: Mfaux, memoire: JR.reglerLundi({}, false), maintenant: LUN }) === null, 'coupée ⇒ rien');
  // ── H. LE MOTEUR INVISIBLE (22 déc. soir, Julien : « ça fait pas très vendeur ») ─────────────────────────────────────
  const dr = fs.readFileSync(path.join(racine, 'src/robot/assistant/DemanderRobot.jsx'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  dit(!/rbia\.moteur\.|IA de Chrome|IA en ligne/.test(dr), 'la feuille du robot ne nomme jamais le moteur (ni « IA de Chrome » ni « IA en ligne »)');
  const nommeR = [];
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) { const f = path.join(RACINE, 'src/i18n/langues', lg, 'robotIA.js'); if (!fs.existsSync(f)) continue;
    for (const l of fs.readFileSync(f, 'utf8').split('\n')) if (/^\s*"/.test(l) && /IA de Chrome|IA en ligne|Chrome[’']s AI|Online AI|Chrome-KI|Online-KI|IA di Chrome|IA online|IA en línea/i.test(l)) nommeR.push(lg + ': ' + l.trim().slice(0, 50)); }
  dit(!nommeR.length, 'aucun texte du robot (5 langues) ne nomme le moteur', nommeR.join(' | '));
  return { ok, ko };
}

// ── LES MUTATIONS ──────────────────────────────────────────────────────────────────────────────────────────────────
const MUTATIONS = [
  ['assistant : le chiffre arrondi', 'src/robot/assistant/outils.js', "etat: 'ok', valeur: Number(x.valeur),", "etat: 'ok', valeur: Math.round(Number(x.valeur)),"],
  ['assistant : pas su = 0', 'src/robot/assistant/outils.js', "return { outil, etat: 'passu', valeur: null, unite: UNITE[outil] || 'n', partiel: false, raison: x.hors", "return { outil, etat: 'passu', valeur: 0, unite: UNITE[outil] || 'n', partiel: false, raison: x.hors"],
  ['assistant : question inconnue répond quand même', 'src/robot/assistant/outils.js', "if (!outil) return { outil: null, etat: 'inconnu', valeur: null, propositions: QUESTIONS_PROPOSEES.slice() };", "if (!outil) return depuisChiffre('vendu', sources.lire ? sources.lire('vendu', 'mois') : null, 'mois');"],
  ['IA hors liste acceptée', 'src/robot/assistant/comprendre.js', 'if (!OUTILS_IDS.includes(o.outil)) return null;', ''],
  ['phrase d’IA chiffrée acceptée', 'src/robot/assistant/comprendre.js', "if (/[0-9€$£%]/.test(t) || /", "if (false && /[0-9€$£%]/.test(t) || /"],
  ['une action dans l’assistant', 'src/robot/assistant/DemanderRobot.jsx', "const SEL = { site: 'toutes', compte: null, periode: null };", "const SEL = { site: 'toutes', compte: null, periode: null }; const _x = () => fetch('/api/x', { method: 'POST' });"],
  ['robotDit sans journal', 'src/robot/ia/robotDit.js', '  ecrireJournal(journal);\n  emettre();', '  emettre();'],
  ['robotDit sans fusion', 'src/robot/ia/robotDit.js', 'FUSION_MS', 'FUSION_MS_X'],
  ['deux conseils le même jour', 'src/robot/conseils/jour.js', "if (!id || id === 'lundi' || LISTE_NOIRE.includes(id) || barre(m, id, maintenant) || faitAuj) return { conseil: null, memoire: m };", "if (!id || id === 'lundi' || LISTE_NOIRE.includes(id) || barre(m, id, maintenant) || faitAuj) { /* rechoisir */ } else"],
  ['liste noire ignorée', 'src/robot/conseils/jour.js', "if (!c || !c.id || LISTE_NOIRE.includes(c.id) || barre(m, c.id, maintenant)) continue;", "if (!c || !c.id || barre(m, c.id, maintenant)) continue;"],
  ['« Ne plus me le dire » oublié', 'src/robot/conseils/jour.js', "if (e.etat === 'jamais') return true;", "if (e.etat === 'jamais') return t - Number(e.at || 0) < 30 * J;"],
  ['« Plus tard » d’un jour', 'src/robot/conseils/jour.js', 'export const PLUS_TARD_JOURS = 7;', 'export const PLUS_TARD_JOURS = 1;'],
  ['estimée comptée', 'src/robot/conseils/jour.js', "c && !c.estimee && String(c.jour", "c && String(c.jour"],
  ['publication périmée crue', 'src/robot/conseils/jour.js', "const frais = (p, ms, t) => !!p && typeof p === 'object' && Number.isFinite(Number(p.at)) && t - Number(p.at) < ms && t - Number(p.at) > -ms;", "const frais = (p) => !!p && typeof p === 'object';"],
  ['mémoire pas lue = vide', 'src/robot/conseils/jour.js', 'if (memoire === undefined) return { conseil: null, memoire };', ''],
  ['autre conseil du guide ignoré', 'src/robot/conseils/jour.js', '  if (autreDitAujourdhui) return { conseil: null, memoire: m };', ''],
  ['saison sans assez de ventes', 'src/robot/conseils/saison.js', 'export const SAISON_MIN_VENTES = 15;', 'export const SAISON_MIN_VENTES = 1;'],
  ['saison sans un an', 'src/robot/conseils/saison.js', 'if (T.etendue < SAISON_MIN_JOURS) return null;', ''],
  ['saison sans écart', 'src/robot/conseils/saison.js', 'if (ratio < 1 + SAISON_ECART) continue;', ''],
  ['prix bas : 1 vente suffit', 'src/robot/conseils/prixBas.js', 'export const PB_MIN_VENTES = 5;', 'export const PB_MIN_VENTES = 1;'],
  ['prix bas : délais inconnus comptés', 'src/robot/conseils/prixBas.js', "&& v.jours != null && Number.isFinite(Number(v.jours)) && Number(v.jours) >= 0);", ");"],
  ['prix bas : hausse sur l’annonce en ligne', 'src/robot/conseils/prixBas.js', "  return { ...m, prixDepart: { ...pd, [cleGroupe(groupe.marque, groupe.famille)]: { hausse: Number(groupe.hausse) || PB_HAUSSE, at: maintenant } } };", "  return { ...m, enLigne: { hausse: 10 }, prixDepart: { ...pd, [cleGroupe(groupe.marque, groupe.famille)]: { hausse: Number(groupe.hausse) || PB_HAUSSE, at: maintenant } } };"],
  ['moteur nommé à l’écran', 'src/robot/assistant/DemanderRobot.jsx', "<Robot attitude={encours ? 'lit' : r && r.etat === 'inconnu' ? 'souci' : 'bien'} taille={40}/>", "<Robot attitude={encours ? 'lit' : r && r.etat === 'inconnu' ? 'souci' : 'bien'} taille={40}/><span>{tr('rbia.moteur.' + moteur)}</span>"],
  ['lundi : lu ignoré', 'src/robot/conseils/jour.js', '  if (m.lundi.lu === j) return null;', ''],
  ['lundi : action inventée', 'src/robot/conseils/jour.js', '  const action = gestesSemaine({ colis, prix, dorment })[0] || null;', "  const action = { id: 'dorment', n: 1 };"],
];

async function prouver() {
  let rouges = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'robot-ia-'));
    const copier = (d) => { for (const e of fs.readdirSync(path.join(RACINE, d), { withFileTypes: true })) { const q = path.join(d, e.name); if (e.isDirectory()) { fs.mkdirSync(path.join(tmp, q), { recursive: true }); copier(q); } else fs.copyFileSync(path.join(RACINE, q), path.join(tmp, q)); } };
    for (const d of ['src/robot', 'src/design']) { fs.mkdirSync(path.join(tmp, d), { recursive: true }); copier(d); }
    for (const f of ['src/dateParis.js', 'src/gestesSemaine.js']) fs.copyFileSync(path.join(RACINE, f), path.join(tmp, f));
    const f = path.join(tmp, fichier);
    const t = fs.readFileSync(f, 'utf8');
    if (!t.includes(avant)) { console.log(`  ⚠ ${nom} : le motif n'est plus dans ${fichier}`); continue; }
    fs.writeFileSync(f, t.replace(avant, apres));
    let r; try { r = await verifier(tmp, { bavard: false }); } catch (e) { r = { ko: 1 }; }
    if (r.ko > 0) { rouges++; console.log(`  ✓ rouge : ${nom}`); } else console.log(`  ✗ RESTE VERT : ${nom}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return rouges;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const rouges = await prouver();
    console.log(rouges === MUTATIONS.length ? `\n✅ audit-robot-ia --prouve : ${rouges}/${MUTATIONS.length} mutations rouges` : `\n❌ audit-robot-ia --prouve : ${MUTATIONS.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  const { ok, ko } = await verifier(RACINE);
  console.log(ko ? `\n❌ audit-robot-ia : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ audit-robot-ia : ${ok} verts — le robot dit les chiffres de l’app, conseille une fois par jour, n’agit pas`);
  process.exit(ko ? 1 : 0);
})();
