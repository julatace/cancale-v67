// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU 29 NOV. — ACHATS À VÉRIFIER AVANT LA DATE LIMITE (C) · JUSTIFICATIFS D'ACHAT DU MOIS (D) — lot achats-plus.
//  Récit : docs/passation/2026-11-29-achats-plus.md. Données INVENTÉES (le dépôt est public).
//
//  C · src/achatsAVerifier.js : livré (prouvé par SON suivi Vinted, `harvest_{uid}_suivi_{tx}`, étape « delivered »)
//      + 48 h (mesuré : 95 e-mails sur 95) ; jamais un achat non livré (« jamais arrivé » REFUSÉ le 11 oct.) ;
//      finalisé / annulé / délai passé ⇒ rien ; 50 achats au même titre : chacun SA date, par SON n° ; livré sans
//      instant lu ⇒ à part, jamais une date inventée ; lecture ratée ⇒ null.
//  D · src/justificatifsAchat.js : un achat ⇔ SON reçu par SON n° (jamais le titre) ; annulés hors du mois ; mois à
//      l'heure de Paris ; « N reçus sur M achats », chaque manque NOMMÉ ; le PDF : couverture + une page par achat.
//  B · branchements (texte du code) : Achats montre le groupe « à vérifier » (ambre), « Signaler un problème » est un
//      LIEN vers Vinted (aucune écriture) ; Argent propose le PDF du mois, rien sans abonnement.
//  `--src <dossier>` : un autre arbre (le code d'avant doit rougir). `--prouve` : chaque mutation ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iS = process.argv.indexOf('--src');
const RACINE = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0;
const dit = (c, nom, det) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${nom}${c || det === undefined ? '' : ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 300)}`); };
const imp = async (rel) => { try { return await import(pathToFileURL(path.join(RACINE, rel)).href); } catch (e) { return {}; } };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

const MUTATIONS = [
  ['src/achatsAVerifier.js', 'export const DELAI_SIGNALER_MS = 48 * 3600e3;', 'export const DELAI_SIGNALER_MS = 7 * 864e5;', 'C : un délai inventé (7 jours)'],
  ['src/achatsAVerifier.js', "    if (FINI.test(str(o.transaction_user_status))) continue;", "", 'C : un achat finalisé encore « à vérifier »'],
  ['src/achatsAVerifier.js', "if (!tx || str(r.dc) !== 'delivered') continue;", "if (!tx) continue;", 'C : un colis en route compté livré (« jamais arrivé »)'],
  ['src/achatsAVerifier.js', "      if (limite > maintenant && livre <= maintenant + 60e3) liste.push({ o, tx, livreLe: livre, limite });", "      liste.push({ o, tx, livreLe: livre, limite });", 'C : délai passé encore montré'],
  ['src/justificatifsAchat.js', "    lignes.push({ o, tx, recu: (idx && idx.get(tx)) || null });", "    lignes.push({ o, tx, recu: (idx && idx.get(tx)) || recus.find((r) => r && String(r.article || '').trim() && String(r.article).trim() === String(o.title || '').trim()) || null });", 'D : un reçu relié par le TITRE'],
  ['src/justificatifsAchat.js', "    if (ESTIME_STATUT_ECHEC.test(str(o.transaction_user_status))) continue;\n    if (moisDe(o.date) !== ym) continue;", "    if (moisDe(o.date) !== ym) continue;", 'D : un achat annulé compté'],
  ['src/justificatifsAchat.js', "  const manque = lignes.filter((l) => !l.recu).map((l) => ({ tx: l.tx, titre: str(l.o.title), date: str(l.o.date) }));", "  const manque = [];", 'D : le manque n’est plus nommé'],
];
function prouver() {
  let rouges = 0;
  for (const [f, a, b, quoi] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'achats-cd-mut-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
    try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
    try { fs.symlinkSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json')); } catch (_) {}
    const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log(`❌ mutation introuvable (${f}) : ${quoi}`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    fs.rmSync(tmp, { recursive: true, force: true });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${quoi} » ⇒ ${rouge ? 'ROUGE (attendu)' : 'reste vert'}`);
  }
  console.log(`\n--prouve : ${rouges}/${MUTATIONS.length} mutations rougissent`);
  process.exit(rouges === MUTATIONS.length ? 0 : 1);
}

(async () => {
  if (PROUVE) return prouver();
  const C = await imp('src/achatsAVerifier.js');
  const D = await imp('src/justificatifsAchat.js');
  const MAINT = Date.parse('2026-11-29T14:00:00Z'), H = 3600e3;
  const TITRE = 'Nike Air Force 1 blanche 42';
  const achat = (k, extra = {}) => ({ transaction_id: 30000000 + k, conversation_id: 70000 + k, title: TITRE, status: 'Commande livrée ! ', transaction_user_status: 'needs_action', date: '2026-11-20T10:00:00Z', price: { amount: '45.00', currency_code: 'EUR' }, ...extra });

  // ════════ C ════════
  const rows = [
    { id: 'harvest_111_suivi_30000001', dc: 'delivered', dat: new Date(MAINT - 10 * H).toISOString() },     // 38 h restantes
    { id: 'harvest_111_suivi_30000002', dc: 'delivered', dat: new Date(MAINT - 47 * H).toISOString() },     // 1 h restante
    { id: 'harvest_111_suivi_30000003', dc: 'delivered', dat: new Date(MAINT - 49 * H).toISOString() },     // passé
    { id: 'harvest_111_suivi_30000004', dc: 'in_transit', dat: new Date(MAINT - 2 * H).toISOString() },     // en route
    { id: 'harvest_111_suivi_30000005', dc: 'delivered', dat: new Date(MAINT - 5 * H).toISOString() },     // finalisé
    { id: 'harvest_111_suivi_30000006', dc: 'available_for_pickup', dat: new Date(MAINT - 3 * H).toISOString() },   // au relais
  ];
  const liv = C.livraisonsDeLignes ? C.livraisonsDeLignes(rows) : null;
  dit(!!liv && liv.size === 4 && !liv.has('30000004') && !liv.has('30000006'), 'C1 seul « delivered » (étape du suivi Vinted de CET achat) est une livraison', liv && [...liv.keys()]);
  dit(C.livraisonsDeLignes && C.livraisonsDeLignes(null) === null, 'C2 lecture ratée ⇒ null (pas su)');
  const achats = [achat(1), achat(2), achat(3), achat(4, { status: 'Commande expédiée et en cours d’acheminement ! ', transaction_user_status: 'waiting' }),
    achat(5, { transaction_user_status: 'completed', status: 'Transaction finalisée' }), achat(6, { status: 'La livraison n’a pas encore eu lieu - colis déposé en point relais' }),
    achat(7), achat(8, { status: 'Paiement validé', transaction_user_status: 'waiting' })];
  const r = C.achatsAVerifier ? C.achatsAVerifier({ achats, livraisons: liv, maintenant: MAINT }) : null;
  dit(!!r && JSON.stringify(r.liste.map((x) => x.tx)) === JSON.stringify(['30000002', '30000001']), 'C3 à vérifier : les livrés dont le délai court, le plus proche d’abord (ni passé, ni finalisé, ni en route, ni au relais)', r && r.liste.map((x) => x.tx));
  dit(!!r && r.liste[1] && r.liste[1].limite === Date.parse(rows[0].dat) + 48 * H, 'C4 la date limite = livré + 48 h (mesuré : 95 e-mails sur 95)', r && r.liste[1] && new Date(r.liste[1].limite).toISOString());
  dit(!!r && r.sansInstant.length === 1 && r.sansInstant[0].tx === '30000007', 'C5 « Commande livrée » sans instant lu ⇒ à part (aucune date inventée)', r && r.sansInstant.map((x) => x.tx));
  dit(!!r && !r.liste.some((x) => ['30000004', '30000006', '30000008'].includes(x.tx)), 'C6 aucun achat non livré (pas d’alerte « jamais arrivé », refusée le 11 oct.)');
  // 50 achats au même titre, un seul livré : la date est celle de SON n°.
  const cinquante = Array.from({ length: 50 }, (_, k) => achat(100 + k));
  const l50 = C.livraisonsDeLignes ? C.livraisonsDeLignes([{ id: 'harvest_111_suivi_30000137', dc: 'delivered', dat: new Date(MAINT - 3 * H).toISOString() }]) : null;
  const r50 = C.achatsAVerifier ? C.achatsAVerifier({ achats: cinquante, livraisons: l50, maintenant: MAINT }) : null;
  dit(!!r50 && r50.liste.length === 1 && r50.liste[0].tx === '30000137', 'C7 50 achats au même titre : seul CELUI dont le suivi dit livré', r50 && r50.liste.map((x) => x.tx));
  dit(C.achatsAVerifier && C.achatsAVerifier({ achats: null, livraisons: liv }) === null && C.achatsAVerifier({ achats, livraisons: null }) === null, 'C8 une source pas lue ⇒ null (jamais « rien à vérifier »)');
  dit(C.lienSignaler && C.lienSignaler(achat(1)) === 'https://www.vinted.fr/inbox/70001' && /member\/transactions\/30000009$/.test(C.lienSignaler({ transaction_id: 30000009 })), 'C9 « Signaler un problème » : la conversation de CET achat sur Vinted (un lien, aucune écriture)');

  // ════════ D ════════
  const A = [
    ...Array.from({ length: 50 }, (_, k) => ({ transaction_id: 40000000 + k, title: TITRE, transaction_user_status: 'completed', date: '2026-11-1' + (k % 9) + 'T10:00:00Z', price: { amount: '40.00' }, user_login: 'vendeur_' + k })),
    { transaction_id: 40000100, title: TITRE, transaction_user_status: 'failed', date: '2026-11-12T10:00:00Z', price: { amount: '40.00' } },   // remboursé
    { transaction_id: 40000101, title: TITRE, transaction_user_status: 'completed', date: '2026-10-31T23:30:00Z', price: { amount: '40.00' } },   // 31 oct. 23 h 30 UTC = 1er nov. à Paris
    { transaction_id: 40000102, title: TITRE, transaction_user_status: 'completed', date: '2026-10-31T22:30:00Z', price: { amount: '40.00' } },   // 31 oct. 23 h 30 à Paris
  ];
  const R = [
    ...Array.from({ length: 48 }, (_, k) => ({ id: 'email_achat_' + k, transaction: String(40000000 + k), article: TITRE, texte: 'Montant payé 42,30 €', receivedAt: '2026-11-20T10:00:00Z' })),
    { id: 'email_achat_x', transaction: '', article: TITRE, texte: 'Reçu sans n°', receivedAt: '2026-11-20T10:00:00Z' },   // même titre, sans n° : ne relie rien
    { id: 'email_achat_y', transaction: '49999999', article: TITRE, texte: 'Reçu d’un autre achat', receivedAt: '2026-11-20T10:00:00Z' },
  ];
  const j = D.justificatifsDuMois ? D.justificatifsDuMois({ achats: A, recus: R, ym: '2026-11' }) : null;
  dit(!!j && j.m === 51 && j.n === 48, 'D1 « 48 reçus sur 51 achats du mois » (annulé exclu, 31 oct. 23 h 30 UTC = 1er nov. à Paris)', j && { n: j.n, m: j.m });
  dit(!!j && JSON.stringify(j.manque.map((x) => x.tx).sort()) === JSON.stringify(['40000048', '40000049', '40000101']), 'D2 le manque NOMMÉ : chaque achat sans reçu (son n°), jamais comblé par un reçu au même titre', j && j.manque.map((x) => x.tx));
  dit(!!j && j.lignes.every((l) => !l.recu || l.recu.transaction === l.tx), 'D3 chaque reçu est celui de SON n° de transaction');
  dit(D.justificatifsDuMois && D.justificatifsDuMois({ achats: null, recus: R, ym: '2026-11' }) === null && D.justificatifsDuMois({ achats: A, recus: null, ym: '2026-11' }) === null, 'D4 pas lu ⇒ null (aucun PDF proposé sur une lecture ratée)');
  dit(D.moisAvecAchats && JSON.stringify(D.moisAvecAchats(A)) === JSON.stringify(['2026-11', '2026-10']), 'D5 les mois proposés : ceux qui ont un achat, du plus récent', D.moisAvecAchats && D.moisAvecAchats(A));
  if (D.pdfJustificatifsMois && j) {
    const { PDFDocument } = require(path.join(RACINE, 'node_modules', 'pdf-lib'));
    const octets = await D.pdfJustificatifsMois(j, { acheteur: { nom: 'Boutique inventée', siret: '00000000000000' }, ventiler: (t) => (/42,30/.test(String(t)) ? { trouve: true, paye: 4230, lignes: [{ libelle: 'Article', centimes: 3800 }, { libelle: 'Protection acheteurs', centimes: 430 }] } : { trouve: false, paye: null, lignes: [] }), compteDe: () => 'compte_inventé', etabliLe: '29/11/2026', PDFLib: require(path.join(RACINE, 'node_modules', 'pdf-lib')) });
    const doc = await PDFDocument.load(octets);
    dit(doc.getPageCount() === 1 + 51 && /novembre 2026/.test(doc.getTitle() || ''), 'D6 le PDF : une couverture + une page par achat (52 pages), titré du mois', { pages: doc.getPageCount(), titre: doc.getTitle() });
  } else dit(false, 'D6 pdfJustificatifsMois exporté');
  const srcJ = lire('src/justificatifsAchat.js');
  dit(/Ce n'est pas une facture émise par Vinted/.test(srcJ) && /acheteur && acheteur\.nom \? acheteur\.nom/.test(srcJ), 'D7 chaque page dit QUI achète et que ce n’est PAS la facture de Vinted');

  // ════════ B. branchements ════════
  const cp = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  // (27 déc. nuit, Julien : « j'ai les deux styles, c'est débile […] tu m'enlèves tout ce qui est en haut ») plus de bloc : la même règle donne la date limite de
  // chaque carte de la liste « À valider » ; « Signaler un problème » est dans la fiche de l'achat, un lien vers SA conversation.
  const tel = sansCommentaires(lire('src/natif/ecrans/AchatsTel.jsx')), fiche = sansCommentaires(lire('src/natif/ArriveAFiche.jsx'));
  dit(/achatsAVerifier\(\{ achats: buysBase, livraisons/.test(cp) && /limites=\{aVerifierRes \?/.test(cp) && !/<AchatsAVerifier/.test(cp) && /data-av-limite-signaler=/.test(tel) && /lienSignaler\(/.test(fiche), 'B1 Achats : la date limite sur la carte (règle du module), un seul style ; « Signaler un problème » = un lien Vinted, dans la fiche');
  const ca = sansCommentaires(lire('src/ecrans/Compta.jsx'));
  dit(/justificatifsDuMois\(\{ achats: achats\.filter\(\(o\) => !compteEcarteChoix/.test(ca) && /data-justificatifs-mois/.test(ca) && /type === 'mois' \? <JustificatifsMois /.test(ca), 'B2 Argent : « Justificatifs d’achat » du mois (règle du module)');
  const corpsJ = (/function JustificatifsMois\([\s\S]*?\n\}\n/.exec(ca) || [''])[0];
  dit(!/aVerifier[^\n]{0,200}(fetch\(|withOwner|save\()/.test(cp) && corpsJ.length > 100 && !/withOwner|save\(|method: 'POST'|modifierCle/.test(corpsJ), 'B3 aucune écriture depuis ces gestes');

  console.log(`\n${ko ? '❌' : '✅'} audit-achats-verifier-justificatifs : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
