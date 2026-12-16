#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — COEFFICIENT MOYEN, PARCOURS, RYTHME DES ACHATS, DÉPENSE DU « + » (15 déc. 2026, lot stats-achats-2).
//  Julien : « imagine une personne qui a 2000 ventes déjà dans VRM. Je veux que ça prenne l'ensemble de ses achats et que ça les
//  divise sur ces articles […] notes de frais […] statistiques sur les achats » ; puis « ça doit être après que VRM ait tout capté
//  […] est-ce que tu veux tout relier toi-même […] sinon, je peux faire la somme de tous tes achats […] Il faut bien sûr que le
//  vendeur dise si tous ses comptes d'achat sont connectés. Et si tout n'est pas connecté, on attend bien sûr. »
//  EXÉCUTE les vraies règles (src/achats/coefficientAchats.js, parcoursCoef.js, statsAchats.js, src/depensesRapides.js et la règle
//  `comptaChargesMois` d'App.jsx) sur un jeu INVENTÉ (aucune donnée réelle) :
//    C1 2 000 ventes / 1 800 achats, 3 comptes d'achat, 120 achats sans prix, des annulés, une autre devise : coût moyen, vente
//       moyenne, coefficient, bénéfice estimé, au centime ; les achats sans prix NOMMÉS, jamais comptés 0 ;
//    C2 « — » quand pas su : achats pas lus ⇒ null ; ventes pas lues ⇒ coefficient null (raison) ; trop peu ⇒ null ; aucun prix ⇒ null ;
//    C3 par marque : une marque de moins de MIN achats au prix lu se replie sur le global (compté, dit) ; son coefficient est « — » ;
//    C4 JAMAIS le prix d'un article : aucun coût rendu vente par vente ; rien n'écrit le coût moyen dans une fiche, le relevé ou un
//       prix d'achat ; seul l'écran du coefficient importe la règle ; la seule écriture de l'écran est SA réponse au parcours ;
//    C5 le parcours : lecture tant que tout n'est pas capté ; « relier toi-même ? » ; « tous tes comptes ? » AVANT tout calcul ;
//       « il en manque » ⇒ on attend ; un compte apparu depuis repose la question ; Kops / V-Tools comptés ; synchronisé (SYNC_KEYS) ;
//    C6 rythme et « quand » ; C7 la dépense : comptée UNE fois, dans le mois de SA date, ouverte depuis le « + ».
//  `node scripts/audit-coefficient-achats.cjs [--racine <arbre>]` · `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== '' ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?v=' + Math.random());
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

// Un générateur déterministe (aucun hasard d'une exécution à l'autre).
function alea(graine) { let x = graine >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; }

async function main() {
  let S, K, P, D;
  try {
    S = await imp('src/achats/statsAchats.js');
    K = await imp('src/achats/coefficientAchats.js');
    P = await imp('src/achats/parcoursCoef.js');
    D = await imp('src/depensesRapides.js');
  } catch (e) { dit(false, 'les modules du coefficient se chargent', e.message); return; }
  const { ligneStatsAchat, depuisPublication, rythmeAchats, quandIlAchete, statsAchats } = S;
  const { coefficientAchats, venteCoef, MIN_COEF } = K;

  // ── Le jeu inventé : du 1er janv. 2025 au 15 déc. 2026, 1 800 achats sur 3 comptes, 2 000 ventes sur 2 comptes vendeurs ──
  const MAINT = new Date(2026, 11, 15, 15, 0, 0).getTime();
  const DE = new Date(2025, 0, 1).getTime(), A = MAINT;
  const r = alea(15122026);
  const MARQUES = ['Nike', 'Adidas', 'New Balance', 'Asics', ''];
  const COUT = { Nike: 40, Adidas: 30, 'New Balance': 50, Asics: 25, '': 35 };
  const achats = [];
  let sumCent = 0, nPrix = 0, sansPrix = 0, annules = 0, autreDevise = 0;
  for (let i = 0; i < 1800; i++) {
    const t = DE + Math.floor(r() * (A - DE));
    const marque = MARQUES[i % 5];
    const site = i % 10 === 9 ? 'leboncoin' : 'vinted';
    const compte = site === 'leboncoin' ? 'lbc_d' : ['achat_a', 'achat_b', 'kops_c'][i % 3];
    const eur = i % 15 === 7 ? null : COUT[marque] + (i % 7);          // 120 sans prix
    const annule = i % 97 === 5;
    const devise = i % 211 === 11 ? 'USD' : 'EUR';
    // Vinted : la marque est LUE (champ de l'achat) ; Leboncoin : seulement devinée du titre (marqueLue false ⇒ hors coefficient par marque).
    achats.push(ligneStatsAchat({ t, site, compte, eur, devise, marque: site === 'vinted' && i % 40 === 1 ? marque.toUpperCase().replace(' ', '  ') : marque, annule, marqueLue: site === 'vinted' }));
    if (annule) { annules++; continue; }
    if (devise !== 'EUR' && eur != null) { autreDevise++; continue; }
    if (eur == null) sansPrix++; else { nPrix++; sumCent += Math.round(eur * 100); }
  }
  dit(achats.every(Boolean), 'C1 1 800 achats inventés à la forme publiée');
  // Asics : seulement 3 achats au prix lu (sous MIN_COEF) ⇒ repli au niveau « par marque ».
  const pub = { v: 1, owner: 'moi', depuis: depuisPublication(MAINT), L: achats };
  pub.depuis = DE;
  const ventesBrutes = [];
  let vCent = 0, vPrix = 0, frais = 0;
  for (let i = 0; i < 2000; i++) {
    const ts = DE + Math.floor(r() * (A - DE));
    const marque = MARQUES[i % 5];
    const eur = i % 50 === 3 ? null : 80 + (i % 11);
    const f = i % 9 === 0 ? null : 2;
    ventesBrutes.push({ plateforme: i % 4 === 0 ? 'leboncoin' : 'vinted', compte: i % 2 ? 'vend_x' : 'vend_y', id: 'v' + i, ts, eur, achat: i % 3 === 0 ? 30 : null, frais: f, titre: 'Article ' + i, marqueLue: marque });
    if (eur != null) { vCent += Math.round(eur * 100); vPrix++; }
  }
  const ventes = ventesBrutes.map((l) => venteCoef(l)).filter(Boolean);
  dit(ventes.length === 2000, 'C1 2 000 ventes inventées relues par `venteCoef`', ventes.length);
  dit(ventes.filter((v) => v.relie).length === 667, 'C5 `venteCoef` compte les ventes au prix d’achat RELIÉ (667 sur 2 000)', ventes.filter((v) => v.relie).length);

  const T = coefficientAchats({ pub, ventes, de: DE, a: A + 1, niveau: 'tout' });
  const cout = sumCent / nPrix;
  dit(T && T.achats.n === nPrix + sansPrix && T.achats.nPrix === nPrix, 'C1 achats comptés : annulés et autre devise écartés', T && T.achats);
  dit(T && T.achats.sansPrix === sansPrix && sansPrix >= 100, 'C1 les achats sans prix (plus de 100) NOMMÉS (jamais comptés 0)', T && T.achats.sansPrix);
  dit(T && T.achats.annules === annules && T.achats.autreDevise === autreDevise, 'C1 annulés et autre devise dits à part', T && [T.achats.annules, T.achats.autreDevise]);
  dit(T && T.coutMoyen === Math.round(cout) / 100, 'C1 coût moyen estimé = somme des achats au prix lu ÷ leur nombre', T && [T.coutMoyen, cout / 100]);
  dit(T && T.ventes.n === 2000 && T.ventes.sansPrix === 2000 - vPrix, 'C1 2 000 ventes, les ventes sans prix nommées', T && T.ventes);
  dit(T && T.venteMoyenne === Math.round(vCent / vPrix) / 100, 'C1 vente moyenne', T && T.venteMoyenne);
  const coef = Math.round(((vCent / vPrix) / cout) * 10) / 10;
  dit(T && T.coef === coef && T.coefTout === coef, 'C1 coefficient = vente moyenne ÷ coût moyen (×' + coef + ')', T && [T.coef, T.coefTout]);
  const fraisLus = ventesBrutes.filter((v) => v.eur != null && v.frais != null).length * 200;
  const fraisInc = ventesBrutes.filter((v) => v.eur != null && v.frais == null).length;
  dit(T && T.beneficeEstime === Math.round(vCent - cout * vPrix - fraisLus) / 100, 'C1 bénéfice estimé = vendu − coût moyen × ventes au prix lu − frais lus', T && T.beneficeEstime);
  dit(T && T.auPlus === true && T.fraisInconnus === fraisInc, 'C1 frais inconnus ⇒ bénéfice « au plus », le manque compté', T && [T.auPlus, T.fraisInconnus]);
  dit(T && T.ecartStock === T.achats.n - 2000, 'C1 l’écart achats/ventes (stock) est porté pour la note', T && T.ecartStock);

  // ── C2 « — » quand pas su ──
  dit(coefficientAchats({ pub: null, ventes, de: DE, a: A }) === null, 'C2 achats pas lus ⇒ null (jamais 0)');
  const pasVentes = coefficientAchats({ pub, ventes: null, de: DE, a: A });
  dit(pasVentes && pasVentes.coef === null && pasVentes.ventes === null && pasVentes.raison === 'ventes', 'C2 ventes pas lues ⇒ coefficient « — », raison dite', pasVentes && pasVentes.raison);
  const peu = coefficientAchats({ pub: { ...pub, L: achats.slice(0, MIN_COEF - 1) }, ventes, de: DE, a: A + 1 });
  dit(peu && peu.coef === null && peu.beneficeEstime === null && peu.raison === 'pasAssez', 'C2 moins de ' + MIN_COEF + ' achats au prix lu ⇒ « — » (pas assez)', peu && [peu.coef, peu.raison]);
  const sansP = coefficientAchats({ pub: { ...pub, L: achats.map((l) => [l[0], l[1], l[2], null, l[4], l[5], l[6]]) }, ventes, de: DE, a: A + 1 });
  dit(sansP && sansP.coef === null && sansP.coutMoyen === null && sansP.raison === 'achatsSansPrix', 'C2 aucun prix d’achat lu ⇒ coût moyen « — »', sansP && [sansP.coutMoyen, sansP.raison]);
  const aucune = coefficientAchats({ pub, ventes: [], de: DE, a: A + 1 });
  dit(aucune && aucune.coef === null && aucune.venteMoyenne === null && aucune.raison === 'aucuneVente', 'C2 aucune vente ⇒ « — »', aucune && aucune.raison);

  // ── C3 par marque ──
  let nA = 0;
  const pubM = { ...pub, L: achats.filter((l) => !(l[5] === 'Asics' && l[3] != null && !l[6] && l[4] === 'EUR' && ++nA > MIN_COEF - 2)) };
  const M = coefficientAchats({ pub: pubM, ventes, de: DE, a: A + 1, niveau: 'marque' });
  const asics = M && M.marques.find((m) => m.k === 'asics');
  dit(asics && asics.achats.nPrix < MIN_COEF && asics.coef === null, 'C3 Asics (moins de ' + MIN_COEF + ' achats au prix lu) : coefficient de la marque « — »', asics);
  const nAsics = ventes.filter((v) => v.marque === 'Asics' && v.eur != null).length;
  const nSans = ventes.filter((v) => v.marque === '' && v.eur != null).length;
  dit(M && M.repli === nAsics + nSans && M.parMarque === vPrix - nAsics - nSans, 'C3 les ventes Asics et sans marque se replient sur le global (compté)', M && [M.repli, M.parMarque]);
  dit(M && M.marquesRepli === 1 && M.sansMarque === nSans, 'C3 « 1 marque au coût moyen global » (Asics) et les ventes sans marque lue, comptées à part', M && [M.marquesRepli, M.sansMarque]);
  // Une marque seulement devinée du titre (Leboncoin) n'entre jamais au coefficient par marque ; la casse et les espaces ne comptent pas.
  const nb = M && M.marques.find((m) => m.k === 'newbalance');
  const nbAttendu = achats.filter((l) => l[1] === 'vinted' && !l[6] && l[4] === 'EUR' && /new\s*balance/i.test(l[5])).length;
  dit(nb && nb.achats.n === nbAttendu && nbAttendu > 0, 'C3 « NEW  BALANCE » = « New Balance » (casse, espaces) ; les achats Leboncoin à marque devinée n’y entrent pas', nb && [nb.achats.n, nbAttendu]);
  const titre = coefficientAchats({ pub: { ...pub, L: achats.map((l) => [...l.slice(0, 7), 0]) }, ventes, de: DE, a: A + 1, niveau: 'marque' });
  dit(titre && titre.parMarque === 0 && titre.coef === titre.coefTout, 'C3 marques seulement devinées du titre ⇒ tout au coût global (jamais une ressemblance de titre)', titre && [titre.parMarque, titre.coef, titre.coefTout]);
  dit(venteCoef({ ts: 1, eur: 50, titre: 'Nike Air Max', marqueLue: '' }).marque === '', 'C3 une vente sans marque LUE n’en reçoit pas une d’après son titre');
  const nike = M && M.marques.find((m) => m.k === 'nike');
  dit(nike && nike.coef != null && nike.achats.n > 0 && nike.ventes.n === 400, 'C3 Nike : achetées, vendues et coefficient côte à côte', nike);
  dit(M && M.coef != null && M.coef !== M.coefTout, 'C3 le niveau « par marque » change l’estimation (coût de chaque marque)', M && [M.coef, M.coefTout]);

  // ── C4 jamais le prix d'un article ──
  const vecteur = (o) => Object.entries(o || {}).filter(([, v]) => Array.isArray(v) && v.length >= 100).map(([k]) => k);
  dit(T && vecteur(T).length === 0, 'C4 aucune liste vente par vente dans le résultat (le coût n’est que sommé)', vecteur(T));
  const imports = [];
  const parcourir = (d) => { for (const f of fs.readdirSync(path.join(RACINE, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/node_modules|dist/.test(p)) parcourir(p); } else if (/\.(jsx?|mjs)$/.test(f.name) && /coefficientAchats\.js['"]/.test(lire(p))) imports.push(p.replace(/\\/g, '/')); } };
  try { parcourir('src'); parcourir('api'); } catch (_) { /* rien */ }
  dit(imports.length === 1 && imports[0] === 'src/natif/ecrans/StatsAchats.jsx', 'C4 seul l’écran du coefficient importe la règle (rien ne la pose ailleurs)', imports);
  const ecran = sansCommentaires(lire('src/natif/ecrans/StatsAchats.jsx') + lire('src/natif/ecrans/CoefParcours.jsx'));
  const ecritures = [...ecran.matchAll(/\b(?:outils\.save|save|saveTout|modifierDonnee|ecrire\w*)\s*\(\s*([^,)]*)/g)].map((m) => m[1].trim());
  dit(ecritures.length >= 1 && ecritures.every((c) => c === 'CLE_PARCOURS_COEF'), 'C4 la seule écriture de l’écran est SA réponse au parcours', ecritures);
  dit(!/prixAchat|purchase_price|vinted_purchase|\.achat\s*=|achat:\s*K\./.test(ecran), 'C4 aucun champ de prix d’achat n’est touché par l’écran');
  const regle = sansCommentaires(lire('src/achats/coefficientAchats.js'));
  dit(!/\b(localStorage|fetch|save|dispatchEvent)\b/.test(regle), 'C4 la règle est pure (aucune écriture)');

  // ── C5 le parcours ──
  const { etapeParcours, repondre, comptesAchat, lireReponse, CLE_PARCOURS_COEF } = P;
  dit(etapeParcours({ pub: null, ventes, reponse: null }).etape === 'lecture', 'C5 achats pas tout captés ⇒ « lecture en cours »');
  const enCours = etapeParcours({ pub, ventes: undefined, reponse: null });
  dit(enCours.etape === 'lecture' && enCours.avancement.achats === true && enCours.avancement.ventesEnCours === true, 'C5 ventes en lecture ⇒ « lecture en cours » avec l’avancement', enCours);
  dit(etapeParcours({ pub, ventes: null, reponse: { relier: 'estimer', comptes: 'oui', confirmes: [] }, comptes: [] }).etape === 'lecture', 'C5 ventes pas publiées ⇒ jamais de calcul, même déjà confirmé');
  dit(etapeParcours({ pub, ventes, reponse: null, comptes: [] }).etape === 'relier', 'C5 tout capté ⇒ d’abord « relier toi-même ? »');
  let rep = repondre(null, { type: 'relier', valeur: 'moi' }, 1);
  dit(etapeParcours({ pub, ventes, reponse: rep, comptes: [] }).etape === 'moi', 'C5 « Oui, je relie » ⇒ le chemin précis (aucun calcul)');
  rep = repondre(rep, { type: 'relier', valeur: 'estimer' }, 2);
  const comptes = comptesAchat({ pub, vinted: [{ vinted_user_id: '9', login: 'achat_a' }, { vinted_user_id: '10', login: 'vendeur_sans_achat' }], tiers: [{ id: 'k1', pseudo: 'kops_c', via: 'kops' }, { id: 'k2', pseudo: 'kops_neuf', via: 'kops' }] });
  dit(Array.isArray(comptes) && comptes.length === 6, 'C5 comptes : 4 lus (3 Vinted, 1 Leboncoin) + 1 Vinted et 1 Kops sans achat lu', comptes && comptes.map((c) => c.cle + '=' + c.n));
  const kc = comptes && comptes.find((c) => c.nom === 'kops_c');
  dit(kc && kc.via === 'kops' && kc.etat === 'lu', 'C5 un compte lu par Kops est nommé « par Kops »', kc);
  dit(comptes && comptes.find((c) => c.nom === 'kops_neuf' && c.etat === 'aucun' && c.via === 'kops'), 'C5 un compte Kops sans achat lu est montré « aucun achat lu »');
  dit(P.gesteCompte(comptes.find((c) => c.nom === 'kops_neuf')) === 'kops' && P.gesteCompte(comptes.find((c) => c.nom === 'vendeur_sans_achat')) === 'vinted', 'C5 le geste de chaque compte (Kops : kops.gg ; Vinted : vinted.fr)');
  dit(etapeParcours({ pub, ventes, reponse: rep, comptes: undefined }).etape === 'comptes', 'C5 comptes en lecture ⇒ la question attend, pas de calcul');
  dit(etapeParcours({ pub, ventes, reponse: rep, comptes }).etape === 'comptes', 'C5 « estimer » ⇒ « tous tes comptes d’achat ? » AVANT le calcul');
  const manque = repondre(rep, { type: 'comptes', valeur: 'manque' }, 3);
  dit(etapeParcours({ pub, ventes, reponse: manque, comptes }).etape === 'attente', 'C5 « Il en manque » ⇒ on attend (aucun calcul)');
  const oui = repondre(rep, { type: 'comptes', valeur: 'oui', cles: comptes.map((c) => c.cle) }, 4);
  dit(etapeParcours({ pub, ventes, reponse: oui, comptes }).etape === 'calcul', 'C5 « Oui, tout est là » ⇒ le calcul');
  const plus = [...comptes, { cle: 'vinted:nouveau', site: 'vinted', nom: 'nouveau', via: '', n: 3, etat: 'lu' }];
  const e2 = etapeParcours({ pub, ventes, reponse: oui, comptes: plus });
  dit(e2.etape === 'comptes' && e2.nouveaux.length === 1 && e2.nouveaux[0] === 'vinted:nouveau', 'C5 un compte apparu depuis REPOSE la question (nommé « nouveau »)', e2);
  dit(etapeParcours({ pub, ventes, reponse: repondre(oui, { type: 'revoir' }, 5), comptes }).etape === 'relier', 'C5 « Revoir » ⇒ le parcours reprend');
  dit(JSON.stringify(lireReponse({ relier: 'n’importe', comptes: 1 })) === JSON.stringify({ relier: '', comptes: '', confirmes: [], at: 0 }), 'C5 une réponse illisible ne vaut aucune réponse');
  const app = lire('src/App.jsx');
  const sk = (/const SYNC_KEYS = \[[\s\S]*?\];/.exec(app) || [''])[0];
  dit(sk.includes("'" + CLE_PARCOURS_COEF + "'"), 'C5 la réponse est synchronisée (SYNC_KEYS)');
  const sa = sansCommentaires(lire('src/natif/ecrans/StatsAchats.jsx'));
  const iParcours = sa.indexOf("etat.etape !== 'calcul'"), iCalcul = sa.indexOf('data-sa-coef="lu"');
  dit(iParcours > 0 && iCalcul > iParcours && /etapeParcours\(/.test(sa), 'C5 l’écran ne rend le calcul qu’à l’étape « calcul »');
  const cp = sansCommentaires(lire('src/natif/ecrans/CoefParcours.jsx'));
  dit(/VRM-Kops\.zip/.test(cp) && /geste\.'\s*\+\s*gesteCompte/.test(cp), 'C5 l’attente guide chaque compte et Kops (VRM-Kops.zip)');
  dit(/data-sa-exemple/.test(cp) && /prefers-reduced-motion:\s*no-preference/.test(lire('src/natif/v4-argent.css')), 'C5 l’exemple animé, immobile en mouvement réduit');
  const outils = (/const OUTILS_STATS_ACHATS = \{[^}]*\}/.exec(app) || [''])[0];
  dit(['load', 'save', 'fetchVintedAccounts', 'lireComptesTiers', 'relier'].every((k) => new RegExp('\\b' + k + '\\b').test(outils)), 'C5 l’écran reçoit sa réponse, ses comptes (Vinted, Kops, V-Tools) et « relier »', outils);

  // ── C8 (15 déc. soir, décision de Julien) par marque PAR DÉFAUT, une estimation affichée : aucun lien, aucun prix posé ──
  {
    const ecranC = sansCommentaires(lire('src/natif/ecrans/StatsAchats.jsx'));
    const sec = sansCommentaires(lire('src/natif/ecrans/AchatsJournee.jsx'));
    dit(/NIVEAUX_COEF\.includes\(v\) \? v : 'marque'/.test(ecranC), 'C8 sans choix posé, le coefficient est calculé PAR MARQUE (« Tous mes achats » au choix)');
    // (16 déc., lot achats-journee) Ma journée n'affiche plus le coefficient : UNE ligne ouvre le détail, où vit son parcours.
    dit(!/useCoef|coefficientAchats/.test(sec) && /EVT_OUVRIR_STATS_ACHATS/.test(sec), 'C8 Ma journée n’estime rien : une ligne ouvre le détail (le coefficient et son parcours)');
    dit(/sa\.coef\.n\.marquesRepli', \{ n: K\.marquesRepli \}/.test(ecranC) && /sa\.coef\.n\.sansMarque', \{ n: K\.sansMarque \}/.test(ecranC), 'C8 « N marques au coût moyen global » dit en une ligne, les ventes sans marque lue à part');
    const fr = lire('src/i18n/langues/fr/statsAchats.js');
    dit(/sa\.coef\.pourquoiLien/.test(ecranC) && /aucun lien entre un achat et une vente, aucun prix d’achat écrit/.test(fr) && /jamais devinée d’après le titre/.test(fr), 'C8 « Pourquoi ? » : aucun lien, aucun prix posé, la marque LUE, jamais le titre');
    // Aucune écriture : le seul `save` des écrans est SA réponse au parcours ; le module du calcul n'écrit rien et ne touche pas ses entrées.
    const saves = [...(ecranC + sec).matchAll(/\.save\(\s*([A-Za-z_'"]+)/g)].map((m) => m[1]);
    dit(saves.length >= 1 && saves.every((k) => k === 'CLE_PARCOURS_COEF'), 'C8 les écrans n’écrivent que SA réponse au parcours (aucun prix, aucun lien)', saves);
    const setItems = [...(ecranC + sec + sansCommentaires(lire('src/natif/ecrans/AchatsJourneePlace.jsx'))).matchAll(/setItem\(\s*([A-Za-z_'"]+)/g)].map((m) => m[1]);
    dit(setItems.every((k) => ['k', 'CLE_FORME', 'CLE_MESURE_MARQUES', 'CLE_QUI_MARQUES'].includes(k)), 'C8 l’appareil ne garde que des commodités (niveau, forme de la section, Nombre · Montant, Achats · Ventes)', setItems);
    const coefSrc = sansCommentaires(lire('src/achats/coefficientAchats.js'));
    dit(!/\b(save|setItem|fetch|modifierDonnee|withOwner|dispatchEvent)\s*\(/.test(coefSrc), 'C8 le calcul n’écrit rien (ni base, ni appareil, ni signal)');
    const avantA = JSON.stringify(pubM), avantV = JSON.stringify(ventes);
    const Mx = coefficientAchats({ pub: pubM, ventes, de: DE, a: A + 1, niveau: 'marque' });
    dit(Mx && JSON.stringify(pubM) === avantA && JSON.stringify(ventes) === avantV, 'C8 exécuté : ni achat ni vente n’est modifié (aucun prix, aucun lien posé)');
  }

  // ── C6 rythme et « quand » ──
  const St = statsAchats(pub, { periode: 'j30', maintenant: MAINT });
  dit(St && St.rythme && St.rythme.semaine.n != null && St.rythme.mois.n != null, 'C6 rythme par jour, semaine, mois sur 30 jours', St && St.rythme);
  const R7 = rythmeAchats(14, 140, 7);
  dit(R7.jour.n === 2 && R7.semaine.n === 14 && R7.mois.n === null && R7.jour.eur === 20, 'C6 sur 7 jours : « par mois » ne se dit pas (« — »)', R7);
  dit(rythmeAchats(10, null, 30).jour.eur === null, 'C6 aucun prix lu ⇒ dépense moyenne « — »');
  const lundi10h = new Date(2026, 11, 14, 10, 0, 0).getTime(), mardiMinuit = new Date(2026, 11, 15, 0, 0, 0).getTime();
  const Q = quandIlAchete([...Array(5)].map(() => ({ t: lundi10h, site: 'vinted' })).concat([{ t: mardiMinuit, site: 'vinted' }, { t: lundi10h, site: 'vestiaire' }]));
  dit(Q.topJour === 0 && Q.topHeure === 10 && Q.sansHeure === 2 && Q.heures[0] === 0, 'C6 « quand » : lundi, 10 h ; minuit pile et Vestiaire sans heure', Q);
  dit(quandIlAchete([{ t: lundi10h, site: 'vinted' }]).topJour === null, 'C6 trop peu d’achats ⇒ aucun jour désigné');

  // ── C7 la dépense : une fois, dans le mois de SA date, depuis le « + » ──
  const corps = (/const comptaChargesMois = \(data, ym\) => \{[\s\S]*?\n\};/.exec(app) || [''])[0];
  let charges = null;
  try { charges = new Function('chargeAbonnement', corps + '\nreturn comptaChargesMois;')(() => 0); } catch (e) { dit(false, 'C7 la règle `comptaChargesMois` se lit', e.message); }
  const d1 = D.nouvelleDepense({ id: 'dep1', cat: (D.CATS[0] || {}).k, montant: '12,50', date: '2026-11-30', maintenant: MAINT });
  dit(d1.ok, 'C7 une dépense se note (montant, date, catégorie)', d1);
  let compta = D.appliquer({}, { type: 'ajouter', d: d1.d });
  compta = D.appliquer(compta, { type: 'ajouter', d: d1.d });           // le même geste rejoué (double toucher, synchro)
  dit(compta.depenses.length === 1, 'C7 rejouée, la dépense n’est comptée qu’une fois', compta.depenses.length);
  if (charges) {
    dit(charges(compta, '2026-11').total === 12.5 && charges(compta, '2026-12').total === 0, 'C7 comptée dans le mois de SA date (novembre), pas dans celui où elle est notée', [charges(compta, '2026-11'), charges(compta, '2026-12')]);
  }
  const plusNv = (/function actionsNouveau\(\) \{[\s\S]*?\n\}/.exec(app) || [''])[0];
  dit(/cle: 'depense'[\s\S]*onChoisir: ouvrirDepenseDepuisPlus/.test(plusNv), 'C7 « Dépense » est dans le « + »');
  dit(/__vrmDepenseDemandee/.test(lire('src/ecrans/Compta.jsx')) && /__vrmDepenseDemandee/.test(app), 'C7 Argent ouvre la feuille « + Dépense » demandée depuis le « + »');
}

function prouver() {
  const MUT = [
    ['src/achats/coefficientAchats.js', 'const assez = A.nPrix >= min && V.nPrix >= min && coutTout > 0;', 'const assez = coutTout > 0;'],
    ['src/achats/coefficientAchats.js', 'coutMoyen: A.nPrix ? Math.round(A.cent / A.nPrix) / 100 : null };', 'coutMoyen: A.n ? Math.round(A.cent / A.n) / 100 : null };'],
    ['src/achats/coefficientAchats.js', 'return g && g.nPrix >= min && g.cent > 0 ? g.cent / g.nPrix : null;', 'return g && g.cent > 0 ? g.cent / g.nPrix : null;'],
    ['src/achats/coefficientAchats.js', 'const f = cents(v.frais); if (f == null) fraisInconnus++; else frais += f;', 'const f = cents(v.frais); if (f != null) frais += f;'],
    ['src/achats/parcoursCoef.js', "  if (r.comptes !== 'oui' || nouveaux.length) return { etape: 'comptes', nouveaux };", "  if (r.comptes !== 'oui') return { etape: 'comptes', nouveaux };"],
    ['src/achats/parcoursCoef.js', "  if (r.comptes === 'manque') return { etape: 'attente' };\n", ''],
    ['src/achats/parcoursCoef.js', "  if (!achatsLus || !ventesLues) return", "  if (!achatsLus) return"],
    ['src/achats/parcoursCoef.js', "  if (!r.relier) return { etape: 'relier' };", "  if (!r.relier && false) return { etape: 'relier' };"],
    ['src/achats/statsAchats.js', 'const ok = jours > 0 && jours + 0.5 >= d;', 'const ok = jours > 0;'],
    ['src/achats/statsAchats.js', "if (!SITES_HEURE_LUE.includes(l.site) || minuit) sansHeure += 1;", 'if (false) sansHeure += 1;'],
    ['src/depensesRapides.js', 'if (L.some((x) => x && x.id === geste.d.id)) return c;', ''],
    ['src/App.jsx', "  'vrm_coef_parcours',\n", ''],
    ['src/natif/ecrans/StatsAchats.jsx', "  if (etat.etape !== 'calcul') {", "  if (false) {"],
    // (15 déc. soir) par marque LUE, par défaut, sans rien écrire
    ['src/achats/coefficientAchats.js', ".replace(/\\s+/g, '').toLocaleLowerCase('fr')", ".toLocaleLowerCase('fr')"],
    ['src/achats/coefficientAchats.js', "const k = l.marqueLue ? cleMarque(l.marque) : '';", "const k = cleMarque(l.marque);"],
    ['src/natif/ecrans/StatsAchats.jsx', "NIVEAUX_COEF.includes(v) ? v : 'marque'", "NIVEAUX_COEF.includes(v) ? v : 'tout'"],
    ['src/natif/ecrans/StatsAchats.jsx', "const choisirNiveau = (k) => { setNiveau(k);", "const choisirNiveau = (k) => { setNiveau(k); if (outils) outils.save('vinted_purchase_prices', {});"],
    ['src/achats/coefficientAchats.js', "coutEstime += cm == null ? coutTout : cm;", "coutEstime += cm == null ? coutTout : cm; v.achat = cm;"],
    ['src/natif/ecrans/StatsAchats.jsx', "tr('sa.coef.n.marquesRepli', { n: K.marquesRepli })", "tr('sa.coef.n.repli', { n: K.repli })"],
  ];
  const FICHIERS = ['src/achats/statsAchats.js', 'src/achats/coefficientAchats.js', 'src/achats/parcoursCoef.js', 'src/depensesRapides.js', 'src/App.jsx',
    'src/natif/ecrans/StatsAchats.jsx', 'src/natif/ecrans/CoefParcours.jsx', 'src/ecrans/Compta.jsx', 'src/natif/v4-argent.css'];
  let bon = 0;
  for (const [f, a, b] of MUT) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'coef-mut-'));
    // l'arbre entier de src (les modules importent leurs voisins), puis la mutation
    fs.cpSync(path.join(RACINE, 'src'), path.join(t, 'src'), { recursive: true });
    fs.mkdirSync(path.join(t, 'api'), { recursive: true });
    for (const g of FICHIERS) fs.copyFileSync(path.join(RACINE, g), path.join(t, g));
    fs.writeFileSync(path.join(t, 'package.json'), JSON.stringify({ type: 'module' }));
    const p = path.join(t, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + a.slice(0, 80)); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--racine', t], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log((rouge ? '✅ rougit : ' : '❌ reste vert : ') + f + ' · ' + a.slice(0, 70));
    if (rouge) bon++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(bon === MUT.length ? `\n✅ ${bon}/${MUT.length} mutations rougissent` : `\n❌ ${bon}/${MUT.length} mutations rougissent`);
  process.exit(bon === MUT.length ? 0 : 1);
}

if (process.argv.includes('--prouve')) prouver();
else main().then(() => { console.log(ko ? `\n❌ ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ${ok} vert(s)`); process.exit(ko ? 1 : 0); }).catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
