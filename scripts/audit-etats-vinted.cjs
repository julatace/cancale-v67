#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  LA MATRICE DES ÉTATS VINTED — UNE VENTE, UN ÉTAT, SUR TOUTES LES SURFACES (28 déc. 2026)
//  Julien, après une vente en litige dite « Bordereau prêt » : « Il faut que ce soit beaucoup plus précis. Ce genre d'erreur
//  gâche l'expérience. On ne peut pas se tromper comme ça. »
//
//  On croise, pour une VENTE, chaque forme MESURÉE en base (lecture seule, comptes groupés, aucune valeur copiée) :
//    · la ligne de la liste des ventes (`transaction_user_status`, `status`) ;
//    · la transaction relue (`status` 220/230/430/440/450/500/510/520, son intitulé, l'expédition, relue AVANT ou APRÈS la liste) ;
//    · le litige lu dans la conversation (aucun, signalé avant la lecture de la liste, signalé après) ;
//  et on EXÉCUTE les vraies règles de chaque surface :
//    app    — la liste lue (src/litigeFil.js `ventesEtatRelu`, comme `fetchVintedOrders`), « à expédier » (`aExpedier`, App.jsx,
//             table des transactions posée comme `lireTxnMeta`), l'étiquette (`etapeVente`) et son filtre (`categorieVente`),
//             la case de l'écran Ventes (`caseDeVente` + `ventesAnnulees`), le Vendu (`ventesFaites`, api/_lib/ventes-regle.js =
//             App.jsx, audit-bilan-semaine) ;
//    serveur — la même liste par la COPIE api/_lib/litige-fil.js ; « à expédier » du widget et des rappels (api/_lib/statuts-regle.js
//             `reglesColis`) ;
//    extension — « à expédier » posé pour le widget (`A_EXPEDIER` + `TXN_NE_S_EXPEDIE_PLUS` + litige, le VRAI background.js) ; le
//             panneau « Commandes » (`cmdFusion`/`cmdFiltre`/`cmdActions`, <commande-etat-regle>) avec un bordereau rangé (le pire cas :
//             le manteau) — « imprimable » seulement pour une vente à expédier.
//  Contre UN oracle écrit ici, à partir des codes de Vinted (jamais d'un libellé de VRM) : chaque cellule a UN état
//  (a_expedier · en_route · terminee · litige · retour · annulee) ; une surface qui en dit un autre est rouge, nommée.
//  Achats : la même chose côté acheteur (« à retirer » = au point relais et rien qui le finit ; un litige ou un retour n'est jamais
//  « à retirer » ; un achat « Retour initié » est À RENVOYER — le bordereau du retour est le sien).
//  `--mutation=nom`, `--prouve` (chaque mutation doit rendre l'audit rouge). Données inventées.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');

const MUTATIONS = {
  // la règle relue ignorée : la liste figée fait foi (le code d'avant)
  'relu-ignore': ['src/litigeFil.js', "  if (!o || !etat || o._litige || listeGardeSonEtat(o, etat, listeMs)) return o;", '  return o;'],
  // un retour relu ne passe plus devant une vente en cours
  'retour-pas-devant': ['src/litigeFil.js', "  return false;                                                // à envoyer, en route, livrée : l'état relu l'emporte", '  return s !== 220 && s < 500;'],
  // une annulation relue ne passe plus devant une finalisée
  'finalisee-intouchable': ['src/litigeFil.js', '  if (s === 220 || s >= 500) return false;                     // l\'annulation relue passe devant tout', '  if ((s === 220 || s >= 500) && !listeFinalisee(o)) return false;'],
  // une liste remboursée ne clôt plus le litige
  'litige-sur-remboursee': ['src/litigeFil.js', '    const l = listeAnnulee(o) || ((listeRevenue(o) || listeFinalisee(o)) && !apres) ? o : venteAvecLitige(o, lit, () => e);', '    const l = (listeFinalisee(o) && !apres) ? o : venteAvecLitige(o, lit, () => e);'],
  // l'étiquette lit la transaction sans la décision partagée
  'etiquette-sans-garde': ['src/App.jsx', "  const etTxnVente = et00 && !listeGardeSonEtat(o, et00, uidListe ? _harvestSeen[`${uidListe}_orders_sold`] : NaN) ? et00 : null;", '  const etTxnVente = et00;'],
  // la vente partie d'après l'expédition relue redevient « En cours »
  'etiquette-parti-encours': ['src/App.jsx', "  if (txnPartiEtiquette(o)) return { label: 'En transit', color: C.blue || C.accent, step: 2 };", ''],
  // le panneau imprime de nouveau sous une liste `waiting` figée « Bordereau envoyé au vendeur »
  'panneau-waiting': ['src/commandeEtat.js', "  if (tus === 'waiting') return 'en_route';", ''],
  // l'app : une expédition relue AVANT la liste ne sort plus la vente d'« À expédier » (le code d'avant)
  'parti-recule': ['src/App.jsx', "  // liste — la même réponse dans l'app, le widget, les rappels et le panneau. `o` reste lu par les appelants (inchangés).\n  return true;", "  return !!(o && Number.isFinite(_harvestSeen[`${o._acc && o._acc.vinted_user_id}_orders_sold`]) && lu > _harvestSeen[`${o._acc && o._acc.vinted_user_id}_orders_sold`]);"],
  // l'étiquette d'une vente suspendue redevient « Annulée »
  'suspendue-annulee': ['src/App.jsx', "  if (/suspend/i.test(s) && !/annul|rembours|cancel|refund/i.test(s)) return { label: 'Suspendue',", "  if (false) return { label: 'Suspendue',"],
  // le litige de la conversation pris pour une lecture de Vinted (son heure n'est plus celle du signalement)
  // (réunion) un achat garde la liste figée face à SA transaction relue (440 ⇒ « À renvoyer » jamais dit)
  'achat-relu-ignore': ['src/litigeFil.js', '    ? venteEtatRelu(o, etats(String(o.transaction_id)), listeMs) : o));', '    ? o : o));'],
  // (réunion) un paiement échoué relu sur un achat n'est plus « Annulé »
  'achat-paiement-echoue': ['src/App.jsx', '|paiement\\s+a\\s+[ée]chou|[ée]chec\\s+du\\s+paiement|payment\\s+failed/i.test(s) || tusDe(o)', '/i.test(s) || tusDe(o)'],
  // (réunion) une date de versement « finalise » une vente dont le litige de la conversation est encore OUVERT (le Reçu la compte)
  'recu-versement-litige': ['api/_lib/ventes-regle.js', "  if (o._litige && !(Number.isFinite(o._litigeAt) && Date.parse(versement) > o._litigeAt)) return false;", ''],
  // (29 déc., revue) un versement daté AVANT le signalement clôt le litige (seul un versement APRÈS lui le dit réglé)
  'recu-versement-avant': ['api/_lib/ventes-regle.js', "  if (o._litige && !(Number.isFinite(o._litigeAt) && Date.parse(versement) > o._litigeAt)) return false;", "  if (o._litige && !Number.isFinite(o._litigeAt)) return false;"],
  // (29 déc., revue) un versement daté APRÈS le signalement ne clôt plus le litige (le manteau payé jamais reçu)
  'recu-versement-apres-ignore': ['api/_lib/ventes-regle.js', "  if (o._litige && !(Number.isFinite(o._litigeAt) && Date.parse(versement) > o._litigeAt)) return false;", "  if (o._litige) return false;"],
  // (11 déc., Julien : litige clos sans retour) la liste « retour initié » / « suspendue » l'emporte sur l'argent VERSÉ (le Reçu l'oublie)
  'recu-versement-ignore': ['api/_lib/ventes-regle.js', "  if (o._litige && !(Number.isFinite(o._litigeAt) && Date.parse(versement) > o._litigeAt)) return false;", "  if (o._litige || /suspend|retour\\s+initi|return\\s+initi/i.test(String(o.status || ''))) return false;"],
  // (réunion) le serveur pose le litige sans l'état relu (l'ancienne pose à part)
  'serveur-pose-a-part': ['src/litigeFil.js', '  if (typeof listeMs !== \'function\') return ventesEtatRelu(orders, lit, etats, listeMs);', '  if (typeof listeMs !== \'function\') return orders.map((o) => venteAvecLitige(o, lit, etats));'],
  'litige-heure-lecture': ['src/litigeFil.js', "  const lu = etat.litige === 'conversation' ? Number(etat.litigeAt) : litigeFilMs(etat.cap), liste = Number(listeMs);", "  const lu = litigeFilMs(etat.cap), liste = Number(listeMs);"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', maxBuffer: 64 << 20 });
    const rouge = r.status === 1 && /❌ M\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${rouge ? '' : '  ' + String(r.stdout || r.stderr).slice(-300)}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-etats-'));
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
// Les fichiers lus (relatifs à R) ; une mutation les remplace par une copie mutée.
const FICHIER = {};
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(path.join(R, M[0]), 'utf8');
  if (!s.includes(M[1])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const d = path.join(tmp, path.basename(M[0]).replace(/\.js$/, '.mjs'));
  // les imports relatifs du fichier muté pointent sur les vrais fichiers (la copie vit dans un dossier temporaire)
  const absolu = (x) => x.replace(/from '(\.\.?\/[^']+)'/g, (m0, p) => `from '${pathToFileURL(path.resolve(path.dirname(path.join(R, M[0])), p)).href}'`);
  fs.writeFileSync(d, absolu(s.split(M[1]).join(M[2])));
  FICHIER[M[0]] = d;
  if (M[0] === 'src/litigeFil.js') {   // la règle est recopiée : la mutation vaut pour ses copies (serveur, extension)
    const api = path.join(tmp, 'litige-fil.mjs'); fs.writeFileSync(api, fs.readFileSync(d, 'utf8')); FICHIER['api/_lib/litige-fil.js'] = api;
    const DEB = '// <litige-fil-regle>', FIN = '// </litige-fil-regle>';
    const bloc = (x) => x.slice(x.indexOf(DEB), x.indexOf(FIN) + FIN.length);
    const bg = fs.readFileSync(path.join(R, 'vinted-sync-extension/background.js'), 'utf8');
    const bgm = path.join(tmp, 'background.js'); fs.writeFileSync(bgm, bg.replace(bloc(bg), () => bloc(fs.readFileSync(d, 'utf8'))));
    FICHIER['vinted-sync-extension/background.js'] = bgm;
  }
}
const chemin = (f) => FICHIER[f] || path.join(R, f);

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '\n       → ' + String(d).slice(0, 2400).split('\n').join('\n       → ') : '')); } };

let parser;
try { parser = require(path.join(R, 'node_modules', '@babel', 'parser')); } catch (e) { console.log('❌ M0 analyseur Babel introuvable — ' + e.message); process.exit(1); }
function sources(fichier, noms, opts) {
  const src = fs.readFileSync(chemin(fichier), 'utf8');
  const ast = parser.parse(src, Object.assign({ sourceType: 'module', plugins: ['jsx'], errorRecovery: true }, opts || {}));
  const trouve = {};
  for (const n of ast.program.body) {
    const d0 = n.type === 'ExportNamedDeclaration' && n.declaration ? n.declaration : n;
    if (d0.type === 'VariableDeclaration') for (const d of d0.declarations) { const nom = d.id && d.id.name; if (nom && noms.includes(nom) && !trouve[nom]) trouve[nom] = (d0.kind === 'let' ? 'let ' : 'const ') + src.slice(d.start, d.end) + ';'; }
    if (d0.type === 'FunctionDeclaration' && d0.id && noms.includes(d0.id.name) && !trouve[d0.id.name]) trouve[d0.id.name] = src.slice(d0.start, d0.end);
  }
  return trouve;
}
function charge(fichier, noms, base, opts) {
  const t = sources(fichier, noms, opts);
  const ctx = Object.assign({}, base || {});
  vm.createContext(ctx);
  for (const nom of noms) {
    if (!t[nom]) continue;
    try { vm.runInContext(t[nom] + `\nthis.${nom} = ${nom};`, ctx); } catch (e) { ctx['_erreur_' + nom] = e.message; }
  }
  return ctx;
}
const imp = (f) => import(pathToFileURL(chemin(f)).href);
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');


// ── LE CORPUS MESURÉ (28 déc., formes seulement) ──
// Ventes : (transaction_user_status, status) vus dans `harvest_*_orders_sold`.
const LISTES = [
  ['completed', "Commande finalisée - l'acheteur a validé la commande"],
  ['completed', 'Order completed successfully. The buyer accepted the item.'],
  ['failed', 'Remboursement effectué'],
  ['failed', 'Canceled. Refund processed.'],
  ['needs_action', 'Bordereau envoyé au vendeur'],
  ['needs_action', 'Le paiement a été validé'],
  ['waiting', 'Commande livrée ! '],
  ['waiting', "Commande expédiée et en cours d'acheminement ! "],
  ['waiting', "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais"],
  ['waiting', 'Bordereau envoyé au vendeur'],
  ['waiting', "Commande non réclamée - Retournée à l'expéditeur.rice"],
  ['waiting', 'Le colis est prêt à être retiré au point relais'],
  ['waiting', 'Retour initié'],
  ['waiting', 'Order shipped and on its way!'],
  ['waiting', 'Order suspended.'],
];
// Transactions relues (`harvest_*_txn_*`, méta) : code, intitulé, expédition.
const TXNS = [
  null,
  { s: 230, ti: 'Le paiement a été validé', ss: '' },
  { s: 230, ti: 'Le paiement a été validé', ss: "Commande expédiée et en cours d'acheminement " },
  { s: 230, ti: 'Le paiement a été validé', ss: 'Commande livrée ! ' },
  { s: 220, ti: 'Le paiement a échoué', ss: '' },
  { s: 430, ti: 'Transaction suspendue - en attente de vérification.', ss: 'Commande livrée ! ' },
  { s: 440, ti: 'Retour initié', ss: 'Bordereau envoyé au vendeur' },
  { s: 440, ti: 'Retour initié', ss: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais" },
  { s: 450, ti: "Commande finalisée - l'acheteur a validé la commande", ss: 'Commande livrée ! ' },
  { s: 500, ti: 'Commande annulée - article indisponible ', ss: '' },
  { s: 510, ti: "Commande annulée - L'article n'a pas été envoyé à temps", ss: 'Bordereau envoyé au vendeur' },
  { s: 520, ti: 'Annulée', ss: 'Commande livrée ! ' },
];
const T0 = Date.parse('2026-12-20T10:00:00Z'), H = 3600e3;
const LISTE_MS = T0 + 48 * H;                       // la liste lue
const AVANT = T0 + 24 * H, APRES = T0 + 72 * H;      // la transaction relue avant / après elle
const LITIGES = [null, { at: T0 + 30 * H, nom: 'avant la liste' }, { at: T0 + 60 * H, nom: 'après la liste' }];

// ── L'ORACLE : UN état par cellule, depuis les codes de Vinted ──
const RE_ANNUL = /annul|cancel|refus|rembours|[ée]chou|[ée]chec\s+du\s+paiement/i;
const RE_RETOUR = /retour|non\s+r[ée]clam/i, RE_SUSP = /suspend/i, RE_BOUGE = /d[ée]pos|exp[ée]di[ée]|achemin|transit|livr|shipped|retir/i;
// Les cellules IMPOSSIBLES chez Vinted (aucune règle ne peut s'y juger) : un litige signalé après une liste finie (finalisée,
// annulée), ou après une transaction relue finie ; un paiement échoué sur une vente finalisée.
function impossible(L, T, Lit) {
  const fin = L[0] === 'completed' || L[0] === 'failed' || RE_ANNUL.test(L[1]) || /finalis/i.test(L[1]);
  if (Lit && fin && Lit.at > LISTE_MS) return true;
  if (Lit && T && (T.s === 220 || T.s >= 450) && T.cap < Lit.at) return true;
  if (T && T.s === 220 && (L[0] === 'completed' || /finalis/i.test(L[1]))) return true;
  return false;
}
function oracle(L, T, Lit) {
  const [tus, st] = L;
  const annL = tus === 'failed' || RE_ANNUL.test(st), finL = tus === 'completed' || /finalis/i.test(st);
  let e = annL ? 'annulee' : RE_RETOUR.test(st) ? 'retour' : RE_SUSP.test(st) ? 'litige' : finL ? 'terminee'
    : (tus === 'needs_action' && !RE_BOUGE.test(st)) ? 'a_expedier' : 'en_route';
  const enCours = e === 'a_expedier' || e === 'en_route';
  // le litige de la conversation (ouvert tant que la transaction n'est pas finalisée ou annulée APRÈS lui ; 440 ⇒ retour)
  if (Lit && e !== 'annulee' && (enCours || Lit.at > LISTE_MS)) {
    const clos = T && (T.s === 450 || T.s === 220 || T.s >= 500) && T.cap > Lit.at;
    if (!clos) return T && T.s === 440 ? 'retour' : 'litige';
  }
  if (!T) return e;
  const frais = T.cap > LISTE_MS;
  if ((T.s === 220 || T.s >= 500) && e !== 'annulee') return 'annulee';
  if ((T.s === 430 || T.s === 440) && (enCours || (e === 'terminee' && frais))) return T.s === 440 ? 'retour' : 'litige';
  if ((T.s === 430 || T.s === 440 || T.s === 450) && (e === 'retour' || e === 'litige') && frais) return T.s === 450 ? 'terminee' : T.s === 440 ? 'retour' : 'litige';
  if (T.s === 450 && enCours) return 'terminee';
  // l'expédition relue (datée) dit le colis parti : il ne revient jamais « à envoyer », même sous une liste figée plus fraîche
  if (e === 'a_expedier' && /d[ée]pos[ée]|exp[ée]di[ée]|achemin|livr[ée]/i.test(T.ss || '')) return 'en_route';
  return e;
}
const CAT = { a_expedier: ['envoyer'], en_route: ['route'], terminee: ['terminee'], litige: ['litige'], retour: ['litige'], annulee: ['annulee'] };
const CASE = { a_expedier: 'cours', en_route: 'cours', terminee: 'terminees', litige: 'litiges', retour: 'retours', annulee: 'annulees' };
const PANNEAU = { a_expedier: ['bord_pret'], en_route: ['en_route', 'terminees'], terminee: ['terminees'], litige: ['litiges'], retour: ['retours'], annulee: ['annulees'] };
const VENDU = (e) => e === 'a_expedier' || e === 'en_route' || e === 'terminee';

(async () => {
  console.log('Matrice des états Vinted — une vente, un état, sur toutes les surfaces');
  // ── Les règles, chargées de LEURS fichiers ──
  const LIT = await imp('src/litigeFil.js'), LITAPI = await imp('api/_lib/litige-fil.js');
  const VR = await imp('api/_lib/ventes-regle.js');
  const CE = await imp('src/commandeEtat.js');
  const QC = await import(pathToFileURL(path.join(R, 'src/ventes/quatreCases.js')).href);
  const VE = await import(pathToFileURL(path.join(R, 'src/ventesEcran.js')).href);
  const VA = await import(pathToFileURL(path.join(R, 'src/ventesAnnulees.js')).href);
  const SR = await import(pathToFileURL(path.join(R, 'api/_lib/statuts-regle.js')).href);
  const { statutFr } = await import(pathToFileURL(path.join(R, 'src/statutVinted.js')).href);
  const LITIGES_ACHAT = await import(pathToFileURL(path.join(R, 'src/litiges.js')).href).catch(() => ({}));
  // L'app : la liste des ventes passe par `ventesEtatRelu` (28 déc.) — sur le code d'avant, par `venteAvecLitige` seul.
  const listeApp = (lit, etats) => (o) => (typeof LIT.ventesEtatRelu === 'function'
    ? LIT.ventesEtatRelu([o], lit, etats, LISTE_MS)[0]
    : (lit.size ? LIT.venteAvecLitige(o, lit, etats) : o));
  const listeServeur = (lit, etats) => (o) => (typeof LITAPI.ventesEtatRelu === 'function' ? LITAPI.ventesEtatRelu([o], lit, etats, LISTE_MS)[0] : o);
  const lim = charge('api/_lib/limite-envoi.js', ['DELAI_EXPEDITION_J', 'FUSEAU', 'J', '_fmt', 'partsParis', 'partsParisCalc', 'jourParis', 'jourDecale', 'ecartJours', 'instantParis', 'finDuJour', 'lireDateLimite', 'limiteExpedition', 'echeanceLimite'], {}, { sourceType: 'module', plugins: [] });
  const ret = charge('src/retoursAchat.js', ['ACHAT_A_RENVOYER'], {}, { sourceType: 'module', plugins: [] });
  const APP_NOMS = ['classifyOrderStatus', 'isAtRelayStatus', 'isAwaitingShipStatus', 'needsBordereau', 'PAS_UN_ENVOI', 'tusDe', 'TXN_ETATS', '_harvestSeen', 'noterEtatsTxn', 'etatTxn', 'txnBloqueEnvoi', 'SS_PARTI', 'txnAnnuleeAvantEnvoi', 'SS_EXPEDIE', 'txnPartiPlusFrais', 'txnPartiEtiquette', 'COLIS_DEJA_BOUGE', 'aExpedier'];
  const app = charge('src/App.jsx', APP_NOMS, Object.assign({}, lim, ret, { toucherMemoire: () => {}, statutFr, listeGardeSonEtat: LIT.listeGardeSonEtat }));
  const nrc = charge('api/_lib/colis-non-retire.js', ['str', 'RE_RETOURNE_EXPEDITEUR', 'statutRetourneExpediteur', 'etatColisNonRetire'], {}, { sourceType: 'module', plugins: [] });
  const C = { warn: '#a', danger: '#b', muted: '#c', blue: '#d', accent: '#e' };
  const appComp = charge('src/App.jsx', ['etapeVente', 'phaseAchat', 'etapeAchat'], Object.assign({}, app, nrc, {
    C, INV_STATUS: { online: { color: '#f' } }, ACHAT_A_RENVOYER: ret.ACHAT_A_RENVOYER,
    raisonDepartPubliee: () => null, douteEnvoiPublie: () => null, texteDouteEnvoi: () => '', tr: (k) => k,
    STATUT_VENTE_EMAIL: '', listeGardeSonEtat: LIT.listeGardeSonEtat,
    LITIGE_ACHAT: LITIGES_ACHAT,
  }));
  const ext = charge('vinted-sync-extension/background.js', ['AWAITING_SHIP', 'AT_RELAY', 'PAS_UN_ENVOI', 'COLIS_DEJA_BOUGE', 'besoinBordereauTexte', 'A_EXPEDIER', 'TXN_NE_S_EXPEDIE_PLUS', 'SS_EXPEDIE_EXT', 'TXN_COLIS_PARTI',
    'LITIGE_FIL_LIEN', 'LITIGE_FIL_STATUT', 'LITIGE_FIL_CODE', 'litigeFilMs', 'litigesParTransaction', 'litigeFilEtat'], {}, { sourceType: 'script', plugins: [] });
  dit(typeof app.aExpedier === 'function' && typeof appComp.etapeVente === 'function' && typeof ext.A_EXPEDIER === 'function' && typeof ext.litigeFilEtat === 'function'
    && typeof VR.ventesFaites === 'function' && typeof CE.cmdFusion === 'function', 'M0 les règles se chargent de leurs fichiers (app, serveur, extension)',
    Object.keys(app).filter((k) => k.startsWith('_erreur_')).concat(Object.keys(appComp).filter((k) => k.startsWith('_erreur_'))).map((k) => k + ' ' + (app[k] || appComp[k])).join(' · '));

  // ── Une vente, toutes les surfaces ──
  const UID = '900001', TX = '24000000777';
  const surfaces = (L, T, Lit) => {
    const oRaw = { transaction_id: TX, transaction_user_status: L[0], status: L[1], date: new Date(T0).toISOString(), price: { amount: '20.0', currency_code: 'EUR' }, title: 'Article', _acc: { vinted_user_id: UID } };
    const row = T ? { tx: TX, s: String(T.s), ti: T.ti, ss: T.ss, su: new Date(T.cap).toISOString(), cap: new Date(T.cap).toISOString() } : null;
    const litRows = Lit ? [{ id: `harvest_${UID}_litige_${TX}`, tx: TX, at: new Date(Lit.at).toISOString(), cid: '1', cote: 'seller' }] : [];
    const lit = LIT.litigesParTransaction(litRows);
    // les lignes de transactions comme `lireTxnMeta` (le litige posé sur elles) ; transaction jamais relue + litige : aucune ligne
    const rows = row ? [LIT.txnAvecLitige(row, lit)] : [];
    const etats = (tx) => (row && tx === TX ? rows[0] : null);
    const o = listeApp(lit, etats)(Object.assign({}, oRaw));
    // le serveur : SA pose (bilan, contrôle de nuit, widget) — `ventesAvecLitigesLues` sur les lignes lues telles quelles
    const oS = typeof LITAPI.ventesAvecLitigesLues === 'function' && LITAPI.ventesAvecLitigesLues.length >= 4
      ? (LITAPI.ventesAvecLitigesLues([Object.assign({}, oRaw)], litRows, row ? [row] : [], LISTE_MS) || [oRaw])[0]
      : listeServeur(lit, etats)(Object.assign({}, oRaw));
    // app : la table des transactions et l'heure de la liste
    app.TXN_ETATS.clear(); for (const k of Object.keys(app._harvestSeen)) delete app._harvestSeen[k];
    app.noterEtatsTxn(rows); app._harvestSeen[`${UID}_orders_sold`] = LISTE_MS;
    const r = {};
    r.vendu = VR.ventesFaites({ vinted: [o] }).lignes.length === 1;
    r.venduServeur = VR.ventesFaites({ vinted: [oS] }).lignes.length === 1;
    // le Reçu (CA déclaré, URSSAF : `ventesDeclarables`, daté au versement) — une finalisée relue porte SA date de versement
    const vers = T && T.s === 450 ? { [TX]: new Date(T.cap).toISOString() } : {};
    const recu = (x) => { const d = VR.ventesDeclarables({ vinted: [x], versements: vers }); return (d.lignes || []).length + (d.aDater || []).length === 1; };
    r.recu = recu(o); r.recuServeur = recu(oS);
    r.aExpApp = !!app.aExpedier(o);
    const rc = SR.reglesColis({ etats: rows, listesLues: { [`${UID}_orders_sold`]: LISTE_MS } });
    r.aExpServeur = !!rc.aExpedier(oS);
    const exclu = row ? (ext.TXN_NE_S_EXPEDIE_PLUS(row.s) || !!(ext.TXN_COLIS_PARTI && ext.TXN_COLIS_PARTI(row)) || !!ext.litigeFilEtat(ext.litigesParTransaction(litRows).get(TX), { s: row.s, su: row.su }))
      : !!ext.litigeFilEtat(ext.litigesParTransaction(litRows).get(TX), null);
    r.aExpExt = !!ext.A_EXPEDIER(oRaw) && !exclu;
    const lab = appComp.etapeVente(o).label;
    r.etiquette = lab;
    r.cat = VE.categorieVente(lab);
    const A = VA.ventesAnnulees({ vinted: [o], R: { annuleeVinted: (x) => VR.classifyOrderStatus(x.status) === 'cancelled' } });
    const an = (A.lignes || [])[0];
    r.caseVentes = QC.caseVente({ cle: 'vinted:' + TX, etat: LITIGES_ACHAT.statutEnLitige && LITIGES_ACHAT.statutEnLitige(o.status) ? 'Litige' : lab, annul: an ? { motif: an.motif, sorte: an.sorte } : undefined, litige: !!(LITIGES_ACHAT.statutEnLitige && LITIGES_ACHAT.statutEnLitige(o.status)) });
    // le panneau « Commandes » : les lectures que l'extension pose (liste, transaction, expédition, litige), un PDF rangé
    const lect = [{ source: 'liste', at: LISTE_MS, titre: L[1], tus: L[0] }];
    if (row) { lect.push({ source: 'transaction', at: T.cap, titre: T.ti, code: T.s }); if (T.ss) lect.push({ source: 'expedition', at: T.cap, titre: T.ss }); }
    const e0 = Lit ? ext.litigeFilEtat(ext.litigesParTransaction(litRows).get(TX), row ? { s: row.s, su: row.su } : null) : null;
    if (e0) lect.push({ source: 'litige', at: Lit.at, titre: e0 === 'retour' ? 'Retour initié' : 'Litige en cours - transaction suspendue', code: e0 === 'retour' ? 440 : 430 });
    const f = CE.cmdFusion(lect, { bordereau: true });
    r.panneau = CE.cmdFiltre(f.etat); r.imprimable = !!CE.cmdActions(f.etat).imprimer;
    r.litigeOuvert = !!e0;   // le litige de la conversation, encore ouvert (aucune transaction relue après lui ne l'a clos)
    r.verse = !!vers[TX];
    return r;
  };

  const ecarts = new Map();   // surface → [cellules]
  const note = (surf, cell) => { if (!ecarts.has(surf)) ecarts.set(surf, []); ecarts.get(surf).push(cell); };
  let n = 0;
  for (const L of LISTES) for (const T0x of TXNS) for (const cap of (T0x ? [AVANT, APRES] : [null])) for (const Lit of LITIGES) {
    const T = T0x ? Object.assign({}, T0x, { cap }) : null;
    if (impossible(L, T, Lit)) continue;
    const e = oracle(L, T, Lit);
    let r;
    try { r = surfaces(L, T, Lit); } catch (err) { note('exception', `${L[1].trim()} | ${T ? T.s : '—'} | ${err.message}`); continue; }
    n++;
    const nom = `[${L[0]} « ${L[1].trim().slice(0, 34)} »] × [txn ${T ? `${T.s}${T.ss ? ' · ' + T.ss.trim().slice(0, 18) : ''} relue ${cap === APRES ? 'après' : 'avant'}` : 'aucune'}] × [litige ${Lit ? Lit.nom : 'aucun'}] ⇒ ${e}`;
    if (r.vendu !== VENDU(e)) note('Vendu / CA (app, ventesFaites)', `${nom} — compté ${r.vendu}`);
    if (r.venduServeur !== VENDU(e)) note('Vendu du bilan (serveur)', `${nom} — compté ${r.venduServeur}`);
    // Le Reçu : la vente finalisée, ET (décision de Julien du 11 déc., litige clos sans retour : audit-litige-sans-retour) une vente que
    // la LISTE dit encore en retour ou suspendue mais dont l'argent est VERSÉ (par SON n°) — sauf un litige de conversation encore ouvert et un état DÉFINITIF (retourné,
    // remboursé, annulé : un retour constaté, jamais levé).
    const RECU = e === 'terminee' || (r.verse && (e === 'retour' || e === 'litige') && !r.litigeOuvert && !/rembours|refund|annul|cancel|refus|[ée]chou|[ée]chec|non\s*r[ée]clam|not\s+sent/i.test(L[1]));
    if (r.recu !== RECU) note('Reçu / CA déclaré (app, ventesDeclarables)', `${nom} — compté ${r.recu}`);
    if (r.recuServeur !== RECU) note('Reçu du bilan (serveur)', `${nom} — compté ${r.recuServeur}`);
    if (r.aExpApp !== (e === 'a_expedier')) note('À expédier (app : Colis, Ma journée, cloche)', `${nom} — ${r.aExpApp}`);
    if (r.aExpServeur !== (e === 'a_expedier')) note('À expédier (widget, rappels)', `${nom} — ${r.aExpServeur}`);
    if (r.aExpExt !== (e === 'a_expedier')) note('À expédier (extension, résumé du widget)', `${nom} — ${r.aExpExt}`);
    if (!CAT[e].includes(r.cat)) note('Étiquette de la vente (filtre)', `${nom} — « ${r.etiquette} » (${r.cat})`);
    if (r.caseVentes !== CASE[e]) note('Case de l\'écran Ventes', `${nom} — ${r.caseVentes}`);
    if (!PANNEAU[e].includes(r.panneau)) note('Panneau « Commandes » de l\'extension', `${nom} — ${r.panneau}`);
    if (r.imprimable !== (e === 'a_expedier')) note('Bordereau imprimable', `${nom} — ${r.imprimable}`);
  }
  if (process.env.ETATS_DUMP) fs.writeFileSync(process.env.ETATS_DUMP, JSON.stringify(Object.fromEntries(ecarts), null, 1));
  console.log(`  (ventes : ${n} cellules possibles sur ${LISTES.length} listes × ${TXNS.length - 1} transactions × 2 heures (+ aucune) × ${LITIGES.length} litiges)`);
  const SURF = ['Vendu / CA (app, ventesFaites)', 'Vendu du bilan (serveur)', 'Reçu / CA déclaré (app, ventesDeclarables)', 'Reçu du bilan (serveur)', 'À expédier (app : Colis, Ma journée, cloche)', 'À expédier (widget, rappels)', 'À expédier (extension, résumé du widget)', 'Étiquette de la vente (filtre)', 'Case de l\'écran Ventes', 'Panneau « Commandes » de l\'extension', 'Bordereau imprimable', 'exception'];
  SURF.forEach((s, i) => { const l = ecarts.get(s) || []; if (s === 'exception' && !l.length) return; dit(l.length === 0, `M${i + 1} ${s} : un seul état par vente (${l.length} cellule${l.length > 1 ? 's' : ''} en désaccord)`, l.slice(0, 8).join('\n') + (l.length > 8 ? `\n… et ${l.length - 8} autres` : '')); });

  // ── ACHATS : « à retirer », litige, retour (le bordereau du retour est le sien) ──
  const ACHATS = [
    ['needs_action', "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais"],
    ['needs_action', 'Le colis est prêt à être retiré au point relais'],
    ['needs_action', 'Commande livrée ! '],
    ['needs_action', 'Retour initié'],
    ['needs_action', 'Bordereau envoyé au vendeur'],
    ['waiting', "Commande expédiée et en cours d'acheminement ! "],
    ['waiting', 'Transaction suspendue - en attente de vérification.'],
    ['waiting', 'Retour initié'],
    ['completed', "Transaction finalisée - L'acheteur a validé la commande"],
    ['failed', 'Remboursement validé'],
  ];
  const ecA = [];
  let nA = 0;
  // (28 déc., réunion) l'état RELU de la transaction d'un achat (430 suspendu, 440 retour, 450 finalisé, ≥ 500 annulé, 220 paiement
  // échoué), relu avant ou après la liste — la même décision que pour une vente (`achatsEtatRelu`, src/litigeFil.js).
  const TXNS_A = [null, { s: 230, ti: 'Le paiement a été validé' }, { s: 220, ti: 'Le paiement a échoué' }, { s: 430, ti: 'Transaction suspendue - en attente de vérification.' },
    { s: 440, ti: 'Retour initié' }, { s: 450, ti: "Transaction finalisée - L'acheteur a validé la commande" }, { s: 510, ti: 'Commande annulée' }];
  const baseAchat = (tus, st) => (tus === 'failed' || /rembours|finalis/i.test(st) || tus === 'completed' ? 'fini' : /retour\s+initi/i.test(st) ? 'a_renvoyer'
    : /suspend/i.test(st) ? 'litige' : /pr[êe]t\s+à\s+[êe]tre\s+retir|d[ée]pos[ée].*(point\s+relais|bureau\s+de\s+poste)/i.test(st) ? 'a_retirer' : 'en_route');
  const oracleAchat = (L, T) => {
    const e = baseAchat(L[0], L[1]);
    if (!T || T.s === 230) return e;
    const frais = T.cap > LISTE_MS, enCours = e === 'a_retirer' || e === 'en_route', rembL = L[0] === 'failed' || /rembours/i.test(L[1]), finL = e === 'fini' && !rembL;
    if (rembL) return 'fini';
    if (T.s === 220 || T.s >= 500) return 'fini';
    const v = T.s === 440 ? 'a_renvoyer' : T.s === 430 ? 'litige' : 'fini';
    if (enCours) return v;
    if (finL) return T.s === 450 || !frais ? 'fini' : v;
    return frais ? v : e;   // en retour / suspendu : la plus fraîche gagne
  };
  for (const L of ACHATS) for (const TA of TXNS_A) for (const cap of (TA ? [AVANT, APRES] : [null])) {
    const T = TA ? Object.assign({}, TA, { cap }) : null;
    if (T && T.s === 220 && (L[0] === 'completed' || /finalis/i.test(L[1]))) continue;   // impossible chez Vinted
    const attendu = oracleAchat(L, T);
    app.TXN_ETATS.clear();
    const o0 = { transaction_id: TX, status: L[1], transaction_user_status: L[0] };
    const rowA = T ? { tx: TX, s: String(T.s), ti: T.ti, su: new Date(T.cap).toISOString(), cap: new Date(T.cap).toISOString() } : null;
    const o = T && typeof LIT.achatsEtatRelu === 'function' ? LIT.achatsEtatRelu([o0], (tx) => (tx === TX ? rowA : null), LISTE_MS)[0] : o0;
    const st = String(o.status || '');
    const lab = String((appComp.etapeAchat(o, null, {}) || {}).label || '');
    const ret = T ? { app: !!app.isAtRelayStatus(st) } : { app: !!app.isAtRelayStatus(st), extension: !!ext.AT_RELAY(st), serveur: !!SR.isAtRelayStatus(st) };
    nA++;
    const nom = `achat [${L[0]} « ${L[1].trim().slice(0, 44)} »] × [txn ${T ? `${T.s} relue ${cap === APRES ? 'après' : 'avant'}` : 'aucune'}] ⇒ ${attendu}`;
    for (const [qui, v] of Object.entries(ret)) if (v !== (attendu === 'a_retirer')) ecA.push(`${nom} — « à retirer » (${qui}) ${v}`);
    const labOk = attendu === 'a_renvoyer' ? /renvoyer/i.test(lab) : attendu === 'litige' ? /litige|suspend|attente|cours/i.test(lab) && !/retirer/i.test(lab)
      : attendu === 'fini' ? /arriv|annul|rembours|termin/i.test(lab) && !/retirer|renvoyer/i.test(lab) : attendu === 'a_retirer' ? /retirer|relais|point/i.test(lab) : !/retirer|renvoyer|annul/i.test(lab);
    if (!labOk) ecA.push(`${nom} — étiquette « ${lab} »`);
  }
  // M20 (28 déc., v18-rouges2) Le Reçu : un litige de la CONVERSATION encore ouvert (signalé après la transaction relue finalisée)
  // retient la vente, même versée ; la même vente sans litige, versée, est reçue (décision du 11 déc.). La matrice n'a aucune
  // cellule « litige ouvert + versement » : ce cas est posé ici, par les vraies poses (`ventesEtatRelu`, `ventesDeclarables`).
  { const TXa = '24000000888', iso = (ms) => new Date(ms).toISOString();
    const litA = LIT.litigesParTransaction([{ id: `harvest_${UID}_litige_${TXa}`, tx: TXa, at: iso(T0 + 60 * H), cid: '1', cote: 'seller' }]);
    const rowA = { tx: TXa, s: '450', ti: 'Commande finalisée', su: iso(T0 + 10 * H), cap: iso(T0 + 10 * H) };
    const venteA = () => ({ transaction_id: TXa, transaction_user_status: 'waiting', status: 'Commande livrée !', date: iso(T0), price: { amount: '20.0', currency_code: 'EUR' }, title: 'Article' });
    const oLit = LIT.ventesEtatRelu([venteA()], litA, (tx) => (tx === TXa ? LIT.txnAvecLitige(rowA, litA) : null), LISTE_MS)[0];
    const versA = { [TXa]: iso(T0 + 10 * H) };
    const dLit = VR.ventesDeclarables({ vinted: [oLit], versements: versA });
    const dSans = VR.ventesDeclarables({ vinted: [Object.assign(venteA(), { status: 'Retour initié' })], versements: versA });
    dit(!!(oLit && oLit._litige) && (dLit.lignes || []).length + (dLit.aDater || []).length === 0 && (dSans.lignes || []).length === 1,
      'M20 Reçu : litige de conversation encore ouvert ⇒ pas reçu, même versé ; « retour initié » de la liste, versé ⇒ reçu (11 déc.)',
      JSON.stringify({ litige: oLit && oLit._litige, lit: (dLit.lignes || []).length, sans: (dSans.lignes || []).length }));
    // M21 (29 déc., revue « ventes ») la pose de l'app et du serveur (`ventesAvecLitigesLues`) porte l'heure du signalement : un versement
    // daté AVANT lui ne clôt rien (M20) ; daté APRÈS lui (Vinted ne verse qu'une fois le litige réglé) ⇒ la vente revient dans le Reçu.
    const ligL = [{ id: `harvest_${UID}_litige_${TXa}`, tx: TXa, at: iso(T0 + 60 * H), cid: '1', cote: 'seller' }];
    const vL = LIT.ventesAvecLitigesLues([venteA()], ligL, [rowA], LISTE_MS)[0];
    const recuDe = (d) => (VR.ventesDeclarables({ vinted: [vL], versements: { [TXa]: d } }).lignes || []).length;
    dit(!!(vL && vL._litige) && vL._litigeAt === T0 + 60 * H && recuDe(iso(T0 + 10 * H)) === 0 && recuDe(iso(T0 + 96 * H)) === 1,
      'M21 Reçu : versement daté APRÈS le signalement ⇒ litige clos, reçu ; daté avant ⇒ toujours en litige',
      JSON.stringify({ litige: vL && vL._litige, at: vL && vL._litigeAt, avant: recuDe(iso(T0 + 10 * H)), apres: recuDe(iso(T0 + 96 * H)) })); }
  dit(ecA.length === 0, `M19 Achats (liste et transaction relue) : à retirer, litige, à renvoyer — un seul état (${nA} cellules, ${ecA.length} en désaccord)`, ecA.slice(0, 10).join('\n'));
  dit(String(ext.SS_EXPEDIE_EXT) === String(app.SS_EXPEDIE), 'M15 « colis parti » : la même expression dans l\'extension et l\'app (`SS_EXPEDIE`)', `${ext.SS_EXPEDIE_EXT} ≠ ${app.SS_EXPEDIE}`);
  { const w = sansCom(fs.readFileSync(path.join(R, 'api/widget.js'), 'utf8')); dit((/const txSold = txSold0 \? await txSoldAJour\(txSold0\)/.test(w) || /const \[txSold\b[^\]]*\] = await Promise\.all\(\[\s*txSold0 \? txSoldAJour\(txSold0\) : txSold0,/.test(w)) && /const out = txnsAJour\(txSold, rows, lit\)/.test(w) && /!rc\.txnBloqueEnvoi\(t\) && !rc\.txnPartiPlusFrais\(t, null\)/.test(sansCom(fs.readFileSync(path.join(R, 'api/_lib/txns-a-jour.js'), 'utf8'))), 'M16 le widget relit les transactions du résumé de l\'extension (règle de l\'app)'); }

  // ── Le câblage : chaque lecteur passe par la règle (texte, commentaires retirés) ──
  const appTxt = sansCom(fs.readFileSync(chemin('src/App.jsx'), 'utf8'));
  dit(/ventesAvecLitiges\(lus0,\s*account\.vinted_user_id\)/.test(appTxt) && /return (?:avecHeureLitige\()?ventesEtatRelu\(items \|\| \[\], lit,/.test(appTxt),
    'M12 l\'app : la liste des ventes lue passe par `ventesEtatRelu` (avec l\'heure de SA lecture)');
  const sr = sansCom(fs.readFileSync(path.join(R, 'api/ship-reminders.js'), 'utf8'));
  dit(/commandes = commandesEtatRelu\(commandes, txn, litigesL\)/.test(sr) && /ventesAvecLitigesLues\(c\.orders, litigesL, txn, Date\.parse\(c\.cap/.test(sr) && /lireLignesLitiges\(\(q\) => fetchPaginated\(scoped/.test(sr),
    'M13 le bilan de la semaine (serveur) : les ventes passent par la même règle, litiges lus');
  const rec = cp.spawnSync(process.execPath, [path.join(R, 'scripts/recopie-litige-fil.cjs'), '--verifie'], { encoding: 'utf8' });
  dit(argMut ? true : rec.status === 0, 'M14 les copies de la règle (extension, serveur) sont identiques à src/litigeFil.js', rec.stdout);

  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s), ${ok} vert(s)` : `\n✅ tout est vert (${ok})`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ M0 ' + (e && e.stack || e)); process.exit(1); });
