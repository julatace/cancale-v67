#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  UN POINT = UNE CARTE, MÊME QUAND SES E-MAILS L'ÉCRIVENT AUTREMENT (19 déc.)
//  Julien : le même casier Vinted Go en deux cartes, sous deux noms, « c'est les mêmes codes de retrait » ; puis, à un
//  autre casier, un pull et un colis en deux cartes : « c'était censé être au même endroit ».
//  Deux causes mesurées (lecture seule) :
//   A. Vinted Go écrit DEUX e-mails pour UN colis, chacun sous SON n° (VGS… et le n° Vinted), au MÊME code, et le suivi
//      de CHACUN des deux n° donne le MÊME identifiant de point : deux n° ⇒ `fusionnerParCode` ne fondait pas, et
//      chaque e-mail décrit le lieu à moitié (le nom d'un côté, le code postal de l'autre) ⇒ deux cartes, même code.
//      Correctif : `memeColisDeuxNumeros` (même code + même transporteur + même identifiant de point lu pour chaque n°)
//      et `lieuReuni` (la même ligne d'adresse écrite des deux côtés) — src/retraitPreuves.js ; la fusion de l'app
//      garde le nom de l'article (`artTitle`) de l'autre moitié.
//   B. Un e-mail qui ne nomme le point que par SA RUE (« RUE …, VILLE, CP ») alors que le transporteur de CE n° dit
//      « CONSIGNE PICKUP <ENSEIGNE> », même code postal : le point se nommait de sa rue (2e carte). Correctif :
//      `nommeParLeTransporteur` (src/relaisColis.js), appelé par `lieuCompleteParTransporteur`.
//  Jamais par ressemblance : deux n° sans identifiant de point commun, deux transporteurs, deux comptes, un e-mail qui a
//  déjà un nom, un autre code postal, une autre rue ⇒ rien ne change (deux colis, deux points).
//  `--prouve` : réaffaiblit chaque correction (une copie de src/), chacune doit rendre ROUGE.
//  §6.1 : lancé sur l'arbre d'avant (AUDIT_RACINE=<arbre>), il est rouge.
//  Données INVENTÉES (le dépôt est public) : aucun nom, code, n° ni adresse réels.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { sourceApp } = require('./_source-app.cjs');

const MUTATIONS = {
  'deux-numeros-jamais': ['src/retraitPreuves.js', "      if (typeof numerosDuMemeColis !== 'function') continue;", '      continue;'],
  'point-id-ignore': ['src/retraitPreuves.js', '  if (!pa || pa !== pb) return false;', ''],
  'lieu-pas-reuni': ['src/retraitPreuves.js', '  return essai(la, lb) || essai(lb, la);', '  return null;'],
  'titre-perdu': ['src/ecrans/Comptabilite.jsx', '  const artTitle = m.artTitle || s.artTitle || null;', '  const artTitle = m.artTitle || null;'],
  'transporteur-ne-nomme-pas': ['src/relaisColis.js', '  { const n = nommeParLeTransporteur(base, tr); if (n) return n; }', ''],
  'autre-cp-accepte': ['src/relaisColis.js', '  if (cps.length !== 1 || !trCp || cps[0] !== trCp) return null;', '  if (!trCp) return null;'],
};
if (process.argv.includes('--prouve')) {
  let ok = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-meme-point-'));
    try {
      fs.cpSync(path.join(R, 'src'), path.join(t, 'src'), { recursive: true });
      fs.cpSync(path.join(R, 'package.json'), path.join(t, 'package.json'));
      fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
      const src = fs.readFileSync(path.join(t, f), 'utf8');
      if (!src.includes(de)) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${f}`); continue; }
      fs.writeFileSync(path.join(t, f), src.replace(de, vers));
      const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8' });
      const rouges = (r.stdout.match(/^❌/gm) || []).length;
      const tombe = r.status !== 0 && rouges > 0;
      if (tombe) ok++;
      console.log(`${tombe ? '✅' : '❌'} mutation ${nom} : ${tombe ? `rouge (${rouges})` : 'reste VERT'}`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(`\n${ok}/${n} mutations rendent l'audit rouge.`);
  process.exit(ok === n ? 0 : 1);
}

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String(e && e.message || e).slice(0, 200)); } };
const importer = (p) => import('file://' + path.join(R, p));

// Les règles de l'app extraites du texte de l'app (App.jsx avec ses écrans recollés), exécutées dans un vm.
function chargeApp(noms, injecte) {
  const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
  const src = sourceApp(R);
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const t = {};
  for (const n of ast.program.body) {
    if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id && noms.includes(d.id.name)) t[d.id.name] = 'const ' + src.slice(d.start, d.end) + ';';
  }
  const ctx = { ...injecte }; vm.createContext(ctx);
  for (const nom of noms) { if (!t[nom]) { ctx['__absent_' + nom] = true; continue; } try { vm.runInContext(t[nom] + `\nthis.${nom}=${nom};`, ctx); } catch (e) { ctx['__err_' + nom] = e.message; } }
  return ctx;
}

(async () => {
  const P = await importer('src/retraitPreuves.js');
  const RC = await importer('src/relaisColis.js');
  const VR = await importer('src/villeRelais.js');
  let inj = { memePoint: VR.memePoint, completudeLieu: VR.completudeLieu, lieuReuni: P.lieuReuni, colisKey: (x) => (x && (x.suivi || x.id)) || '' };
  try { const sr = await importer('src/sourcesRetrait.js'); inj.codeLuDeLigne = sr.codeLuDeLigne; } catch (_) {}
  try { const qr = await importer('api/_lib/qr-retrait.js'); inj.urlQrDuColis = qr.urlQrDuColis; } catch (_) {}
  const app = chargeApp(['URL_PAS_UN_QR', 'codeRetrait', 'URL_QR_CERTAIN', 'qrEnHttps', 'qrImage', 'titleCasePR', 'TYPE_LIEU', 'cleanLieuCorps', 'cleanLieu', 'scoreLigneRetrait', 'fusionLignesMemeSuivi'], inj);
  dit(typeof app.fusionLignesMemeSuivi === 'function' && typeof app.cleanLieu === 'function', 'les règles de l’app (fusion de deux lignes, lieu) sont exécutables', app.__err_fusionLignesMemeSuivi || '');
  const lieuDe = (raw) => { const cl = app.cleanLieu(raw); return { lieuNom: cl.nom || '', lieuAdresse: cl.adresse || '' }; };
  const suiviDe = (t) => t.suivi || '';
  const codeDe = (t) => t.code || '';
  // L'écran : chaque ligne « à retirer » → une entrée de `pointsARetirer` (nom, adresse, sorte, code), comme les cartes de Colis.
  const points = (lignes, tpm = new Map()) => RC.pointsARetirer({ colis: lignes.map((t) => {
    const lu = RC.lieuCompleteParTransporteur(lieuDe(t.lieu), tpm.get(t.suivi) || null, Date.parse(t.receivedAt || '') || null);
    return { id: 'e:' + t.suivi, nom: lu.lieuNom, adresse: lu.lieuAdresse, transporteur: t.carrier, sorte: t.consigne ? 'consigne' : 'comptoir', code: t.code, titre: t.artTitle || '' };
  }) }).points;

  // ── A. Vinted Go : deux e-mails, deux n°, le même code, le même point chez le transporteur ────────────────────────
  const consigne = () => ({ id: 'email_track_vinted_VGS0000000000001', suivi: 'VGS0000000000001', carrier: 'vinted', account: 'compte_test', status: 'available', code: 'C10001',
    lieu: 'Consigne Vinted Go, Épicerie Test, Le Hameau', qrUrl: 'https://banc.test/qr_codes/A?email_code=X', consigne: true, receivedAt: '2026-12-18T11:53:00Z' });
  const vinted = () => ({ id: 'email_track_vinted_1790000000000001', suivi: '1790000000000001', carrier: 'vinted', account: 'compte_test', status: 'available', code: 'C10001',
    lieu: 'Le Hameau, Villetest-sur-Mer, 99001', artTitle: 'Baskets Test 42', consigne: true, receivedAt: '2026-12-18T11:38:00Z' });
  const tpmA = new Map([['VGS0000000000001', { carrier: 'vinted', etat: 'disponible', pointId: '900001', lieuVille: 'Villetest-sur-Mer' }], ['1790000000000001', { carrier: 'vinted', etat: 'disponible', pointId: '900001', lieuVille: 'Villetest-sur-Mer' }]]);
  const pid = (tpm) => (t) => ((tpm.get(t.suivi) || {}).pointId) || '';
  const fondre = (L, tpm) => P.fusionnerParCode(L, { codeDe, suiviDe, score: app.scoreLigneRetrait, fusion: app.fusionLignesMemeSuivi,
    numerosDuMemeColis: (a, b) => (typeof P.memeColisDeuxNumeros === 'function' ? P.memeColisDeuxNumeros(a, b, { pointIdDe: pid(tpm) }) : false) });

  await essaie('A. Vinted Go : deux n° du même colis', async () => {
    dit(typeof P.memeColisDeuxNumeros === 'function', 'A src/retraitPreuves.js exporte memeColisDeuxNumeros');
    const L = fondre([consigne(), vinted()], tpmA);
    dit(L.length === 1, 'A même code + même identifiant de point lu pour CHACUN des deux n° ⇒ UN colis', `${L.length} ligne(s)`);
    const t = L[0] || {};
    dit(t.artTitle === 'Baskets Test 42', 'A le colis réuni garde le nom de l’article de l’autre moitié', t.artTitle || '—');
    dit(t.code === 'C10001' && !!app.qrImage(t), 'A le code et le QR de la consigne restent', `${t.code} · QR ${!!app.qrImage(t)}`);
    const ps = points(L, tpmA);
    dit(ps.length === 1, 'A UNE carte pour ce point (avant : « Épicerie Test » et « Le Hameau »)', ps.map((p) => p.nom).join(' | '));
    const p = ps[0] || { arrives: [] };
    dit(/Épicerie Test/.test(p.nom || ''), 'A la carte porte le nom de l’enseigne (le plus précis)', p.nom || '—');
    dit(p.cp === '99001', 'A et le code postal lu de l’autre moitié', p.cp || '—');
    const codes = p.arrives.map((c) => c.code);
    dit(codes.length === 1 && codes[0] === 'C10001', 'A le même code n’est listé qu’UNE fois dans la carte', codes.join(', '));
  });

  await essaie('A. Vinted Go : jamais par ressemblance', async () => {
    const sansId = new Map([['VGS0000000000001', { carrier: 'vinted', etat: 'disponible', pointId: '900001' }], ['1790000000000001', { carrier: 'vinted', etat: 'disponible', pointId: '' }]]);
    dit(fondre([consigne(), vinted()], sansId).length === 2, 'A un identifiant de point manquant d’un côté ⇒ deux colis (on ne choisit pas)');
    const deuxIds = new Map([['VGS0000000000001', { pointId: '900001' }], ['1790000000000001', { pointId: '900002' }]]);
    dit(fondre([consigne(), vinted()], deuxIds).length === 2, 'A deux identifiants de point ⇒ deux colis');
    dit(fondre([consigne(), { ...vinted(), carrier: 'mondialrelay' }], tpmA).length === 2, 'A deux transporteurs ⇒ deux colis');
    dit(fondre([consigne(), { ...vinted(), account: 'autre_compte' }], tpmA).length === 2, 'A deux comptes ⇒ deux colis');
    dit(fondre([consigne(), { ...vinted(), code: 'C10002' }], tpmA).length === 2, 'A deux codes ⇒ deux colis');
    dit(P.fusionnerParCode([consigne(), vinted()], { codeDe, suiviDe }).length === 2, 'A sans la preuve du transporteur (appel d’avant) ⇒ deux colis, comme avant');
    dit(P.lieuReuni && P.lieuReuni('Consigne Vinted Go, Épicerie Test, Le Hameau', 'Autre Lieu, Villetest-sur-Mer, 99001') === null, 'A deux lignes d’adresse différentes ⇒ aucun lieu réuni');
    dit(P.lieuReuni && P.lieuReuni('Épicerie Test, Le Hameau', 'Le Hameau, Villetest-sur-Mer, 99001') === null, 'A un nom sans type écrit (« Consigne … ») ⇒ aucun lieu réuni');
  });

  // ── B. Le casier d'une enseigne, un e-mail qui ne nomme que la rue ─────────────────────────────────────────────────
  const pull = () => ({ suivi: 'XW000000001TS', carrier: 'chronopost', status: 'available', code: '700001', consigne: true, lieu: 'RUE DES ESSAIS, VILLETEST, 99002', artTitle: 'Pull Test', receivedAt: '2026-12-18T12:09:00Z' });
  const colis = () => ({ suivi: 'XW000000002TS', carrier: 'chronopost', status: 'available', code: '700002', consigne: true, lieu: 'Consigne Pickup Marché Test, RUE DES ESSAIS, 99002 VILLETEST', receivedAt: '2026-12-18T10:47:00Z' });
  const trB = (o = {}) => ({ carrier: 'chronopost', etat: 'disponible', lieuNom: 'CONSIGNE PICKUP MARCHE TEST', lieuRue: '', lieuCp: '99002', lieuVille: 'VILLETEST', ...o });
  const tpmB = (o = {}) => new Map([['XW000000001TS', trB(o)], ['XW000000002TS', trB()]]);

  await essaie('B. le casier nommé par le transporteur de CE n°', async () => {
    const ps = points([pull(), colis()], tpmB());
    dit(ps.length === 1, 'B les deux colis du même casier sont UNE carte (avant : « Rue des Essais » et « Marché Test »)', ps.map((p) => `${p.nom} (${p.arrives.length})`).join(' | '));
    const p = ps[0] || { arrives: [] };
    dit(p.arrives.length === 2 && new Set(p.arrives.map((c) => c.code)).size === 2, 'B deux colis, deux codes, rien de fondu', p.arrives.map((c) => c.code).join(', '));
    dit(/Marché Test|Marche Test/i.test(p.nom || ''), 'B la carte porte le nom de l’enseigne', p.nom || '—');
  });

  await essaie('B. jamais par ressemblance', async () => {
    dit(points([pull(), colis()], new Map()).length === 2, 'B sans lecture du transporteur ⇒ deux points (rien n’est deviné)');
    dit(points([pull(), colis()], tpmB({ lieuCp: '99003' })).length === 2, 'B le transporteur dit un autre code postal ⇒ deux points');
    dit(points([pull(), colis()], tpmB({ lieuVille: 'AUTREVILLE' })).length === 2, 'B une autre ville ⇒ deux points');
    dit(points([pull(), colis()], tpmB({ lieuRue: '3 RUE AUTRE' })).length === 2, 'B le transporteur dit une autre rue ⇒ deux points');
    const nomme = { lieuNom: 'Tabac Test', lieuAdresse: '1 Rue des Essais, 99002 Villetest' };
    const r = RC.lieuCompleteParTransporteur(nomme, trB(), null);
    dit(r.lieuNom === 'Tabac Test', 'B un e-mail qui nomme déjà son point n’est jamais renommé', r.lieuNom);
    const deux = points([{ ...pull(), lieu: 'Boutique Alpha, RUE DES ESSAIS, 99002 VILLETEST', consigne: false }, { ...colis(), lieu: 'Boutique Beta, RUE DES ESSAIS, 99002 VILLETEST', consigne: false }], new Map());
    dit(deux.length === 2, 'B deux enseignes de la même rue, sans rien en commun ⇒ deux cartes', deux.map((p) => p.nom).join(' | '));
    const consigneComptoir = points([pull(), { ...colis(), consigne: false, lieu: 'Marché Test, RUE DES ESSAIS, 99002 VILLETEST' }], tpmB());
    dit(consigneComptoir.length === 2, 'B une consigne et le comptoir du même magasin restent deux points', consigneComptoir.map((p) => p.nom).join(' | '));
  });

  console.log(ko ? `\n${ko} contrôle(s) rouge(s).` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
