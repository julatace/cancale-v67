#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — IMPORTER LES ACHATS D'UN AUTRE OUTIL (fichier CSV) — 3 déc. 2026
//          node scripts/audit-import-achats-csv.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
//   E  en-têtes : les libellés FRANÇAIS du dialogue d'export ET des clés anglaises
//      reconnus par la même table (minuscules, sans accents, sans ponctuation) ; les
//      colonnes utiles absentes sont NOMMÉES ; sans identité ni montant ⇒ insuffisant ;
//   L  lignes : sans n° de transaction ni id d'article ⇒ écartée ; autre devise ⇒
//      écartée et dite (jamais convertie) ; devise pas dite ⇒ écartée ; rôle vendeur ⇒
//      une VENTE, à part ; « Adressé à », vendeur, pays du compte JAMAIS gardés ;
//   D  doublons : deux lignes du même achat ⇒ une ; deux articles au MÊME TITRE ⇒ deux
//      achats ; un réimport ne change rien ; un article d'abord connu par son id puis
//      par son n° de transaction reste UN ; une case vide ne vide rien ; un statut ne
//      recule pas (fichier plus ancien importé après) ;
//   C  captés : un achat déjà capté par l'extension (même n° de transaction / même
//      article) garde TOUT, l'import complète seulement son suivi ; un capté au même
//      titre mais autre transaction n'est jamais confondu ;
//   P  prix : le TOTAL du fichier est le reçu de CET achat (src/prixAchatRecu.js
//      EXÉCUTÉ) ; un lot (Nombre d'articles > 1) n'est jamais divisé (aucun prix) ;
//      une saisie de Julien n'est jamais écrasée ;
//   S  suivi : « À retirer » ⇒ le colis porte transporteur, n°, point, statut
//      « disponible » ; l'étape de l'app (`etapeAchat`, extraite d'App.jsx) le range
//      dans « À retirer », un « Terminé » dans « Arrivé » ;
//   W  l'écriture : une lecture ratée n'écrit RIEN (src/ligneCas.js exécuté avec un
//      faux réseau) ; branchement dans Achats (liste lue, Relier, suivi, reçu, menu) ;
//      aucun nom d'outil tiers dans un texte visible.
// `--prouve` : chaque règle réaffaiblie ⇒ ROUGE exigé. Données INVENTÉES (dépôt public).
'use strict';
const path = require('path'), fs = require('fs');
const { spawnSync } = require('child_process');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

if (process.argv.includes('--prouve')) {
  const M = 'src/importAchatsCsv.js';
  const MUTS = [
    ['ligne sans identité gardée', M, "if (!tx && !items.length) return { ecartee: RAISONS.identite };", ''],
    ['autre devise gardée', M, "if (devise && devise !== 'EUR') return { ecartee: RAISONS.devise, devise };", ''],
    ['devise pas dite gardée', M, "if (!devise) return { ecartee: RAISONS.deviseInconnue };", ''],
    ['rôle vendeur pris pour un achat', M, "if ('role' in index && estVendeur(v('role'))) return { vente: true };", ''],
    ['« Adressé à » gardé', M, "    titre: propre(v('article'), 200)", "    adresse: propre(v('adresseA'), 200),\n    titre: propre(v('article'), 200)"],
    ['lot pas marqué (divisible)', M, 'if (rec.nb > 1) { o._nbArticles = rec.nb; o.lot = true; }', ''],
    ['identité par le titre', M, "export const identitesRec = (r) => [...(r && r.tx ? ['tx:' + r.tx] : []),", "export const identitesRec = (r) => [...(r && r.titre ? ['t:' + r.titre] : []), ...(r && r.tx ? ['tx:' + r.tx] : []),"],
    ['réimport qui réécrit', M, 'if (ancien && JSON.stringify(fus) === JSON.stringify(ancienSans)) continue;', ''],
    ['article puis transaction : deux achats', M, 'const cleAncienne = identitesRec(rec).map((k) => idx.get(k)).find(Boolean);', 'const cleAncienne = achats[rec.cle] ? rec.cle : null;'],
    ['une case vide vide la donnée', M, '  const out = { ...ancien };\n  const recule', '  const out = { ...neuf };\n  const recule'],
    ['« Paiement validé » pris pour « livré »', M, "  if (/paiement|payment/.test(s) && !/livr|deliver/.test(s)) return 1;", "  if (/valid/.test(s)) return 4;"],
    ['litige pris pour un recul', M, "  if (/litige|dispute/.test(s)) return 4.5;\n", ''],
    // (29 déc., revue vinted-achats n° 3) la règle est plus stricte : sans Total lu, « Prix » n'est JAMAIS le reçu (colonne de frais ou non)
    ['le prix seul posé comme reçu', M, "  const c = Number.isSafeInteger(o._totalImporteC) ? o._totalImporteC : null;", "  const c = Number.isSafeInteger(o._totalImporteC) ? o._totalImporteC : o._fraisImportesC === undefined ? centimesCsv(o.price && o.price.amount) : null;"],
    ['un statut recule', M, 'const recule = rangStatut(statutTexte(neuf)) < rangStatut(statutTexte(ancien));', 'const recule = false;'],
    ['un capté remplacé / doublé', M, '    if (i != null) {\n      const su', '    if (false) {\n      const su'],
    ['un capté dont le suivi est écrasé', M, 'if (su && !out[i]._suiviImporte)', 'if (su)'],
    ['le prix sans le total du reçu', M, "const c = Number.isSafeInteger(o._totalImporteC) ? o._totalImporteC\n", 'const c = false ? o._totalImporteC\n'],
    ['clé anglaise « vinted_wording » pas reconnue', M, "en: ['vinted wording', 'vinted status text', 'status title', 'vinted message'] },", "en: ['status title'] },"],
    ['une saisie de prix écrasée', 'src/prixAchatRecu.js', "if (!vide(e.buyPrice)) continue;", ''],
    ['Achats sans le suivi importé', 'src/ecrans/Comptabilite.jsx', "|| o._suiviImporte || null", '|| null'],
    ['Achats sans les achats importés', 'src/ecrans/Comptabilite.jsx', "const f = fusionAchatsImportes(out, imp, { exclus: new Set([...soldTxns, ...masquesA]) });", 'const f = out;'],
    ['le reçu importé pas lu', 'src/ecrans/Comptabilite.jsx', ": ventilationImport(importesParTx.get(String(tx)) || null); };", ': null; };'],
  ];
  let rouges = 0; const sauf = new Map();
  process.on('exit', () => { for (const [f, s] of sauf) fs.writeFileSync(f, s); });
  for (const [nom, rel, avant, apres] of MUTS) {
    const f = path.join(R, rel); const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); continue; }
    sauf.set(f, src);
    try {
      fs.writeFileSync(f, src.replace(avant, apres));
      const r = spawnSync(process.execPath, [__filename], { cwd: R, encoding: 'utf8', timeout: 120000 });
      if (r.status !== 0) rouges++;
      console.log(`${r.status !== 0 ? '✅' : '❌'} mutation « ${nom} » ⇒ ${r.status !== 0 ? 'ROUGE' : 'encore vert'}`);
    } finally { fs.writeFileSync(f, src); sauf.delete(f); }
  }
  const ok = rouges === MUTS.length;
  console.log(`\n${ok ? '✅' : '❌'} ${rouges}/${MUTS.length} mutations rouges`);
  process.exit(ok ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d !== '' && d != null ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.stack || e).slice(0, 500)); } };
const imp = (rel) => import('file://' + path.join(R, rel) + '?t=' + Date.now() + Math.random());

// ── Les fichiers FACTICES (aucune donnée réelle : le dépôt est public) ──────────────
const FR_ENTETES = ['ID de commande', 'ID de transaction', 'ID de conversation', 'Rôle', 'Compte', 'ID du compte', 'Adressé à', 'Pays du compte', 'État du compte',
  'Article', "Nombre d'articles", 'Titres des articles', 'Tailles', 'ID des articles', 'Prix des articles', 'URL de la photo', 'Prix', 'Devise', 'Frais de protection acheteur', 'Total',
  'Statut', 'Statut Vinted (code)', 'Étape (code)', 'Étape', 'Cycle de vie', 'Groupe de statut', 'Formulation de Vinted', 'Statut côté acheteur',
  'Livraison estimée (de)', 'Livraison estimée (à)', 'Expédiée le', 'Disponible le', 'Livrée le', 'Expédié depuis (code)', 'Expédié depuis', 'Transporteur', 'Numéro de suivi', 'Point relais', 'Adresse du point relais', 'Commandée le'];
const EN_ENTETES = ['order_id', 'transaction_id', 'conversation_id', 'role', 'account', 'account_id', 'addressed_to', 'account_country', 'account_status',
  'item', 'item_count', 'item_titles', 'sizes', 'item_ids', 'item_prices', 'photo_url', 'price', 'currency', 'buyer_protection_fee', 'total',
  'status', 'vinted_status_code', 'step_code', 'step', 'lifecycle', 'status_group', 'vinted_wording', 'buyer_status',
  'estimated_delivery_from', 'estimated_delivery_to', 'shipped_at', 'available_at', 'delivered_at', 'shipped_from_code', 'shipped_from', 'carrier', 'tracking_number', 'pickup_point', 'pickup_point_address', 'ordered_at'];
const ADRESSE_SECRETE = 'Personne Fictive 12 rue Imaginaire';
const VENDEUR_SECRET = 'pseudo_vendeur_fictif';
// Une ligne : objet → cellules dans l'ordre des en-têtes FR (les EN sont dans le même ordre).
const L = (o) => [o.cmd || '', o.tx || '', o.conv || '', o.role || 'Acheteur', o.compte || 'compte_achat_test', o.uid || '900001', ADRESSE_SECRETE, 'FR', 'actif',
  o.titre || '', o.nb || '1', o.titres || '', o.tailles || '', o.items || '', o.prixArt || '', o.photo || 'https://exemple.invalid/p.jpg', o.prix || '', o.devise == null ? 'EUR' : o.devise, o.prot || '', o.total || '',
  o.statut || '', '', '', o.etape || '', '', o.groupe || '', o.form || '', '',
  '', '', o.expediee || '', o.dispo || '', o.livree || '', 'FR', 'France', o.transp || '', o.suivi || '', o.point || '', o.adrPoint || '', o.date || '2026-11-20T09:30:00Z'];
const q = (c) => (/[",\n]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c);
const csv = (entetes, lignes) => [entetes, ...lignes].map((r) => r.map(q).join(',')).join('\r\n') + '\r\n';
const LIGNES = [
  // 1. à retirer, complet
  L({ tx: '7100000001', conv: '8100000001', items: '6100000001', titre: 'Nike Air Max 90 taille 42', prix: '45.50', prot: '2.98', total: '52.38', groupe: 'À retirer', form: 'Le colis est disponible au point relais', transp: 'Mondial Relay', suivi: 'MR00000001', point: 'Tabac Fictif', adrPoint: '1 place Inventée, 35000 Ville', dispo: '2026-11-25T08:00:00Z' }),
  // 2. et 3. deux articles au MÊME titre, deux transactions
  L({ tx: '7100000002', items: '6100000002', titre: 'Adidas Samba taille 41', prix: '60.00', total: '64.20', groupe: 'Terminées', form: 'Commande finalisée' }),
  L({ tx: '7100000003', items: '6100000003', titre: 'Adidas Samba taille 41', prix: '58.00', total: '62.10', groupe: 'En livraison', transp: 'Vinted Go', suivi: 'VG00000003' }),
  // 4. un lot de 3 articles
  L({ tx: '7100000004', items: '6100000041|6100000042|6100000043', nb: '3', titre: 'Lot de 3 paires', titres: 'Paire A|Paire B|Paire C', prix: '120.00', total: '126.50', groupe: 'Terminées', form: 'Commande finalisée' }),
  // 5. sans transaction NI article
  L({ titre: 'Sans identité', prix: '10.00' }),
  // 6. autre devise
  L({ tx: '7100000006', items: '6100000006', titre: 'Article en livres', prix: '30.00', devise: 'GBP' }),
  // 7. rôle vendeur
  L({ tx: '7100000007', items: '6100000007', titre: 'Ma vente', prix: '80.00', role: 'Vendeur' }),
  // 8. article sans transaction (identité = l'article)
  L({ items: '6100000008', titre: 'Article sans transaction', prix: '20.00', groupe: 'Préparation' }),
  // 9. même achat que le 1 (deuxième ligne de la même transaction)
  L({ tx: '7100000001', items: '6100000001', titre: 'Nike Air Max 90 taille 42', prix: '45.50', groupe: 'À retirer' }),
  // 10. devise pas dite, aucun symbole
  L({ tx: '7100000010', items: '6100000010', titre: 'Devise absente', prix: '15.00', devise: '' }),
  // 11. déjà capté par l'extension (même transaction), le suivi en plus
  L({ tx: '7100000011', items: '6100000011', titre: 'Titre du fichier', prix: '33.00', groupe: 'En livraison', transp: 'Chronopost', suivi: 'XY00000011FR' }),
];
const ROLE_EN = { Acheteur: 'buyer', Vendeur: 'seller' };
const FR = csv(FR_ENTETES, LIGNES);
const EN = csv(EN_ENTETES, LIGNES.map((r) => { const c = r.slice(); c[3] = ROLE_EN[c[3]] || c[3]; return c; }));

(async () => {
  let m, pr;
  try { m = await imp('src/importAchatsCsv.js'); pr = await imp('src/prixAchatRecu.js'); }
  catch (e) { dit(false, 'src/importAchatsCsv.js se charge', String(e && e.message || e)); console.log(`\n${ok} verts, ${ko} rouges`); process.exit(1); }

  await essaie('E', async () => {
    const fr = m.reconnaitreEntetes(m.lireCsvAchats(FR)[0]);
    const en = m.reconnaitreEntetes(m.lireCsvAchats(EN)[0]);
    const attendus = ['transaction', 'itemIds', 'role', 'compte', 'compteId', 'article', 'nbArticles', 'prix', 'devise', 'total', 'statut', 'groupe', 'formulation', 'transporteur', 'suivi', 'point', 'adressePoint', 'disponible', 'commandee', 'conversation', 'adresseA'];
    dit(attendus.every((c) => c in fr.index), 'E1 en-têtes FRANÇAIS reconnus (ID de transaction, Rôle, Formulation de Vinted, Numéro de suivi, Point relais…)', attendus.filter((c) => !(c in fr.index)));
    dit(attendus.every((c) => c in en.index), 'E2 clés ANGLAISES reconnues (transaction_id, role, vinted_wording, tracking_number, pickup_point…)', attendus.filter((c) => !(c in en.index)));
    dit(m.champDeEntete('  ÉTAPE (code) ') === 'etapeCode' && m.champDeEntete('transactionId') === 'transaction' && m.champDeEntete('Numéro de suivi') === 'suivi', 'E3 normalisation : majuscules, accents, ponctuation, camelCase');
    dit(fr.manquantes.length === 0 && en.manquantes.length === 0, 'E4 rien ne manque sur un fichier complet', [fr.manquantes, en.manquantes]);
    const peu = m.reconnaitreEntetes(['ID de transaction', 'Prix', 'Colonne inconnue']);
    dit(peu.suffisant && peu.manquantes.includes('suivi') && peu.manquantes.includes('transporteur') && peu.manquantes.includes('devise') && peu.inconnues.includes('Colonne inconnue'), 'E5 les colonnes utiles ABSENTES sont nommées (suivi, transporteur, devise…), l’inconnue aussi', peu);
    dit(!m.reconnaitreEntetes(['Article', 'Prix']).suffisant && m.reconnaitreEntetes(['Article', 'Prix']).raison === 'identite', 'E6 sans ID de transaction ni ID des articles ⇒ insuffisant (identité)');
    dit(m.reconnaitreEntetes(['ID de transaction', 'Article']).raison === 'montant', 'E7 sans Prix ni Total ⇒ insuffisant (montant)');
    dit(m.lireCsvAchats('﻿a;b\n1;2\n')[1][1] === '2' && m.lireCsvAchats('a,"b, c"\n1,"x ""y"""\n')[1][1] === 'x "y"', 'E8 CSV : BOM, « ; », guillemets et virgules dans une cellule');
  });

  let apFR, apEN;
  await essaie('L', async () => {
    apFR = m.apercuImportCsv({ rows: m.lireCsvAchats(FR), existants: {}, captes: [] });
    apEN = m.apercuImportCsv({ rows: m.lireCsvAchats(EN), existants: {}, captes: [] });
    const cles = (a) => a.recs.map((r) => r.cle).sort().join(',');
    dit(cles(apFR) === cles(apEN) && JSON.stringify(apFR.recs) === JSON.stringify(apEN.recs), 'L1 le fichier FR et le fichier EN donnent EXACTEMENT les mêmes achats', [cles(apFR), cles(apEN)]);
    dit(apFR.ecartees['sans-identite'] === 1, 'L2 une ligne sans n° de transaction ni id d’article est écartée (et comptée)', apFR.ecartees);
    dit(apFR.ecartees['autre-devise'] === 1 && apFR.devises.includes('GBP') && !apFR.recs.some((r) => r.tx === '7100000006'), 'L3 une autre devise est écartée et DITE (GBP), jamais convertie', apFR);
    dit(apFR.ecartees['devise-inconnue'] === 1 && !apFR.recs.some((r) => r.tx === '7100000010'), 'L4 une devise pas dite (ni colonne ni €) est écartée — « pas su » n’est pas « EUR »');
    dit(apFR.ventes === 1 && apEN.ventes === 1 && !apFR.recs.some((r) => r.tx === '7100000007'), 'L5 « Rôle » = vendeur ⇒ une VENTE, comptée à part, pas un achat');
    const json = JSON.stringify(apFR.recs);
    dit(!json.includes('Personne Fictive') && !json.includes('Imaginaire') && !json.includes(VENDEUR_SECRET), 'L6 « Adressé à » (nom, adresse de livraison) n’est jamais gardé');
    dit(apFR.recs.every((r) => !('pays' in r) && !('adresse' in r) && !('adresseA' in r) && !('vendeur' in r)), 'L7 ni pays ni état du compte, ni vendeur');
    dit(apFR.recs.find((r) => r.tx === '7100000001').compte === 'compte_achat_test', 'L8 le pseudo du COMPTE D’ACHAT (le sien) est gardé');
    const sx = apFR.recs.find((r) => r.cle === 'item:6100000008');
    dit(!!sx && !sx.tx, 'L9 un article sans transaction est gardé par l’identité de l’ARTICLE', apFR.recs.map((r) => r.cle));
    dit(m.centimesCsv('45.50') === 4550 && m.centimesCsv('1,250.00') === 125000 && m.centimesCsv('12,5 €') === 1250 && m.centimesCsv('abc') === null && m.centimesCsv('') === null, 'L10 montants : point décimal, milliers, « € », illisible ⇒ null (jamais 0)');
    // (10 déc., revue de logique) Une date qui n'existe pas (« 2026-02-30 ») est illisible ('') — jamais le 2 mars inventé ;
    // la forme JJ/MM/AAAA le faisait déjà, la forme ISO non.
    const faux = ['2026-02-30', '2026-02-31T10:00:00Z', '2026-04-31 10:00', '2025-02-29'].map((s) => m.dateCsv(s));
    // (10 déc., revue de logique) Un montant à 0 (« 0,00 », « -0,00 ») est un « on ne sait pas » : jamais posé comme montant
    // payé, la ligne est gardée (son identité) et son montant « à vérifier » (montré « — »), comme un montant incertain.
    const ix = m.reconnaitreEntetes(['ID de transaction', 'Prix', 'Total', 'Devise']).index;
    const l0 = m.lireLigneCsv(['7100000099', '0,00', '-0,00', 'EUR'], ix);
    const c0 = l0.rec ? m.commandeDeRec(l0.rec) : null;
    dit(!!l0.rec && l0.rec.montantIncertain === true && l0.rec.prixC == null && l0.rec.totalC == null && !!c0 && c0.price == null && c0._montantIncertain === true && c0._totalImporteC == null && m.ventilationImport(c0) === null,
      'L12 un montant lu à 0 ⇒ achat gardé, montant « à vérifier » (jamais 0,00 € posé)', JSON.stringify({ rec: l0.rec, price: c0 && c0.price, tot: c0 && c0._totalImporteC }));
    const l1 = m.lireLigneCsv(['7100000098', '45,00', '0', 'EUR'], ix);
    dit(!!l1.rec && l1.rec.montantIncertain === true && l1.rec.totalC == null, 'L13 un total à 0 à côté d’un prix lu ⇒ « à vérifier » aussi (jamais un total payé de 0)', JSON.stringify(l1.rec));
    dit(faux.every((x) => x === '') &&m.dateCsv('2028-02-29') !== '' && m.dateCsv('2026-02-28') === '2026-02-28T12:00:00.000Z', 'L11 une date ISO qui n’existe pas (30 février, 31 avril) ⇒ illisible, jamais un autre jour', faux);
  });

  await essaie('D', async () => {
    const r1 = apFR.recs.filter((r) => r.tx === '7100000001');
    dit(r1.length === 1, 'D1 deux lignes du même achat (même transaction) ⇒ UN achat');
    const samba = apFR.recs.filter((r) => r.titre === 'Adidas Samba taille 41');
    dit(samba.length === 2 && new Set(samba.map((r) => r.cle)).size === 2, 'D2 deux articles au MÊME TITRE ⇒ DEUX achats, jamais confondus');
    const d1 = m.donneesApresImport(null, apFR.recs, '2026-12-03T10:00:00Z');
    const n1 = Object.keys(d1.achats).length;
    dit(n1 === apFR.recs.length, 'D3 premier import : un enregistrement par achat', n1);
    const d2 = m.donneesApresImport(d1, apEN.recs, '2026-12-03T11:00:00Z');
    dit(d2 === undefined, 'D4 réimport du même fichier (même en anglais) : RIEN ne change, aucun doublon', d2 && Object.keys(d2.achats).length);
    const ap3 = m.apercuImportCsv({ rows: m.lireCsvAchats(FR), existants: d1.achats, captes: [] });
    dit(ap3.nouveaux === 0 && ap3.dejaImportes === apFR.recs.length, 'D5 l’aperçu d’un réimport : 0 nouveau, tous « déjà connus »', ap3);
    // Article d'abord connu par son id, puis par sa transaction.
    const a = m.donneesApresImport(null, [{ cle: 'item:6200000001', items: ['6200000001'], titre: 'X', prixC: 1000, devise: 'EUR', nb: 1 }], 't1');
    const b = m.donneesApresImport(a, [{ cle: 'tx:7200000001', tx: '7200000001', items: ['6200000001'], titre: 'X', prixC: 1000, devise: 'EUR', nb: 1 }], 't2');
    dit(b && Object.keys(b.achats).length === 1 && b.achats['tx:7200000001'] && b.achats['tx:7200000001'].tx === '7200000001', 'D6 connu par l’article, puis par la transaction ⇒ UN achat (clé de la transaction)', b && Object.keys(b.achats));
    // Une case vide ne vide rien ; un statut ne recule pas.
    const plein = { cle: 'tx:7300000001', tx: '7300000001', items: ['6300000001'], titre: 'Y', prixC: 2000, devise: 'EUR', nb: 1, suivi: 'AB123', transporteur: 'Mondial Relay', formulation: 'Commande finalisée' };
    const pauvre = { cle: 'tx:7300000001', tx: '7300000001', items: ['6300000001'], titre: 'Y', prixC: 2000, devise: 'EUR', nb: 1, formulation: 'Colis disponible au point relais' };
    const f = m.fusionnerRec(plein, pauvre);
    dit(f.suivi === 'AB123' && f.transporteur === 'Mondial Relay', 'D7 un réimport plus pauvre ne vide pas le n° de suivi ni le transporteur', f);
    dit(f.formulation === 'Commande finalisée', 'D8 un statut plus ancien (« au point relais ») ne fait pas reculer « finalisée »', f.formulation);
    const g = m.fusionnerRec(pauvre, plein);
    dit(g.formulation === 'Commande finalisée' && g.suivi === 'AB123', 'D9 un statut plus avancé met à jour', g);
    // (7 déc.) « Paiement validé » (groupe Préparation) n'est pas « livré » : le réimport « À retirer » fait avancer.
    const paye = m.lireLigneCsv(L({ tx: '7300000002', items: '6300000002', titre: 'Z', prix: '30.00', groupe: 'Préparation' }), m.reconnaitreEntetes(FR_ENTETES).index).rec;
    const dispo = m.lireLigneCsv(L({ tx: '7300000002', items: '6300000002', titre: 'Z', prix: '30.00', groupe: 'À retirer', point: 'Tabac Fictif', dispo: '2026-11-25T08:00:00Z' }), m.reconnaitreEntetes(FR_ENTETES).index).rec;
    const av = m.fusionnerRec(paye, dispo);
    dit(m.statutTexte(av) === 'Colis disponible au point relais' && m.suiviDeRec(av) && m.suiviDeRec(av).status === 'available', 'D10 « Paiement validé » puis « À retirer » : l’achat AVANCE (pas pris pour « livré »)', [m.rangStatut('Paiement validé'), m.statutTexte(av)]);
    // (7 déc.) Un litige ouvert APRÈS la livraison est enregistré ; un vieux « livré » ne l'efface pas.
    const livre = { cle: 'tx:7300000003', tx: '7300000003', items: [], titre: 'W', prixC: 1000, devise: 'EUR', nb: 1, groupe: 'Livrée' };
    const lit = { ...livre, groupe: 'Litige' };
    const dl = m.donneesApresImport(m.donneesApresImport(null, [livre], 't1'), [lit], 't2');
    dit(dl && m.statutTexte(dl.achats['tx:7300000003']) === 'Litige en cours', 'D11 « Livrée » puis « Litige » : le litige est enregistré (« À vérifier »)', dl && dl.achats);
    dit(m.statutTexte(m.fusionnerRec(lit, livre)) === 'Litige en cours', 'D12 … et un fichier plus ancien (« Livrée ») ne l’efface pas');
  });

  await essaie('C', async () => {
    const d = m.donneesApresImport(null, apFR.recs, '2026-12-03T10:00:00Z');
    const capte = { transaction_id: 7100000011, title: 'Titre capté par l’extension', price: { amount: '33.0', currency_code: 'EUR' }, status: 'Commande expédiée', date: '2026-11-19T10:00:00Z', photo: 'https://exemple.invalid/c.jpg', _acc: { vinted_user_id: 1234 } };
    const autre = { transaction_id: 7199999999, title: 'Adidas Samba taille 41', price: { amount: '60.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: '2026-11-18T10:00:00Z', _acc: { vinted_user_id: 1234 } };
    const l = m.fusionAchatsImportes([capte, autre], d.achats, { exclus: new Set() });
    const c11 = l.filter((o) => String(o.transaction_id) === '7100000011');
    dit(c11.length === 1 && c11[0].title === 'Titre capté par l’extension' && !c11[0]._importe && c11[0]._acc.vinted_user_id === 1234, 'C1 un achat déjà capté (même transaction) reste UN, garde son titre, son compte, son statut', c11);
    dit(c11[0]._suiviImporte && c11[0]._suiviImporte.suivi === 'XY00000011FR', 'C2 … et l’import complète son suivi (n° du fichier)', c11[0]);
    const avecSuivi = { ...capte, _suiviImporte: { suivi: 'DEJA', carrier: 'x' } };
    const l2 = m.fusionAchatsImportes([avecSuivi], d.achats);
    dit(l2.find((o) => String(o.transaction_id) === '7100000011')._suiviImporte.suivi === 'DEJA', 'C3 un suivi déjà là n’est pas remplacé');
    const samba = l.filter((o) => o.title === 'Adidas Samba taille 41');
    dit(samba.length === 3 && new Set(samba.map((o) => String(o.transaction_id))).size === 3, 'C4 un capté au même titre (autre transaction) n’est jamais confondu avec les importés', samba.map((o) => o.transaction_id));
    const parItem = m.fusionAchatsImportes([{ transaction_id: 7555555555, item_id: 6100000008, title: 'autre', _acc: { vinted_user_id: 1 } }], d.achats);
    dit(parItem.filter((o) => o._importe && o.item_id === '6100000008').length === 0 && parItem.length === Object.keys(d.achats).length, 'C5 un capté qui porte le même ID D’ARTICLE n’est pas doublé');
    const ex = m.fusionAchatsImportes([], d.achats, { exclus: new Set(['7100000002']) });
    dit(!ex.some((o) => String(o.transaction_id) === '7100000002'), 'C6 un achat masqué / transfert entre ses comptes n’est jamais remis par l’import');
    dit(m.fusionAchatsImportes([capte], null) .length === 1 && m.fusionAchatsImportes([capte], {}).length === 1, 'C7 ligne d’import pas lue (null) ⇒ les captés seuls, rien d’inventé');
    // (6 déc.) Le geste des appelants (Comptabilite.jsx) : vider LEUR tableau puis y verser le résultat. Aucun import ⇒ les captés restent.
    for (const imp of [{}, null]) { const out = [capte]; const f = m.fusionAchatsImportes(out, imp); out.length = 0; out.push(...f);
      dit(out.length === 1, `C8 aucun achat importé (${imp === null ? 'null' : '{}'}) : la liste captée n’est jamais vidée par la fusion`, out.length); }
  });

  await essaie('P', async () => {
    const d = m.donneesApresImport(null, apFR.recs, '2026-12-03T10:00:00Z');
    const achats = m.fusionAchatsImportes([], d.achats);
    const parTx = new Map(achats.map((a) => [String(a.transaction_id), a]));
    const sug = await imp('src/suggestionsAchat.js');
    const lotDe = (a) => sug.lotDe(a).lot || !!(a && a.lot === true);   // LA règle de l'app (`estLotPropose` : lotDe + `lot`)
    const fiches = {
      f1: { numero: '12', buyFromId: '7100000001', buyPrice: '' },
      f2: { numero: '13', buyFromId: '7100000002', buyPrice: '55' },        // SA saisie
      f4: { numero: '14', buyFromId: '7100000004', buyPrice: '' },          // un lot
    };
    const aPoser = pr.prixAPoser({ fiches, ventes: {}, achatDe: (tx) => parTx.get(String(tx)) || null, ventilationDe: (tx) => m.ventilationImport(parTx.get(String(tx)) || null), estLot: (a) => lotDe(a) });
    const p1 = aPoser.find((x) => x.cle === 'f1');
    dit(!!p1 && p1.centimes === 5238 && p1.buyPrice === '52,38', 'P1 le prix d’achat = le TOTAL payé de CET achat (52,38 €, frais compris), par son n° de transaction', aPoser);
    dit(!aPoser.some((x) => x.cle === 'f2'), 'P2 une saisie de Julien (55) n’est jamais écrasée');
    const lot = parTx.get('7100000004');
    dit(lot && lot._nbArticles === 3 && lot.lot === true && !aPoser.some((x) => x.cle === 'f4'), 'P3 un lot de 3 n’est jamais divisé : aucun prix posé', lot);
    // (29 déc.) le reçu le plus favorable (un total « juste ») : sans n° de transaction, rien n'est posé quand même.
    dit(!!parTx.get('item-6100000008') && !pr.prixDuRecu({ achat: parTx.get('item-6100000008'), ventilation: m.ventilationImport(parTx.get('item-6100000008')) || { trouve: true, somme: 'juste', paye: 5000, total: 5000, source: 'import' }, lot: false }), 'P4 sans n° de transaction, aucun prix posé seul (pas d’identité de reçu)');
    dit(m.ventilationImport({ transaction_id: '1', price: { amount: '10' } }) === null, 'P5 un achat capté (pas importé) n’a pas de « reçu » inventé');
    // (7 déc.) Sans « Total » : « Prix » avec des frais à part est l'ARTICLE SEUL, jamais posé comme reçu.
    const idx = m.reconnaitreEntetes(['ID de transaction', 'Prix', 'Devise', 'Frais de protection acheteur', 'Frais de port']).index;
    const sansTotal = (cel) => m.commandeDeRec(m.lireLigneCsv(cel, idx).rec);
    const deux = sansTotal(['7500000001', '50.00', 'EUR', '3.20', '2.89']);
    const vd = m.ventilationImport(deux);
    dit(vd && vd.paye === 5609, 'P6 sans Total, Prix + protection + port lus ⇒ le reçu = 56,09 € (jamais 50,00 € l’article seul)', vd);
    const un = sansTotal(['7500000002', '50.00', 'EUR', '3.20', '']);
    dit(m.ventilationImport(un) === null, 'P7 sans Total, un frais lu mais pas l’autre ⇒ rien de posé (jamais deviné)', m.ventilationImport(un));
    // (29 déc., revue vinted-achats n° 3) Ni Total ni colonne de frais : l'absence de colonne ne prouve pas l'absence de frais ⇒ aucun reçu.
    const idx0 = m.reconnaitreEntetes(['ID de transaction', 'Titre', 'Prix', 'Devise']).index;
    const nu = m.commandeDeRec(m.lireLigneCsv(['7500000003', 'Nike Dunk', '35.00', 'EUR'], idx0).rec);
    dit(!!nu && m.ventilationImport(nu) === null, 'P8 sans Total ni frais lus, « Prix » (35,00) n’est jamais posé comme le reçu', m.ventilationImport(nu));
  });

  await essaie('S', async () => {
    const d = m.donneesApresImport(null, apFR.recs, 't');
    const o1 = m.fusionAchatsImportes([], d.achats).find((o) => o.transaction_id === '7100000001');
    const s = o1 && o1._suiviImporte;
    dit(s && s.suivi === 'MR00000001' && s.carrier === 'Mondial Relay' && s.status === 'available' && /Tabac Fictif/.test(s.lieu), 'S1 « À retirer » : transporteur, n°, point, statut disponible', s);
    dit(o1._acc && o1._acc.vinted_user_id === '900001' && o1._importe === true && o1.conversation_id === '8100000001', 'S2 le compte d’achat (son id), la conversation, la marque « importé »', o1);
    // L'étape de l'app, extraite d'App.jsx et exécutée.
    const parser = require('@babel/parser');
    const app = require('./_source-app.cjs').sourceApp();
    const ast = parser.parse(app, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
    const code = {};
    for (const n of ast.program.body) {
      if (n.type === 'FunctionDeclaration' && ['etapeAchat', 'phaseAchat'].includes(n.id && n.id.name)) code[n.id.name] = app.slice(n.start, n.end);
      if (n.type === 'VariableDeclaration') for (const dd of n.declarations) if (dd.id && ['isAtRelayStatus'].includes(dd.id.name)) code[dd.id.name] = 'const ' + app.slice(dd.start, dd.end) + ';';
    }
    const vm = require('vm');
    const ctx = vm.createContext({ C: { muted: 'm', warn: 'w', danger: 'd', accent: 'a' }, etatColisNonRetire: () => null, ACHAT_A_RENVOYER: /retour\s+initi/i, tusDe: (o) => String((o && o.transaction_user_status) || '').toLowerCase() });
    vm.runInContext(Object.values(code).join('\n') + '\nthis.etapeAchat = etapeAchat;', ctx);
    const etape = (o) => ctx.etapeAchat(o, o._suiviImporte || null, {});
    const tous = m.fusionAchatsImportes([], d.achats);
    const de = (tx) => etape(tous.find((o) => String(o.transaction_id) === tx));
    dit(de('7100000001').step === 3, 'S3 l’étape de l’app : « À retirer »', de('7100000001'));
    dit(de('7100000002').step === 4, 'S4 « Terminées » ⇒ « Arrivé »', de('7100000002'));
    dit(de('7100000003').step === 2, 'S5 « En livraison » (sans formulation) ⇒ « En route »', de('7100000003'));
    dit(de('item-6100000008').step === 1, 'S6 « Préparation » ⇒ « Payé »', de('item-6100000008'));
    const litige = m.commandeDeRec({ cle: 'tx:1', tx: '7400000001', items: [], prixC: 100, groupe: 'Litige', nb: 1 });
    dit(etape(litige).inconnu === true, 'S7 « Litige » n’est traduit vers rien d’inventé (« À vérifier »)', etape(litige));
  });

  await essaie('W', async () => {
    const lc = await imp('src/ligneCas.js');
    const appels = [];
    const faux = async (url, o) => { appels.push((o && o.method) || 'GET'); return { ok: false, status: 500, json: async () => null, text: async () => '' }; };
    const r = await lc.modifierLigneCas({ base: 'https://x.invalid', id: m.LIGNE_IMPORT, entetes: (h) => ({ ...(h || {}) }), modifier: (a) => m.donneesApresImport(a, apFR.recs), fetch: faux });
    dit(r && r.ok === false && r.raison === 'lecture' && !appels.some((x) => x !== 'GET'), 'W1 lecture ratée ⇒ RIEN n’est écrit (ni POST ni PATCH)', appels);
    const app = lire('src/App.jsx');
    dit(/async function ecrireAchatsImportes\(recs\)[\s\S]{0,400}modifierLigneCas\(\{[^}]*id: LIGNE_IMPORT[^}]*estampille: withOwner[\s\S]{0,120}donneesApresImport\(actuel, recs\)/.test(app), 'W2 l’écriture : lire-fusionner-réécrire (modifierLigneCas, withOwner, donneesApresImport)');
    dit(/select=achats:data->achats/.test(app) && /if \(!r\.ok\) return null;/.test(app.slice(app.indexOf('function lireAchatsImportes'), app.indexOf('function lireAchatsImportes') + 900)), 'W3 la lecture est PROJETÉE et rend null (pas su) sur un échec');
    const cpt = lire('src/ecrans/Comptabilite.jsx');
    // (12 déc., chiffres-alignes) la fusion passe par LA règle des achats qui comptent (`achatsRetenus`, src/achatsRetenus.js), qui
    // appelle `fusionAchatsImportes` avec les mêmes exclus (transferts + masqués) — le registre la lit aussi.
    dit(cpt.includes("const f = achatsRetenus(out, { ventesTx: soldTxns, masques: masquesA, importes: imp });"), 'W4 la liste des achats lus reçoit les importés (sans transferts ni masqués)');
    dit(cpt.includes('|| o._suiviImporte || null'), 'W5 le suivi importé sert quand aucun colis relié ne le dit');
    dit(cpt.includes(': ventilationImport(importesParTx.get(String(tx)) || null); };'), 'W6 le reçu importé sert la règle du prix');
    dit(/fusionAchatsImportes\(out, imp, \{ exclus: achatsMasques\(\)(?:, liensKops)? \}\)/.test(cpt), 'W7 « Relier un achat » propose aussi les achats importés');
    dit(/onImporter=\{\(\)=>setImportCsvOuvert\(true\)\}/.test(cpt) && /data-aso-ouvrir="importer"/.test(lire('src/AchatsOutils.jsx')), 'W8 Achats → menu → « Importer »');
    dit(/importe: !!o\._importe/.test(cpt) && /l\.importe && !l\.via \? tr\('aic\.pastille'\)/.test(lire('src/natif/ecrans/AchatsTableau.jsx')), 'W9 la ligne d’un achat importé le dit (« importé ») ; lu sur un outil, c’est W10');
    dit(/marqueArticle: l\.via === 'kops' \|\| l\.via === 'souk' \? <span[^>]*data-achat-logo=\{l\.via\}><LogoSite site=\{l\.via\}[^>]*nom=\{/.test(lire('src/natif/ecrans/AchatsTableau.jsx')), 'W10 un achat lu sur un outil porte SON logo, nommé (jamais rien, jamais « importé »)');
    const textes = ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/importAchatsCsv.js`)).join('\n') + lire('src/composants/ImportAchatsCsv.jsx');
    dit(!/kops|v-?tools|vtools/i.test(textes), 'W10 aucun nom d’outil tiers dans un texte visible');
    const fr = (await imp('src/i18n/langues/fr/importAchatsCsv.js')).default;
    dit(fr['aic.phrase'] === "Importer les achats d'un autre outil (fichier CSV)", 'W11 l’écran dit « Importer les achats d’un autre outil (fichier CSV) »');
  });

  console.log(`\n${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
