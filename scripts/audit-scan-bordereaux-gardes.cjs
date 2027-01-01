#!/usr/bin/env node
// LE SCAN DES BORDEREAUX DE VENTE (1er janv. 2027, lot v22-scan) — Julien : « ça ne reconnaît pas le bordereau Chronopost,
// Mondial Relay et Colissimo ». Formes MESURÉES sur de vrais bordereaux, n° INVENTÉS. Exécute les vrais modules.
//   G1 le grand code Chronopost (GeoLabel « 2 lettres + 12 chiffres ») ⇒ SA vente, jamais une voisine, jamais si la clé est fausse
//   G2 le grand code Colissimo et le code Mondial Relay : inchangés
//   G3 les codes gardés : égalité exacte, deux ventes ⇒ les deux, lien / adresse / code court jamais gardés
//   G4 l'indexation : à expédier d'abord, jamais deux fois, « pas su » ⇒ rien ; un PDF retiré n'efface pas ses codes
//   G5 une lecture ratée n'écrit rien ; deux appareils ne s'effacent pas
//   G6 l'écran : bordereau sans vente lue reconnu, codes gardés cherchés AVANT les images
//   --mutation : chaque règle réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const MUT = [
  ['grand code Chronopost oublié', 'src/scanColis.js', "if (/^[A-Z]{2}\\d{12}$/.test(p) && cleS10(p.slice(2, 10)) === Number(p[10]))", 'if (false)'],
  ['code carré pas demandé', 'src/lecteurCodesOptions.js', "'QRCode', 'Aztec',", "'QRCode',"],
  ['deux n° dans le code carré', 'src/scanColis.js', "partiels.size === 1", "partiels.size"],
  ['clé Chronopost pas vérifiée', 'src/scanColis.js', " && cleS10(p.slice(2, 10)) === Number(p[10]))", ')'],
  ['début au lieu d’égal', 'src/scanColis.js', "s.slice(0, 11) === lu.suivi;", "s.slice(0, 6) === lu.suivi.slice(0, 6);"],
  ['un lien gardé', 'src/codesEtiquettes.js', " && /^[%]?[A-Za-z0-9 .\\-]+$/.test(s)", ''],
  ['pas su = rien', 'src/codesEtiquettes.js', "if (!I) return [];   // pas su", "if (false) return [];   // pas su"],
  ['relu sans fin', 'src/codesEtiquettes.js', " && !Array.isArray(I[c.tx]))", ')'],
  ['les codes d’avant effacés', 'src/codesEtiquettes.js', "c = { ...(obj(d.c) || {}) }", 'c = {}'],
  ['bordereau sans vente ignoré', 'src/ecrans/Comptabilite.jsx', "const x = enregBordSeul(tx, b); if (x.suivis.length) E.push(x);", ''],
];
if (process.argv.includes('--mutation')) {
  let ko = 0;
  for (const [nom, f, a, b] of MUT) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'scan-gardes-')); fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true }); fs.mkdirSync(path.join(d, 'api')); fs.cpSync(path.join(R, 'api', '_lib'), path.join(d, 'api', '_lib'), { recursive: true }); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
    const t = fs.readFileSync(path.join(d, f), 'utf8'); if (!t.includes(a)) { console.log('❌ ancre introuvable : ' + nom); ko++; continue; }
    fs.writeFileSync(path.join(d, f), t.replace(a, b));
    let rouge = false; try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: d }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'vue' : 'PAS vue'}`); if (!rouge) ko++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  process.exit(ko ? 1 : 0);
}
let ok = 0, ko = 0; const dit = (c, q, d) => { c ? ok++ : ko++; console.log(`${c ? '✅' : '❌'} ${q}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
(async () => {
  const S = await import('file://' + path.join(R, 'src/scanColis.js')), C = await import('file://' + path.join(R, 'src/codesEtiquettes.js'));
  const s10 = (pre, huit, pays) => pre + huit + S.cleS10(huit) + pays;
  const A = s10('XW', '12345678', 'TS'), B = s10('XW', '12345679', 'TS'), Z = s10('ZW', '12345678', 'TS');
  const geo = (n) => '%0035400' + n.slice(0, 11) + '248' + '346' + '901';
  const V = [{ sorte: 'vente', cle: 'v:1', suivis: [A] }, { sorte: 'vente', cle: 'v:2', suivis: [B] }, { sorte: 'vente', cle: 'v:3', suivis: [Z] }, { sorte: 'vente', cle: 'v:4', suivis: ['6B12345678901'] }, { sorte: 'vente', cle: 'v:5', suivis: ['82579787'] }];
  for (const [n, cle] of [[A, 'v:1'], [B, 'v:2'], [Z, 'v:3']]) { const r = S.retrouverColis(geo(n), V); dit(r.etat === 'un' && r.trouve.cle === cle && r.lu.transporteur === 'chronopost', `G1 grand code Chronopost ⇒ ${cle}`, r); }
  const faux = A.slice(0, 10) + ((Number(A[10]) + 1) % 10) + A.slice(11);
  dit(S.lireCodeColis(geo(faux)) === null, 'G1 clé fausse ⇒ rien');
  dit(S.retrouverColis(geo(s10('XW', '12345670', 'TS')), V).etat === 'aucun', 'G1 un n° inconnu ⇒ aucun (jamais le voisin)');
  dit(S.retrouverColis(geo(A), [{ sorte: 'vente', cle: 'v:1', suivis: [A] }, { sorte: 'achat', cle: 'a:9', suivis: [A.slice(0, 11) + 'JF'] }]).etat === 'plusieurs', 'G1 même n°, deux pays ⇒ la liste');
  dit(S.retrouverColis('%0035400116B1234567890801250', V).trouve?.cle === 'v:4', 'G2 grand code Colissimo ⇒ sa vente');
  dit(S.retrouverColis('56825797870101234567890123', V).trouve?.cle === 'v:5', 'G2 code Mondial Relay ⇒ sa vente');
  const az = (...ch) => '[)>\x1e01\x1d02' + ['0035400', '250', '346', ...ch, 'EXPL', '1/1'].join('\x1d') + '\x1e\x04';
  dit(S.retrouverColis(az(A.slice(0, 11) + '248'), V).trouve?.cle === 'v:1', 'G2 code carré Chronopost ⇒ sa vente');
  dit(S.retrouverColis(az('116B1234567890'), V).trouve?.cle === 'v:4', 'G2 code carré Colissimo ⇒ sa vente');
  dit(S.lireCodeColis(az(A.slice(0, 11) + '248', B.slice(0, 11) + '248')) === null, 'G2 deux n° dans le code carré ⇒ rien');
  dit((await import('file://' + path.join(R, 'src/lecteurCodesOptions.js'))).OPTIONS_LECTEUR.formats.includes('Aztec'), 'G2 le lecteur cherche le code carré');
  const ix = { 100001: [geo(A), 'H1004520249000001'], 100002: ['H1004520249000002'], 100003: ['H1004520249000002'], 100004: [] };
  const o = { extraire: S.lireCodeColis };
  dit(JSON.stringify(C.ventesDuCode(ix, 'H1004520249000001', o)) === '["100001"]', 'G3 code gardé ⇒ sa vente');
  dit(C.ventesDuCode(ix, 'H1004520249000002', o).length === 2, 'G3 deux ventes ⇒ les deux');
  dit(C.ventesDuCode(ix, 'H100452024900000', o).length === 0 && C.ventesDuCode(null, 'H1004520249000001', o).length === 0, 'G3 un début, ou pas su ⇒ rien');
  const g = C.codesGardables(['https://www.exemple.fr/suivi?n=12345678', 'M. Exemple, 1 rue du Port, 35000', '1234', geo(A), A, A]);
  dit(JSON.stringify(g) === JSON.stringify([geo(A), A]), 'G3 ni lien, ni adresse, ni code court gardés', g);
  const cands = [{ tx: '100010', pdfMail: 'a', t: 5 }, { tx: '100011', pdfCapte: 'b', t: 1, aFaire: true }, { tx: '100001', pdfMail: 'c', t: 9 }, { tx: '100004', pdfMail: 'd', t: 9 }, { tx: '100012', t: 9 }];
  dit(JSON.stringify(C.aIndexer(cands, ix).map((x) => x.tx)) === '["100011","100010"]', 'G4 à expédier d’abord, déjà lu (même vide) et sans PDF jamais', C.aIndexer(cands, ix).map((x) => x.tx));
  let nul = 'x'; try { nul = C.aIndexer(cands, null).length; } catch (_) { nul = 'plante'; }
  dit(nul === 0, 'G4 pas su ⇒ rien lu', nul);
  const d1 = C.ajouterCodes({ v: 1, c: ix }, { 100010: [A], 100001: [] });
  dit(d1 && d1.c[100001].length === 2 && d1.c[100010][0] === A && C.ajouterCodes({ v: 1, c: ix }, { 100001: [] }) === undefined, 'G4 ajouter n’efface jamais un code d’avant', d1 && Object.keys(d1.c));
  // G5 : une base en mémoire, comparer-et-échanger.
  let ligne = { v: 1, c: { 100001: [A] }, rev: 3 }, ecrit = 0, panne = false, course = true;
  const rep = (st, j) => ({ ok: st < 400, status: st, json: async () => j, text: async () => '' });
  const f = async (u, x = {}) => { if (!x.method) { if (panne) return rep(500, {}); return rep(200, [{ data: JSON.parse(JSON.stringify(ligne)) }]); }
    if (course) { course = false; ligne = { ...ligne, c: { ...ligne.c, 100099: [B] }, rev: 4 }; return rep(200, []); }
    const m = /rev=eq\.(\d+)/.exec(u); if (!m || Number(m[1]) !== ligne.rev) return rep(200, []); ligne = JSON.parse(x.body).data; ecrit++; return rep(200, [{ id: C.ID_CODES }]); };
  const M = { base: 'https://b', entetes: () => ({}), fetch: f };
  await C.rangerCodes(M, { 100010: [Z] });
  dit(ecrit === 1 && ligne.c[100001] && ligne.c[100099] && ligne.c[100010][0] === Z, 'G5 deux appareils : rien d’effacé', Object.keys(ligne.c));
  panne = true; const avant = JSON.stringify(ligne); const r5 = await C.rangerCodes(M, { 100011: [B] });
  dit(!r5.ok && JSON.stringify(ligne) === avant && (await C.lireCodesRanges({ base: 'https://b', entetes: () => ({}) }, f)) === null, 'G5 lecture ratée ⇒ rien écrit, « pas su »');
  const ec = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8');
  dit(/for \(const \[tx, b\] of Object\.entries\(bordsParTxn\)\) \{ if \(lues\.has\(tx\)\) continue; const x = enregBordSeul\(tx, b\); if \(x\.suivis\.length\) E\.push\(x\);/.test(ec), 'G6 bordereau dont la vente n’est pas lue : reconnu');
  const i1 = ec.indexOf('ventesDuCode(await lireCodes()'), i2 = ec.indexOf('chercherCodeDansEtiquettes(code, cands');
  dit(i1 > 0 && i2 > i1, 'G6 les codes gardés sont cherchés avant les images');
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
