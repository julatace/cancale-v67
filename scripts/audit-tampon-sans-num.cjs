#!/usr/bin/env node
// ── audit-tampon-sans-num — UN BORDEREAU SANS N° (5 déc.) ─────────────────────────────────────────────────────────────────
// Julien : « reconnaissance par le numéro d'identifiant de l'annonce, jamais par le titre, j'ai plusieurs fois le même article ».
// Exécute les VRAIES règles (src/impression/tampons.js, src/lotSelection.js) et lit le branchement de l'aperçu
// (src/impression/ApercuAvantImpression.jsx, commentaires retirés). Ce qu'il exige :
//   S1 (13 déc., remplace le 5 déc.) sans N° prouvé, le cartouche écrit « N° ? » et le titre (cases du réglage) ;
//   S2 avec un N°, le titre reste à côté de lui (cases du réglage) ;
//   S3 chaque ligne du lot d'un AUTRE site porte l'identité de SON annonce (`annonceId`) — jamais déduite du titre ;
//   S4 l'aperçu : « Relier » seulement HORS Vinted (décision du 2 déc.), par `ouvrirLiaison` sur `annonceId` ;
//   S5 les quatre chemins d'impression passent l'état (`sansNum`) à `texteDuCartouche`.
//   S6 (14 déc., Julien : « attente Vinted ça veut rien dire […] le titre de l'annonce Vinted […] avec un numéro, point
//      d'interrogation après ») l'état écrit est « <titre de CETTE vente> · N° ? » sur tous les sites (titre coupé à un mot,
//      « N° ? » toujours entier) ; sans titre « N° ? » ; plus jamais « Attente Vinted » sur un tampon ni dans l'aperçu ;
//      chaque chemin passe le titre du bordereau imprimé LUI-MÊME (jamais un titre cherché ailleurs).
//   node scripts/audit-tampon-sans-num.cjs [--prouve]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
const SRC = arg('--src') || R;
const PROUVE = process.argv.includes('--prouve');
const sans = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
const lire = (f) => { try { return fs.readFileSync(path.join(SRC, f), 'utf8'); } catch (_) { return ''; } };

const MUTATIONS = [
  ['src/impression/tampons.js', "  if (sansN) return { numero: cc.num ? '?' : '', titre: titreOut, sansNum: true };", "  if (sansN) return { numero: '', titre: titreOut, sansNum: true };", 'S1 « N° ? » retiré'],
  ['src/impression/tampons.js', "  if (sansN) return { numero: cc.num ? '?' : '', titre: titreOut, sansNum: true };", "  if (sansN) return { numero: cc.num ? '?' : '', titre: '', sansNum: true };", 'S1 titre retiré (le 5 déc.)'],
  ['src/lotSelection.js', "      annonceId: String((x.x && x.x.itemId) || o.itemId || '') };", "      annonceId: '' };", 'S3 Leboncoin sans identité'],
  ['src/impression/ApercuAvantImpression.jsx', "{!attenteVinted(itCourant) && NOM_SITE_APX[itCourant.site] ? (", "{NOM_SITE_APX[itCourant.site] || itCourant.site === 'vinted' ? (", 'S4 « Relier » sur Vinted'],
  ['src/ecrans/Impression.js', "const contenu = texteDuCartouche(imp.ts.contenu, { numero, titre: title, taille: imp.taille, sansNum: sansNumTampon(imp.site, title) });", "const contenu = texteDuCartouche(imp.ts.contenu, { numero, titre: title, taille: imp.taille });", 'S5 chemin A4 sans état'],
  ['src/App.jsx', "const sansNumTampon = (site, titre = '') => etiquetteSansNum(titre, { avec: (t) => tr('tampons.apx.titreNumQ', { titre: t }), seul: tr('tampons.apx.numQ') });", "const sansNumTampon = (site) => (site === 'vinted' ? tr('vl.attenteVinted') : tr('tampons.apx.sansNum'));", 'S6 « Attente Vinted » remis'],
  ['src/impression/tampons.js', "  if (etiquetteSans) return { numero: '', titre: etiquetteSans, sansNum: true };", "", 'S6 l’étiquette de l’appelant ignorée'],
  ['src/impression/tampons.js', "  if (t.length <= max) return t;", "  return t;", 'S6 titre jamais coupé'],
  ['src/ecrans/Impression.js', "sansNum: sansNumTampon(imp && imp.site, titre) })", "sansNum: sansNumTampon(imp && imp.site) })", 'S6 chemin thermique sans le titre'],
  ['src/impression/ApercuAvantImpression.jsx', "<b data-impr-apercu-etiquette=\"\">{etiquetteDe(itCourant)}</b>", "<b>{tr('vl.attenteVinted')}</b>", 'S6 l’aperçu redit « Attente Vinted »'],
  ['src/i18n/langues/fr/tampons.js', '"tampons.apx.titreNumQ": "{titre} · N° ?",', '"tampons.apx.titreNumQ": "{titre}",', 'S6 le « N° ? » retiré du libellé'],
];

let ok = 0, ko = 0;
const dit = (v, m, d) => { if (v) ok++; else ko++; console.log((v ? '✅ ' : '❌ ') + m + (v || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300))); };

async function principal() {
  const T = await import(pathToFileURL(path.join(SRC, 'src/impression/tampons.js')).href + '?t=' + Date.now());
  const L = await import(pathToFileURL(path.join(SRC, 'src/lotSelection.js')).href + '?t=' + Date.now());
  const tout = { num: true, titre: true, taille: true };
  // (14 déc., intégration) sans étiquette de l'appelant : la règle du 13 déc. ; avec l'étiquette « <titre> · N° ? » : S6.
  const a = T.texteDuCartouche(tout, { numero: '', titre: 'Adidas Handball Spezial marron', taille: '38', sansNum: '' });
  const b = T.texteDuCartouche(tout, { numero: ' ', titre: 'Adidas Handball Spezial marron', taille: '38' });
  // ⚠️ (13 déc., Julien : « tu mets simplement le titre et le numéro point d'interrogation ») REMPLACE le 5 déc. : « N° ? » + le titre.
  dit(a.numero === '?' && /^Adidas Handball Spezial marron/.test(a.titre) && a.titre !== 'Attente Vinted' && b.numero === '?' && /Adidas/.test(b.titre) && a.sansNum === true, 'S1 sans N° : « N° ? » et le titre, jamais un N° deviné', { a, b });
  const eteint = T.texteDuCartouche({ num: false, titre: true, taille: true }, { numero: '', titre: 'Adidas Handball Spezial marron', taille: '38', sansNum: 'Attente Vinted' });
  dit(eteint.numero === '' && /Adidas/.test(eteint.titre), 'S1b case N° éteinte : pas de « N° ? », le titre seul (ses cases)', eteint);
  const sansTitre = T.texteDuCartouche({ num: true, titre: false, taille: false }, { numero: '', titre: 'Adidas Handball Spezial marron' });
  dit(sansTitre.numero === '?' && sansTitre.titre === '', 'S1c case titre éteinte : « N° ? » seul', sansTitre);
  const c = T.texteDuCartouche(tout, { numero: '261', titre: 'Adidas Handball Spezial marron', taille: '38' });
  dit(c.numero === '261' && /Adidas Handball Spezial marron/.test(c.titre), 'S2 avec un N° : le titre à côté de lui', c);
  const lbc = L.ligneLotAutre({ __autre: 'lbc', key: 'k1', x: { itemId: 3200000001, titre: 'Air Max' }, o: {} }, 0, {});
  const vc = L.ligneLotAutre({ __autre: 'vc', key: 'k2', v: { id: 'v9', produit: 'p77', titre: 'Air Max' } }, 1, {});
  const eb = L.ligneLotAutre({ __autre: 'eb', key: 'k3', x: { orderId: 'o1', ordre: { lineItems: [{ legacyItemId: '12345' }] }, titre: 'Air Max' } }, 2, {});
  dit(lbc.annonceId === '3200000001' && vc.annonceId === 'p77' && eb.annonceId === '12345', 'S3 chaque ligne d’un autre site porte l’identité de SON annonce', { lbc: lbc.annonceId, vc: vc.annonceId, eb: eb.annonceId });
  const ap = sans(lire('src/impression/ApercuAvantImpression.jsx'));
  dit(/\{!attenteVinted\(itCourant\) && NOM_SITE_APX\[itCourant\.site\] \? \(/.test(ap) && /ouvrirLiaison\(id \? \{ site: NOM_SITE_APX\[itCourant\.site\], id \}/.test(ap) && /itCourant\.ligne && itCourant\.ligne\.annonceId/.test(ap), 'S4 « Relier » hors Vinted seulement, sur l’identité de l’annonce');
  // (11 déc., demarrage-30ko) Le texte de l'app RECOLLÉ (scripts/_source-app.cjs) : l'impression vit dans src/ecrans/Impression.js.
  const app = sans(require('./_source-app.cjs').sourceAppCode(SRC)), eq = sans(lire('src/ecrans/Equipe.jsx'));
  const appels = [...app.matchAll(/texteDuCartouche\([^;]*\);/g)].map((m) => m[0]).concat([...eq.matchAll(/texteDuCartouche\([^;]*\);/g)].map((m) => m[0]));
  dit(appels.length >= 4 && appels.every((x) => /sansNum:/.test(x)), `S5 chaque chemin d’impression passe l’état à texteDuCartouche (${appels.filter((x) => /sansNum:/.test(x)).length}/${appels.length})`, appels.filter((x) => !/sansNum:/.test(x)));

  // ── S6 (14 déc.) « <titre> · N° ? » ──
  const fr = lire('src/i18n/langues/fr/tampons.js');
  const lib = (k) => { const m = fr.match(new RegExp(`"tampons\\.apx\\.${k}": "([^"]*)"`)); return m ? m[1] : null; };
  const avecL = lib('titreNumQ'), seulL = lib('numQ');
  dit(avecL === '{titre} · N° ?' && seulL === 'N° ?', 'S6 les libellés : « {titre} · N° ? » et « N° ? »', { avecL, seulL });
  const opt = { avec: (t) => String(avecL || '').replace('{titre}', t), seul: seulL };
  const long = 'Adidas Handball Spezial marron gomme neuve boîte 38';
  const e1 = typeof T.etiquetteSansNum === 'function' ? T.etiquetteSansNum(long, opt) : '';
  const e2 = typeof T.etiquetteSansNum === 'function' ? T.etiquetteSansNum('Nike Dunk Low', opt) : '';
  const e3 = typeof T.etiquetteSansNum === 'function' ? T.etiquetteSansNum('   ', opt) : '';
  dit(/^Adidas Handball Spezial.*… · N° \?$/.test(e1) && e1.length <= (T.MAX_TITRE_SANS_NUM || 0) + 7 && !/marron gomme neuve boîte 38/.test(e1), 'S6 un long titre est coupé à un mot, « N° ? » reste entier', e1);
  dit(e2 === 'Nike Dunk Low · N° ?' && e3 === 'N° ?', 'S6 titre court entier ; sans titre « N° ? » seul', { e2, e3 });
  const ct = T.texteDuCartouche(tout, { numero: '', titre: long, taille: '38', sansNum: e1 });
  dit(ct.numero === '' && ct.titre === e1, 'S6 le cartouche sans N° écrit « <titre> · N° ? »', ct);
  const appS = [...app.matchAll(/sansNumTampon\(([^)]*)\)/g)].map((m) => m[1]).filter((x) => !/^site, titre = ''$/.test(x));
  dit(appS.length >= 3 && appS.every((x) => /,\s*(titre|title)\s*$/.test(x)), `S6 chaque chemin passe le titre du bordereau imprimé (${appS.length})`, appS);
  dit(/const sansNumTampon = \(site, titre = ''\) => etiquetteSansNum\(titre, \{ avec: \(t\) => tr\('tampons\.apx\.titreNumQ', \{ titre: t \}\), seul: tr\('tampons\.apx\.numQ'\) \}\);/.test(app)
    && !/tr\('vl\.attenteVinted'\)/.test(app), 'S6 l’app : « <titre> · N° ? » sur tous les sites, plus « Attente Vinted »');
  dit(/sansNum: etiquetteSansNum\(titre, \{ avec: \(t\) => trEq\('tampons\.apx\.titreNumQ'/.test(eq), 'S6 l’aide (Équipe) : le même tampon');
  dit(!/tr\('vl\.attenteVinted'\)/.test(ap) && /data-impr-apercu-etiquette="">\{etiquetteDe\(itCourant\)\}/.test(ap), 'S6 l’aperçu montre ce que le tampon écrit, plus « Attente Vinted »');
}

function prouver() {
  let r = 0;
  for (const [f, de, vers, nom] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tsn-'));
    for (const g of ['src/impression/tampons.js', 'src/lotSelection.js', 'src/impression/ApercuAvantImpression.jsx', 'src/App.jsx', 'src/ecrans/Equipe.jsx', 'src/i18n/langues/fr/tampons.js']) { fs.mkdirSync(path.dirname(path.join(tmp, g)), { recursive: true }); fs.copyFileSync(path.join(R, g), path.join(tmp, g)); }
    fs.cpSync(path.join(R, 'src/ecrans'), path.join(tmp, 'src/ecrans'), { recursive: true });   // (11 déc.) l'app recollée lit ses écrans
    const p = path.join(tmp, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(de)) { console.log(`❌ mutation introuvable : ${nom}`); continue; }
    fs.writeFileSync(p, s.replace(de, vers));
    const x = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = x.status !== 0; if (rouge) r++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT'}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return r === MUTATIONS.length;
}

principal().then(() => {
  console.log(`\n${ko ? '❌' : '✅'} audit-tampon-sans-num : ${ok} vert(s), ${ko} rouge(s)`);
  if (ko) process.exit(1);
  if (PROUVE && !prouver()) process.exit(1);
}).catch((e) => { console.error(e); process.exit(1); });
