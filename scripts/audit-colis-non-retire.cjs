#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — UN COLIS PAS RETIRÉ N'EST PLUS « DISPONIBLE » (30 nov. 2026, lot colis-non-retire)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « quand on ne va pas chercher un colis, je veux que le statut soit mis à jour en temps réel… il faut bien que
// ça soit marqué retourné… en attente de remboursement » ; puis (Autry) « j'ai reçu le remboursement aujourd'hui… même
// si je n'ai pas réactualisé Vinted, ça doit être en automatique ».
//
//  R. LA règle (api/_lib/colis-non-retire.js), EXÉCUTÉE sur les formes MESURÉES (jamais inventées) :
//     Vinted « Commande non réclamée - Retournée à l'expéditeur.rice », la transaction `ss` « non réclamée » ;
//     le transporteur lu par le serveur (Chronopost / Vinted Go `retour_expediteur`, `rendu`) — Vinted Go passé par
//     le VRAI lecteur (`lireReponseVintedGo`) ; l'e-mail « retourné à l'expéditeur » par la vraie règle des e-mails ;
//     Mondial Relay : un retour jamais vu ⇒ `inconnu`, le libellé MONTRÉ, « à vérifier » ; incident ⇒ à vérifier ;
//     limite passée sans preuve ⇒ à vérifier ; un retiré gagne toujours ; « Retour initié » n'en est pas un.
//  S. Le serveur (widget, rappel du matin) : `finDeCommandeAchat` lit la même règle.
//  E. L'étiquette d'Achats (`etapeAchat`, App.jsx, exécutée) : plus « En route » ni « À retirer » ; « Remboursé » prouvé.
//  T. Le tableau d'Achats : une case « Retourné », montrée par défaut.
//  A. Autry : un retour remboursé quitte « À renvoyer » (`retoursAchat`) ; le litige d'un achat remboursé est clos
//     (`avecRemboursements` → `litigesEnCours`) ; l'écran lit les achats AVEC remboursements.
//  B. Le branchement (texte) : Achats passe la preuve des retraits ; le bloc des repartis dit « Remboursé ».
//  P. Le serveur relit seul : transp_ « disponible » toutes les 15 min, retour toutes les 2 h, passage GitHub 15 min.
//
//  `node scripts/audit-colis-non-retire.cjs [--racine <arbre>]` · `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const { sourceApp } = require('./_source-app.cjs');

let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = async (f) => { try { return await import(pathToFileURL(path.join(RACINE, f)).href); } catch (e) { return { _err: e.message }; } };

function fonction(app, nom) {
  const i = app.indexOf(`\nfunction ${nom}(`); if (i < 0) return null;
  const lignes = app.slice(i + 1).split('\n'); const out = [];
  for (const l of lignes) { out.push(l); if (l === '}') break; }
  return out.join('\n');
}

const STATUT_NR = "Commande non réclamée - Retournée à l'expéditeur.rice";   // mesuré (6 sept., 3 achats)
const STATUT_RELAIS = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";   // mesuré
const STATUT_RETOUR_INITIE = 'Retour initié';

async function main() {
  const M = await imp('api/_lib/colis-non-retire.js');
  const S = await imp('api/_lib/suivi-colis.js');
  const T = await imp('api/_lib/transporteurs.js');
  const E = await imp('api/_lib/etat-colis-email.js');
  const RA = await imp('src/retoursAchat.js');
  const CN = await imp('src/coutAchatNet.js');
  const LI = await imp('src/litiges.js');
  const FR = await imp('src/i18n/langues/fr/colisNonRetire.js');
  const f = M.etatColisNonRetire;

  console.log('— R. La règle, sur les formes mesurées');
  dit(typeof f === 'function', 'R0 la règle existe (api/_lib/colis-non-retire.js)', M._err || '');
  const g = (x) => { try { return typeof f === 'function' ? f(x) : null; } catch (e) { return { etat: 'ERREUR ' + e.message }; } };
  const e1 = g({ statut: STATUT_NR });
  dit(e1 && e1.etat === 'retourne' && e1.cle === 'colisnr.retourne', 'R1 Vinted « non réclamée - Retournée à l’expéditeur » ⇒ retourné, remboursement en attente', JSON.stringify(e1));
  const e2 = g({ statut: STATUT_RELAIS, etat: { s: 430, ss: 'Commande non réclamée' } });
  dit(e2 && e2.etat === 'retourne' && e2.raison === 'vinted', 'R2 la transaction (ss « non réclamée ») gagne sur une liste plus ancienne « au point relais »', JSON.stringify(e2));
  const e3 = g({ statut: STATUT_RELAIS, transporteur: { etat: 'retour_expediteur', detail: null } });
  dit(e3 && e3.etat === 'retourne' && e3.raison === 'transporteur', 'R3 Chronopost (code R ⇒ retour_expediteur) ⇒ retourné', JSON.stringify(e3));
  // Vinted Go, par le VRAI lecteur : les groupes relevés (`return_in_transit`, `returned`).
  let vg = null;
  try { vg = T.lireReponseVintedGo(200, 'application/json', JSON.stringify({ tracking_events: [
    { group: 'returned', state: 'return', timestamp: '2026-11-28T09:00:00Z', message: 'Colis rendu à l’expéditeur' },
    { group: 'return_in_transit', state: 'return', timestamp: '2026-11-26T09:00:00Z', message: 'Retour en cours' },
    { group: 'ready_for_pickup', state: 'delivery', timestamp: '2026-11-19T09:00:00Z', message: 'Prêt à être retiré (Consigne)', metadata: { address: '24 Rue Hoche, Vannes, FR', point_id: 1 } },
  ] }), { suivi: 'VGS1234567890123' }); } catch (e) { vg = { err: e.message }; }
  const e4 = g({ statut: STATUT_RELAIS, transporteur: vg });
  dit(vg && vg.etat === 'retour_expediteur' && e4 && e4.etat === 'retourne', 'R4 Vinted Go « returned » (vrai lecteur) ⇒ retourné', JSON.stringify({ vg: vg && vg.etat, e4 }));
  const e5 = g({ statut: STATUT_RELAIS, transporteur: vg, remboursement: 'rembourse' });
  dit(e5 && e5.etat === 'rembourse' && e5.cle === 'colisnr.rembourse', 'R5 reparti + remboursement prouvé ⇒ « Remboursé »', JSON.stringify(e5));
  const e6 = g({ statut: STATUT_RELAIS, limiteDepassee: true });
  dit(e6 && e6.etat === 'a_verifier' && e6.raison === 'limite', 'R6 limite passée, aucune preuve ⇒ « à vérifier » (jamais « disponible », jamais caché)', JSON.stringify(e6));
  const e7 = g({ statut: STATUT_NR, retire: true });
  const e7b = g({ statut: STATUT_RELAIS, transporteur: { etat: 'retire' } });
  dit(e7 && e7.etat === 'retire' && e7b && e7b.etat === 'retire', 'R7 un retiré reste retiré (il gagne sur un retour)', JSON.stringify({ e7, e7b }));
  const e8 = g({ statut: STATUT_RELAIS, transporteur: { etat: 'inconnu', libelle: 'Colis en attente de traitement' }, limiteDepassee: true });
  dit(e8 && e8.etat === 'a_verifier' && e8.texte === 'Colis en attente de traitement', 'R8 Mondial Relay, libellé inconnu (retour jamais vu) ⇒ « à vérifier », le texte montré tel quel', JSON.stringify(e8));
  const e9 = g({ statut: STATUT_RELAIS, transporteur: { etat: 'incident', detail: 'quitte_relais', libelle: 'Colis en route vers le point de livraison' } });
  dit(e9 && e9.etat === 'a_verifier' && e9.raison === 'incident', 'R9 « a quitté le point sans être retiré » (ambigu) ⇒ « à vérifier », jamais « retourné »', JSON.stringify(e9));
  const e10 = g({ statut: STATUT_RETOUR_INITIE });
  dit(e10 === null, 'R10 « Retour initié » (c’est LUI qui renvoie) n’est pas un colis non retiré', JSON.stringify(e10));
  const e11 = g({ statut: STATUT_RELAIS });
  dit(e11 === null, 'R11 au point, rien de prouvé, limite pas passée ⇒ rien (la règle des retraits d’avant)', JSON.stringify(e11));
  // L'e-mail : la vraie règle des e-mails, phrase par phrase.
  const em1 = E.etatColisDepuisTexte ? E.etatColisDepuisTexte('Votre colis a été retourné à l’expéditeur', '') : null;
  const em2 = E.etatColisDepuisTexte ? E.etatColisDepuisTexte('Rappel : récupère ton colis', 'Si votre colis n’a pas été retiré dans les délais, il sera retourné à l’expéditeur.') : null;
  const e12 = g({ statut: STATUT_RELAIS, emailRetour: em1 === 'retour' });
  const e12b = g({ statut: STATUT_RELAIS, emailRetour: em2 === 'retour' });
  dit(e12 && e12.etat === 'retourne' && e12.raison === 'email' && e12b === null, 'R12 e-mail « a été retourné » ⇒ retourné ; un RAPPEL conditionnel (« s’il n’est pas retiré… ») ⇒ rien', JSON.stringify({ em1, em2, e12, e12b }));
  const fr = (FR && FR.default) || {};
  dit(/Retourn.*exp.diteur.*remboursement en attente/.test(fr['colisnr.retourne'] || '') && fr['colisnr.rembourse'] === 'Remboursé', 'R13 les mots : « Retourné à l’expéditeur · remboursement en attente », « Remboursé » (5 langues : audit-traduction)', JSON.stringify([fr['colisnr.retourne'], fr['colisnr.rembourse']]));

  console.log('— S. Le serveur (widget, rappel du matin) lit la même règle');
  const fd = S.finDeCommandeAchat;
  dit(typeof fd === 'function' && fd({ statut: STATUT_NR }) === 'reparti', 'S1 « non réclamée » ⇒ reparti', S._err || '');
  dit(typeof fd === 'function' && fd({ statut: "Retournée à l'expéditeur" }) === 'reparti', 'S2 « Retournée à l’expéditeur » seul ⇒ reparti (même phrase, coupée)');
  dit(typeof fd === 'function' && fd({ statut: STATUT_RELAIS, etat: { s: 430, ss: 'Retournée à l’expéditeur' } }) === 'reparti', 'S3 la transaction (ss) « Retournée à l’expéditeur » ⇒ reparti');
  dit(/from '\.\/colis-non-retire\.js'/.test(lire('api/_lib/suivi-colis.js')), 'S4 api/_lib/suivi-colis.js importe LA règle (une règle, un propriétaire)');

  console.log('— E. L’étiquette d’Achats (etapeAchat, exécutée)');
  let app = ''; try { app = sourceApp(RACINE); } catch (_) { app = lire('src/App.jsx'); }
  const src = ['tusDe', 'phaseAchat', 'etapeAchat'].map((n) => fonction(app, n) || (new RegExp(`\\nconst ${n} = [^\\n]*`).exec(app) || [''])[0]).join('\n');
  const isAtRelayStatus = (s) => /d[ée]pos[ée]/i.test(s) && /point\s+relais/i.test(s) && !/retour|annul|rembours/i.test(s);
  const ctx = vm.createContext({ C: { warn: 'w', muted: 'm', danger: 'd', blue: 'b', accent: 'a' }, ACHAT_A_RENVOYER: /retour\s*initi|retour\s+en\s+cours|retour\s+demand/i,
    isAtRelayStatus, tusDe: (o) => String((o && o.transaction_user_status) || ''), etatColisNonRetire: f, tr: (k) => fr[k] || k });
  let ea = null; try { vm.runInContext(src + ';globalThis.__e = etapeAchat;', ctx); ea = ctx.__e; } catch (e) { dit(false, 'E0 etapeAchat se charge', e.message); }
  const lab = (o, opt) => { try { return ea ? ea(o, null, opt || {}) : null; } catch (e) { return { label: 'ERREUR ' + e.message }; } };
  const l1 = lab({ status: STATUT_NR, transaction_user_status: 'failed' });
  dit(l1 && l1.label === fr['colisnr.retourne'] && l1.nonRetire === 'retourne', 'E1 « non réclamée » ⇒ « Retourné à l’expéditeur · remboursement en attente » (avant : « En route », « expédi »)', JSON.stringify(l1));
  const l2 = lab({ status: STATUT_RELAIS, transaction_user_status: 'needs_action' }, { reparti: 'transporteur' });
  dit(l2 && l2.nonRetire === 'retourne' && l2.step === 0, 'E2 Vinted dit encore « au point relais », le transporteur dit reparti (par SON n°) ⇒ plus « À retirer »', JSON.stringify(l2));
  const l3 = lab({ status: 'Remboursement effectué', _statutLu: STATUT_NR, _rembourse: { montant: 32.28, raison: 'email' } });
  dit(l3 && l3.label === 'Remboursé' && l3.nonRetire === 'rembourse', 'E3 remboursé prouvé (e-mail, sans relire Vinted) ⇒ « Remboursé »', JSON.stringify(l3));
  const l4 = lab({ status: STATUT_RELAIS, transaction_user_status: 'needs_action' });
  dit(l4 && l4.label === 'À retirer', 'E4 au point sans preuve ⇒ « À retirer » (inchangé)', JSON.stringify(l4));
  const l5 = lab({ status: STATUT_RELAIS, transaction_user_status: 'needs_action' }, { fini: true });
  dit(l5 && l5.label === 'Arrivé', 'E5 retiré prouvé ⇒ « Arrivé » (inchangé)', JSON.stringify(l5));

  console.log('— T. Le tableau d’Achats');
  const TAB = lire('src/natif/ecrans/AchatsTableau.jsx') + lire('src/achatsColis.js');   // (1er déc.) les cases vivent dans src/achatsColis.js
  dit(/CATEGORIES_ACHAT = \[[^\]]*'retourne'/.test(TAB) && /nonRetire === 'retourne'\) return 'retourne'/.test(TAB) && (/statutsDefaut=\{\[[^\]]*'retourne'/.test(TAB) || (/statutsDefaut=\{\[\]\}/.test(TAB) && /case 'renvoyer': case 'retourne': return 'litige';/.test(lire('src/achatsKops.js')))), 'T1 une case « Retourné », montrée par défaut (jamais rangée dans « Annulé » cachée ; 2 déc. : l’onglet « Litige », rien de caché)');

  console.log('— A. Autry : remboursé ⇒ plus rien à faire, sans relire Vinted');
  const TXA = '23900000011';
  const bord = { tx: TXA, suivi: '1234567890', dateLimiteIso: '2026-11-20T09:00:00Z', article: 'Baskets en retour', at: '2026-11-15T09:00:00Z', pdf: true };
  const achat = { transaction_id: TXA, title: 'Baskets en retour', status: STATUT_RETOUR_INITIE, transaction_user_status: 'needs_action', date: '2026-11-03T10:00:00Z', conversation_id: 'c-' + TXA, price: { amount: '32.28' } };
  const remb = [{ tx: TXA, montant: 32.28, at: '2026-11-30T09:00:00Z' }];
  let r = null; try { r = RA.retoursAchat({ bords: [bord], achats: [achat], remb, transp: new Map(), track: [], departs: new Map(), maintenant: Date.parse('2026-11-30T12:00:00Z'), montantDe: () => 32.28 }); } catch (e) { r = { err: e.message }; }
  dit(r && r.etat === 'lu' && !r.cartes.some((c) => c.tx === TXA) && r.anciennes.some((c) => c.tx === TXA && c.etape === 'rembourse'), 'A1 retour remboursé (e-mail du jour) ⇒ hors « À renvoyer », rangé visible sous « remboursés ou plus anciens »', JSON.stringify(r && { c: (r.cartes || []).map((c) => c.etape), a: (r.anciennes || []).map((c) => c.etape), err: r.err }));
  let r2 = null; try { r2 = RA.retoursAchat({ bords: [bord], achats: [achat], remb: [], transp: new Map(), track: [], departs: new Map(), maintenant: Date.parse('2026-11-30T12:00:00Z') }); } catch (e) { r2 = { err: e.message }; }
  dit(r2 && r2.etat === 'lu' && r2.cartes.some((c) => c.tx === TXA), 'A2 pas remboursé ⇒ la carte reste (rien de caché)');
  let base = null; try { base = CN.avecRemboursements([achat], { remb: RA.remboursementsParTx(remb), txn: () => null, montantDe: () => 32.28 }); } catch (e) { base = null; }
  let li = null, liBrut = null;
  try { li = LI.litigesEnCours({ ventes: [], achats: base, emails: [], etats: () => null, maintenant: Date.parse('2026-11-30T12:00:00Z') }); liBrut = LI.litigesEnCours({ ventes: [], achats: [achat], emails: [], etats: () => null, maintenant: Date.parse('2026-11-30T12:00:00Z') }); } catch (e) { li = { err: e.message }; }
  dit(li && li.etat === 'lu' && !li.lignes.some((l) => l.tx === TXA) && liBrut && liBrut.lignes.some((l) => l.tx === TXA), 'A3 le litige/retour d’un achat remboursé (e-mail) est clos ; sans la preuve il resterait', JSON.stringify({ li: li && li.lignes && li.lignes.length, brut: liBrut && liBrut.lignes && liBrut.lignes.length }));
  const COMPTA = lire('src/ecrans/Comptabilite.jsx');
  dit(/achats: lu\(buys, buysBase\)/.test(COMPTA), 'A4 l’écran lit les litiges AVEC les remboursements prouvés (`buysBase`), pas la liste brute');
  dit(/txAvecRetourAchat\.has\(String\(l\.tx\)\)/.test(COMPTA) && /txAvecRetourAchat\.has\(String\(x\.tx\)\)/.test(COMPTA), 'A5 Ma journée : le litige d’un achat qui a sa carte de retour n’en refait pas une 2e ligne');

  console.log('— B. Le branchement');
  dit(/reparti: \(o && pickupUnion\.txRepartis && pickupUnion\.txRepartis\.get\(String\(o\.transaction_id\)\)\)/.test(COMPTA) && /txRepartis\.set\(tx,/.test(COMPTA), 'B1 Achats passe la preuve des retraits (`txRepartis`, par identité) à l’étiquette');
  dit(/tr\(cleReparti\(rembourseR\(r\)/.test(COMPTA) && /data-non-retire=/.test(COMPTA), 'B2 le bloc des colis repartis dit « remboursement en attente » ou « Remboursé »');
  dit(/avecMontant = rendus\.filter\(r => r\.o && !rembourseR\(r\)/.test(COMPTA), 'B3 un remboursé ne compte plus dans l’argent à vérifier');
  dit(/const mort = x\.st\.step === 0 && x\.st\.nonRetire !== 'retourne'/.test(COMPTA), 'B4 la liste d’Achats (téléphone) garde « Retourné » hors des annulés cachés');

  console.log('— P. Le serveur relit seul (sans l’extension, app fermée)');
  const CF = await imp('api/_lib/colis-frequent.js');
  let reqs = []; try { reqs = CF.requetesColisDus(Date.parse('2026-11-30T12:00:00Z')); } catch (_) { reqs = []; }
  dit(T.RYTHME_MS && T.RYTHME_MS.disponible <= 15 * 60000 && reqs.some((q) => /transp_\*&meta->>etat=eq\.disponible/.test(q)), 'P1 un colis au point est relu chez le transporteur toutes les 15 min (après sa date limite aussi : seul `fini` l’arrête)');
  dit(reqs.some((q) => /retour_expediteur/.test(q)), 'P2 un retour en cours est relu (2 h) jusqu’à « rendu »');
  // (12 déc., crons-supabase) La cadence vit dans la base (pg_cron `vrm-colis`, migration 061) ; GitHub en garde.
  dit(/cron\.schedule\('vrm-colis', '[^']*\b5-21\b[^']*', \$\$select vrm_cron\.appeler\('\/api\/ship-reminders\?moment=colis'/.test(lire('supabase/migrations/061-crons-supabase.sql') || '') && /moment=colis/.test(lire('.github/workflows/colis-frais.yml')), 'P3 le passage « colis » tourne seul toutes les 15 min (pg_cron, aucun service payant ; GitHub en garde)');

  console.log(`\n${ko ? '❌' : '✅'} audit-colis-non-retire : ${ok} verts, ${ko} rouges`);
  return ko;
}

// ── --prouve : chaque mutation doit rougir ─────────────────────────────────────
const MUTATIONS = [
  ['règle : « non réclamée » ignoré', 'api/_lib/colis-non-retire.js', /non\\s\+r\[ée\]clam\|/, ''],
  ['règle : remboursement ignoré', 'api/_lib/colis-non-retire.js', "if (remboursement === 'rembourse') return", "if (false) return"],
  ['règle : un retour gagne sur un retiré', 'api/_lib/colis-non-retire.js', "if (retire === true) return", "if (false) return"],
  ['règle : limite passée ⇒ rien', 'api/_lib/colis-non-retire.js', "if (limiteDepassee === true) return", "if (false) return"],
  ['règle : incident ⇒ retourné', 'api/_lib/colis-non-retire.js', "const parTransp = !!(t && t.etat === 'retour_expediteur');", "const parTransp = !!(t && (t.etat === 'retour_expediteur' || t.etat === 'incident'));"],
  ['serveur : ancienne forme', 'api/_lib/suivi-colis.js', 'if (statutRetourneExpediteur(st) || /rembours|annul/i.test(st))', "if (/non\\s+r[ée]clam|rembours|annul/i.test(st))"],
  ['étiquette sans la règle', 'src/App.jsx', "if (nr && (nr.etat === 'retourne' || nr.etat === 'rembourse')) return", 'if (false) return'],
  ['tableau : retourné caché', 'src/natif/ecrans/AchatsTableau.jsx', "statutsDefaut={['retirer', 'renvoyer', 'retourne',", "statutsDefaut={['retirer', 'renvoyer',"],
  ['retours : remboursé reste à faire', 'src/retoursAchat.js', "(c.rembourse.etat === 'oui' ? anciennes : cartes)", "(c.rembourse.etat === 'oui' && age > RETOUR_ANCIEN_J ? anciennes : cartes)"],
  ['liste : retourné caché avec les annulés', 'src/ecrans/Comptabilite.jsx', "const mort = x.st.step === 0 && x.st.nonRetire !== 'retourne';", 'const mort = x.st.step === 0;'],
  ['litiges : liste brute', 'src/ecrans/Comptabilite.jsx', 'achats: lu(buys, buysBase),', 'achats: lu(buys, (buys.items || []).filter(o => !acctOffOf(o))),'],
];
function prouve() {
  let attrapees = 0;
  for (const [nom, fichier, de, vers] of MUTATIONS) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'nr-'));
    for (const d of ['src', 'api', 'scripts', '.github']) fs.cpSync(path.join(RACINE, d), path.join(t, d), { recursive: true, filter: (x) => !/node_modules|\.zip$|\.png$|\.woff2?$|\.jpg$|bancs\/fx/.test(x) });
    try { fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(t, 'package.json')); } catch (_) {}
    const p = path.join(t, fichier); const s = fs.readFileSync(p, 'utf8');
    const m = typeof de === 'string' ? s.replace(de, vers) : s.replace(de, vers);
    if (m === s) { console.log(`⚠️ mutation « ${nom} » : motif absent`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, m);
    const r = spawnSync(process.execPath, [__filename, '--racine', t], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'attrapée' : 'PAS attrapée'}`);
    if (rouge) attrapees++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`\n${attrapees === MUTATIONS.length ? '✅' : '❌'} --prouve : ${attrapees}/${MUTATIONS.length} mutations attrapées`);
  process.exit(attrapees === MUTATIONS.length ? 0 : 1);
}

if (process.argv.includes('--prouve')) prouve();
else main().then((n) => process.exit(n ? 1 : 0), (e) => { console.error(e); process.exit(1); });
