#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  UNE VENTE EN LITIGE N'EST PAS UNE VENTE À EXPÉDIER (28 déc., ext. 5.818.0)
//  Julien : « le manteau est un litige, la personne va me retourner l'article — ça ne doit pas être considéré comme une
//  vente. C'est une erreur totale. » Mesuré : la transaction relue n'en dit rien (230, « Commande livrée ! ») ; seule la
//  CONVERSATION le dit (message système, lien `/issue_details/{n°}`). Règle : src/litigeFil.js, bloc <litige-fil-regle>.
//  On EXÉCUTE la règle de l'app (src/litigeFil.js), celle du serveur (api/_lib/litige-fil.js) et le VRAI background.js
//  (scripts/_fond-vm.cjs, fausse base à état), sur des conversations INVENTÉES qui reproduisent les formes mesurées :
//   L1  la conversation ⇒ le litige (lien de Vinted dans un message SYSTÈME ; jamais le texte d'une personne, jamais un
//       achat, jamais deux n°, jamais un n° qui contredit la transaction) — app = serveur = extension
//   L2  la suite réelle : vente → expédiée → livrée → « Problème après la livraison » → « Le bordereau d'envoi sera prêt sous
//       peu » (le bordereau du RETOUR) → l'acheteur renvoie (440) → remboursée (≥ 500) ; et le litige clos côté vendeur (450
//       après lui) ⇒ la vente revient
//   L3  les règles qui en découlent : hors « À expédier » (PAS_UN_ENVOI), hors du Vendu (PAS_UNE_VENTE, classée annulée),
//       rangée dans Litiges (motif `litige`), jamais « Bordereau prêt » même avec un bordereau arrivé après (cmdFusion)
//   L4  l'extension : la conversation captée range la ligne `harvest_{uid}_litige_{tx}` ; le résumé « à expédier » (widget,
//       rappels) l'exclut ; la ligne déjà rangée garde le PREMIER signalement
//   L5  les lecteurs : l'app (lireTxnMeta, fetchVintedOrders), le widget, le panneau, Messages « Litiges » lisent la règle
//   L6  `recopie-litige-fil --verifie` vert (les copies = la source)
//  `--mutation=nom` (appliquée à la source ET aux copies), `--prouve` (chaque mutation doit rendre l'audit rouge). Données inventées.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
let BG = path.join(R, 'vinted-sync-extension', 'background.js');
let SRC = path.join(R, 'src', 'litigeFil.js'), API = path.join(R, 'api', '_lib', 'litige-fil.js');
const MUTATIONS = {
  'message-personne': ["if (!m || typeof m !== 'object' || m.entity_type === 'message') continue;", "if (!m || typeof m !== 'object') continue;"],
  'jamais-ouvert': ["  return 'litige';\n}", "  return null;\n}"],
  'clos-toujours': ["if (!Number.isFinite(lit.at) || !Number.isFinite(su) || su >= lit.at) return null;", "return null;"],
  'jamais-clos': ["if (!Number.isFinite(lit.at) || !Number.isFinite(su) || su >= lit.at) return null;", ""],
  'sans-retour': ["if (s === 440) return 'retour';", ''],
  'statut-vendu': ["const LITIGE_FIL_STATUT = 'Litige en cours - transaction suspendue';", "const LITIGE_FIL_STATUT = 'Litige en cours';"],
  'achat-aussi': ["if (cote && cote !== 'seller') return null;", ''],
  'cote-ignore': ["if (!r || String(r.cote || '') !== 'seller') continue;", 'if (!r) continue;'],
  'achat-range': ["if (vendeur !== true) { noterDiag(", "if (false) { noterDiag("],
  'resume-sans-litige': ["|| litigeFilEtat(litiges.get(tx), { s: r.st, su: r.su })) out.add(tx);", ") out.add(tx);"],
  // (28 déc., réunion) les conversations déjà rangées : côté deviné, conversations ignorées, lecture ratée prise pour « rien »
  'conv-cote-devine': ["      c = v.length ? 'seller' : '';", "      c = 'seller';"],
  'conv-ignoree': ["  const lues = lignesLitigeDesConversations(convs).filter((l) => !deja.has(l.id));", "  const lues = [];"],
  'conv-achat-vendeur': ["    out.push(Object.assign({}, l, { cote: c }, c ? {} : { aVerifier: true }));", "    out.push(Object.assign({}, l, { cote: c === 'buyer' ? 'seller' : c }, c ? {} : { aVerifier: true }));"],
  'conv-pas-su-rien': ["  if (!Array.isArray(t)) return null;", "  if (!Array.isArray(t)) return lignes;"],
  'panneau-sans-litige': ["          if (e0) x._lect.push({ source: 'litige'", "          if (false) x._lect.push({ source: 'litige'"],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌ L\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-litige-'));
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  let vu = false;
  const muter = (f, nom) => { const s = fs.readFileSync(f, 'utf8'); if (s.includes(M[0])) vu = true; const d = path.join(tmp, nom); fs.writeFileSync(d, s.split(M[0]).join(M[1])); return d; };
  BG = muter(BG, 'background.js'); SRC = muter(SRC, 'litigeFil.mjs'); API = muter(API, 'litige-fil.mjs');
  if (!vu) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
} else {
  // copiés tels quels (une extension .mjs : le dossier temporaire n'a pas de package.json « module »)
  const c = (f, nom) => { const d = path.join(tmp, nom); fs.copyFileSync(f, d); return d; };
  SRC = c(SRC, 'litigeFil.mjs'); API = c(API, 'litige-fil.mjs');
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');

// ── Les formes inventées (celles mesurées le 28 déc., valeurs fictives) ──
const TX = '24000000001', CID = '500000000001';
const S = (n) => String(1797000000 + n * 3600);   // `created_at_ts` en secondes, comme dans la boîte
const sys = (n, title, subtitle, type = 'status_message') => ({ entity_type: type, created_at_ts: S(n), entity: { title, subtitle, template: '{"style": "clear_box"}' } });
const msg = (n, body) => ({ entity_type: 'message', created_at_ts: S(n), entity: { body } });
const LIEN = (tx) => `<a href="/issue_details/${tx}">Voir les détails du litige</a>`;
const SUITE = [
  msg(0, 'Bonjour, il est toujours dispo ?'),
  sys(1, 'Vendu', ''), sys(2, 'Commande envoyée', ''), sys(30, 'Commande livrée !', "L'acheteur a reçu sa commande.", 'action_message'), sys(31, 'Livrée', ''),
  sys(40, 'Problème après la livraison', LIEN(TX)),
  sys(40, "L'acheteur va expédier le colis. Merci de patienter.", "Tu pourras suivre ton colis dès qu'il sera expédié.", 'action_message'),
  sys(41, 'Problème après la livraison', LIEN(TX)),
  sys(52, "Le bordereau d'envoi sera prêt sous peu", "Merci de patienter, nous sommes en train de créer le bordereau d'envoi", 'action_message'),
];
const conv = (messages, extra = {}) => ({ conversation: Object.assign({ id: Number(CID), messages }, extra) });
const AT = new Date(Number(S(40)) * 1000).toISOString();
const ms = (n) => Number(S(n)) * 1000;

(async () => {
  const A = await import(pathToFileURL(SRC).href), P = await import(pathToFileURL(API).href);
  const f = faireFond({ src: BG, lignes: {} });
  const X = f.ctx;
  const trois = [['app', A], ['serveur', P], ['extension', X]];
  for (const [nom, M] of trois) if (typeof M.litigeDuFil !== 'function' || typeof M.litigeFilEtat !== 'function' || typeof M.txnAvecLitige !== 'function' || typeof M.venteAvecLitige !== 'function') { dit(false, `L1 la règle existe (${nom})`); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }

  console.log('L1. La conversation ⇒ le litige (app = serveur = extension)');
  const CAS = [
    ['la suite réelle (Problème après la livraison, lien /issue_details)', conv(SUITE), { tx: TX, at: AT, cid: CID, cote: '' }],
    ['« Problème signalé » (forme du 28 déc.)', conv([sys(3, 'Problème signalé', LIEN(TX))]), { tx: TX, at: new Date(ms(3)).toISOString(), cid: CID, cote: '' }],
    ['un autre libellé, la même identité (le titre ne compte pas)', conv([sys(3, 'Problem reported', LIEN(TX))]), { tx: TX, at: new Date(ms(3)).toISOString(), cid: CID, cote: '' }],
    ['le lien dans le message d’une PERSONNE ⇒ rien', conv([msg(3, 'regarde ' + LIEN(TX))]), null],
    ['aucun lien (vente normale livrée) ⇒ rien', conv(SUITE.slice(0, 5)), null],
    ['deux n° différents ⇒ rien (doute)', conv([sys(3, 'Problème signalé', LIEN(TX)), sys(4, 'Problème signalé', LIEN('24000000002'))]), null],
    ['n° qui contredit la transaction de la conversation ⇒ rien', conv([sys(3, 'Problème signalé', LIEN(TX))], { transaction: { id: 24000000009, current_user_side: 'seller' } }), null],
    ['vu côté ACHETEUR (un de ses achats) ⇒ rien', conv([sys(3, 'Problème signalé', LIEN(TX))], { transaction: { id: Number(TX), current_user_side: 'buyer' } }), null],
    ['vu côté vendeur, transaction concordante', conv([sys(3, 'Problème signalé', LIEN(TX))], { transaction: { id: Number(TX), current_user_side: 'seller' } }), { tx: TX, at: new Date(ms(3)).toISOString(), cid: CID, cote: 'seller' }],
    ['date ISO (autre forme de created_at_ts)', conv([{ entity_type: 'status_message', created_at_ts: '2026-12-25T10:00:00+01:00', entity: { title: 'x', subtitle: LIEN(TX) } }]), { tx: TX, at: '2026-12-25T09:00:00.000Z', cid: CID, cote: '' }],
  ];
  for (const [nom, j, att] of CAS) {
    const r = trois.map(([, M]) => JSON.stringify(M.litigeDuFil(JSON.parse(JSON.stringify(j)))));
    dit(r.every((x) => x === JSON.stringify(att)), 'L1 ' + nom, r.join(' | '));
  }

  console.log('L2. La suite réelle, état par état');
  const lit = A.litigesParTransaction([{ id: `harvest_9_litige_${TX}`, tx: TX, at: AT, cid: CID, cote: 'seller' }]);
  const l = lit.get(TX);
  const ETAPES = [
    ['livrée (230), puis le litige signalé', { s: '230', su: new Date(ms(2)).toISOString() }, 'litige'],
    ['transaction jamais relue', null, 'litige'],
    ['transaction relue au litige (230, rien de neuf)', { s: '230', su: new Date(ms(45)).toISOString() }, 'litige'],
    ['l’acheteur renvoie (440 « Retour initié »)', { s: '440', su: new Date(ms(60)).toISOString() }, 'retour'],
    ['remboursée APRÈS le litige (520) ⇒ clos (annulée par sa règle)', { s: '520', su: new Date(ms(80)).toISOString() }, null],
    ['clos côté vendeur : finalisée APRÈS le litige (450) ⇒ la vente revient', { s: '450', su: new Date(ms(70)).toISOString() }, null],
    ['finalisée AVANT le signalement (450 plus ancien) ⇒ le litige tient', { s: '450', su: new Date(ms(20)).toISOString() }, 'litige'],
  ];
  for (const [nom, e, att] of ETAPES) {
    const r = trois.map(([, M]) => String(M.litigeFilEtat(M === X ? X.litigesParTransaction([{ id: `harvest_9_litige_${TX}`, tx: TX, at: AT, cote: 'seller' }]).get(TX) : l, e)));
    dit(r.every((x) => x === String(att)), 'L2 ' + nom + ' ⇒ ' + att, r.join(' | '));
  }
  dit(A.litigesParTransaction([{ id: 'harvest_9_litige_' + TX, at: '2026-12-25T10:00:00Z', cote: 'seller' }, { id: 'x', tx: TX, at: '2026-12-20T10:00:00Z', cote: 'seller' }]).get(TX).at === Date.parse('2026-12-20T10:00:00Z'), 'L2 deux lignes du même n° : le signalement le plus ANCIEN');
  dit(A.litigesParTransaction([{ id: 'harvest_9_litige_abc', tx: 'abc', cote: 'seller' }]).size === 0, 'L2 une ligne sans n° lisible ne compte pas');
  dit(A.litigesParTransaction([{ id: 'harvest_9_litige_' + TX, tx: TX, at: AT }, { id: 'harvest_9_litige_77', tx: '24000000077', at: AT, cote: 'buyer' }]).size === 0, 'L2 un litige d’ACHAT, ou au côté pas prouvé, n’est jamais posé sur une vente');

  console.log('L3. Ce qui en découle (les règles de l’app, exécutées)');
  const app = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
  const re = (nom) => { const m = new RegExp(`const ${nom} = (/.+/[a-z]*);`).exec(app); return m ? eval(m[1]) : null; };   // eslint-disable-line no-eval
  const PAS_UNE_VENTE = re('PAS_UNE_VENTE'), PAS_UN_ENVOI = re('PAS_UN_ENVOI');
  const { motifDuMot } = await import(pathToFileURL(path.join(R, 'src', 'ventesAnnulees.js')).href);
  const C = await import(pathToFileURL(path.join(R, 'src', 'commandeEtat.js')).href);
  const vente = { transaction_id: Number(TX), status: 'Bordereau envoyé au vendeur', transaction_user_status: 'waiting', date: '2026-12-18T08:00:00Z' };
  const etat230 = () => ({ s: '230', su: new Date(ms(2)).toISOString() });
  const v = A.venteAvecLitige(vente, lit, etat230);
  const vX = X.venteAvecLitige(vente, X.litigesParTransaction([{ id: `harvest_9_litige_${TX}`, tx: TX, at: AT, cote: 'seller' }]), etat230);
  dit(JSON.stringify(v) === JSON.stringify(vX), 'L3 la vente transformée : app = extension', JSON.stringify([v, vX]));
  dit(!!PAS_UN_ENVOI && PAS_UN_ENVOI.test(v.status), 'L3 hors « À expédier » (PAS_UN_ENVOI de l’app)', v.status);
  dit(!!PAS_UNE_VENTE && PAS_UNE_VENTE.test(v.status), 'L3 hors du Vendu / du Reçu (PAS_UNE_VENTE de l’app)', v.status);
  dit(motifDuMot(v.status) === 'litige', 'L3 rangée dans Litiges (motif « litige »)', motifDuMot(v.status));
  dit(!PAS_UNE_VENTE.test(vente.status) && A.venteAvecLitige(vente, new Map(), etat230) === vente, 'L3 sans litige, la vente ne change pas');
  const v450 = A.venteAvecLitige(vente, lit, () => ({ s: '450', su: new Date(ms(70)).toISOString() }));
  dit(v450 === vente, 'L3 litige clos côté vendeur (450 après lui) : la vente revient telle quelle');
  const vRet = A.venteAvecLitige(vente, lit, () => ({ s: '440', su: new Date(ms(60)).toISOString() }));
  dit(C.cmdFiltre(C.cmdFusion([{ source: 'liste', at: 1, titre: vRet.status }], {}).etat) === 'retours', 'L3 l’acheteur renvoie ⇒ Retours', vRet.status);
  const row = A.txnAvecLitige({ tx: TX, s: '230', su: new Date(ms(2)).toISOString(), ti: 'Le paiement a été validé', ss: 'Commande livrée ! ' }, lit);
  dit(Number(row.s) === 430 && PAS_UNE_VENTE.test(row.ti), 'L3 l’état de SA transaction : 430, intitulé qui ne la prouve pas vendue', JSON.stringify(row));
  // les lectures du panneau (dans l'ordre réel) ⇒ litige, jamais « Bordereau prêt », même avec un bordereau arrivé APRÈS le litige
  const LECT = [
    { source: 'transaction', at: ms(45), titre: 'Le paiement a été validé', code: 230 },
    { source: 'expedition', at: ms(45), titre: 'Commande livrée ! ' },
    { source: 'litige', at: ms(40), titre: v.status, code: 430 },
    { source: 'liste', at: ms(55), titre: 'Bordereau envoyé au vendeur', tus: 'waiting' },
  ];
  for (const [nom, M] of [['app', C], ['extension', X]]) {
    const r = M.cmdFusion(LECT, { bordereau: true });
    dit(r.etat === 'litige' && M.cmdFiltre(r.etat) === 'litiges' && !M.cmdActions(r.etat).imprimer, `L3 panneau (${nom}) : le bordereau du retour ne la rend pas « prêt » ⇒ ${r.etat}`, JSON.stringify(r));
  }
  { const r = X.cmdFusion(LECT.filter((x) => x.source !== 'litige'), { bordereau: true });
    dit(r.etat !== 'bordereau_pret', 'L3 même sans litige, « Commande livrée ! » relue ne recule pas devant la copie figée « Bordereau envoyé »', JSON.stringify(r)); }

  console.log('L4. L’extension (vrai background.js, fausse base)');
  const uid = '111';
  f.lignes[`harvest_${uid}_txn_${TX}`] = { payload: { transaction: { id: Number(TX), user_side: 'seller', status: 230, status_updated_at: new Date(ms(2)).toISOString(), status_title: 'Le paiement a été validé', shipment: { status_title: 'Commande livrée ! ' } } } };
  // un ACHAT en litige (Julien acheteur : le bordereau de retour est le sien, Achats → Retours et litiges) : jamais une ligne de vente
  const TXA = '24000000055';
  f.lignes[`harvest_${uid}_txn_${TXA}`] = { payload: { transaction: { id: Number(TXA), user_side: 'buyer', status: 230, status_updated_at: new Date(ms(2)).toISOString() } } };
  const rA = await X.rangerLitigeConversation(uid, X.litigeDuFil(conv([sys(3, 'Problème signalé', LIEN(TXA))])), 'www.vinted.fr');
  dit(rA === false && !f.lignes[`harvest_${uid}_litige_${TXA}`], 'L4 un litige sur un ACHAT (côté lu dans SA transaction) : aucune ligne de vente rangée', String(rA));
  const exA = await X.transactionsQuiNeSExpedientPlus(uid);
  dit(exA && !exA.has(TXA), 'L4 l’achat en litige n’est pas touché par la règle des ventes');
  const r1 = await X.rangerLitigeConversation(uid, X.litigeDuFil(conv(SUITE)), 'www.vinted.fr');
  const ligne = f.lignes[`harvest_${uid}_litige_${TX}`];
  dit(r1 === true && ligne && ligne.payload && ligne.payload.transaction_id === TX && ligne.payload.signale_le === AT && ligne.payload.conversation_id === CID && ligne.payload.cote === 'seller', 'L4 la ligne légère harvest_{uid}_litige_{tx} est rangée', JSON.stringify(ligne));
  await X.rangerLitigeConversation(uid, { tx: TX, at: new Date(ms(90)).toISOString(), cid: CID }, 'www.vinted.fr');
  dit(f.lignes[`harvest_${uid}_litige_${TX}`].payload.signale_le === AT, 'L4 relue plus tard : le PREMIER signalement est gardé');
  f.lignes[`harvest_${uid}_txn_24000000003`] = { payload: { transaction: { id: 24000000003, status: 230, status_updated_at: new Date(ms(2)).toISOString() } } };
  const ex = await X.transactionsQuiNeSExpedientPlus(uid);
  dit(ex && ex.has(TX) && !ex.has('24000000003'), 'L4 le résumé « à expédier » (widget, rappels) exclut la vente en litige, pas sa voisine', ex ? JSON.stringify([...ex]) : String(ex));
  const res = X.retirerDuResume({ txns: [TX, '24000000003'] }, ex || new Set());
  dit(JSON.stringify(res.txns) === JSON.stringify(['24000000003']), 'L4 retirerDuResume : seule la voisine reste', JSON.stringify(res));
  f.lignes[`harvest_${uid}_txn_${TX}`].payload.transaction = { id: Number(TX), user_side: 'seller', status: 450, status_updated_at: new Date(ms(70)).toISOString() };
  const ex2 = await X.transactionsQuiNeSExpedientPlus(uid);
  dit(ex2 && ex2.has(TX), 'L4 finalisée après le litige : exclue quand même (une vente finalisée ne s’expédie plus)');

  console.log('L5. Les lecteurs');
  const lire = (p) => sansCommentaires(fs.readFileSync(path.join(R, p), 'utf8'));
  const appS = sansCommentaires(app), bg = fs.readFileSync(BG, 'utf8').split('\n').filter((x) => !/^\s*\/\//.test(x)).join('\n');   // l'extension : lignes de commentaire ôtées (ses motifs `/*` trompent la coupe des blocs)
  dit(/rows\.map\(\(r\) => txnAvecLitige\(r, lit\)\)/.test(appS) && /lireLitigesTxn\(\)\]\)/.test(appS), 'L5 app : l’état des transactions (lireTxnMeta) porte le litige — litiges pas lus ⇒ pas su');
  dit(/const lus = type === 'sold' \? await ventesAvecLitiges\(lus0(?:, account\.vinted_user_id)?\)/.test(appS) && /if \(lus === null\) return \{ ok: false/.test(appS), 'L5 app : la liste des ventes (fetchVintedOrders) porte le litige — pas su ⇒ « lecture »');
  dit(/txnAvecLitige\(r, m\)/.test(lire('api/widget.js')), 'L5 widget (repli) : l’état des transactions porte le litige');
  dit(/litigeDuFil\(brut\)/.test(bg) && /rangerLitigeConversation\(uid, l, domain\)/.test(bg), 'L5 extension : chaque conversation captée est lue');
  dit(/if \(e0\) x\._lect\.push\(\{ source: 'litige'/.test(bg) && /x\._lect\.push\(\{ source: 'expedition'/.test(bg), 'L5 panneau : le litige et l’expédition relue sont des lectures');
  const fils = lire('src/ecrans/FilsTous.jsx');
  dit(/vue === 'litiges' \? filsCompte\.filter\(\(f\) => filEnLitige\(f, litIds\)\)/.test(fils) && /identitesEnLitige\(m,/.test(fils), 'L5 Messages : la vue « Litiges » (même règle, par identité)');
  {
    const ids = A.identitesEnLitige(lit, etat230);
    const filC = { convs: [{ plateforme: 'vinted', conv: CID, tx: null }] }, filT = { convs: [{ plateforme: 'vinted', conv: '1', tx: 'vinted:' + TX }] }, autre = { convs: [{ plateforme: 'vinted', conv: '2', tx: 'vinted:24000000003' }] };
    dit(A.filEnLitige(filC, ids) && A.filEnLitige(filT, ids) && !A.filEnLitige(autre, ids) && !A.filEnLitige({ convs: [{ plateforme: 'leboncoin', conv: CID }] }, ids), 'L5 Messages : un fil en litige par SA conversation ou SA transaction, jamais un autre');
    dit(A.identitesEnLitige(null, etat230) === null && A.identitesEnLitige(lit, () => ({ s: '450', su: new Date(ms(70)).toISOString() })).size === 0, 'L5 Messages : pas lus ⇒ null ; clos ⇒ plus dans « Litiges »');
  }

  console.log('L7. Le chiffre d’affaires : la même suite ⇒ le même CA (app, serveur)');
  {
    const VR = await import(pathToFileURL(path.join(R, 'api', '_lib', 'ventes-regle.js')).href);
    const ligneL = [{ id: `harvest_9_litige_${TX}`, tx: TX, at: AT, cid: CID, cote: 'seller' }];
    const liste = () => [
      { transaction_id: Number(TX), status: 'Bordereau envoyé au vendeur', transaction_user_status: 'waiting', date: '2026-12-18T08:00:00Z', price: { amount: '42.0', currency_code: 'EUR' }, title: 'Manteau' },
      { transaction_id: 24000000003, status: 'Commande finalisée', transaction_user_status: 'completed', date: '2026-12-17T08:00:00Z', price: { amount: '30.0', currency_code: 'EUR' }, title: 'Voisine' },
    ];
    const ca = (l) => { const r = VR.ventesFaites({ vinted: l }); const ls = (r && (r.lignes || r.ventes || r)) || []; return Array.isArray(ls) ? ls.length : -1; };
    const ouvert = [{ tx: TX, s: '230', su: new Date(ms(2)).toISOString() }], clos = [{ tx: TX, s: '450', su: new Date(ms(70)).toISOString() }];
    const nApp = ca(A.ventesAvecLitigesLues(liste(), ligneL, ouvert)), nSrv = ca(P.ventesAvecLitigesLues(liste(), ligneL, ouvert));
    dit(ca(liste()) === 2 && nApp === 1 && nSrv === 1, `L7 litige ouvert : la vente sort du Vendu (avant ${ca(liste())}, app ${nApp}, serveur ${nSrv})`);
    dit(ca(P.ventesAvecLitigesLues(liste(), ligneL, clos)) === 2, 'L7 litige clos côté vendeur (450 après lui) : la vente revient dans le Vendu');
    dit(P.ventesAvecLitigesLues(liste(), null, ouvert) === null && P.ventesAvecLitigesLues(liste(), ligneL, null) === null, 'L7 litiges ou transactions pas lus ⇒ pas su (null), jamais compté vendu');
    const vA = A.ventesAvecLitigesLues(liste(), ligneL, ouvert)[0];
    dit(vA._litige === 'conversation', 'L7 la vente le dit (« Litige · l’acheteur renvoie l’article »), aucun bordereau pour lui');
    { const o = liste()[0]; Object.defineProperty(o, '_acc', { value: { vinted_user_id: '9' }, enumerable: false }); const c = P.ventesAvecLitigesLues([o], ligneL, ouvert)[0];
      dit(c._acc && c._acc.vinted_user_id === '9', 'L7 la copie garde le compte de la vente (`_acc`, non énumérable)'); }
    const sr = lire('api/ship-reminders.js'), wg = lire('api/widget.js');
    dit(/ventesAvecLitigesLues\(c\.orders, litigesL, txn, Date\.parse\(c\.cap/.test(sr) && /if \(v === null\) return null;/.test(sr) && /commandes = commandesEtatRelu\(commandes, txn, litigesL\)/.test(sr) && /lireLignesLitiges\(\(q\) => fetchPaginated\(scoped/.test(sr), 'L7 serveur : le bilan (semaine, mois, contrôle de nuit, rappel URSSAF) pose les litiges avant `ventesFaites` / `ventesDeclarables`');
    dit(/ventesAvecLitigesLues\(vus, lit, et, \(o\) => capDe\[/.test(wg) && /lireLignesLitiges\(\(q\) => fetchPaginated\(scoped/.test(wg) && (wg.match(/await litigesLus\(\)/g) || []).length === 3, 'L7 widget : les ventes lues (CA, reçu du mois) portent les litiges');
    dit(/if \(o\._litige === 'conversation'\) return \{ label: tr\('vente\.litige\.renvoie'\)/.test(appS), 'L7 app : la vente en litige dit « l’acheteur renvoie l’article » (aucun geste de bordereau)');
  }

  console.log('L8. Les conversations déjà rangées (avant la 5.818) : le lien /issue_details/, le côté PROUVÉ');
  if (![A, P].every((M) => typeof M.lignesLitigeDesConversations === 'function' && typeof M.lireLignesLitiges === 'function' && typeof M.litigesAVerifier === 'function')) dit(false, 'L8 la lecture des conversations rangées existe (app, serveur)');
  else {
    const U = '777', TXV = '24000000101', TXP = '24000000102', TXS = '24000000103', TXL = '24000000104', TXX = '24000000105';
    // la projection SELECT_LITIGES_CONV (scalaires + tableau des messages), jamais `data`
    const cv = (cid, tx, t) => Object.assign({ id: `harvest_${U}_conv_${cid}`, cid: String(cid), ms: [sys(5, 'Problème après la livraison', LIEN(tx))] }, t || {});
    const CONVS = [
      cv(1, TXV),                                             // le manteau : pas d'objet transaction, une VENTE (sa transaction relue le dit)
      cv(2, TXP),                                             // un ACHAT (440) sans objet transaction : sa transaction relue dit « buyer »
      cv(3, TXS, { tid: TXS, tside: 'seller' }),              // la conversation le dit : vente
      cv(4, TXL),                                             // aucune transaction relue, la vente est dans la liste de CE compte
      cv(5, TXX),                                             // rien ne le prouve : « à vérifier »
      cv(6, '24000000106', { tid: '24000000106', tside: 'buyer' }),   // la conversation dit « acheteur » : rien
      { id: `harvest_${U}_conv_7`, cid: '7', ms: [msg(5, 'regarde ' + LIEN(TXV))] },   // le lien dans le message d'une personne : rien
    ];
    const lignes = A.lignesLitigeDesConversations(CONVS);
    dit(JSON.stringify(lignes.map((l) => [l.tx, l.cote])) === JSON.stringify([[TXV, ''], [TXP, ''], [TXS, 'seller'], [TXL, ''], [TXX, '']]) && lignes.every((l) => l.id === `harvest_${U}_litige_${l.tx}`),
      'L8 les conversations rangées ⇒ des lignes de litige (règle `litigeDuFil`) ; côté dit par la conversation, sinon « pas su »', JSON.stringify(lignes));
    const vues = [];
    const base = { txn: { [`harvest_${U}_txn_${TXV}`]: 'seller', [`harvest_${U}_txn_${TXP}`]: 'buyer', [`harvest_${U}_txn_${TXX}`]: '' }, ventes: new Set([TXL]) };
    const lire = (rate) => async (q) => {
      vues.push(q);
      if (/select=data(&|$)/.test(q)) return null;
      if (q.startsWith('id=like.harvest_%25_litige_%25&select=')) return rate === 'rangees' ? null : [];
      if (q.startsWith(A.FILTRE_LITIGES_CONV + '&select=')) return rate === 'convs' ? null : JSON.parse(JSON.stringify(CONVS));
      let m = /^id=in\.\(([^)]*)\)&select=id,cote:data->payload->transaction->>user_side$/.exec(q);
      if (m) return rate === 'txn' ? null : m[1].split(',').filter((id) => id in base.txn).map((id) => ({ id, cote: base.txn[id] }));
      m = /^id=eq\.harvest_(\d+)_orders_sold&data->payload->my_orders=cs\.(.+)&select=id$/.exec(q);
      if (m) { if (rate === 'ventes') return null; const t = JSON.parse(decodeURIComponent(m[2]))[0].transaction_id; return m[1] === U && base.ventes.has(String(t)) ? [{ id: `harvest_${U}_orders_sold` }] : []; }
      return null;
    };
    const lu = await A.lireLignesLitiges(lire(''));
    const m = A.litigesParTransaction(lu || []);
    dit(Array.isArray(lu) && m.has(TXV) && m.has(TXS) && m.has(TXL) && !m.has(TXP) && !m.has(TXX) && !m.has('24000000106'),
      'L8 le côté se PROUVE : sa transaction relue (vente / achat), sinon la vente dans la liste de CE compte ; l’achat (440) n’est jamais posé sur une vente', JSON.stringify(lu));
    dit(JSON.stringify(A.litigesAVerifier(lu)) === JSON.stringify([TXX]), 'L8 rien ne prouve le côté ⇒ « à vérifier », jamais une vente', JSON.stringify(A.litigesAVerifier(lu)));
    dit(vues.every((q) => !/select=data(&|$)/.test(q)) && vues.some((q) => q.includes('issue_details')) && /ms:data->payload->conversation->messages/.test(A.SELECT_LITIGES_CONV),
      'L8 lecture légère : le filtre sur le lien côté base, des scalaires et les messages de CES conversations, jamais `select=data`', vues.join(' | '));
    for (const r of ['rangees', 'convs', 'txn', 'ventes']) { const x = await A.lireLignesLitiges(lire(r)); dit(x === null, `L8 lecture ratée (${r}) ⇒ pas su (null), jamais « aucun litige »`, JSON.stringify(x)); }
    // (29 déc., revue « ventes ») une ligne rangée par la capture d'une RÉCLAMATION (`complaint`, sans `cote`) : son n° est
    // `complaint.transaction_id`, jamais le suffixe (le n° de la réclamation) ; son côté se prouve (vente ⇒ posée ; sans n° ⇒ rien).
    { const REC = [{ id: `harvest_${U}_litige_98765`, tx: null, tx2: TXV, at: null, at2: new Date(ms(3)).toISOString(), cid: null, cote: null }, { id: `harvest_${U}_litige_4321`, tx: null, tx2: null, cote: null }];
      const lireR = async (q) => (q.startsWith('id=like.harvest_%25_litige_%25&select=') ? JSON.parse(JSON.stringify(REC)) : q.startsWith(A.FILTRE_LITIGES_CONV + '&select=') ? [] : lire('')(q));
      const lr = await A.lireLignesLitiges(lireR), mr = A.litigesParTransaction(lr || []);
      dit(Array.isArray(lr) && mr.has(TXV) && !mr.has('98765') && !mr.has('4321') && mr.size === 1, 'L8 réclamation captée : posée par `complaint.transaction_id` (côté prouvé), jamais par le n° de la réclamation', JSON.stringify(lr)); }
    // de bout en bout : la vente du manteau sort du Vendu, l'achat ne change rien, une ligne déjà rangée par l'extension passe devant
    const VR = await import(pathToFileURL(path.join(R, 'api', '_lib', 'ventes-regle.js')).href);
    const liste = [TXV, TXP, TXX].map((t) => ({ transaction_id: Number(t), status: 'Bordereau envoyé au vendeur', transaction_user_status: 'waiting', date: '2026-12-18T08:00:00Z', price: { amount: '10.0', currency_code: 'EUR' }, title: 'x' }));
    const etats = [TXV, TXP, TXX].map((t) => ({ tx: t, s: '230', su: new Date(ms(2)).toISOString() }));
    for (const [nom, M] of [['app', A], ['serveur', P]]) {
      const v = M.ventesAvecLitigesLues(liste, await M.lireLignesLitiges(lire('')), etats, NaN);
      const vendu = VR.ventesFaites({ vinted: v }).lignes.map((l) => String(l.tx));
      dit(v && v[0]._litige === 'conversation' && !v[1]._litige && !v[2]._litige && !vendu.includes(TXV) && vendu.includes(TXP) && vendu.includes(TXX),
        `L8 (${nom}) le manteau (conversation rangée) sort du Vendu ; l’achat et le « à vérifier » ne touchent aucune vente`, JSON.stringify(vendu));
    }
    const appS2 = sansCommentaires(app);
    dit(/const p = lireLignesLitiges\(\(q\) => lireTout\(q, \{ strict: true \}\)/.test(appS2), 'L8 app : `lireLitigesTxn` lit les litiges par `lireLignesLitiges` (lignes rangées + conversations rangées)');
  }

  console.log('L6. Les copies');
  if (!argMut) { const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'recopie-litige-fil.cjs'), '--verifie'], { encoding: 'utf8' }); dit(r.status === 0, 'L6 recopie-litige-fil --verifie', (r.stdout || '') + (r.stderr || '')); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ L0 ' + (e && e.stack || e)); process.exit(1); });
