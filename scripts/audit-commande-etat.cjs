#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════
//  LE CYCLE D'UNE COMMANDE — UNE RÈGLE PARTOUT (ext. 5.583, `commandesfrais`)
//  Julien, 8 déc. : « toutes les commandes doivent être logiques et parfaites ».
//  On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) et on importe src/commandeEtat.js et api/_lib/commande-etat.js :
//   K1  chaque lecture seule ⇒ son état (machine d'abord : 450, 440, completed, failed, needs_action ; forme inconnue ⇒ a_verifier)
//   K2  toutes les transitions : lectures dans le désordre (jamais en arrière), annulation / retour / litige qui passent devant,
//       retour ou litige résolus par une finalisation, annulation définitive
//   K3  les gestes découlent de l'état seul (commander : à créer ; imprimer : prêt ; rien sur finalisée / annulée) + pourquoi
//   K4  un filtre et un seul ; tuiles = filtres = lignes ; rien compté deux fois ; « sur N » quand la liste est partielle
//   K5  le tri : à faire d'abord, date limite LUE la plus proche, puis la plus récente
//   K6  liste de plus de 24 h pas finale ⇒ « à confirmer » ; un doublon de transaction est fusionné dans la liste lue
//   K7  app = extension = api (mêmes résultats sur toute la matrice) ; `recopie-commande-etat --verifie` vert
//  `AUDIT_BG=<chemin>` juge un autre background.js. `--mutation=nom`, `--prouve`. Données inventées.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
let BG = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'recule': ['if (CMD_RANG[e] >= CMD_RANG[cur]) cur = e;', 'cur = e;'],
  'annulation-defaite': ["if (cur === 'annulee') continue;", ''],
  'imprimer-partout': ["const commander = etat === 'bordereau_a_creer', imprimer = etat === 'bordereau_pret';", "const commander = etat === 'bordereau_a_creer', imprimer = etat !== 'annulee';"],
  'machine-ignoree': ["if (tus === 'completed' || code === 450 ||", "if ("],
  'sans-tri': ['  ventes.liste.sort((a, b) => cmdTri(', '  [].sort((a, b) => cmdTri('],
  'sans-confirmer': ['if (!finale && plusFraiche > 0 && maintenant - plusFraiche > COMMANDES_PERIMEES_MS)', 'if (false)'],
  'doublon-compte': ['const lignes = os.filter((x) => { const k = String(x.transaction_id); if (vusTx.has(k)) return false; vusTx.add(k); return true; }).map(', 'const lignes = os.map('],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ K\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {   // la mutation touche la copie de l'EXTENSION seule : K7 (app = extension) doit aussi la voir
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-cmd-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const H = 3600000, NOW = Date.parse('2026-12-08T13:00:00Z');
const L = (o) => Object.assign({ source: 'liste', at: NOW - H }, o);
const UNE = [
  ['payee', [L({ titre: 'Paiement validé' })], {}],
  ['bordereau_a_creer', [L({ titre: "Bordereau d'envoi envoyé au vendeur", tus: 'needs_action' })], { bordereau: false }],
  ['bordereau_pret', [L({ titre: "Bordereau d'envoi envoyé au vendeur", tus: 'needs_action' })], { bordereau: true }],
  ['deposee', [L({ source: 'depot', depose: true })], {}],
  ['en_route', [L({ titre: 'Colis en transit' })], {}],
  ['point_relais', [L({ titre: 'Colis disponible au point relais' })], {}],
  ['livree', [L({ titre: 'Colis livré' })], {}],
  ['finalisee', [L({ titre: 'Commande finalisée' })], {}],
  ['finalisee', [L({ titre: 'Merci !', tus: 'completed' })], {}],
  ['finalisee', [L({ source: 'transaction', titre: 'Commande validée', code: 450 })], {}],
  ['annulee', [L({ titre: 'Commande annulée, remboursement en cours' })], {}],
  ['annulee', [L({ titre: 'x', tus: 'failed' })], {}],
  ['retour', [L({ source: 'transaction', titre: 'Retour initié', code: 440 })], {}],
  ['litige', [L({ titre: 'Litige en cours' })], {}],
  ['a_verifier', [L({ titre: 'Zorglub 42' })], {}],
  ['a_verifier', [], {}],
];
const T = (titre, at, o) => Object.assign({ source: 'transaction', at, titre }, o || {});
const SUITES = [
  ['dans le désordre : transaction finalisée PLUS VIEILLE que la liste à expédier ⇒ finalisée (jamais en arrière)', [L({ titre: "Bordereau d'envoi envoyé au vendeur", tus: 'needs_action', at: NOW - H }), T('Commande validée', NOW - 3 * H, { code: 450 })], 'finalisee'],
  ['à créer → déposée → en route → point relais → livrée → finalisée', [L({ tus: 'needs_action', titre: 'à envoyer', at: NOW - 9 * H }), L({ source: 'depot', depose: true, at: NOW - 8 * H }), T('Colis en transit', NOW - 7 * H), T('Colis disponible au point relais', NOW - 6 * H), T('Colis livré', NOW - 5 * H), T('Commande finalisée', NOW - 4 * H, { code: 450 })], 'finalisee'],
  ['en route puis une vieille liste « à expédier » relue après ⇒ reste en route', [T('Colis en transit', NOW - 5 * H), L({ tus: 'needs_action', titre: 'à envoyer', at: NOW - 2 * H })], 'en_route'],
  ['en route puis annulée ⇒ annulée', [T('Colis en transit', NOW - 5 * H), T('Commande annulée', NOW - 2 * H)], 'annulee'],
  ['annulée puis une liste « en transit » ⇒ reste annulée', [T('Commande annulée', NOW - 5 * H), L({ titre: 'Colis en transit', at: NOW - 2 * H })], 'annulee'],
  ['annulée puis un litige ⇒ reste annulée (une annulation ne se défait pas)', [T('Commande annulée', NOW - 5 * H), T('Litige en cours', NOW - 2 * H)], 'annulee'],
  ['livrée puis retour (440) ⇒ retour', [T('Colis livré', NOW - 5 * H), T('Retour initié', NOW - 2 * H, { code: 440 })], 'retour'],
  ['retour puis finalisée ⇒ finalisée', [T('Retour initié', NOW - 5 * H, { code: 440 }), T('Commande finalisée', NOW - 2 * H, { code: 450 })], 'finalisee'],
  ['litige puis en route ⇒ reste litige', [T('Litige en cours', NOW - 5 * H), T('Colis en transit', NOW - 2 * H)], 'litige'],
  ['forme inconnue puis en route ⇒ en route (l’inconnu ne gagne pas)', [L({ titre: 'Zorglub', at: NOW - H }), T('Colis en transit', NOW - 3 * H)], 'en_route'],
  ['deux lectures identiques (doublon) ⇒ un état', [T('Colis livré', NOW - 2 * H), T('Colis livré', NOW - 2 * H)], 'livree'],
];
(async () => {
  const f = faireFond({ src: BG });
  const X = f.ctx;
  const A = await import(pathToFileURL(path.join(R, 'src', 'commandeEtat.js')).href);
  const P = await import(pathToFileURL(path.join(R, 'api', '_lib', 'commande-etat.js')).href);
  if (typeof X.cmdFusion !== 'function' || typeof X.appliquerCycleCommandes !== 'function') { dit(false, 'K1 la règle des commandes existe dans l’extension', 'cmdFusion / appliquerCycleCommandes absents'); console.log(`\n❌ cycle des commandes : ${ko} rouge(s)`); process.exit(1); }
  console.log('K1. Une lecture');
  for (const [att, ls, faits] of UNE) { const r = X.cmdFusion(ls, faits); dit(r.etat === att && (att !== 'a_verifier' || r.inconnu || ls.length === 1), `K1 ${JSON.stringify(ls.map((l) => l.titre || (l.depose ? 'dépôt' : '')))}${faits.bordereau != null ? ' bordereau=' + faits.bordereau : ''} ⇒ ${att}`, JSON.stringify(r)); }
  console.log('K2. Les transitions');
  for (const [nom, ls, att] of SUITES) { const r = X.cmdFusion(ls, {}); dit(r.etat === att, 'K2 ' + nom, JSON.stringify(r)); }
  { const ls = SUITES[1][1]; const r1 = X.cmdFusion(ls, {}), r2 = X.cmdFusion(ls.slice().reverse(), {}); dit(r1.etat === r2.etat, 'K2 l’ordre de lecture du tableau ne change rien (seule la date compte)', JSON.stringify([r1, r2])); }
  console.log('K3. Les gestes');
  const ETATS = [...A.CMD_ETATS, ...A.CMD_A_PART];
  for (const e of ETATS) { const a = X.cmdActions(e);
    const bon = a.commander === (e === 'bordereau_a_creer') && a.imprimer === (e === 'bordereau_pret') && typeof a.pourquoi === 'string' && a.pourquoi.length > 0;
    dit(bon, `K3 ${e} : commander=${a.commander} imprimer=${a.imprimer} pourquoi=${a.pourquoi}`); }
  console.log('K4–K6. Les lignes du panneau (appliquerCycleCommandes)');
  const ligne = (tx, lect, o) => Object.assign({ tx, titre: 'Paire ' + tx, date: NOW - Number(tx) * H, _lect: lect, _pdf: false }, o || {});
  const ventes = { lu: NOW - H, total: 30, liste: [
    ligne('1', [L({ tus: 'needs_action', titre: 'à envoyer' })], { _pdf: true }),
    ligne('2', [L({ tus: 'needs_action', titre: 'à envoyer' })], { limite: '2026-12-09T20:00:00Z' }),
    ligne('3', [L({ tus: 'needs_action', titre: 'à envoyer' })], { limite: '2026-12-11T20:00:00Z' }),
    ligne('4', [L({ titre: 'Colis en transit' })]),
    ligne('5', [L({ titre: 'Commande finalisée', code: 450 })]),
    ligne('6', [L({ titre: 'Zorglub' })]),
    ligne('7', [L({ titre: 'Commande annulée' })]),
    ligne('8', [L({ tus: 'needs_action', titre: 'à envoyer', at: NOW - 30 * H })]),
    ligne('9', [L({ titre: 'Paiement validé' })]),
  ] };
  X.appliquerCycleCommandes(ventes, NOW);
  const par = Object.fromEntries(ventes.liste.map((x) => [x.tx, x]));
  const filtres = ['sans_bord', 'bord_pret', 'en_route', 'terminees', 'litiges', 'retours', 'annulees', 'problemes'];
  const uneFois = ventes.liste.every((x) => filtres.filter((k) => x.filtre === k).length === 1);
  const c = ventes.comptes || {};
  const sommeOk = c.tous === ventes.liste.length && filtres.reduce((s, k) => s + (c[k] || 0), 0) === ventes.liste.length && filtres.every((k) => c[k] === ventes.liste.filter((x) => x.filtre === k).length);
  dit(uneFois && sommeOk, 'K4 chaque commande dans un seul filtre ; compteurs = lignes ; tous = somme', JSON.stringify(c));
  const tuile = (c.sans_bord || 0) + (c.bord_pret || 0), aExp = ventes.liste.filter((x) => x.etat === 'a_expedier').length;
  dit(tuile === aExp && tuile === 5, 'K4 tuile « à expédier » = filtres « sans bordereau » + « prêt » = lignes à expédier', JSON.stringify({ tuile, aExp }));
  dit(ventes.partiel === true, 'K4 liste de 9 sur 30 ⇒ « partiel » (le panneau dit « n sur N »)', JSON.stringify({ partiel: ventes.partiel }));
  dit(par['1'].cmd === 'bordereau_pret' && par['1'].bordereau === true && par['2'].bordereau === false && par['9'].bordereau === null && par['4'].bordereau === null, 'K3 bordereau du panneau découle de l’état (prêt : oui ; à créer : non ; payée / en route : rien)', JSON.stringify(ventes.liste.map((x) => [x.tx, x.cmd, x.bordereau])));
  dit(par['6'].cmd === 'a_verifier' && par['6'].forme === 'inconnue' && par['6'].filtre === 'problemes', 'K4 forme jamais vue ⇒ « à vérifier », filtre « à vérifier », forme notée', JSON.stringify(par['6']));
  const ordre = ventes.liste.map((x) => x.tx);
  const ok5 = ordre.indexOf('2') < ordre.indexOf('3') && ordre.indexOf('3') < ordre.indexOf('1') && ordre.indexOf('1') < ordre.indexOf('6') && ordre.indexOf('6') < ordre.indexOf('4') && ordre.indexOf('4') < ordre.indexOf('5') && ventes.liste.every((x, i) => x.ordre === i);
  dit(ok5, 'K5 tri : à faire (date limite lue la plus proche, puis sans date, la plus récente), problèmes, en route, terminées', ordre.join(','));
  dit(par['8'].aConfirmer === 'liste_ancienne' && !par['5'].aConfirmer && !par['4'].aConfirmer, 'K6 liste de 30 h pas finale ⇒ « à confirmer » ; finale ou fraîche ⇒ rien', JSON.stringify([par['8'].aConfirmer, par['5'].aConfirmer]));
  { const s = fs.readFileSync(BG, 'utf8'); const i = s.indexOf('const vusTx = new Set();'); const b = i > 0 ? s.slice(i, i + 400) : '';
    dit(/os\.filter\(\(x\) => \{ const k = String\(x\.transaction_id\); if \(vusTx\.has\(k\)\) return false;/.test(b) && /appliquerCycleCommandes\(ventes, Date\.now\(\)\)/.test(s), 'K6 la liste lue : une transaction en double est fusionnée (une ligne), le cycle est posé sur chaque ligne', b.slice(0, 160)); }
  console.log('K7. App = extension = api');
  const tous = [...UNE.map(([, ls, fa]) => [ls, fa]), ...SUITES.map(([, ls]) => [ls, {}])];
  const ecarts = [];
  for (const [ls, fa] of tous) { const a = JSON.stringify(A.cmdFusion(ls, fa)), x = JSON.stringify(X.cmdFusion(ls, fa)), p = JSON.stringify(P.cmdFusion(ls, fa)); if (a !== x || a !== p) ecarts.push({ ls: ls.map((l) => l.titre), a, x, p }); }
  for (const e of ETATS) for (const fn of ['cmdActions', 'cmdFiltre', 'cmdAncien']) { const a = JSON.stringify(A[fn](e)), x = JSON.stringify(X[fn](e)), p = JSON.stringify(P[fn](e)); if (a !== x || a !== p) ecarts.push({ fn, e, a, x, p }); }
  dit(!ecarts.length, `K7 mêmes résultats dans l’app, l’extension et l’api (${tous.length} cas, ${ETATS.length} états)`, JSON.stringify(ecarts.slice(0, 3)));
  if (!process.env.AUDIT_BG && !argMut) { const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'recopie-commande-etat.cjs'), '--verifie'], { encoding: 'utf8' }); dit(r.status === 0, 'K7 les copies sont celles de src/commandeEtat.js (recopie --verifie)', r.stdout); }
  console.log(`\n${ko ? '❌' : '✅'} cycle des commandes : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
