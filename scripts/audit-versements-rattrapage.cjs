#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════
//  LES DATES DE VERSEMENT RATTRAPÉES (1er déc. 2026, ext. 5.478.0 `versementspage`)
//  Récit : docs/passation/2026-12-01-versements-rattrapage.md.
//  MESURÉ (lecture seule, sa base) : 2 278 ventes « finalisées » dans les listes, 453 datées par leur détail 450,
//  1 825 sans date (1 732 sur le grand compte) ; une seule a un e-mail « finalisée » portant son n° ; la liste ne porte
//  aucune date d'état (`conversation_id, date, photo, price, status, title, transaction_id, transaction_user_status`) ;
//  le relevé du porte-monnaie de ce compte : `invoice_lines: []`, `history: []`. Le grand compte n'a reçu qu'UN détail
//  depuis le 21 nov. (les détails partaient par le jeton : 401 ⇒ arrêt du passage).
//    V1–V5  le VRAI background.js (`_fond-vm.cjs`) : les détails partent de la PAGE (cookies, sans Authorization) ;
//           l'ordre : détails que la liste contredit, retours d'achats en cours, détails 230 de plus de 14 jours, puis
//           les dates de versement ; le détail relu est rangé ; 429 ⇒ arrêt ; diagnostic `versement_*` par navigateur.
//    P1–P2  l'app : « Dates de versement : 400 / 1 825 · environ N h » (5 langues), branchée dans Compta.
//  Données INVENTÉES (dépôt public). `--prouve` : chaque mutation doit rendre ROUGE.
// ═══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver, sansCommentaires } = require('./_mutations-audit.cjs');
const MUTATIONS = {
  'detail-par-jeton': [['vinted-sync-extension/background.js', "      const rep = await lireParPage(acc, `/api/v2/transactions/${encodeURIComponent(tx)}`);", "      const rep = await vintedGet(acc, `/api/v2/transactions/${encodeURIComponent(tx)}`);"]],
  'sans-priorite': [['vinted-sync-extension/background.js', "    const aParcourir = [...prio.map((p) => ({ ...(parTxListe.get(p.tx) || {}), transaction_id: p.tx, _prio: p.raison })), ...finalisees.filter((o) => !enPrio.has(String(o.transaction_id)))];", "    const aParcourir = finalisees;"]],
  'desaccord-ignore': [['vinted-sync-extension/background.js', "    pousse(o.transaction_id, 'desaccord');", '']],
  'retours-ignores': [['vinted-sync-extension/background.js', "    pousse(r.tx, 'retour');", '']],
  'perimes-ignores': [['vinted-sync-extension/background.js', "    pousse(tx, 'perime');", '']],
  'final-recule': [['vinted-sync-extension/background.js', "    if (ed === 'fin' || (ed === 'annule' && el !== 'fin')) continue;", '']],
  'progression-oubliee': [['src/composants/LigneDatesVersement.jsx', "{L.total ? tr(L.heures ? 'versement.progres' : 'versement.progresSans', { faites: L.faites, total: L.total, h: L.heures }) : ", '{']],
  'diag-versement-muet': [['vinted-sync-extension/background.js', 'const RE_DIAG_NAV = /^(?:suivi_|lecture_|versement_|import_|lectures_)/;', 'const RE_DIAG_NAV = /^(?:suivi_|lecture_|versement_laisse|versement_plafond|import_|lectures_)/;']],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS, ['vinted-sync-extension']); return; }

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); } };
const J = (x) => JSON.stringify(x);
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const jourAvant = (j) => new Date(Date.now() - j * 86400000).toISOString();

const UID = '111';
const A = '24100000001', B = '24100000002', C = '24100000003', RT = '24100000004', D = '24100000005', E = '24100000006', F = '24100000007';
// La forme MESURÉE de la liste (huit clés) et du détail (côté vendeur), valeurs inventées.
const vente = (tx, status, j) => ({ transaction_id: Number(tx), title: 'Article', status, transaction_user_status: 'completed', date: jourAvant(j), price: { amount: '30.0', currency_code: 'EUR' }, conversation_id: null, photo: null });
const detail = (tx, s, titre = 'Commande finalisée - l\'acheteur a validé la commande') => ({ transaction: { id: Number(tx), status: s, status_title: titre, status_updated_at: '2026-11-21T11:11:26+01:00', user_side: 'seller', item_id: 1, shipment: { status: 400, status_title: 'Commande livrée ! ' } } });
const ligneTxn = (tx, s, j, titreEnvoi = 'Bordereau envoyé au vendeur') => ({ type: 'transaction', uid: UID, capturedAt: jourAvant(j), payload: { transaction: { id: Number(tx), status: s, status_title: 'Le paiement a été validé', status_updated_at: jourAvant(j), shipment: { status: 230, status_title: titreEnvoi } } } });
const lignes = () => ({
  [`harvest_${UID}_orders_sold`]: { type: 'orders_sold', uid: UID, capturedAt: jourAvant(1), payload: { my_orders: [
    vente(A, 'Commande finalisée - l\'acheteur a validé la commande', 3),
    vente(B, 'Commande finalisée - l\'acheteur a validé la commande', 40),
    vente(C, 'Remboursement effectué', 50),
    vente(F, 'Commande livrée', 30),
  ] } },
  [`harvest_${UID}_txn_${B}`]: ligneTxn(B, 230, 20),
  [`harvest_${UID}_txn_${C}`]: ligneTxn(C, 230, 20),
  [`harvest_${UID}_txn_${D}`]: ligneTxn(D, 230, 15),
  [`harvest_${UID}_txn_${E}`]: ligneTxn(E, 230, 3),
  [`harvest_${UID}_txn_${F}`]: { ...ligneTxn(F, 450, 20), payload: { transaction: { id: Number(F), status: 450, status_title: 'Commande finalisée', status_updated_at: jourAvant(20) } } },
  [`email_bordretour_${RT}`]: { uid: UID, type: 'bordereau-retour', sens: 'achat', transaction: RT, receivedAt: jourAvant(10) },
});

(async () => {
  const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
  const SRC = path.join(R, 'vinted-sync-extension', 'background.js');
  const vintedOk = (req) => { const m = /^\/api\/v2\/transactions\/(\d+)$/.exec(req.chemin); return m ? { status: 200, body: detail(m[1], 450) } : { status: 404, body: {} }; };
  await essaie('V', async () => {
    const f = faireFond({ src: SRC, lignes: lignes(), vinted: vintedOk, connecte: UID });
    await f.ctx.capterDatesVersement(UID);
    const lus = f.j.vinted.filter((x) => /\/transactions\//.test(x.chemin)).map((x) => x.chemin.split('/').pop());
    dit(lus.length >= 5 && lus.slice(0, 2).sort().join() === [B, C].sort().join() && lus[2] === RT && lus[3] === D && lus.indexOf(A) > 3 && !lus.includes(E) && !lus.includes(F),
      'V1 l’ordre : les détails que la liste contredit (finalisée/remboursée, détail 230), le retour d’achat, le 230 de plus de 14 jours, puis la date à lire ; un 230 récent attend, un détail FINAL ne recule jamais', J(lus));
    const req = f.j.vinted.find((x) => /\/transactions\//.test(x.chemin));
    const ent = (req && req.entetes) || {};
    dit(!!req && req.credentials === 'include' && !Object.keys(ent).some((k) => /^authorization$/i.test(k)), 'V2 les détails partent de la PAGE (cookies, sans Authorization)', J({ cred: req && req.credentials, h: Object.keys(ent) }));
    const b = f.lignes[`harvest_${UID}_txn_${B}`];
    dit(!!b && b.payload && b.payload.transaction && b.payload.transaction.status === 450 && !!f.lignes[`harvest_${UID}_txn_${A}`] && !!f.lignes[`harvest_${UID}_txn_${RT}`], 'V3 le détail relu REMPLACE le périmé (450, l’état le plus frais) ; la vente à dater et le retour sont rangés', J({ b: b && b.payload && b.payload.transaction && b.payload.transaction.status }));
    dit(f.j.diags.some((k) => k === 'versement_prio_desaccord') && f.j.diags.some((k) => k === 'versement_prio_retour') && f.j.diags.some((k) => k === 'versement_prio_perime'), 'V4 chaque priorité est notée au diagnostic', J([...new Set(f.j.diags.filter((k) => /^versement_/.test(k)))]));
  });
  await essaie('V5', async () => {
    const f = faireFond({ src: SRC, lignes: lignes(), connecte: UID, vinted: (req) => (/\/transactions\//.test(req.chemin) ? { status: 429, body: {} } : { status: 404, body: {} }) });
    await f.ctx.capterDatesVersement(UID);
    dit(f.j.vinted.filter((x) => /\/transactions\//.test(x.chemin)).length === 1, 'V5 Vinted freine (429) ⇒ une seule requête, le passage s’arrête');
  });
  await essaie('V6', async () => {
    const t = lire('vinted-sync-extension/background.js');
    dit(/\nconst RE_DIAG_NAV = \/\^\(\?:suivi_\|lecture_\|versement_\|import_\|lectures_\)\//.test(t), 'V6 tous les `versement_*` sont comptés par navigateur (la prochaine mesure les lit)');
  });
  await essaie('P', async () => {
    const VR = await import('file://' + path.join(R, 'src/versementRaisons.js'));
    const l = VR.ligneDatesVersement({ n: 1425, total: 1825, raisons: [{ cle: 'vinted-detail', n: 1425 }] });
    dit(l && l.faites === 400 && l.total === 1825 && l.heures === Math.ceil(1425 / VR.VERSEMENTS_PAR_HEURE), 'P1 « 400 / 1 825 » et l’estimation en heures', J(l));
    const C0 = sansCommentaires(lire('src/composants/LigneDatesVersement.jsx'));
    const Cp = sansCommentaires(lire('src/ecrans/Compta.jsx'));
    const langues = ['fr', 'en', 'es', 'it', 'de'].map((x) => lire(`src/i18n/langues/${x}/compta.js`));
    dit(/'versement\.progres'/.test(C0) && /total: calc\.aDater\.length \+ \(Number\(calc\.nDatees\) \|\| 0\)/.test(Cp) && langues.every((t) => /"versement\.progres": "[^"]*\{faites\} \/ \{total\}[^"]*\{h\}/.test(t) && /"versement\.progresSans":/.test(t)), 'P2 l’écran dit la progression (5 langues), le total vient du calcul de Compta');
  });
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
