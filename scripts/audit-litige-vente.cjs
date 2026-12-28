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
  'resume-sans-litige': ["|| litigeFilEtat(litiges.get(tx), { s: r.st, su: r.su })) out.add(tx);", ") out.add(tx);"],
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
    ['la suite réelle (Problème après la livraison, lien /issue_details)', conv(SUITE), { tx: TX, at: AT, cid: CID }],
    ['« Problème signalé » (forme du 28 déc.)', conv([sys(3, 'Problème signalé', LIEN(TX))]), { tx: TX, at: new Date(ms(3)).toISOString(), cid: CID }],
    ['un autre libellé, la même identité (le titre ne compte pas)', conv([sys(3, 'Problem reported', LIEN(TX))]), { tx: TX, at: new Date(ms(3)).toISOString(), cid: CID }],
    ['le lien dans le message d’une PERSONNE ⇒ rien', conv([msg(3, 'regarde ' + LIEN(TX))]), null],
    ['aucun lien (vente normale livrée) ⇒ rien', conv(SUITE.slice(0, 5)), null],
    ['deux n° différents ⇒ rien (doute)', conv([sys(3, 'Problème signalé', LIEN(TX)), sys(4, 'Problème signalé', LIEN('24000000002'))]), null],
    ['n° qui contredit la transaction de la conversation ⇒ rien', conv([sys(3, 'Problème signalé', LIEN(TX))], { transaction: { id: 24000000009, current_user_side: 'seller' } }), null],
    ['vu côté ACHETEUR (un de ses achats) ⇒ rien', conv([sys(3, 'Problème signalé', LIEN(TX))], { transaction: { id: Number(TX), current_user_side: 'buyer' } }), null],
    ['vu côté vendeur, transaction concordante', conv([sys(3, 'Problème signalé', LIEN(TX))], { transaction: { id: Number(TX), current_user_side: 'seller' } }), { tx: TX, at: new Date(ms(3)).toISOString(), cid: CID }],
    ['date ISO (autre forme de created_at_ts)', conv([{ entity_type: 'status_message', created_at_ts: '2026-12-25T10:00:00+01:00', entity: { title: 'x', subtitle: LIEN(TX) } }]), { tx: TX, at: '2026-12-25T09:00:00.000Z', cid: CID }],
  ];
  for (const [nom, j, att] of CAS) {
    const r = trois.map(([, M]) => JSON.stringify(M.litigeDuFil(JSON.parse(JSON.stringify(j)))));
    dit(r.every((x) => x === JSON.stringify(att)), 'L1 ' + nom, r.join(' | '));
  }

  console.log('L2. La suite réelle, état par état');
  const lit = A.litigesParTransaction([{ id: `harvest_9_litige_${TX}`, tx: TX, at: AT, cid: CID }]);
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
    const r = trois.map(([, M]) => String(M.litigeFilEtat(M === X ? X.litigesParTransaction([{ id: `harvest_9_litige_${TX}`, tx: TX, at: AT }]).get(TX) : l, e)));
    dit(r.every((x) => x === String(att)), 'L2 ' + nom + ' ⇒ ' + att, r.join(' | '));
  }
  dit(A.litigesParTransaction([{ id: 'harvest_9_litige_' + TX, at: '2026-12-25T10:00:00Z' }, { id: 'x', tx: TX, at: '2026-12-20T10:00:00Z' }]).get(TX).at === Date.parse('2026-12-20T10:00:00Z'), 'L2 deux lignes du même n° : le signalement le plus ANCIEN');
  dit(A.litigesParTransaction([{ id: 'harvest_9_litige_abc', tx: 'abc' }]).size === 0, 'L2 une ligne sans n° lisible ne compte pas');

  console.log('L3. Ce qui en découle (les règles de l’app, exécutées)');
  const app = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
  const re = (nom) => { const m = new RegExp(`const ${nom} = (/.+/[a-z]*);`).exec(app); return m ? eval(m[1]) : null; };   // eslint-disable-line no-eval
  const PAS_UNE_VENTE = re('PAS_UNE_VENTE'), PAS_UN_ENVOI = re('PAS_UN_ENVOI');
  const { motifDuMot } = await import(pathToFileURL(path.join(R, 'src', 'ventesAnnulees.js')).href);
  const C = await import(pathToFileURL(path.join(R, 'src', 'commandeEtat.js')).href);
  const vente = { transaction_id: Number(TX), status: 'Bordereau envoyé au vendeur', transaction_user_status: 'waiting', date: '2026-12-18T08:00:00Z' };
  const etat230 = () => ({ s: '230', su: new Date(ms(2)).toISOString() });
  const v = A.venteAvecLitige(vente, lit, etat230);
  const vX = X.venteAvecLitige(vente, X.litigesParTransaction([{ id: `harvest_9_litige_${TX}`, tx: TX, at: AT }]), etat230);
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
  const r1 = await X.rangerLitigeConversation(uid, X.litigeDuFil(conv(SUITE)), 'www.vinted.fr');
  const ligne = f.lignes[`harvest_${uid}_litige_${TX}`];
  dit(r1 === true && ligne && ligne.payload && ligne.payload.transaction_id === TX && ligne.payload.signale_le === AT && ligne.payload.conversation_id === CID, 'L4 la ligne légère harvest_{uid}_litige_{tx} est rangée', JSON.stringify(ligne));
  await X.rangerLitigeConversation(uid, { tx: TX, at: new Date(ms(90)).toISOString(), cid: CID }, 'www.vinted.fr');
  dit(f.lignes[`harvest_${uid}_litige_${TX}`].payload.signale_le === AT, 'L4 relue plus tard : le PREMIER signalement est gardé');
  f.lignes[`harvest_${uid}_txn_${TX}`] = { payload: { transaction: { id: Number(TX), status: 230, status_updated_at: new Date(ms(2)).toISOString(), status_title: 'Le paiement a été validé', shipment: { status_title: 'Commande livrée ! ' } } } };
  f.lignes[`harvest_${uid}_txn_24000000003`] = { payload: { transaction: { id: 24000000003, status: 230, status_updated_at: new Date(ms(2)).toISOString() } } };
  const ex = await X.transactionsQuiNeSExpedientPlus(uid);
  dit(ex && ex.has(TX) && !ex.has('24000000003'), 'L4 le résumé « à expédier » (widget, rappels) exclut la vente en litige, pas sa voisine', ex ? JSON.stringify([...ex]) : String(ex));
  const res = X.retirerDuResume({ txns: [TX, '24000000003'] }, ex || new Set());
  dit(JSON.stringify(res.txns) === JSON.stringify(['24000000003']), 'L4 retirerDuResume : seule la voisine reste', JSON.stringify(res));
  f.lignes[`harvest_${uid}_txn_${TX}`].payload.transaction = { id: Number(TX), status: 450, status_updated_at: new Date(ms(70)).toISOString() };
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

  console.log('L6. Les copies');
  if (!argMut) { const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'recopie-litige-fil.cjs'), '--verifie'], { encoding: 'utf8' }); dit(r.status === 0, 'L6 recopie-litige-fil --verifie', (r.stdout || '') + (r.stderr || '')); }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ L0 ' + (e && e.stack || e)); process.exit(1); });
