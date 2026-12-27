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
  'point-id-point-ignore': ['src/relaisColis.js', '        if (!commun || contraire) continue;', '        continue;'],
  'point-id-autre-transporteur': ['src/relaisColis.js', 'for (const [t, s] of ia) if (ib.has(t)) {', 'for (const [t, s] of ia) for (const [, ys] of ib) if (ys) { ib.set(t, ys);'],
  'consigne-et-comptoir': ['src/relaisColis.js', '        if (consigneDe(a) !== consigneDe(b)) continue;', ''],
  'nom-du-lieu-dit': ['src/relaisColis.js', "const n = normRue(x.nom || ''); if (!n) return false;", 'return false;'],
  'vendeurs-melanges': ['src/retraitPreuves.js', "if (va && vb && va !== vb) return false;", ''],
  'marque-pas-type': ['src/App.jsx', '(?:\\s+(?:vinted\\s*go|pick-?up(?:\\s+station)?|mondial', '(?:\\s+(?:vinted\\s*go|pick-?up(?:\\s+station)?|xmondial'],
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

  // (27 déc. nuit, Julien : « un colis arrivé à … supérette, pas de code, rien ») Dérouté par le transporteur (son code, son point), puis Vinted réécrit le point de la commande.
  { const tr = { suivi: 'XY1', carrier: 'chronopost', code: '5123', lieu: 'Consigne Supérette Test, 1 rue du Port, 99002 PORTVILLE', receivedAt: '2026-12-26T11:00:00Z' }, vi = { suivi: '', conv: 'c1', source: 'vinted-commande', code: null, lieu: 'Consigne Hangar Test, 2 rue du Bois, 99003 BOISVILLE', receivedAt: '2026-12-27T09:00:00Z' };
    const ici = (t) => t.suivi === 'XY1', a = app.fusionLignesMemeSuivi(vi, tr, { ici }), b = app.fusionLignesMemeSuivi(vi, tr);
    dit(a.code === '5123' && /PORTVILLE/.test(a.lieu) && a.suivi === 'XY1' && a.conv === 'c1' && /BOISVILLE/.test(a.ancienLieu), 'le transporteur le dit disponible à SON point : ce point, son code et son n° restent, même si l’e-mail de Vinted est plus récent', JSON.stringify(a));
    dit(/BOISVILLE/.test(b.lieu), 'sans cette preuve : le plus récent (règle du 20 déc.)'); }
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

  // ── C. LA MATRICE (pour TOUS les vendeurs : aucun nom, aucune adresse, aucun transporteur écrit dans la règle) ────────
  // Transporteurs × sources × écritures du lieu × comptes et vendeurs. Chaque cas : ce qui DOIT être réuni, ce qui ne doit
  // JAMAIS l'être. Les clés de transporteur sont celles des lignes de l'app.
  const TRANSPORTEURS = ['vinted', 'mondialrelay', 'relaiscolis', 'chronopost', 'inpost', 'colissimo', 'dpd', 'ups'];
  // Le libellé de consigne de chaque transporteur, comme ses e-mails l'écrivent en tête du lieu (le TYPE, jamais le nom du point).
  const ETIQUETTE = { vinted: 'Consigne Vinted Go', mondialrelay: 'Consigne Mondial Relay', relaiscolis: 'Relais Colis', chronopost: 'Consigne Pickup', inpost: 'Locker InPost', colissimo: 'Consigne La Poste', dpd: 'Point relais DPD Pickup', ups: 'UPS Access Point' };
  const matrice = { cas: 0, rouges: 0 };
  const cas = (c, m, d) => { matrice.cas++; if (!c) matrice.rouges++; dit(c, m, d); };
  // L'écran avec l'identifiant de point de CHAQUE n° (posé par l'écran sur la carte, `pointId`).
  const pointsAvecId = (lignes, tpm) => RC.pointsARetirer({ colis: lignes.map((t) => {
    const tr = tpm.get(t.suivi) || null;
    const lu = RC.lieuCompleteParTransporteur(lieuDe(t.lieu), tr, null);
    return { id: 'e:' + t.suivi, nom: lu.lieuNom, adresse: lu.lieuAdresse, transporteur: t.carrier, sorte: t.consigne ? 'consigne' : 'comptoir', code: t.code, pointId: (tr && tr.pointId) || '' };
  }) }).points;

  await essaie('C1. deux n° du même colis (même code + même identifiant de point), par transporteur', async () => {
    for (const k of TRANSPORTEURS) {
      const a = { suivi: `${k.toUpperCase()}A1`, carrier: k, account: 'compte_1', code: 'Z90001', lieu: `${ETIQUETTE[k]}, Enseigne Une, Le Lieu-Dit`, consigne: true };
      const b = { suivi: `${k.toUpperCase()}B1`, carrier: k, account: 'compte_1', code: 'Z90001', lieu: 'Le Lieu-Dit, Bourg-Test, 99020', consigne: true, artTitle: 'Article Matrice' };
      const tpm = new Map([[a.suivi, { pointId: '700001' }], [b.suivi, { pointId: '700001' }]]);
      const L = fondre([a, b], tpm);
      cas(L.length === 1 && L[0].artTitle === 'Article Matrice', `C1 ${k} : réunis, le titre gardé`, `${L.length}`);
      cas(fondre([a, b], new Map([[a.suivi, { pointId: '700001' }], [b.suivi, { pointId: '700002' }]])).length === 2, `C1 ${k} : deux identifiants de point ⇒ deux colis`);
      cas(fondre([a, { ...b, account: 'compte_2' }], tpm).length === 2, `C1 ${k} : deux comptes ⇒ deux colis`);
      cas(fondre([{ ...a, owner: 'vendeur-1' }, { ...b, owner: 'vendeur-2' }], tpm).length === 2, `C1 ${k} : deux vendeurs ⇒ jamais réunis`);
    }
    const a = { suivi: 'XA1', carrier: 'mondialrelay', code: 'Z90002' }, b = { suivi: 'XB1', carrier: 'inpost', code: 'Z90002' };
    cas(fondre([a, b], new Map([['XA1', { pointId: '700003' }], ['XB1', { pointId: '700003' }]])).length === 2, 'C1 deux transporteurs, même code et même identifiant ⇒ deux colis');
    const sansCode = [{ suivi: 'NC1', carrier: 'dpd', code: '', lieu: 'Relais Test, 1 Rue Une, 99021 Bourg' }, { suivi: 'NC2', carrier: 'dpd', code: '', lieu: 'Relais Test, 1 Rue Une, 99021 Bourg' }];
    cas(fondre(sansCode, new Map([['NC1', { pointId: '700004' }], ['NC2', { pointId: '700004' }]])).length === 2, 'C1 deux colis SANS code : rien n’est réuni par le code (deux colis)');
    const p0 = pointsAvecId(sansCode, new Map());
    cas(p0.length === 1 && p0[0].arrives.length === 2, 'C1 …mais au même point (même adresse) : une carte, deux colis', p0.map((p) => p.nom).join(' | '));
  });

  await essaie('C2. le point nommé par le transporteur de CE n° (e-mail qui ne dit que la rue), par transporteur', async () => {
    for (const k of TRANSPORTEURS) {
      const rue = { suivi: `${k}R1`, carrier: k, code: '1', consigne: true, lieu: 'RUE DES ESSAIS, BOURG-TEST, 99030' };
      const nomme = { suivi: `${k}R2`, carrier: k, code: '2', consigne: true, lieu: 'Consigne Enseigne Deux, RUE DES ESSAIS, 99030 BOURG-TEST' };
      const tr = { carrier: k, etat: 'disponible', lieuNom: 'CONSIGNE ENSEIGNE DEUX', lieuCp: '99030', lieuVille: 'Bourg-Test' };
      const ps = points([rue, nomme], new Map([[rue.suivi, tr]]));
      cas(ps.length === 1 && ps[0].arrives.length === 2, `C2 ${k} : une carte, deux colis`, ps.map((p) => p.nom).join(' | '));
      cas(points([rue, nomme], new Map([[rue.suivi, { ...tr, lieuCp: '99031' }]])).length === 2, `C2 ${k} : autre code postal chez le transporteur ⇒ deux cartes`);
    }
    const sansCp = RC.lieuCompleteParTransporteur({ lieuNom: 'Rue des Essais', lieuAdresse: 'Bourg-Test' }, { etat: 'disponible', lieuNom: 'CONSIGNE ENSEIGNE DEUX', lieuCp: '99030', lieuVille: 'Bourg-Test' }, null);
    cas(sansCp.lieuNom === 'Rue des Essais', 'C2 l’e-mail sans code postal : le nom du transporteur n’est pas pris (le même code postal n’est pas lu des deux côtés)', sansCp.lieuNom);
  });

  await essaie('C3. deux colis DIFFÉRENTS au même identifiant de point, lieux écrits autrement, par transporteur', async () => {
    for (const k of TRANSPORTEURS) {
      const a = { suivi: `${k}P1`, carrier: k, code: 'P1', consigne: true, lieu: `${ETIQUETTE[k]}, Enseigne Trois, Le Lieu-Dit` };
      const b = { suivi: `${k}P2`, carrier: k, code: 'P2', consigne: true, lieu: 'Le Lieu-Dit, Bourg-Test, 99040' };
      const ps = pointsAvecId([a, b], new Map([[a.suivi, { pointId: '710001' }], [b.suivi, { pointId: '710001' }]]));
      cas(lieuDe(a.lieu).lieuNom === 'Enseigne Trois', `C3 ${k} : « ${ETIQUETTE[k]} » en tête est le type, le point s’appelle « Enseigne Trois »`, lieuDe(a.lieu).lieuNom);
      cas(ps.length === 1 && ps[0].arrives.length === 2 && /Enseigne Trois/.test(ps[0].nom) && ps[0].cp === '99040', `C3 ${k} : une carte au nom de l’enseigne, le code postal lu de l’autre`, ps.map((p) => `${p.nom} ${p.cp}`).join(' | '));
      cas(pointsAvecId([a, b], new Map([[a.suivi, { pointId: '710001' }], [b.suivi, { pointId: '710002' }]])).length === 2, `C3 ${k} : deux identifiants ⇒ deux cartes`);
      cas(pointsAvecId([a, { ...b, consigne: false }], new Map([[a.suivi, { pointId: '710001' }], [b.suivi, { pointId: '710001' }]])).length === 2, `C3 ${k} : une consigne et un comptoir ⇒ deux cartes`);
    }
    const x = { suivi: 'Q1', carrier: 'vinted', code: 'Q1', lieu: 'Enseigne Quatre, Le Lieu-Dit' }, y = { suivi: 'Q2', carrier: 'mondialrelay', code: 'Q2', lieu: 'Le Lieu-Dit, Bourg-Test, 99041' };
    cas(pointsAvecId([x, y], new Map([['Q1', { pointId: '720001' }], ['Q2', { pointId: '720001' }]])).length === 2, 'C3 le même identifiant chez deux transporteurs ⇒ deux cartes (un identifiant ne vaut que chez SON transporteur)');
    const ambigu = pointsAvecId([x, { ...x, suivi: 'Q3', code: 'Q3' }, { ...y, carrier: 'vinted' }], new Map([['Q1', { pointId: '720001' }], ['Q3', { pointId: '720009' }], ['Q2', { pointId: '720001' }]]));
    cas(ambigu.length === 2, 'C3 un point qui porte deux identifiants du même transporteur ne se réunit à rien', ambigu.map((p) => p.nom).join(' | '));
  });

  await essaie('C4. les écritures d’une adresse (casse, accents, « bis », ponctuation, code postal manquant)', async () => {
    const n = (a, b) => RC.pointsARetirer({ colis: [{ id: '1', transporteur: 'relaiscolis', ...a }, { id: '2', transporteur: 'relaiscolis', ...b }] }).points.length;
    const c = (nom, adresse) => ({ nom, adresse });
    cas(n(c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg'), c('TABAC MATRICE', '12 RUE DES ESSAIS, 99050 BOURG')) === 1, 'C4 la casse ⇒ un point');
    cas(n(c('Café Matrice', '3 Rue de l’Église, 99050 Bourg'), c('CAFE MATRICE', '3 RUE DE L EGLISE, 99050 BOURG')) === 1, 'C4 les accents et l’apostrophe ⇒ un point');
    cas(n(c('Tabac Matrice', '12 bis Rue des Essais, 99050 Bourg'), c('Tabac Matrice', '12 BIS RUE DES ESSAIS, 99050 Bourg')) === 1, 'C4 « bis » des deux côtés ⇒ un point');
    cas(n(c('Tabac Matrice', '12 bis Rue des Essais, 99050 Bourg'), c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg')) === 2, 'C4 « 12 bis » et « 12 » ⇒ deux points');
    cas(n(c('Tabac Matrice', '12, Rue des Essais., 99050 Bourg'), c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg')) === 1, 'C4 la ponctuation ⇒ un point');
    cas(n(c('Tabac Matrice', '12 Rue des Essais, Bourg'), c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg')) === 1, 'C4 le code postal manquant d’un côté (même nom, même rue et numéro, même ville) ⇒ un point');
    cas(n(c('12 Rue des Essais', 'Bourg'), c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg')) === 1, 'C4 le lieu du suivi (« <n° et rue>, <ville> ») et le nom de l’enseigne à cette adresse ⇒ un point');
    cas(n(c('Tabac Matrice', '14 Rue des Essais, 99050 Bourg'), c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg')) === 2, 'C4 la même rue, un autre numéro ⇒ deux points');
    cas(n(c('14 Rue des Essais', 'Bourg'), c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg')) === 2, 'C4 le lieu du suivi à un autre numéro ⇒ deux points');
    cas(n(c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg'), c('Presse Matrice', '12 Rue des Essais, 99050 Bourg')) === 2, 'C4 deux enseignes à la même adresse ⇒ deux points');
    cas(n(c('Tabac Matrice', '12 Rue des Essais, 99050 Bourg'), c('Tabac Matrice', '12 Rue des Essais, 99051 Autre-Bourg')) === 2, 'C4 le même nom dans une autre ville ⇒ deux points');
  });

  await essaie('C5. les sources (e-mail, Vinted, transporteur) et les vendeurs', async () => {
    // La même consigne vue par l'e-mail du transporteur (lieu complet), par Vinted (lieu-dit + code postal) et par le suivi
    // (rien que l'identifiant) : une carte.
    const tpm = new Map([['S1', { pointId: '730001' }], ['S2', { pointId: '730001' }], ['S3', { pointId: '730001' }]]);
    const ps = pointsAvecId([
      { suivi: 'S1', carrier: 'vinted', code: 'S1', consigne: true, lieu: 'Consigne Vinted Go, Enseigne Cinq, Le Lieu-Dit' },
      { suivi: 'S2', carrier: 'vinted', code: 'S2', consigne: true, lieu: 'Le Lieu-Dit, Bourg-Test, 99060', source: 'vinted-commande' },
      { suivi: 'S3', carrier: 'vinted', code: 'S3', consigne: true, lieu: 'Enseigne Cinq, Le Lieu-Dit, 99060 Bourg-Test' },
    ], tpm);
    cas(ps.length === 1 && ps[0].arrives.length === 3, 'C5 trois sources, trois écritures, le même identifiant ⇒ une carte, trois colis', ps.map((p) => p.nom).join(' | '));
    // Deux vendeurs : chacun ne lit que SES lignes (la base les sépare) ; la règle de deux n° le refuse aussi.
    cas(!P.memeColisDeuxNumeros({ carrier: 'vinted', owner: 'v1' }, { carrier: 'vinted', owner: 'v2' }, { pointIdDe: () => '730001' }), 'C5 deux vendeurs ⇒ jamais le même colis');
  });
  console.log(`\nMatrice : ${matrice.cas} cas, ${matrice.rouges} rouge(s) — ${TRANSPORTEURS.length} transporteurs.`);

  console.log(ko ? `\n${ko} contrôle(s) rouge(s).` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})();
