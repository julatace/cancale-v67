// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU 29 NOV. — « HIER LE SCAN N'A PAS MARCHÉ SUR UN COLIS COLISSIMO » (lot achats-plus).
//  Récit : docs/passation/2026-11-29-achats-plus.md. Données INVENTÉES au bon FORMAT (le dépôt est public).
//
//  MESURÉ (lecture seule, formes seulement, 29 nov.) : ses deux bordereaux Colissimo (11 et 26 nov.) ont
//  `suivi` ET `suiviPdf` VIDES alors que l'e-mail dit « *N° de suivi :* 6B… » (ID13 Colissimo) : aucun
//  enregistrement ne portait le n°, le scan ne pouvait rien trouver. Et le DataMatrix d'une étiquette (champs
//  séparés par GS / espaces) n'était jamais fouillé.
//
//  S · ce que dit un code (src/scanColis.js `lireCodeColis`), pour chaque réseau : Colissimo (ID13 seul, dans un
//      DataMatrix à séparateurs, dans un Code 128 long, GeoLabel), La Poste S10 « …FR », Chronopost, Mondial
//      Relay, UPS, DPD, GLS (11 chiffres), Vinted Go ; deux n° dans un code ⇒ rien ; EAN d'une boîte ⇒ rien.
//  R · l'identité (src/scanUniversel.js `reconnaitre`) : 50 achats au MÊME titre, le DataMatrix de l'un ⇒ LUI ;
//      un code d'une forme non nommée ÉGAL à un n° rangé ⇒ ce colis ; un début, une fin, le titre ⇒ rien.
//  A · l'arrivée (src/arriveeAchat.js `achatDuRetraitScan`) : le même DataMatrix ⇒ SON achat.
//  E · la vraie route des e-mails (api/email-inbound.js, exécutée) : « *N° de suivi :* 6B… » ⇒ `suivi` rangé.
//  P · la règle du PDF (api/_lib/transporteur-pdf.js) : l'ID13 imprimé ⇒ `suiviPdf` ; deux ⇒ rien ; et les
//      étiquettes Colissimo décidées SANS n° sous la règle d'avant sont relues UNE fois.
//  B · branchements : le scanner cherche dans les étiquettes le n° LU (pas la chaîne du code) ; la vente porte le
//      n° lu sur SON étiquette.
//
//  `--src <dossier>` : les règles d'un autre arbre (le code d'avant : il doit rougir).
//  `--prouve` : chaque MUTATION (une règle réaffaiblie) doit rendre l'audit ROUGE.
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
  ['src/scanColis.js', "const champs = brut.split(/[^A-Z0-9]+/).filter((c) => c.length >= 13);", "const champs = /^[A-Z0-9]+$/.test(brut) ? [brut] : [];", 'S : le DataMatrix à séparateurs n’est plus fouillé'],
  ['src/scanColis.js', "if (L.length !== 1) return null;", "if (!L.length) return null;", 'S : deux n° dans un code ⇒ le premier'],
  ['src/scanColis.js', "['colissimo', /(?=([6-9][A-Z]\\d{11}))/g, () => 'colissimo'],", "", 'S : l’ID13 Colissimo n’est plus cherché dans un code'],
  ['src/scanUniversel.js', "else if (n.length >= 8 && n.length <= 40 && !estEanBoite(texte)) {", "else if (false) {", 'R : un code non nommé égal à un n° rangé n’est plus reconnu'],
  ['src/scanColis.js', "  return s === lu.suivi;\n}", "  return s === lu.suivi || s.startsWith(lu.suivi) || lu.suivi.startsWith(s);\n}", 'R : un début de n° relie'],
  ['api/email-inbound.js', "if (!data.suivi) { const c = all.match(/N[°ºo]?\\s*de\\s*suivi[\\s:*_]*([5-9][A-Z]\\d{11})(?![0-9A-Z])/); if (c) data.suivi = c[1]; }", "", 'E : l’ID13 de l’e-mail du bordereau n’est plus lu'],
  ['api/_lib/transporteur-pdf.js', "return cands.length === 1 && FORME_COLISSIMO_PDF.test(cands[0]) ? cands[0] : '';", "return cands.length >= 1 ? cands[0] : '';", 'P : deux ID13 dans le PDF ⇒ le premier'],
  ['api/_lib/transporteur-anciens.js', "|| colissimoSansNumero(pdfTx) ||", "||", 'P : l’étiquette Colissimo sans n° n’est jamais relue'],
  ['src/ScannerRetrouver.jsx', "chercherCodeSources(codeE, S.chercheurs)", "chercherCodeSources(code, S.chercheurs)", 'B : la chaîne entière du code cherchée dans les étiquettes'],
];
function prouver() {
  let rouges = 0;
  for (const [f, a, b, quoi] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scan-coli-mut-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
    try { fs.symlinkSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json')); } catch (_) {}
    try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
    const p = path.join(tmp, f);
    const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log(`❌ mutation introuvable (${f}) : ${quoi}`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    fs.rmSync(tmp, { recursive: true, force: true });
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${quoi} » ⇒ ${rouge ? 'ROUGE (attendu)' : 'reste vert (le contrôle ne la voit pas)'}`);
  }
  console.log(`\n--prouve : ${rouges}/${MUTATIONS.length} mutations rougissent`);
  process.exit(rouges === MUTATIONS.length ? 0 : 1);
}

// Un S10 à clé juste (UPU : poids 8 6 4 2 3 5 9 7).
const cleS10 = (h) => { const P = [8, 6, 4, 2, 3, 5, 9, 7]; let t = 0; for (let i = 0; i < 8; i++) t += Number(h[i]) * P[i]; const c = 11 - (t % 11); return c === 10 ? 0 : c === 11 ? 5 : c; };
const s10 = (a, h, b) => `${a}${h}${cleS10(h)}${b}`;
const GS = '\x1d';

(async () => {
  if (PROUVE) return prouver();
  const S = await imp('src/scanColis.js');
  const U = await imp('src/scanUniversel.js');
  const AR = await imp('src/arriveeAchat.js');
  const L = (x) => (S.lireCodeColis ? S.lireCodeColis(x) : undefined);
  const vaut = (x, tr, suivi) => { const r = L(x); return !!r && r.suivi === suivi && (tr === undefined || r.transporteur === tr); };

  // ════════ S. CE QUE DIT UN CODE ════════
  const ID13 = '6B' + '20261129042';                 // inventé : chiffre 6-9, lettre, 11 chiffres
  const ID13b = '8R' + '00012345678';
  dit(vaut(ID13, 'colissimo', ID13), 'S1 Colissimo : l’ID13 seul (Code 128 de l’étiquette) ⇒ ce n°');
  dit(vaut('6B 2026 1129 042', 'colissimo', ID13), 'S2 Colissimo : l’ID13 tapé par groupes ⇒ le même n°');
  // DataMatrix d'une étiquette Colissimo : la forme exacte n'est pas publiée ⇒ plusieurs mises en page plausibles.
  const dm1 = `FR${GS}75015${GS}${ID13}${GS}0450${GS}250${GS}20261128`;
  const dm2 = `%0075015 11 6B 2026112904 250 | ${ID13} | POIDS 0,45 KG | 20261128`;
  const dm3 = `0075015${ID13}0450250`;
  dit(vaut(dm1, 'colissimo', ID13), 'S3 DataMatrix Colissimo (champs séparés par GS) ⇒ l’ID13 qu’il contient', L(dm1));
  dit(vaut(dm2, 'colissimo', ID13), 'S4 DataMatrix Colissimo (espaces et « | ») ⇒ l’ID13 qu’il contient', L(dm2));
  dit(vaut(dm3, 'colissimo', ID13), 'S5 Code 128 long (code postal + ID13 + poids collés) ⇒ l’ID13', L(dm3));
  const geo = '%' + '0075015' + '11' + '8R' + '0001234567' + '019' + '250';
  dit(vaut(geo, 'colissimo', '8R0001234567') && L(geo).sansCle === true, 'S6 GeoLabel Colissimo (28 caractères) ⇒ l’ID13 sans sa clé (inchangé)');
  const poste = s10('LA', '20261129', 'FR');
  dit(vaut(poste, undefined, poste), 'S7 La Poste international S10 « …FR » (clé juste) ⇒ ce n°');
  dit(vaut(`LETTRE SUIVIE${GS}${poste}${GS}75015`, undefined, poste), 'S8 S10 La Poste posé dans un DataMatrix ⇒ ce n°', L(`LETTRE SUIVIE${GS}${poste}${GS}75015`));
  const chrono = s10('XW', '20261129', 'TS');
  dit(vaut(chrono, 'chronopost', chrono), 'S9 Chronopost XW…TS ⇒ ce n°');
  dit(vaut(`CHR|75015|${chrono}|1,2KG`, 'chronopost', chrono), 'S10 Chronopost dans un DataMatrix à séparateurs ⇒ ce n°', L(`CHR|75015|${chrono}|1,2KG`));
  dit(vaut('55' + '29112026' + '0101' + '000000004242', 'mondialrelay', '29112026'), 'S11 Mondial Relay 26 chiffres ⇒ chiffres 3 à 10 (inchangé)');
  dit(vaut('29112026', 'mondialrelay', '29112026'), 'S12 Mondial Relay 8 chiffres (inchangé)');
  dit(vaut('1Z2026W11290420001', 'ups', '1Z2026W11290420001'), 'S13 UPS « 1Z » (inchangé)');
  dit(vaut(`[)>\x1e01${GS}96${GS}75015${GS}1Z2026W11290420001${GS}UPSN\x1e\x04`, 'ups', '1Z2026W11290420001'), 'S14 UPS MaxiCode ISO 15434 (inchangé)');
  const dpd = '%' + '0075015' + '05202611290420' + '327' + '250';
  dit(vaut(dpd, 'dpd', '05202611290420'), 'S15 DPD GeoLabel ⇒ ses 14 chiffres (inchangé)');
  dit(vaut('20261129042', null, '20261129042'), 'S16 GLS / Colissimo international : 11 chiffres ⇒ le n°, transporteur pas deviné', L('20261129042'));
  dit(vaut('VGS2026112904201', 'vinted', 'VGS2026112904201'), 'S17 Vinted Go « VGS » (inchangé)');
  dit(L(`${ID13}${GS}${ID13b}`) === null, 'S18 deux ID13 dans un code ⇒ rien (jamais le premier)', L(`${ID13}${GS}${ID13b}`));
  dit(L(`${ID13}${GS}${chrono}`) === null, 'S19 un ID13 et un S10 dans un code ⇒ rien');
  dit(L('3614272225718') === null, 'S20 EAN-13 d’une boîte ⇒ rien');
  dit(L('ADRESSE 12 RUE DES LILAS 75015 PARIS POIDS 450') === null, 'S21 un code long sans n° distinctif ⇒ rien (un code postal ne se devine pas)');

  // ════════ R. L'IDENTITÉ : 50 achats au même titre ════════
  const achats = Array.from({ length: 50 }, (_, i) => ({ sorte: 'achat', cle: 'a:' + (90000000 + i), titre: 'Nike Air Force 1 blanche 42', suivis: ['6B' + String(20261129000 + i)] }));
  const cible = achats[37];
  const dmCible = `FR${GS}75015${GS}${cible.suivis[0]}${GS}0450${GS}250`;
  const rr = U.reconnaitre ? U.reconnaitre(dmCible, { enregistrements: achats, camera: true }) : null;
  dit(!!rr && rr.etat === 'un' && rr.trouve.cle === cible.cle, 'R1 50 achats au MÊME titre : le DataMatrix de l’un ⇒ LUI, jamais un autre', rr && { etat: rr.etat, cle: rr.trouve && rr.trouve.cle });
  // Relais Colis / réseau étranger : forme que VRM ne sait pas nommer, rangée telle quelle (lue par l'extension ou l'e-mail).
  const autre = [{ sorte: 'achat', cle: 'a:91000001', titre: 'Nike Air Force 1 blanche 42', suivis: ['RC20261129XK'] }, { sorte: 'achat', cle: 'a:91000002', titre: 'Nike Air Force 1 blanche 42', suivis: ['RC20261129XL'] }];
  const r2 = U.reconnaitre ? U.reconnaitre('RC20261129XK', { enregistrements: autre, camera: true }) : null;
  dit(!!r2 && r2.etat === 'un' && r2.trouve.cle === 'a:91000001', 'R2 Relais Colis (forme non nommée) ÉGAL à un n° rangé ⇒ ce colis', r2 && r2.etat);
  const r3 = U.reconnaitre ? U.reconnaitre('RC20261129X', { enregistrements: autre, camera: true }) : null;
  const r4 = U.reconnaitre ? U.reconnaitre('Nike Air Force 1 blanche 42', { enregistrements: autre, camera: false }) : null;
  dit(!!r3 && r3.etat !== 'un' && r3.etat !== 'plusieurs' && !!r4 && r4.etat !== 'un' && r4.etat !== 'plusieurs', 'R3 un DÉBUT de n°, ou le titre tapé ⇒ jamais un colis', [r3 && r3.etat, r4 && r4.etat]);
  const r5 = U.reconnaitre ? U.reconnaitre('3614272225718', { enregistrements: [{ sorte: 'achat', cle: 'a:1', suivis: ['3614272225718'] }], camera: true }) : null;
  dit(!!r5 && r5.etat === 'ean', 'R4 une boîte (EAN) lue par la caméra reste une boîte', r5 && r5.etat);

  // ════════ A. L'ARRIVÉE ════════
  const ra = AR.achatDuRetraitScan ? AR.achatDuRetraitScan(dmCible, L(dmCible), achats) : null;
  dit(!!ra && ra.etat === 'un' && ra.trouve.cle === cible.cle, 'A1 au point relais : le DataMatrix ⇒ SON achat (l’écran d’arrivée propose son N°)', ra && ra.etat);
  const ra2 = AR.achatDuRetraitScan ? AR.achatDuRetraitScan('RC20261129XK', L('RC20261129XK'), autre) : null;
  dit(!!ra2 && ra2.etat === 'un' && ra2.trouve.cle === 'a:91000001', 'A2 arrivée : une forme non nommée ÉGALE à un n° rangé ⇒ cet achat', ra2 && ra2.etat);
  const ra3 = AR.achatDuRetraitScan ? AR.achatDuRetraitScan('ZZ99999999ZZ', L('ZZ99999999ZZ'), achats) : null;
  dit(!!ra3 && ra3.etat === 'aucun', 'A3 un code inconnu ⇒ « aucun » (l’écran dit « À vérifier » et le geste)', ra3 && ra3.etat);

  // ════════ E. LA VRAIE ROUTE DES E-MAILS ════════
  try {
    const { fauxInbound } = require(path.join(__dirname, '_faux-inbound.cjs'));
    const F = fauxInbound(RACINE);
    const tx = '4455667788';
    const corps = ['Bonjour banc_vendeur,', '', 'Ton bordereau d’envoi est prêt.', '*Article :* Nike Air Force 1 blanche 42', '*Format du colis :* Petit', '*Poids du colis :* 450.0 g', `*N° de suivi :* ${ID13} `, '*À envoyer avant le :* 03/12/2026 23:59', `N° de transaction : ${tx}`].join('\n');
    const res = await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: 'Bordereau d’envoi pour Nike Air Force 1 blanche 42', text: corps,
      attachments: [{ filename: `Bordereau-Vinted-${tx}.pdf`, contentType: 'application/pdf', contentB64: Buffer.from('%PDF-1.4 banc').toString('base64') }] });
    const l = F.base.get(`${F.A}|email_bord_${tx}`);
    dit(res.code === 200 && !!l && l.suivi === ID13, 'E1 e-mail du bordereau Colissimo (« *N° de suivi :* 6B… ») ⇒ `suivi` rangé', { code: res.code, suivi: l && l.suivi });
    F.vider();
    const tx2 = '4455667799';
    const corps2 = corps.replace(tx, tx2).replace(ID13, s10('XW', '20261129', 'TS'));
    await F.recoit({ from: 'Vinted <no-reply@vinted.fr>', subject: 'Bordereau d’envoi pour Nike Air Force 1 blanche 42', text: corps2,
      attachments: [{ filename: `Bordereau-Vinted-${tx2}.pdf`, contentType: 'application/pdf', contentB64: Buffer.from('%PDF-1.4 banc').toString('base64') }] });
    const l2 = F.base.get(`${F.A}|email_bord_${tx2}`);
    dit(!!l2 && l2.suivi === s10('XW', '20261129', 'TS'), 'E2 le même e-mail en gras pour Chronopost ⇒ son n° (deux lettres) rangé aussi', l2 && l2.suivi);
  } catch (e) { dit(false, 'E la route des e-mails s’exécute', String(e && e.stack || e).slice(0, 300)); }

  // ════════ P. LA RÈGLE DU PDF ════════
  const P = await imp('api/_lib/transporteur-pdf.js');
  const T = await imp('api/_lib/transporteur-anciens.js');
  const pdf1 = `COLISSIMO\nExpéditeur banc\n${ID13.slice(0, 2)} ${ID13.slice(2, 6)} ${ID13.slice(6, 10)} ${ID13.slice(10)}\n75015 PARIS`;
  dit(!!P.decisionTexteBordereau && P.decisionTexteBordereau(pdf1).t === 'colissimo' && P.decisionTexteBordereau(pdf1).s === ID13, 'P1 étiquette Colissimo : l’ID13 imprimé (groupes espacés) ⇒ `suiviPdf`', P.decisionTexteBordereau && P.decisionTexteBordereau(pdf1));
  const pdf2 = `COLISSIMO\n${ID13}\n${ID13b}`;
  dit(!!P.decisionTexteBordereau && P.decisionTexteBordereau(pdf2).s === '', 'P2 deux ID13 dans le PDF ⇒ aucun n° (jamais le premier)');
  if (T.candidatsPdf) {
    const b = { id: 'email_bord_20261126001', tx: '20261126001', pdfLu: 'ok', transporteur: 'colissimo', suivi: '', tp: 'colissimo', sp: '', recu: '2026-11-26T16:00:00Z' };
    const c1 = T.candidatsPdf([b], [], {});
    const c2 = T.candidatsPdf([b], [], { pdf: { '20261126001': { t: 'colissimo', g: 3 } } });
    const c3 = T.candidatsPdf([{ ...b, sp: ID13 }], [], {});
    const c4 = T.candidatsPdf([b], [], { pdf: { '20261126001': { t: 'colissimo' } } });
    dit(c1.length === 1 && c4.length === 1 && c2.length === 0 && c3.length === 0, 'P3 une étiquette Colissimo décidée SANS n° sous la règle d’avant est relue UNE fois (puis plus, ni si le n° est connu)', [c1.length, c4.length, c2.length, c3.length]);
  } else dit(false, 'P3 candidatsPdf exporté');

  // ════════ B. BRANCHEMENTS ════════
  const sr = sansCommentaires(lire('src/ScannerRetrouver.jsx'));
  dit(/const codeE = lu && normaliserCode\(lu\.suivi\)\.length >= CODE_MIN \? normaliserCode\(lu\.suivi\) : code;/.test(sr) && /chercherCodeSources\(codeE, S\.chercheurs[,)]/.test(sr), 'B1 dans les étiquettes, le scanner cherche le n° LU (l’ID13), pas la chaîne entière du code');
  const cp = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/suivis: \[\.\.\.new Set\(\[b && b\.suivi, b && b\.suiviPdf, sEt\]\.filter\(Boolean\)\)\]/.test(cp), 'B2 une vente porte aussi le n° lu sur SON étiquette (règle du PDF)');

  console.log(`\n${ko ? '❌' : '✅'} audit-scan-colissimo : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
