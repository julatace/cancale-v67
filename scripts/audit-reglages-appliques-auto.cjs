#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT : CHAQUE RÉGLAGE (automatisations, prix, prudence, réponses, publication) EST RANGÉ, LU ET APPLIQUÉ (31 déc., v20-reglages)
//         node scripts/audit-reglages-appliques-auto.cjs
// La valeur est ÉCRITE par la fonction de l'app, puis LUE par le vrai code qui agit (background.js dans `_fond-vm.cjs`, modules
// partagés avec le serveur) : sa décision doit changer. Seulement ce qu'aucun autre audit ne juge (voir audit-reglages-auto, -cadence,
// -discretion, -securite-comptes, -regle-offres, -offres-auto-sites, -ebay-automatismes, -ebay-reglages-vente, -pause-vacances…).
//  R1  chaque clé de ces réglages part dans le nuage (SYNC_KEYS ou la ligne `vrm_reglages_auto`) ;
//  R2  « Tout en pause » / « Tout arrêter » écrit par l'app arrête la porte de l'extension, le lever la rouvre ;
//  R3  Discrétion (jour, favoris/h, offres/h) écrite par l'app ⇒ la limite de l'extension change ;
//  R4  la cadence PAR COMPTE : la limite appliquée ET le chiffre affiché (app et carte du logo) sont les mêmes ; un nombre plus bas
//      posé dans Discrétion n'est pas ignoré en silence ;
//  R5  « Montrer ce que l'extension lit » choisi avant qu'elle réponde s'applique à son arrivée (la phrase le promet) ;
//  R6  la règle de prix générale protège aussi « Mettre aux enchères » (réglages de vente eBay) ;
//  R7  « Réponses suggérées » d'eBay : éteint ⇒ aucune puce sur une question eBay ;
//  R8  « Mise en ligne » (brouillon d'abord, ouverture) écrit par l'app est la forme que lit l'extension ;
//  R9  le retrait eBay automatique : deux portes (Automatisations, écran eBay), UNE valeur.
// [exécuté] = le vrai code a tourné ; [lu] = contrôle du source seulement. Aucune donnée réelle, aucun réseau.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}])\/\/[^\n]*/g, '$1');
const mod = (f) => import(pathToFileURL(path.join(R, f)).href);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — exception', String((e && e.stack) || e)); } };
const UID = '111', H = 3600000;
const jourParis = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
// Le jour tiré à 100 % : la limite du jour est exactement le réglage.
const fond = (main, cles = null, store = {}) => faireFond({ connecte: UID, store: { vrmJourTire: { [UID]: { d: jourParis(Date.now()), f: 1, at: Date.now() } }, ...store },
  lignes: { main, ...(cles ? { vrm_reglages_auto: { v: 1, rev: 1, cles } } : {}) } });
const compter = async (C, n, plafond) => { for (let i = 0; i < n; i++) { const r = await C.compterAction(UID, plafond); if (!r.ok) return { k: i, code: r.code || 'heure' }; } return { k: n }; };

(async () => {
  const D = await mod('src/discretion.js'), PV = await mod('src/pauseVacances.js'), RA = await mod('src/reglagesAutoLigne.js'), J = await mod('src/jaugeActions.js');

  await essai('R1', async () => {
    const app = lire('src/App.jsx'), i = app.indexOf('const SYNC_KEYS = ['), bloc = sansCom(app.slice(i, app.indexOf('\n];', i)));
    const sync = new Set([...bloc.matchAll(/'([a-zA-Z0-9_]+)'/g)].map((m) => m[1]));
    const { SUGG_CLE } = await mod('src/messages/suggestionsSites.js');
    const cles = ['vinted_discretion', 'vrm_securite_comptes', 'vinted_cadence', 'vrm_regle_prix', 'vinted_bleam', 'vinted_offres_auto', 'vrm_offres_auto_sites', 'vinted_offres_paliers', 'vinted_offre_refus_msg',
      'vinted_baisse_regle', 'vinted_masquer_ailleurs', 'vrm_retirer_partout_reglage', 'vrm_ebay_retrait_auto', 'vrm_ebay_majoration', 'vrm_ebay_auto_actif', 'vrm_publier_reglages', 'vrm_republier_reglages', 'vrm_vacances_sejour', 'vrm_ne_pas_toucher'];
    const manque = cles.filter((k) => !sync.has(k) && !RA.REGLAGES_AUTO_CLES.includes(k));
    dit(sync.size > 50 && !manque.length, `R1a [lu] ${cles.length} clés de réglage partent dans le nuage`, manque);
    dit(sync.has(SUGG_CLE) || RA.REGLAGES_AUTO_CLES.includes(SUGG_CLE), `R1b [lu] « Réponses suggérées » (${SUGG_CLE}) part dans le nuage`, 'absente de SYNC_KEYS (src/App.jsx) : le choix reste sur CET appareil');
  });

  await essai('R2', async () => {
    const porte = async (v) => fond({ vinted_discretion: v }).ctx.porteDiscretion(UID, 'favori', {});
    const t = Date.now() - 60000, pause = PV.avecVacances({}, true, t), leve = PV.avecVacances(pause, false, t + 1000);
    const a = await porte(pause), b = await porte(leve), c = await porte(D.avecToutArrete({}, true, t));
    dit(a && a.code === 'tout-arrete' && c && c.code === 'tout-arrete' && !(b && b.code === 'tout-arrete'), 'R2 [exécuté] « Tout en pause » et « Tout arrêter » de l’app arrêtent l’extension ; lever la rouvre', [a, b, c]);
  });

  await essai('R3', async () => {
    const lu = await fond({ vinted_discretion: { parJour: 33, parHeure: { favori: 4, offre: 7 } } }).ctx.reglagesDiscretion(), app = D.reglageDiscretion({ parJour: 33, parHeure: { favori: 4, offre: 7 } });
    dit(lu.parJour === 33 && lu.parHeure.favori === 4 && lu.parHeure.offre === 7 && app.parJour === 33 && app.parHeure.favori === 4, 'R3a [exécuté] Discrétion : l’app et l’extension lisent la même valeur', { lu, app });
    const r = await compter(fond({ vinted_discretion: { parJour: 25 } }).ctx, 60, 45);
    dit(r.k === 20 && r.code === 'plafond-jour', 'R3b [exécuté] 25 par jour ⇒ les automatismes s’arrêtent à 20 (5 gardées)', r);
    for (const [sorte, n] of [['favori', 4], ['offre', 7]]) {
      const t = Date.now(), C = fond({ vinted_discretion: { parHeure: { favori: 4, offre: 7 } } }).ctx;
      C.sortesHeure = async (u, s) => (s === sorte ? Array.from({ length: n }, (_, i) => t - 60000 * (i + 1)) : []);
      const p = await C.porteDiscretion(UID, sorte, { autres: { n: 0, toutes: [], nJour: 0, so: {} } });
      dit(p && p.quoi === 'sorte' && p.limite === n, `R3c [exécuté] ${sorte} : ${n} par heure ⇒ le suivant attend`, p);
    }
  });

  await essai('R4', async () => {
    // Écrite par la vraie normalisation (celle du panneau) ; relue dans la ligne `vrm_reglages_auto`.
    const pose = RA.reglageAutoNormalise('vinted_cadence', { uid: UID, parJour: 30, actionsHeure: 40 }, null, true, Date.now());
    if (!pose.ok || pose.valeur.comptes[UID].parJour !== 30) throw new Error('cadence pas posée : ' + JSON.stringify(pose));
    const cles = { vinted_cadence: pose.valeur };
    const main = { vinted_discretion: { parJour: 300 } };
    const r = await compter(fond(main, cles).ctx, 60, 45);
    dit(r.k === 25 && r.code === 'plafond-jour', 'R4a [exécuté] cadence 30 par jour pour ce compte ⇒ arrêt à 25 (5 gardées), Discrétion à 300', r);
    const F = fond(main, cles), t = Date.now();
    await F.ctx.publierActions(UID, []);
    const id = Object.keys(F.lignes).find((k) => k.startsWith('actions_compte_' + UID)), d = id && F.lignes[id];
    const j = d && J.jaugeDuCompte([{ id, jour: d.jour, maxj: d.maxJour, pj: d.parJour, montee: d.montee, ts: d.ts, max: d.max, reserve: d.reserve }], UID, t);
    dit(j && j.maxJour === 30, 'R4b [exécuté] l’app (Discrétion, Mes comptes) affiche le plafond du JOUR appliqué : 30', j ? `affiche « …/${j.maxJour} aujourd’hui »` : 'pas de ligne');
    dit(j && j.max === 40, 'R4c [exécuté] l’app affiche le plafond de l’HEURE appliqué : 40', j ? `affiche « …/${j.max} cette heure »` : 'pas de ligne');
    const c = await fond(main, cles).ctx.jaugePourCarte(UID);
    dit(c && c.maxJ === 30 && c.maxH === 40, 'R4d [exécuté] la carte du logo affiche les plafonds appliqués : 40 par heure, 30 par jour', c && { maxH: c.maxH, maxJ: c.maxJ });
    // SON nombre posé dans l'app (Discrétion) plus bas que la cadence du compte (panneau) : le même réglage à deux endroits.
    const f12 = RA.reglageAutoNormalise('vinted_cadence', { uid: UID, favorisHeure: 12 }, null, true, Date.now());
    const G = fond({ vinted_discretion: { parHeure: { favori: 5 } } }, { vinted_cadence: f12.valeur }).ctx;
    G.sortesHeure = async () => Array.from({ length: 8 }, (_, i) => Date.now() - 60000 * (i + 1));
    const p = await G.porteDiscretion(UID, 'favori', { autres: { n: 0, toutes: [], nJour: 0, so: {} } });
const ed = sansCom(lire('src/Discretion.jsx'));
    // SA cadence par compte gagne (décision du 20 nov.) : l'écran Discrétion doit alors le DIRE sous le nom du compte.
    dit(!!(p && p.quoi === 'sorte') || (/load\('vinted_cadence'/.test(ed) && /data-discretion-propre=/.test(ed) && /favorisHeure/.test(ed)), 'R4e [exécuté + lu] la cadence du compte gagne sur Discrétion, et Discrétion le dit sous ce compte', 'le champ de l’app est sans effet pour ce compte, et rien ne le dit');
  });

  await essai('R5', async () => {
    const st = {}; const garde = [globalThis.localStorage, Date.now];
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: (k) => (k in st ? st[k] : null), setItem: (k, v) => { st[k] = String(v); } } });
    try {
      const C = await mod('src/capteNotif/regle.js');
      let ext = null; const recus = [];   // l'extension : muette, puis là, réglée sur « montrer »
      C.brancherExtensionCapte({ coupe: () => ext, regler: async (c) => { if (ext === null) return null; recus.push(c); ext = c; return { ok: true }; } });
      await C.reglerCapte(true);
      const avant = C.capteCoupe();
      ext = false; const t0 = garde[1](); Date.now = () => t0 + 61000;   // elle répond, la minute du « dernier geste » est passée
      C.capteCoupe(); C.capteCoupeConnuDeLExtension(); await new Promise((r) => setTimeout(r, 20));
      dit(avant === true && C.capteCoupe() === true && ext === true, 'R5 [exécuté] coupé pendant que l’extension est muette ⇒ appliqué quand elle répond', { ecran: C.capteCoupe() ? 'coupé' : 'revenu à « montrer »', envoyesALExtension: recus.length });
    } finally { Date.now = garde[1]; if (garde[0] === undefined) delete globalThis.localStorage; else globalThis.localStorage = garde[0]; }
  });

  await essai('R6', async () => {
    const A = await mod('src/ebay/automatismes.js'), V = await mod('api/_lib/ebay-reglages-vente.js'), P = await mod('src/plancherPrix.js');
    const REGLE = { v: 1, actif: true, pct: 80 };
    const pct = P.regleGeneralePct(REGLE); if (pct == null) throw new Error('forme de la règle générale changée : adapte REGLE');
    const donnees = { vinted_annonce_numeros: { a: { numero: '41', title: 'Article inventé' } }, vinted_buyprice_by_num: { 41: 30 }, vrm_regle_prix: REGLE };
    const load = (k, def) => (donnees[k] !== undefined ? donnees[k] : def);
    // Le corps EXACT du calcul de l'écran (src/ebay/ReglagesVenteEbay.jsx, `plancherApp`), joué avec les vraies fonctions.
    const src = lire('src/ebay/ReglagesVenteEbay.jsx'), m = /const plancherApp = useMemo\(\(\) => \{([\s\S]*?)\n  \}, \[/.exec(src);
    if (!m) throw new Error('plancherApp introuvable dans ReglagesVenteEbay.jsx');
    const calc = new Function('load', 'compte', 'planchersAPublier', 'plancherEbay', 'majorationDe', 'MAJORATION_CLE', m[1])(load, 'principal', A.planchersAPublier, A.plancherEbay, A.majorationDe, A.MAJORATION_CLE);
    const app = calc('41', 10000);   // annonce eBay à 100 € (le 2e argument : son prix, si l'écran le passe)
    const attendu = A.plancherEbay(A.planchersAPublier(donnees.vinted_annonce_numeros, {}, null, Date.now(), REGLE), '41', 0, 10000);
    const j = V.jugerEnchere({ departC: 9900, reserveC: null, plancherC: V.plancherEnchere(null, app) });
    dit(attendu && attendu.c > 0 && app === attendu.c && j.ok, 'R6 [exécuté] règle générale posée, aucun prix mini, aucun automatisme eBay allumé ⇒ l’enchère a un plancher', { plancherAttendu: attendu && attendu.c, plancherDeLEcran: app, refus: j.err });
  });

  await essai('R7', async () => {
    const S = await mod('src/messages/suggestionsSites.js');
    const eteint = S.suggestionsAllumees(S.poserSuggestions(null, { site: 'ebay', allume: false }), 'ebay') === false;
    const src = sansCom(lire('src/ebayGestion.jsx') + '\n' + lire('src/ebay/ReponsesRapidesEbay.jsx') + '\n' + lire('src/ReponsesRapidesApp.jsx'));
    const E = S.poserSuggestions(null, { site: 'ebay', allume: false }), O = S.poserSuggestions(null, { site: 'ebay', allume: true });
    const juste = typeof S.pucesAffichees === 'function' && S.pucesAffichees(E, 'ebay', 'x') === false && S.pucesAffichees(O, 'ebay', 'x') === true && /pucesAffichees\(suggReglage, site\)/.test(lire('src/ecrans/Reglages.jsx'));
    dit(eteint && juste && /\{pucesAffichees\([^?]*'ebay'[^?]*\) \? <React\.Suspense fallback=\{null\}><ReponsesRapidesEbay/.test(src), 'R7 [exécuté + lu] les puces d’une question eBay passent par l’interrupteur « Réponses suggérées » d’eBay', 'aucun lecteur du réglage eBay : « Jamais proposées sur ce site », et les puces s’affichent (src/ebayGestion.jsx)');
  });

  await essai('R8', async () => {
    const P = await mod('src/publier/reglagesPublier.js');
    const v = P.changerReglagePublier(P.changerReglagePublier(null, 'brouillon', true), 'ouverture', 'seule');
    const bg = lire('vinted-sync-extension/background.js');
    const mode = /const mode = (p\.job\.mode === 'brouillon'[^\n;]*);/.exec(bg);
    const lit = (main) => new Function('p', 'main', 'return ' + mode[1])({ job: {} }, main);
    dit(mode && v.ouverture === 'seule' && lit({ vrm_publier_reglages: v }) === 'brouillon' && lit({ vrm_publier_reglages: P.changerReglagePublier(v, 'brouillon', false) }) === 'publier' && /vrm_publier_reglages\.ouverture === 'seule'/.test(bg),
      'R8 [exécuté] « Brouillon d’abord » écrit par l’app change ce que l’extension envoie ; « ouverture » a la même forme', { v });
  });

  await essai('R9', async () => {
    const A = await mod('src/automatisations/regle.js').catch(() => null);
    if (A && A.ecrireBascule) {
      const ecrits = []; const a = A.AUTOMATISMES.find((x) => x.cle === 'retirerEbay');
      A.ecrireBascule({ a, actif: false, uids: [], load: (k, d) => d, save: (k, v) => ecrits.push([k, v]) });
      dit(JSON.stringify(ecrits) === '[["vrm_ebay_retrait_auto",false]]', 'R9a [exécuté] Automatisations : « Retirer d’eBay » éteint écrit la clé que lisent le serveur et l’extension', ecrits);
    } else dit(false, 'R9a module des automatisations pas chargé');
    // L'écran eBay porte le même interrupteur (sa confirmation comprise) : la MÊME clé, relue en direct, jamais une seconde valeur.
    const e = sansCom(lire('src/ecrans/Ebay.jsx'));
    const cles = new Set([...e.matchAll(/save\('(vrm_ebay_retrait[a-z_]*)'/g)].map((m) => m[1]));
    dit([...cles].join() === 'vrm_ebay_retrait_auto' && /useStateCle\('vrm_ebay_retrait_auto'/.test(e), 'R9b [lu] l’interrupteur de l’écran eBay règle la même clé et suit l’autre en direct', [...cles]);
  });

  console.log(ko ? `\n❌ audit-reglages-appliques-auto : ${ok} vert(s), ${ko} rouge(s)` : `\n✅ audit-reglages-appliques-auto : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
