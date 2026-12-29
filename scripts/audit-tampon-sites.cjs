#!/usr/bin/env node
// audit-tampon-sites (28 déc. 2026, lot tampon2) — LE TAMPON DES BORDEREAUX LEBONCOIN, VESTIAIRE ET eBAY : LA RÈGLE PARTAGÉE,
// PAR IDENTITÉ, JAMAIS PAR LE TITRE ; ET « OFFRE PAS LUE ⇒ LE TITRE SEUL, DIT » DANS L'APP COMME DANS L'EXTENSION.
// Le lot `tampon` (audit-tampon-extension) a aligné l'extension sur l'app pour Vinted ; celui-ci passe les autres sites.
//   I. L'INVENTAIRE : chaque endroit où un bordereau Leboncoin / Vestiaire / eBay est imprimé ou téléchargé (app ET extension),
//      et la règle qu'il appelle. L'extension n'en imprime AUCUN (elle les range : `vc_label_*`, `ebay_label_*`, et lit le PDF
//      Leboncoin pour l'app) ; son impression (Vinted) ne sert jamais la copie que le serveur tamponne d'un N° trouvé par TITRE.
//   L. LEBONCOIN : l'écran Colis (`numDe`) et le lot « Tout imprimer » (`numLbc`) EXÉCUTÉS — le N° vient de `numeroLbcIdentite`
//      (lien, référence « VRM-n », N° publié) par l'id LEBONCOIN ; jamais les fiches Vinted lues avec l'id Leboncoin ; 50 annonces au
//      même titre : aucune ne prend un N° sans identité.
//   E. eBAY : le N° de l'étiquette (src/ebay/tamponEbay.js, et le lot EXÉCUTÉ) — chaque article de SA commande par SON SKU ;
//      deux annonces ⇒ « 12 · 15 », chacune vérifiée ; jamais le N° de la seule 1re ligne. §2.8 : rien n'est acheté.
//   V. VESTIAIRE : `numVcVente` EXÉCUTÉ — lien, « VRM-n », N° donné au produit ; un titre ne donne rien.
//   O. L'OFFRE : `numeroDuTampon` + `offreLuePourTampon` EXÉCUTÉS, comparés à `texteEtiquette` de l'extension : pas lue ⇒ le titre
//      seul (ni N° de VRM, ni le sien), et c'est dit avec les MÊMES mots que l'extension, dans les 5 langues.
// `--racine <dossier>` : un autre arbre (preuve sur le code d'avant).   `--mutations` : chaque règle réaffaiblie doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const R = arg('--racine') ? path.resolve(arg('--racine')) : path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansComm = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
// L'extension : seulement les commentaires de fin de ligne (« /* » apparaît dans ses chaînes et ses motifs).
const sansCommLigne = (s) => s.split('\n').map((l) => l.replace(/(^|\s)\/\/\s.*$/, '$1')).join('\n');

if (process.argv.includes('--mutations')) {
  const M = [
    ['src/ecrans/Leboncoin.jsx', "try { return String(numeroLbcIdentite({ itemId: o.itemId }, lbcItemsColis,", "try { const f = (load('vinted_annonce_numeros', {}) || {})[o.itemId]; if (f && f.numero) return String(f.numero); return String(numeroLbcIdentite({ itemId: o.itemId }, lbcItemsColis,", 'écran Leboncoin : les fiches Vinted lues avec l’id Leboncoin'],
    ['src/ecrans/Comptabilite.jsx', "const numLbc = (x) => numVenteLbc((x.x && x.x.itemId) != null ? x.x.itemId : (x.o && x.o.itemId));", "const numLbc = (x) => { const f = x.x && x.x.itemId ? (load('vinted_annonce_numeros', {}) || {})[x.x.itemId] : null; return f && f.numero ? String(f.numero) : ''; };", 'lot : le N° Leboncoin par les fiches Vinted'],
    ['src/ecrans/Comptabilite.jsx', "const te = x.x && x.x.ordre ? tamponEbay(x.x.ordre) : { tampon: '', nums: [] }; return { num: te.tampon || '', ...(te.nums.length > 1 ? { nums: te.nums } : {}) };", "return { num: x.x && x.x.ordre ? (numLigneEbay(x.x.ordre, (x.x.ordre.lineItems || [])[0]) || '') : '' };", 'lot eBay : le N° de la seule 1re ligne'],
    ['src/ebay/tamponEbay.js', "if (articles.length <= 1) {", "if (articles.length >= 1) {", 'eBay : une commande à deux articles prend le N° du premier'],
    ['src/ecrans/Comptabilite.jsx', "{ site: 'ebay', ...(Array.isArray(nums) && nums.length > 1 ? { numeros: nums } : {}) }", "{ site: 'ebay' }", 'eBay : les N° d’une commande à plusieurs articles ne sont plus vérifiés'],
    ['src/abonnement/numerosOffre.js', "if (offreLue === false && plan == null) return { numero: '', sansNumVrm: true, offrePasLue: true };", "", 'app : offre pas lue ⇒ le N° de VRM (l’ancien « pas su vaut oui »)'],
    ['src/abonnement/numerosOffre.js', "&& (reponse.proprietaire === true || reponse.obligatoire === false));", "&& true);", 'app : une réponse quelconque vaut « offre lue »'],
    ['src/ecrans/Impression.js', "const nt = numeroDuTampon({ plan: planT, offreLue, numero:", "const nt = numeroDuTampon({ plan: planT, numero:", 'app : poserBordereau ne passe plus l’offre lue'],
    ['src/ecrans/Impression.js', "  if (r0.offrePasLue) { try { toast(tr('impr.offrePasLue')); } catch (_) {} }", "", 'app : l’offre pas lue n’est plus dite'],
    ['vinted-sync-extension/background.js', "b64 = l && !(l.uid && String(l.uid) !== u) ? l.pdf : null; source = 'email';", "b64 = l && !(l.uid && String(l.uid) !== u) ? (l.t || l.pdf) : null; source = 'email';", 'extension : la copie tamponnée par le serveur (N° par titre)'],
  ];
  let rate = 0;
  for (const [f, a, b, nom, a2, b2] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tsites-'));
    const fichiers = ['src/ecrans/Leboncoin.jsx', 'src/ecrans/Comptabilite.jsx', 'src/ebay/tamponEbay.js', 'src/ebay/skuLot.js', 'src/venteLot.js', 'src/abonnement/numerosOffre.js', 'src/ecrans/Impression.js', 'src/App.jsx', 'src/lotSelection.js', 'vinted-sync-extension/background.js', 'vinted-sync-extension/vrm-ui.js', 'api/_lib/vestiaire-regle.js', 'api/_lib/numerotation.js', 'api/_lib/plan-regle.js', 'api/_lib/ebay-a-expedier.js', 'api/_lib/depart-colis.js', 'api/_lib/etat-colis-email.js', 'src/etiquetage/etiquetteBordereau.js', 'src/etiquetage/numeroVendeur.js', 'src/impression/tampons.js', 'src/impression/retoursLot.js', 'src/ecrans/VentesToutes.jsx'];
    let trouve = true;
    // Le reste de l'arbre (imports transitifs) : un lien vers l'arbre réel ; les fichiers audités : copiés, un muté.
    for (const x of ['src', 'api', 'vinted-sync-extension']) fs.cpSync(path.join(R, x), path.join(d, x), { recursive: true, filter: (s) => !/node_modules|\.png$|\.zip$|\.woff2$/.test(s) });
    for (const x of fichiers) { const p = path.join(R, x); if (!fs.existsSync(p)) continue; let s = fs.readFileSync(p, 'utf8'); if (x === f) { if (!s.includes(a)) trouve = false; s = s.split(a).join(b); if (a2) s = s.split(a2).join(b2); } fs.writeFileSync(path.join(d, x), s); }
    fs.writeFileSync(path.join(d, 'package.json'), fs.readFileSync(path.join(R, 'package.json')));
    if (!trouve) { console.log('❌ mutation introuvable : ' + nom); rate++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    const r = spawnSync(process.execPath, [__filename, '--racine', d, '--court'], { encoding: 'utf8' }); fs.rmSync(d, { recursive: true, force: true });
    console.log(`${r.status ? '✅ rouge' : '❌ VERT'} · ${nom}`); if (!r.status) rate++;
  }
  process.exit(rate ? 1 : 0);
}

let ko = 0, n = 0;
const dit = (ok, nom, det) => { n++; if (!ok) { ko++; console.log(`❌ ${nom}${det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); } else if (!process.argv.includes('--court')) console.log('✅ ' + nom); };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);
// Un bloc `const NOM = … \n};` (ou une ligne `const NOM = …;`) du source, tel quel.
const bloc = (src, nom) => { const i = src.indexOf(`const ${nom} = `); if (i < 0) return ''; const lf = src.indexOf('\n', i); const l1 = src.slice(i, lf); if (/;\s*(\/\/.*)?$/.test(l1) && !/\{\s*$/.test(l1)) return l1; const j = src.indexOf('\n};', i); return j > 0 ? src.slice(i, j + 3) : ''; };
const entre = (src, a, b) => { const i = src.indexOf(a); if (i < 0) return ''; const j = src.indexOf(b, i + a.length); return j > 0 ? src.slice(i, j) : ''; };

(async () => {
  const APP = lire('src/App.jsx'), LBC = lire('src/ecrans/Leboncoin.jsx'), CPT = lire('src/ecrans/Comptabilite.jsx'), IMPR = lire('src/ecrans/Impression.js');
  const BG = lire('vinted-sync-extension/background.js'), UI = lire('vinted-sync-extension/vrm-ui.js'), VT = lire('src/ecrans/VentesToutes.jsx'), LOT = lire('src/lotSelection.js');
  const appC = sansComm(APP), lbcC = sansComm(LBC), cptC = sansComm(CPT), imprC = sansComm(IMPR), bgC = sansCommLigne(BG);

  // ── I. L'INVENTAIRE ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  // App : chaque appel qui imprime un bordereau d'un autre site passe par `annotateAndDownloadBordereau` / le lot, avec SON N°.
  dit(/annotateAndDownloadBordereau\(n \|\| '', o\.title \|\| '', bytes, pos, \{ site: 'leboncoin' \}\)/.test(lbcC) && /const n = numDe\(o\);/.test(lbcC), 'I1 Leboncoin · « Imprimer » (écran Colis) : le N° de `numDe`, site leboncoin');
  dit(/annotateAndDownloadBordereau\(r\.numero, r\.title, r\.pdfBuf, null, \{ apercu: 'force', site: 'leboncoin' \}\)/.test(lbcC), 'I2 Leboncoin · « Déplacer le tampon » : le MÊME N° que l’impression (rien de relu)');
  dit(/annotateAndDownloadBordereau\(num\|\|'',titre\|\|'',bytes,null,\{avantOuverture:verifier,site:'vestiaire'\}\)/.test(appC) && /imprimerBordereauVc\(\{bordId:v\.bordereau\.id,num:v\.num,/.test(appC), 'I3 Vestiaire · « Imprimer le bordereau » (vente, carte) : le N° de la vente (`v.num`), site vestiaire');
  dit(/<BoutonImprimerVc v=\{\{ \.\.\.l\.brut, id: l\.id, num: l\.num \|\| '', titre: l\.titre \}\} grand\/>/.test(VT) && /num: numVcVente\(v, vc\.liens, numerosVcEffectifs\(\)\)/.test(VT), 'I4 Vestiaire · la fiche de « Toutes les ventes » : le N° de `numVcVente` (identité)');
  dit(/imprimerBordereauVc\(\{ bordId: vcBord\.id, num, titre, venteId: v\.id \}\)/.test(cptC) && /else num = v\.num \|\| '';/.test(cptC), 'I5 Vestiaire · la rangée « À envoyer » : le N° de la vente (`v.num`)');
  dit(/else if \(e\.__autre === 'lbc'\) num = numVenteLbc\(x\.itemId\);/.test(cptC) && /onColisLeboncoin && onColisLeboncoin\(\)/.test(cptC), 'I6 Leboncoin · la rangée « À envoyer » : le N° de `numVenteLbc`, l’impression par l’écran Colis Leboncoin');
  dit(/imprimerEtiquetteEbay\(x\.orderId, num, titre, e\.etiquetteId, numsEb\)\)/.test(cptC) && /const te = x\.ordre \? tamponEbay\(x\.ordre\)/.test(cptC), 'I7 eBay · « Imprimer » l’étiquette prépayée (rangée) : le N° de `tamponEbay`, ses N° vérifiés');
  dit(/x\.__autre === 'eb' \? \{ \.\.\.\(\(\) => \{ const te = x\.x && x\.x\.ordre \? tamponEbay\(x\.x\.ordre\)/.test(cptC) && /const numLbc = \(x\) => numVenteLbc\(/.test(cptC), 'I8 le lot « Tout imprimer » : eBay par `tamponEbay`, Leboncoin par `numVenteLbc`');
  dit(/\.\.\.\(Array\.isArray\(x\.nums\) && x\.nums\.length > 1 \? \{ nums: x\.nums\.slice\(\) \} : \{\}\)/.test(sansComm(LOT)) && /const numerosDeLigne = \(l\) => \(Array\.isArray\(l && l\.nums\)/.test(cptC), 'I9 le lot garde les N° d’une commande eBay à plusieurs articles et les VÉRIFIE (`numerosDeLigne`)');
  dit(/impIt\.site = it\.site \|\| '';/.test(imprC) && /site: opts\.site \|\| ''/.test(imprC), 'I10 l’impression connaît le site (le réglage du tampon de SON type)');
  // Aucune impression d'un autre site ne lit encore les fiches VINTED avec un identifiant Leboncoin.
  const lbcColis = entre(lbcC, 'function LeboncoinColis(', '\nfunction ');
  dit(!!lbcColis && !/load\('vinted_annonce_numeros'/.test(lbcColis), 'I11 l’écran Colis Leboncoin ne lit plus `vinted_annonce_numeros` (clé = id VINTED)', (lbcColis.match(/[^\n]*vinted_annonce_numeros[^\n]*/) || [''])[0].trim());
  const lotTous = entre(cptC, "const lbcPdf = extSait('lbcpdf') === 'ok';", 'ranges.forEach(');
  dit(!!lotTous && !/vinted_annonce_numeros/.test(lotTous), 'I12 le lot ne lit plus `vinted_annonce_numeros` pour un colis Leboncoin', lotTous.trim().slice(0, 200));
  // L'extension : elle n'IMPRIME que Vinted (onglet vinted.fr), RANGE les autres ; jamais la copie tamponnée par titre.
  const bc = entre(bgC, 'async function bordereauCarte(', '\nasync function ');
  dit(/plateformeDe\(o\.url\) !== 'vinted'\) return \{ ok: false, code: 'origine' \}/.test(bc), 'I13 extension : l’impression du panneau ne sert que des bordereaux VINTED (onglet vinted.fr)');
  dit(!!bc && !/pdfTamponneB64/.test(bc) && /\? l\.pdf : null; source = 'email';/.test(bc), 'I14 extension : le PDF d’origine de l’e-mail, jamais `pdfTamponneB64` (le serveur y écrit un N° retrouvé par RESSEMBLANCE de titre)', (bc.match(/[^\n]*email_bord_[^\n]*/) || [''])[0].trim().slice(0, 200));
  // (28 déc., v18-rouges — §5) Le serveur ne cherche plus de N° par titre et n'écrit plus de copie tamponnée : I15 juge l'absence.
  { const ei = sansComm(lire('api/email-inbound.js'));
    dit(!/findNumeroByTitle|stampBordereau|pdfTamponneB64/.test(ei) && /const jn = await numeroDEmail\(data\.numero, data\.article\);/.test(ei) && !/pdfTamponneB64/.test(sansComm(APP.replace(/\/\/[^\n]*/g, ''))), 'I15 le serveur ne trouve aucun N° par titre et ne tamponne plus de copie ; l’app ne lit pas `pdfTamponneB64`'); }
  const ee = entre(bgC, 'async function travailEtiquetteEbay(', '\nasync function ');
  dit(/fetch\(url, \{ method: 'GET', credentials: 'include', redirect: 'follow' \}\)/.test(ee) && !/method: 'POST'/.test(ee) && /id: 'ebay_label_' \+ orderId/.test(ee) && !/__vrmAssemblerPdf|window\.open/.test(ee), 'I16 extension · l’étiquette eBay : LUE (GET) et RANGÉE (`ebay_label_*`), jamais achetée ni imprimée là (§2.8 : l’app la tamponne)');
  const lp = entre(bgC, 'async function pdfBordereauLbc(', '\n}');
  dit(/URL_PDF_LBC\.test/.test(lp) && /fetch\(url, \{ credentials: 'include' \}\)/.test(lp) && /dataUrl:/.test(lp), 'I17 extension · le PDF Leboncoin : LU pour l’app (adresse exacte, %PDF exigé), tamponné par l’app');
  dit(/id: 'vc_label_' \+ pid, data: \{ productId: pid,/.test(bgC), 'I18 extension · le bordereau Vestiaire : RANGÉ par SON produit (`vc_label_{produit}`), tamponné par l’app');

  // ── L. LEBONCOIN, EXÉCUTÉ ───────────────────────────────────────────────────────────────────────────────────────────────────
  const { cleNum } = await imp('src/ebay/skuLot.js');
  let numeroLbcIdentite = null;
  try { numeroLbcIdentite = new Function('cleNum', 'refVRMDe', 'numeroExterne', 'numeroEcritLbc', bloc(APP, 'refVRMDe').replace(/^const refVRMDe = /, 'const _r = ') + '\n' + bloc(APP, 'numeroLbcIdentite') + '\nreturn numeroLbcIdentite;')(cleNum, (t) => { const m = /VRM[-\s]?((?:[A-Z]{1,3})?\d{1,6})(?!\d)/i.exec(String(t || '')); if (m) return cleNum(m[1]); const d = /(\d{1,5})/.exec(String(t || '')); return d ? cleNum(d[1]) : ''; }, (k) => k, () => ''); } catch (e) { dit(false, 'L0 numeroLbcIdentite (App.jsx) s’exécute', e.message); }
  // 50 annonces Leboncoin au même titre ; la 7 porte « VRM-12 », la 9 est reliée à la main au 30 ; l'id de la 3 est AUSSI un id Vinted (fiche N° 99).
  const items = {}; for (let i = 1; i <= 50; i++) items['300000000' + String(i).padStart(2, '0')] = { id: '300000000' + String(i).padStart(2, '0'), subject: 'Nike Air Max 90 blanches 42' };
  const id3 = '30000000003', id7 = '30000000007', id9 = '30000000009'; items[id7].customRef = 'VRM-12';
  const liens = { [id9]: '30' }, vinted = { [id3]: { numero: '99', title: 'Nike Air Max 90 blanches 42' } };
  const store = { vinted_annonce_numeros: vinted, vrm_lbc_liens: liens };
  const load = (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d);
  if (numeroLbcIdentite) {
    const tous = Object.keys(items).map((id) => numeroLbcIdentite({ itemId: id }, items, liens));
    dit(tous.filter(Boolean).length === 2 && numeroLbcIdentite({ itemId: id7 }, items, liens) === '12' && numeroLbcIdentite({ itemId: id9 }, items, liens) === '30', 'L1 50 annonces au même titre : seules la référence « VRM-12 » et le lien posé à la main donnent un N°', tous.filter(Boolean));
  }
  // L'écran Colis Leboncoin : `numDe`, extrait tel quel (avec ce qu'il déclare) et exécuté.
  const segL = entre(LBC, "  const euro = (p) =>", '  // Pastille N° accent');
  let numDe = null;
  try { numDe = new Function('React', 'load', 'numeroLbcIdentite', 'lbcAnnoncesSession', 'lbcVentes', segL.replace(/^  const euro[^\n]*\n/, '') + '\nreturn numDe;')({ useState: () => [items, () => {}], useEffect: () => {} }, load, numeroLbcIdentite || (() => ''), async () => items, {}); } catch (e) { dit(false, 'L2 `numDe` (écran Colis Leboncoin) s’exécute', e.message); }
  if (numDe) {
    dit(numDe({ itemId: id3 }) === '', 'L2 écran Colis Leboncoin : un id Leboncoin égal à un id Vinted ne prend JAMAIS le N° de la fiche Vinted (99)', numDe({ itemId: id3 }));
    dit(numDe({ itemId: id7 }) === '12' && numDe({ itemId: id9 }) === '30', 'L3 écran Colis Leboncoin : la référence « VRM-12 » et le lien posé à la main s’impriment', [numDe({ itemId: id7 }), numDe({ itemId: id9 })]);
  }
  // Le lot « Tout imprimer » : `numLbc` (et `numVenteLbc`, sa règle), extraits et exécutés.
  let numLbc = null;
  try { numLbc = new Function('load', 'numeroLbcIdentite', 'lbcItemsBenef', 'extSait', 'vcCarte', bloc(CPT, 'numVenteLbc') + '\n' + entre(CPT, "    const lbcPdf = extSait('lbcpdf') === 'ok';", '    ranges.forEach(') + '\nreturn numLbc;')(load, numeroLbcIdentite || (() => ''), items, () => 'ok', () => ({})); } catch (e) { dit(false, 'L4 `numLbc` (lot) s’exécute', e.message); }
  if (numLbc) {
    const q = (id) => numLbc({ __autre: 'lbc', x: { itemId: id, txId: '1' }, o: { itemId: id } });
    dit(q(id3) === '' && q(id7) === '12' && q(id9) === '30', 'L4 lot « Tout imprimer » : la MÊME règle que l’écran (référence, lien ; jamais la fiche Vinted du même id)', [q(id3), q(id7), q(id9)]);
  }

  // ── E. eBAY, EXÉCUTÉ ────────────────────────────────────────────────────────────────────────────────────────────────────────
  let TE = null; try { TE = await imp('src/ebay/tamponEbay.js'); } catch (e) { dit(false, 'E0 src/ebay/tamponEbay.js se charge', e.message); }
  // Le SKU strict `VRM-{n°}` (App.jsx `numDeSkuEbay`, exécuté), sans fiche : la règle d'identité de l'annonce.
  const numDeSkuEbay = (() => { try { return new Function('cleNum', 'NUM_OK', bloc(APP, 'numDeSkuEbay') + '\nreturn numDeSkuEbay;')(cleNum, /^([A-Z]{1,3})?\d{1,6}$/); } catch (e) { dit(false, 'E0 numDeSkuEbay (App.jsx) s’exécute', e.message); return () => ''; } })();
  const numLigne = (o, li) => numDeSkuEbay(li && li.sku), numSku = (k) => numDeSkuEbay('VRM-' + k);
  const cmd = (...skus) => ({ orderId: '12-34567-89012', creationDate: '2026-12-20T10:00:00.000Z', lineItems: skus.map((s, i) => ({ sku: s, legacyItemId: String(400000000000 + i), title: 'Nike Air Max 90 blanches 42' })) });
  // Le lot « Tout imprimer » : la ligne `extra` d'une commande eBay, extraite et exécutée (avec `tamponEbay` s'il existe).
  let extraLot = null;
  try { const l = (CPT.match(/\n\s*const extra = x\.__autre === 'lbc'[^\n]*/) || [''])[0]; extraLot = new Function('photoArticle', 'photoCommande', 'numLigneEbay', 'tamponEbay', 'x', l + '\nreturn extra;'); } catch (e) { dit(false, 'E0 la ligne du lot eBay s’exécute', e.message); }
  const tamponEbay = (o) => (TE ? TE.numeroTamponEbay(o, { numLigne, numSku }) : { tampon: '', nums: [] });
  if (TE) {
    const a = TE.numeroTamponEbay(cmd('VRM-12'), { numLigne, numSku }), b = TE.numeroTamponEbay(cmd('VRM-12', 'VRM-15'), { numLigne, numSku }), c = TE.numeroTamponEbay(cmd('VRM-12', 'ABC-9'), { numLigne, numSku }), d = TE.numeroTamponEbay(cmd('VRM-LOT-12-15-B7'), { numLigne, numSku }), e = TE.numeroTamponEbay(cmd('Nike Air Max 90 blanches 42'), { numLigne, numSku });
    dit(a.tampon === '12' && a.nums.join() === '12', 'E1 une annonce `VRM-12` ⇒ « 12 »', a);
    dit(b.tampon === '12 · 15' && b.nums.join() === '12,15', 'E2 deux annonces dans la commande ⇒ « 12 · 15 », chacune à vérifier (jamais le N° de la 1re seule)', b);
    dit(c.tampon === '12 + 1 sans N°' && c.nums.join() === '12', 'E3 un article sans SKU VRM ⇒ dit « + 1 sans N° » (le texte d’un lot de Vinted), rien d’inventé', c);
    dit(d.tampon === '12 · 15 · B7' && d.nums.length === 3, 'E4 un lot `VRM-LOT-12-15-B7` ⇒ ses trois N°', d);
    dit(e.tampon === '' && !e.nums.length, 'E5 un SKU qui est un TITRE ne donne aucun N°', e);
  }
  if (extraLot) {
    const x2 = { __autre: 'eb', x: { ordre: cmd('VRM-12', 'VRM-15') } };
    let r = null; try { r = extraLot(() => null, () => null, numLigne, tamponEbay, x2); } catch (e) { r = { err: e.message }; }
    dit(r && r.num === '12 · 15' && Array.isArray(r.nums) && r.nums.join() === '12,15', 'E6 le lot « Tout imprimer » : une commande à deux articles porte « 12 · 15 » et ses deux N° (exécuté)', r);
  }
  dit(/\{ site: 'ebay', \.\.\.\(Array\.isArray\(nums\) && nums\.length > 1 \? \{ numeros: nums \} : \{\}\) \}/.test(cptC), 'E7 l’étiquette eBay seule : site ebay, et CHACUN de ses N° passe à la question « N° à vérifier »');

  // ── V. VESTIAIRE, EXÉCUTÉ ───────────────────────────────────────────────────────────────────────────────────────────────────
  try {
    const { numVcVente } = await imp('api/_lib/vestiaire-regle.js');
    const v = (o) => numVcVente({ productId: 'p1', titre: 'Nike Air Max 90 blanches 42 N°12', ...o }, { p9: '40' }, { p2: { numero: '41' } });
    dit(v({}) === '' && v({ productId: 'p9' }) === '40' && v({ productId: 'p2' }) === '41' && v({ ref: 'B7' }) === 'B7', 'V1 Vestiaire : le lien, la référence « VRM-n » lue, le N° donné au produit ; jamais le N° écrit dans un titre', [v({}), v({ productId: 'p9' }), v({ productId: 'p2' }), v({ ref: 'B7' })]);
  } catch (e) { dit(false, 'V1 api/_lib/vestiaire-regle.js se charge', e.message); }

  // ── O. L'OFFRE PAS LUE, DANS L'APP COMME DANS L'EXTENSION ───────────────────────────────────────────────────────────────────
  try {
    const NO = await imp('src/abonnement/numerosOffre.js'), EB = await imp('src/etiquetage/etiquetteBordereau.js'), T = await imp('src/impression/tampons.js');
    const lue = NO.offreLuePourTampon || (() => true);
    dit(lue(null, undefined) === false && lue(null, null) === false && lue(null, { ok: false }) === false && lue(null, { ok: true, obligatoire: true }) === false, 'O1 offre PAS lue : aucune réponse, une réponse en erreur, ou ni plan ni « libre » (la règle de l’extension `offreDeReponse`)', [lue(null, undefined), lue(null, { ok: true, obligatoire: true })]);
    dit(lue('pro', null) === true && lue(null, { ok: true, obligatoire: false }) === true && lue(null, { ok: true, proprietaire: true }) === true, 'O2 offre lue : un plan (réponse ou règle gardée), « abonnement pas obligatoire » (libre), le propriétaire');
    const a = NO.numeroDuTampon({ plan: null, offreLue: lue(null, undefined), numero: '124', numeroEcrit: '57' });
    const b = NO.numeroDuTampon({ plan: null, offreLue: lue(null, { ok: true, obligatoire: false }), numero: '124' });
    const ext = EB.texteEtiquette(T.aEcrire(T.reglageTampons(null)), { vente: { titre: 'Veste en jean' }, annonce: { titre: 'Veste en jean', id: 1 }, numeroVrm: '124', vrmPermis: false, offreLue: false, numeroEcrit: '57' });
    dit(a.numero === '' && a.sansNumVrm === true && a.offrePasLue === true && ext.grand === 'Veste en jean' && !/124|57/.test(JSON.stringify(ext)) && ext.repli === 'offre-pas-lue', 'O3 offre pas lue ⇒ l’app ET l’extension : le titre seul, ni le N° de VRM (124) ni le sien (57), et c’est dit', [a, ext]);
    dit(b.numero === '124' && !b.offrePasLue, 'O4 offre « libre » (paiements pas ouverts) ⇒ le N° de VRM, comme l’extension (`libre`)', b);
  } catch (e) { dit(false, 'O — exception', e && e.stack); }
  const iPB = imprC.indexOf('const poserBordereau = async');
  dit(iPB > 0 && /offreLue = offreLuePourTampon\(planT, abonnementPublie\(\)\);\s*const nt = numeroDuTampon\(\{ plan: planT, offreLue,/.test(imprC.slice(iPB, iPB + 1200)), 'O5 poserBordereau (TOUS les sites) demande à l’offre LUE ce que le tampon porte');
  dit(/if \(r0\.offrePasLue\) \{ try \{ toast\(tr\('impr\.offrePasLue'\)\); \} catch \(_\) \{\} \}/.test(imprC) && /if \(offrePasLue\) \{ try \{ toast\(tr\('impr\.offrePasLue'\)\); \} catch \(_\) \{\} \}/.test(imprC) && (imprC.match(/offrePasLue: !!nt\.offrePasLue/g) || []).length === 3, 'O6 un bordereau seul ET un lot le DISENT (« Offre pas lue : titre seul, sans N° »), chaque sortie de poserBordereau le rend');
  dit(/numero && !offrePasLueIci && !\(await confirmerNumerosAVerifier\(/.test(imprC), 'O7 offre pas lue : aucune question sur un N° qui ne s’imprime pas (§2.10)');
  // Les mots : ceux de l'extension (`et_offre_passu`), dans les 5 langues.
  const m = /et_offre_passu: (\{[^}]*\})/.exec(UI); let motsExt = null; try { motsExt = m ? new Function('return ' + m[1])() : null; } catch (_) { motsExt = null; }
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const s = lire(`src/i18n/langues/${lg}/impression.js`), k = /"impr\.offrePasLue":\s*("(?:[^"\\]|\\.)*")/.exec(s);
    dit(!!k && !!motsExt && JSON.parse(k[1]) === motsExt[lg], `O8 ${lg} : « ${k ? JSON.parse(k[1]) : '—'} » = les mots du panneau de l’extension`);
  }
  console.log(ko ? `❌ audit-tampon-sites : ${ko} rouge(s) sur ${n}` : `✅ audit-tampon-sites : ${n} verts`); process.exit(ko ? 1 : 0);
})();
