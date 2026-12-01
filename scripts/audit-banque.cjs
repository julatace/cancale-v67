// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE RELEVÉ BANCAIRE ET LE RAPPROCHEMENT (28 nov., lot banque-factures)
//         node scripts/audit-banque.cjs [--mutation=NOM]   ·   --prouve (chaque mutation doit rougir)
// ═══════════════════════════════════════════════════════════════════════════
// Exécute src/banque/releve.js et src/banque/rapprochement.js sur des relevés
// INVENTÉS (le dépôt est public : aucune donnée réelle) :
//   L1. sept formes de CSV (BNP, Crédit Agricole en Windows-1252 avec préambule
//       et libellé sur deux lignes, Société Générale avec une ligne en USD,
//       Boursorama, LCL sans en-tête, une banque en ligne à virgules, une à
//       tabulations, une à barres verticales) + OFX + QIF (jour/mois et
//       mois/jour) + CAMT.053 : chaque mouvement au bon jour, au bon centime,
//       dans le bon sens ;
//   L2. « rien lu » ≠ « rien » : un PDF, un tableur, des colonnes inconnues ⇒
//       ok:false et une raison, jamais une liste vide ;
//   L3. une autre devise est écartée et dite, jamais convertie ;
//   D1. deux mouvements identiques dans UN fichier restent deux ; deux relevés
//       qui se chevauchent ne comptent rien deux fois ; le même fichier déposé
//       deux fois est refusé ; retirer un relevé garde ce qu'un autre a apporté ;
//   R1. une proposition unique est juste (bonne plateforme, bon montant, bonne
//       fenêtre) ; RIEN n'est relié sans le clic ;
//   R2. 50 virements Vinted du même montant face à 50 retraits du même montant
//       la même semaine ⇒ aucune proposition unique, aucune liaison ;
//   R3. un virement sans plateforme dans le libellé n'est jamais proposé ; une
//       vente Vinted n'est jamais un versement bancaire (seuls les retraits) ;
//   R4. versements « pas sus » ⇒ rien proposé, et dit ;
//   R5. le clic relie ; la date du virement devient l'encaissement, la date du
//       versement NE CHANGE PAS ; un versement ne se relie pas deux fois ;
//   R6. dépenses : proposées face aux achats, même règle d'unicité.
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');

const RACINE = path.join(__dirname, '..');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.split('=')[1] : null; };
const MUTATIONS = {
  retraitDouble: ['rapprochement.js', 'poser(uid, x.ref || x.entity_id || x.id, x.montant', 'poser(uid, x.id || x.entity_id, x.montant'],
  rangs: ['releve.js', "id: `b${h32(k)}${r > 1 ? '_' + r : ''}`", 'id: `b${h32(k)}`'],
  empreinte: ['releve.js', "if (deja) return { refus: 'deja', le: deja.at, nom: deja.nom };", ''],
  sens: ['releve.js', 'else if (de != null && de !== 0) c = -Math.abs(de);', 'else if (de != null && de !== 0) c = Math.abs(de);'],
  devise: ['releve.js', "if (amt[1] !== 'EUR') { ignorees.push({ n, raison: `autre devise (${amt[1]}) — jamais convertie` }); return; }", ''],
  unicite: ['rapprochement.js', 'else if (c.length === 1 && (inverseV.get(c[0].id) || []).length === 1) recettes.proposes.push', 'else if (c.length >= 1) recettes.proposes.push'],
  plateforme: ['rapprochement.js', 'if (memePlateforme && c.plateforme !== memePlateforme) return false;', ''],
  fenetre: ['rapprochement.js', 'FENETRE_VERSEMENT = Object.freeze({ avant: 1, apres: 7 })', 'FENETRE_VERSEMENT = Object.freeze({ avant: 400, apres: 400 })'],
  autoLien: ['rapprochement.js', "    else if (c.length === 1 && (inverseV.get(c[0].id) || []).length === 1) recettes.proposes.push({ ligne: l, versement: c[0] });", "    else if (c.length === 1 && (inverseV.get(c[0].id) || []).length === 1) { recettes.relies.push({ ligne: l, versement: c[0] }); encaissements.set(c[0].id, l.date); }"],
  doubleLien: ['rapprochement.js', "    if (Object.entries(liens).some(([k, x]) => k !== id && x && x.versement === geste.versement)) return undefined;\n", ''],
  venteVinted: ['rapprochement.js', "l.plateforme && l.plateforme !== 'Vinted' && l.ts", 'l.plateforme && l.ts'],
};

async function charger(mutation) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-banque-'));
  for (const f of ['releve.js', 'rapprochement.js']) {
    let s = fs.readFileSync(path.join(RACINE, 'src', 'banque', f), 'utf8');
    if (mutation && MUTATIONS[mutation][0] === f) {
      if (!s.includes(MUTATIONS[mutation][1])) throw new Error(`mutation ${mutation} : texte introuvable (le banc ne mesure plus la règle)`);
      s = s.replace(MUTATIONS[mutation][1], MUTATIONS[mutation][2]);
    }
    fs.writeFileSync(path.join(tmp, f), s);
  }
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const R = await import(pathToFileURL(path.join(tmp, 'releve.js')).href);
  const P = await import(pathToFileURL(path.join(tmp, 'rapprochement.js')).href);
  return { R, P };
}

// ── LES RELEVÉS INVENTÉS ────────────────────────────────────────────────────
const utf8 = (s, bom = false) => { const b = Buffer.from(s, 'utf8'); return new Uint8Array(bom ? Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), b]) : b); };
const cp1252 = (s) => { const out = []; for (const ch of s) { const c = ch.codePointAt(0); out.push(c === 0x20ac ? 0x80 : c < 256 ? c : 0x3f); } return new Uint8Array(out); };
const F = {
  bnp: utf8('Date opération;Libellé court;Type opération;Libellé opération;Montant opération en euro\r\n02/11/2026;VIR SEPA RECU;Virement;VIR SEPA RECU /DE EBAY S.A.R.L. /MOTIF PAYOUT 5512;1 045,30\r\n03/11/2026;CB CAFE;Carte;CB CAFE DU PORT 02/11;-3,50\r\n03/11/2026;CB CAFE;Carte;CB CAFE DU PORT 02/11;-3,50\r\n04/11/2026;PRLV;Prélèvement;PRLV SEPA FREE MOBILE;-19,99\r\n', true),
  ca: cp1252('Téléchargement du 28/11/2026\r\n\r\nCompte de Dépôt carte n° XXXXXXXX0000\r\nSolde au 27/11/2026 1 234,56 €\r\n\r\nDate;Libellé;Débit euros;Crédit euros;\r\n05/11/2026;"VIREMENT EN VOTRE FAVEUR\r\nVINTED UAB RETRAIT";;42,00;\r\n06/11/2026;"PAIEMENT PAR CARTE\r\nVINTED ACHAT 05/11";35,90;;\r\n07/11/2026;"CARTE X0000 BOULANGERIE CRÉTEIL";4,20;;\r\n'),
  sg: utf8('="0001234567";Compte courant;\r\nDate de l\'opération;Libellé;Détail de l\'écriture;Montant de l\'opération;Devise\r\n08/11/2026;VIR RECU LEBONCOIN;DE: LEBONCOIN PAIEMENT REF 778;60,00;EUR\r\n09/11/2026;CARTE X1234 AMAZON US;ACHAT USD;-25,00;USD\r\n10/11/2026;CARTE X1234 SNEAKERS STORE;PAIEMENT;-89,00;EUR\r\n'),
  bourso: utf8('dateOp;dateVal;label;category;categoryParent;supplierFound;amount;comment;accountNum;accountLabel;accountbalance\r\n2026-11-11;2026-11-11;"VIR VESTIAIRE COLLECTIVE";"Virements reçus";"Entrées d\'argent";"vestiaire";"120,00";;"00012345";"BoursoBank";"1 500,00"\r\n2026-11-12;2026-11-12;"CARTE 11/11/26 TABAC";"Tabac";"Vie quotidienne";"";"-6,40";;"00012345";"BoursoBank";"1 493,60"\r\n'),
  lcl: utf8('13/11/2026;-15,00;Carte;;;CB PARKING GARE\r\n14/11/2026;80,00;Virement;;;VIR EBAY MARKETPLACES\r\n15/11/2026;-2,10;Carte;;;CB CAFE\r\n'),
  revolut: utf8('Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\r\nTRANSFER,Current,2026-11-15 10:00:00,2026-11-16 09:12:00,"Payment from Vinted, UAB",33.50,0.00,EUR,COMPLETED,500.00\r\nCARD_PAYMENT,Current,2026-11-16 12:00:00,2026-11-16 12:01:00,Courses,-12.30,0.00,EUR,COMPLETED,487.70\r\n'),
  tab: utf8('Date\tLibellé\tMontant(EUROS)\r\n17/11/2026\tVIREMENT DE VINTED\t21,00\r\n18/11/2026\tACHAT CB LA POSTE\t-7,40\r\n'),
  pipe: utf8('Date|Counterparty name|Amount|Currency\r\n19/11/2026|EBAY S.A R.L|27.00|EUR\r\n20/11/2026|URSSAF|-150.00|EUR\r\n'),
  ofx: utf8('OFXHEADER:100\r\nDATA:OFXSGML\r\nVERSION:102\r\n\r\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><CURDEF>EUR<BANKTRANLIST>\r\n<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261121<TRNAMT>55.00<FITID>A1<NAME>VIR VINTED<MEMO>RETRAIT PORTE-MONNAIE</STMTTRN>\r\n<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261122120000<TRNAMT>-9.99<FITID>A2<NAME>CB NETFLIX &amp; CO</STMTTRN>\r\n<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261122<TRNAMT>-9.99<FITID>A3<NAME>CB NETFLIX &amp; CO</STMTTRN>\r\n</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>\r\n'),
  qif: utf8('!Type:Bank\r\nD23/11/2026\r\nT64,00\r\nPVIR LEBONCOIN\r\n^\r\nD24/11/2026\r\nT-5,00\r\nPCB KIOSQUE\r\n^\r\n'),
  qifUs: utf8('!Type:Bank\nD11/25/2026\nT10.00\nPEBAY PAYOUT\n^\nD11/02/2026\nT-1.00\nPFEE\n^\n'),
  camt: utf8('<?xml version="1.0" encoding="UTF-8"?><Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.02"><BkToCstmrStmt><Stmt><Ntry><Amt Ccy="EUR">70.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><Sts>BOOK</Sts><BookgDt><Dt>2026-11-25</Dt></BookgDt><AcctSvcrRef>REF-1</AcctSvcrRef><NtryDtls><TxDtls><RltdPties><Dbtr><Nm>VINTED UAB</Nm></Dbtr></RltdPties><RmtInf><Ustrd>Retrait</Ustrd></RmtInf></TxDtls></NtryDtls></Ntry><Ntry><Amt Ccy="EUR">12.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts>PDNG</Sts><BookgDt><Dt>2026-11-26</Dt></BookgDt></Ntry><Ntry><Amt Ccy="GBP">5.00</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts>BOOK</Sts><BookgDt><Dt>2026-11-26</Dt></BookgDt></Ntry><Ntry><Amt Ccy="EUR">18.50</Amt><CdtDbtInd>DBIT</CdtDbtInd><Sts>BOOK</Sts><BookgDt><Dt>2026-11-27</Dt></BookgDt><NtryDtls><TxDtls><RltdPties><Cdtr><Nm>BOUTIQUE</Nm></Cdtr></RltdPties></TxDtls></NtryDtls></Ntry></Stmt></BkToCstmrStmt></Document>'),
};

async function run(mutation) {
  const { R, P } = await charger(mutation);
  const ko = [];
  const dit = (ok, m) => { if (!ok) ko.push(m); };
  const lire = (k) => R.lireReleve(F[k], k + '.csv');
  const a = (r) => r.ok ? r.lignes.map((l) => `${l.date} ${l.centimes}`).join(' | ') : 'KO:' + r.raison;
  const attendu = (k, s) => { const r = lire(k); dit(a(r) === s, `L1 ${k} : ${a(r)} ≠ ${s}`); return r; };

  // L1
  const bnp = attendu('bnp', '2026-11-02 104530 | 2026-11-03 -350 | 2026-11-03 -350 | 2026-11-04 -1999');
  dit(bnp.encodage === 'utf-8' && bnp.separateur === ';' && bnp.banque === 'BNP Paribas', 'L1 bnp : encodage/séparateur/banque');
  dit(/EBAY/.test(bnp.lignes[0].libelle), 'L1 bnp : libellé long gardé');
  const ca = attendu('ca', '2026-11-05 4200 | 2026-11-06 -3590 | 2026-11-07 -420');
  dit(ca.encodage === 'windows-1252' && /CRÉTEIL/.test(ca.lignes[2].libelle) && /VINTED UAB/.test(ca.lignes[0].libelle), 'L1 ca : Windows-1252 et libellé sur deux lignes');
  const sg = attendu('sg', '2026-11-08 6000 | 2026-11-10 -8900');
  dit(sg.ignorees.some((x) => /USD/.test(x.raison)), 'L3 sg : la ligne USD est écartée ET dite');
  attendu('bourso', '2026-11-11 12000 | 2026-11-12 -640');
  const lcl = attendu('lcl', '2026-11-13 -1500 | 2026-11-14 8000 | 2026-11-15 -210');
  dit(lcl.sansEntete === true && /EBAY/.test(lcl.lignes[1].libelle), 'L1 lcl : colonnes reconnues par leur contenu');
  const rev = attendu('revolut', '2026-11-16 3350 | 2026-11-16 -1230');
  dit(rev.separateur === ',', 'L1 revolut : séparateur virgule');
  attendu('tab', '2026-11-17 2100 | 2026-11-18 -740');
  dit(lire('tab').separateur === '\t', 'L1 tab : tabulation');
  attendu('pipe', '2026-11-19 2700 | 2026-11-20 -15000');
  const ofx = attendu('ofx', '2026-11-21 5500 | 2026-11-22 -999 | 2026-11-22 -999');
  dit(ofx.format === 'ofx' && ofx.lignes[1].libelle === 'CB NETFLIX & CO' && new Set(ofx.lignes.map((l) => l.id)).size === 3, 'L1 ofx : entités et FITID');
  const qif = attendu('qif', '2026-11-23 6400 | 2026-11-24 -500');
  dit(qif.ordreDatesSuppose === false && qif.ordreDates === 'jm', 'L1 qif : « 23/11 » prouve jour/mois');
  const qifAmb = R.lireReleve(utf8('!Type:Bank\nD02/11/2026\nT1,00\nPX\n^\n'), 'a.qif');
  dit(qifAmb.ok && qifAmb.ordreDatesSuppose === true && qifAmb.lignes[0].date === '2026-11-02', 'L1 qif ambigu : jour/mois supposé ET dit');
  attendu('qifUs', '2026-11-02 -100 | 2026-11-25 1000');
  const camt = attendu('camt', '2026-11-25 7000 | 2026-11-27 -1850');
  dit(camt.ignorees.some((x) => /attente/.test(x.raison)) && camt.ignorees.some((x) => /GBP/.test(x.raison)), 'L1/L3 camt : attente et GBP écartées et dites');
  dit(/VINTED UAB/.test(camt.lignes[0].libelle), 'L1 camt : nom du débiteur');
  // Montants difficiles
  for (const [x, c] of [['1 234,56', 123456], ['1.234,56', 123456], ['1,234.56', 123456], ['-12,30', -1230], ['12,30-', -1230], ['(4,00)', -400], ['+5', 500], ['12.3', 1230], ['1 000,00 €', 100000], ['abc', null], ['12,345', null], ['', null]]) dit(R.lireMontant(x) === c, `L1 montant « ${x} » ⇒ ${R.lireMontant(x)} (attendu ${c})`);
  for (const [x, d] of [['31/12/2026', '2026-12-31'], ['31/02/2026', null], ['2026-11-02T10:00:00Z', '2026-11-02'], ['02.11.26', '2026-11-02'], ['20261102', '2026-11-02']]) dit(R.lireDate(x) === d, `L1 date « ${x} » ⇒ ${R.lireDate(x)}`);

  // L2
  const pdf = R.lireReleve(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), 'x.pdf');
  dit(pdf.ok === false && /PDF/.test(pdf.raison), 'L2 PDF ⇒ refus dit');
  const xl = R.lireReleve(new Uint8Array([0x50, 0x4b, 3, 4]), 'x.xlsx');
  dit(xl.ok === false && /Excel/.test(xl.raison), 'L2 xlsx ⇒ refus dit');
  const inc = R.lireReleve(utf8('Nom;Prénom\nDupont;Jean\n'), 'x.csv');
  dit(inc.ok === false && inc.raison && !Array.isArray(inc.lignes), 'L2 colonnes inconnues ⇒ ok:false, jamais []');
  dit(R.lireReleve(new Uint8Array([]), 'v.csv').ok === false, 'L2 vide ⇒ ok:false');

  // D1
  dit(bnp.lignes.filter((l) => l.centimes === -350).length === 2, 'D1 deux cafés identiques restent deux');
  let f1 = R.fusionnerReleve(null, bnp, { maintenant: Date.UTC(2026, 10, 28) });
  dit(f1.data && f1.data.lignes.length === 4 && f1.ajoutees === 4, 'D1 premier relevé rangé');
  // Un second export qui chevauche : les deux cafés + un nouveau mouvement.
  const bnp2 = R.lireReleve(utf8('Date opération;Libellé court;Type opération;Libellé opération;Montant opération en euro\r\n03/11/2026;CB CAFE;Carte;CB CAFE DU PORT 02/11;-3,50\r\n03/11/2026;CB CAFE;Carte;CB CAFE DU PORT 02/11;-3,50\r\n05/11/2026;CB;Carte;CB PHARMACIE;-8,00\r\n'), 'bnp2.csv');
  const f2 = R.fusionnerReleve(f1.data, bnp2);
  dit(f2.data && f2.data.lignes.length === 5 && f2.ajoutees === 1 && f2.dejaLa === 2, `D1 chevauchement : ${f2.data && f2.data.lignes.length} lignes (attendu 5)`);
  const f3 = R.fusionnerReleve(f2.data, R.lireReleve(F.bnp, 'bnp-encore.csv'));
  dit(f3.refus === 'deja', 'D1 le même fichier deux fois ⇒ refusé');
  const sansPremier = R.retirerReleve(f2.data, bnp.empreinte);
  dit(sansPremier && sansPremier.lignes.length === 3 && sansPremier.lignes.filter((l) => l.centimes === -350).length === 2, 'D1 retirer un relevé garde ce que l’autre a apporté');

  // ── RAPPROCHEMENT ──────────────────────────────────────────────────────────
  const mk = (lignes) => ({ lignes: R.avecIdentites(lignes), liens: {} });
  const ebayV = [{ id: 'ebay:111', plateforme: 'eBay', centimes: 4530, jour: '2026-11-03' }, { id: 'ebay:222', plateforme: 'eBay', centimes: 9000, jour: '2026-11-03' }];
  const vint = [{ id: 'vinted-payout:1:p9', plateforme: 'Vinted', centimes: 4530, jour: '2026-11-03' }];
  const rel1 = mk([{ date: '2026-11-05', centimes: 4530, libelle: 'VIR EBAY S.A.R.L.' }, { date: '2026-11-05', centimes: 4530, libelle: 'VIR M. DUPONT' }, { date: '2026-11-30', centimes: 9000, libelle: 'VIR EBAY' }]);
  const r1 = P.rapprocher({ releve: rel1, versements: [...ebayV, ...vint], achats: [] });
  dit(r1.recettes.proposes.length === 1 && r1.recettes.proposes[0].versement.id === 'ebay:111', 'R1 proposition unique juste (eBay, pas le retrait Vinted du même montant)');
  dit(r1.recettes.relies.length === 0 && r1.encaissements.size === 0, 'R1 rien n’est relié sans son clic');
  dit(r1.recettes.nonReconnus.length === 1, 'R3 un virement sans plateforme n’est pas proposé');
  dit(r1.recettes.sansVersement.some((x) => x.ligne.centimes === 9000), 'R1 hors fenêtre (27 j après) ⇒ sans versement, pas proposé');

  // R2 : 50 virements identiques
  const L50 = [], V50 = [];
  for (let i = 0; i < 50; i++) { L50.push({ date: `2026-11-${String(10 + (i % 5)).padStart(2, '0')}`, centimes: 2000, libelle: 'VIREMENT VINTED' }); V50.push({ id: `vinted-payout:7:${i}`, plateforme: 'Vinted', centimes: 2000, jour: `2026-11-${String(9 + (i % 5)).padStart(2, '0')}` }); }
  const r2 = P.rapprocher({ releve: mk(L50), versements: V50, achats: [] });
  dit(r2.recettes.proposes.length === 0 && r2.recettes.relies.length === 0 && r2.recettes.plusieurs.length === 50, `R2 50 identiques : ${r2.recettes.proposes.length} proposés, ${r2.recettes.plusieurs.length} « plusieurs » (attendu 0 / 50)`);
  dit(new Set(r2.recettes.plusieurs.map((x) => x.ligne.id)).size === 50, 'R2 les 50 virements restent 50 mouvements distincts');

  // R3 : une vente Vinted n'est jamais un versement bancaire
  const autres = P.versementsAutresDe([{ id: 'vinted:9', plateforme: 'Vinted', ts: Date.UTC(2026, 10, 3, 12), eur: 45.3 }, { id: 'lbc:1', plateforme: 'Leboncoin', ts: Date.UTC(2026, 10, 3, 12), eur: 60 }]);
  dit(autres.length === 1 && autres[0].id === 'lbc:1' && autres[0].centimes === 6000, 'R3 versementsAutresDe : Vinted écarté, Leboncoin en centimes');
  const pv = P.versementsVintedDe({ billing: [{ id: 'harvest_42_billing', il: [{ entity_type: 'payout', entity_id: 'p1', amount: { amount: '42.0', currency_code: 'EUR' }, date: '2026-11-04T08:00:00+01:00', pending: false }, { entity_type: 'payout', entity_id: 'p2', amount: { amount: '10', currency_code: 'EUR' }, date: '2026-11-04T08:00:00+01:00', pending: true }, { entity_type: 'payout', entity_id: 'p3', amount: { amount: '10', currency_code: 'GBP' }, date: '2026-11-04' }, { entity_type: 'transaction', amount: { amount: '99' }, date: '2026-11-04' }] }], releves: null });
  dit(pv.length === 1 && pv[0].centimes === 4200 && pv[0].jour === '2026-11-04', 'R3 retraits Vinted : en attente, GBP et ventes écartés');
  dit(P.versementsVintedDe({ billing: null, releves: null }) === null, 'R4 retraits pas lus ⇒ null');
  // R3b (30 nov., fiabilite-donnees) : la MÊME réponse du porte-monnaie est rangée deux fois par l'extension — telle quelle
  // dans `harvest_{uid}_billing` (`id` = n° de la ligne, `entity_id` = le retrait) et, réduite, dans
  // `harvest_{uid}_releve_{mois}` (`id` = n° de la ligne, `ref` = le retrait : background.js `ligneReleve`). UN retrait.
  const brutes = [{ id: 503, entity_type: 'payout', entity_id: 850705781, amount: { amount: '54.0', currency_code: 'EUR' }, date: '2026-11-05T12:00:00Z', pending: false }];
  const reduites = [{ id: '503', date: '2026-11-05T12:00:00Z', montant: 54, devise: 'EUR', quoi: 'payout', ref: '850705781' }];
  const deux = P.versementsVintedDe({ billing: [{ id: 'harvest_42_billing', il: brutes }], releves: [{ id: 'harvest_42_releve_2026-11', l: reduites }] });
  dit(deux.length === 1 && deux[0].centimes === 5400, 'R3b un retrait rangé dans le porte-monnaie ET dans le relevé du mois = UN versement', JSON.stringify(deux.map((x) => x.id)));
  const rel3b = { lignes: [{ id: 'b1', date: '2026-11-07', centimes: 5400, libelle: 'VIR SEPA VINTED' }], liens: {} };
  const r3b = P.rapprocher({ releve: rel3b, versements: deux, achats: [] });
  dit(r3b.recettes.proposes.length === 1 && r3b.recettes.plusieurs.length === 0 && r3b.recettes.versementsSansVirement.length === 0, 'R3b ⇒ une proposition unique, aucun faux « versement sans virement »');

  // R4
  const r4 = P.rapprocher({ releve: rel1, versements: null, achats: null });
  dit(r4.recettes.proposes.length === 0 && r4.recettes.versementsPasSus === true && r4.recettes.sansVersement.every((x) => x.raison === 'pasSu'), 'R4 versements pas sus ⇒ rien proposé, dit');

  // R5 : le clic
  const idEbay = r1.recettes.proposes[0].ligne.id;
  const apres = P.appliquerGeste(rel1, { relier: idEbay, versement: 'ebay:111' }, { maintenant: Date.UTC(2026, 10, 28) });
  const r5 = P.rapprocher({ releve: apres, versements: [...ebayV, ...vint], achats: [] });
  dit(r5.recettes.relies.length === 1 && r5.encaissements.get('ebay:111') === '2026-11-05', 'R5 relié par le clic ⇒ encaissement = date du virement');
  dit(ebayV[0].jour === '2026-11-03' && r5.recettes.relies[0].versement.jour === '2026-11-03', 'R5 la date du versement ne change pas');
  const autreId = rel1.lignes[2].id;
  dit(P.appliquerGeste(apres, { relier: autreId, versement: 'ebay:111' }) === undefined, 'R5 un versement ne se relie pas à deux virements');
  dit(P.appliquerGeste(apres, { relier: 'inconnu', versement: 'ebay:222' }) === undefined, 'R5 un mouvement inconnu ne se relie pas');
  const delie = P.appliquerGeste(apres, { delier: idEbay });
  dit(delie && !delie.liens[idEbay], 'R5 délier');
  const orph = P.rapprocher({ releve: apres, versements: [], achats: [] });
  dit(orph.recettes.liensOrphelins.length === 1 && orph.recettes.relies.length === 0, 'R5 versement disparu ⇒ « à vérifier », pas effacé');

  // R6 : dépenses
  const achats = [{ id: 'vinted:500', centimes: 3590, jour: '2026-11-05', fournisseur: 'Vinted' }, { id: 'hors:a', centimes: 8900, jour: '2026-11-09' }, { id: 'hors:b', centimes: 8900, jour: '2026-11-10' }];
  const relD = mk([{ date: '2026-11-06', centimes: -3590, libelle: 'CB VINTED' }, { date: '2026-11-10', centimes: -8900, libelle: 'CB SNEAKERS STORE' }, { date: '2026-11-10', centimes: -1999, libelle: 'PRLV FREE' }]);
  const r6 = P.rapprocher({ releve: relD, versements: [], achats });
  dit(r6.depenses.proposes.length === 1 && r6.depenses.proposes[0].achat.id === 'vinted:500', 'R6 dépense proposée face à SON achat');
  dit(r6.depenses.plusieurs.length === 1 && r6.depenses.plusieurs[0].n === 2, 'R6 deux achats possibles ⇒ « plusieurs », rien pré-choisi');
  dit(r6.depenses.relies.length === 0, 'R6 rien relié sans clic');
  const A50 = [], D50 = [];
  for (let i = 0; i < 50; i++) { A50.push({ id: `vinted:${1000 + i}`, centimes: 2500, jour: '2026-11-12' }); D50.push({ date: '2026-11-13', centimes: -2500, libelle: 'CB VINTED' }); }
  const r7 = P.rapprocher({ releve: mk(D50), versements: [], achats: A50 });
  dit(r7.depenses.proposes.length === 0 && r7.depenses.plusieurs.length === 50, 'R6 50 achats identiques ⇒ aucune proposition unique');

  return ko;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    let bon = true;
    for (const m of Object.keys(MUTATIONS)) {
      let ko; try { ko = await run(m); } catch (e) { ko = ['erreur ' + e.message]; }
      console.log(`${ko.length ? 'ROUGE' : 'VERT (mauvais)'}  --mutation=${m}${ko.length ? '  · ' + ko[0] : ''}`);
      if (!ko.length) bon = false;
    }
    console.log(bon ? '\nPROUVÉ : chaque mutation rougit.' : '\nÉCHEC : une mutation passe.');
    process.exit(bon ? 0 : 1);
  }
  const m = arg('mutation');
  const ko = await run(m);
  if (ko.length) { console.log(`✗ audit-banque${m ? ' (mutation ' + m + ')' : ''} : ${ko.length} écart(s)`); ko.forEach((x) => console.log('  · ' + x)); process.exit(1); }
  console.log('✓ audit-banque : relevés (11 formats, 2 encodages, 4 séparateurs), doublons, rapprochement (50 identiques, aucun lien sans clic)');
})();
