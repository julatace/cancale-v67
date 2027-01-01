// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — SANS DATE DE PUBLICATION, AUCUN N° (1er janv. 2027, v19-ebay, demande du coordinateur)
//  Le défaut reproduit : une annonce eBay « VRM-82 » publiée le 15 ; le N°82 redonné le 20 à un AUTRE article ; son annonce vendue a quitté
//  la liste (date jamais lue sur cet appareil) ⇒ la commande, son bordereau et son prix d'achat prenaient le N°82 : l'autre carton.
//  EXÉCUTE les vraies règles : App.jsx (`numEbayLu`, `numLigneEbay`, `numerosLigneEbay`, `numLotEbay`, `noterDepuisEbay`, `numEbayAVerifier`),
//  src/ebay/tamponEbay.js (le N° tamponné), api/_lib/double-vente.js (serveur), api/_lib/ebay-vente-direct.js, api/_lib/marque-lue.js.
//    D1–D5 l'app · E1–E3 l'étiquette · S1–S3 le serveur · G1–G3 la date gardée après la vente · `RACINE=<arbre>` : rouge avant.
//  `--mutation` : chaque règle réaffaiblie doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), { pathToFileURL } = require('url'), { spawnSync } = require('child_process');
const ICI = path.join(__dirname, '..'), R = process.env.RACINE ? path.resolve(process.env.RACINE) : ICI;
const MUT = {
  'date inconnue ⇒ le SKU fait foi (app)': ['src/App.jsx', 'if (pub == null) return garde ? k : null;', 'if (pub == null) return k;'],
  'date inconnue ⇒ le SKU fait foi (serveur)': ['api/_lib/double-vente.js', "if (!Number.isFinite(pub)) return '';", "if (!Number.isFinite(pub)) return k;"],
  'N° donné après la publication accepté': ['src/App.jsx', 'return isFinite(q) && q > pub + 60000; })) return null;', 'return false; })) return null;'],
  'le lot oublie la date de son annonce': ['src/App.jsx', "const numLotEbay = (n, dateMs, li) => numEbayLu('VRM-' + n, null, dateMs, _depuisEbay.get(String((li && (li.legacyItemId || li.itemId)) || '')));", "const numLotEbay = (n, dateMs, li) => numEbayLu('VRM-' + n, null, dateMs, 1);"],
  'la dernière date gagne': ['api/_lib/marque-lue.js', 'a > 0 && a < t ? a : t', 't'],
  'une vente au N° pas sûr se tait': ['api/_lib/ebay-vente-direct.js', 'if (!pasSurs.includes(d)) pasSurs.push(d);', ''],
};
if (process.argv.includes('--mutation')) {
  let ko = 0;
  for (const [nom, [f, a, b]] of Object.entries(MUT)) {
    const T = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-date-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(ICI, d), path.join(T, d), { recursive: true });
    fs.symlinkSync(path.join(ICI, 'node_modules'), path.join(T, 'node_modules')); fs.copyFileSync(path.join(ICI, 'package.json'), path.join(T, 'package.json'));
    const s = fs.readFileSync(path.join(T, f), 'utf8'); if (s.split(a).length !== 2) { console.log(`❌ mutation introuvable : ${nom}`); ko++; continue; }
    fs.writeFileSync(path.join(T, f), s.replace(a, () => b));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, RACINE: T }, encoding: 'utf8' });
    if (r.status === 0) { ko++; console.log(`❌ RESTE VERT : ${nom}`); } else console.log(`🔴 ${nom} — ${(r.stdout.match(/❌[^\n]*/) || [''])[0].slice(0, 120)}`);
    fs.rmSync(T, { recursive: true, force: true });
  }
  process.exit(ko ? 1 : 0);
}
const parser = require(path.join(ICI, 'node_modules', '@babel', 'parser'));
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d)}`); };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);
const NOMS = ['cleNum', 'NUM_OK', 'numDeSkuEbay', 'skuEbayDe', 'traductionAnnonce', 'numeroExterne', 'PANNE_NUMEROS', 'ficheAVerifier', 'normTitle', 'LIENS_EBAY', '_depuisEbay', '_fichesEbayMemo', 'noterDepuisEbay',
  'fichesPourEbay', 'lienEbay', 'numEbayLu', 'numLigneEbay', 'numLotEbay', 'numEbayAVerifier', 'numerosLigneEbay'];
function charger(store, numerosDeSkuLot, mk = null) {
  const APP = require('./_source-app.cjs').sourceAppDe(path.join(R, 'src', 'App.jsx')), ast = parser.parse(APP, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true }), out = [];
  const la = new Set(); for (const n of ast.program.body) { const ns = n.type === 'FunctionDeclaration' && n.id ? [n.id.name] : n.type === 'VariableDeclaration' ? n.declarations.map((d) => d.id && d.id.name) : []; if (ns.some((x) => NOMS.includes(x))) { out.push(APP.slice(n.start, n.end)); ns.forEach((x) => la.add(x)); } }
  const ctx = { archiveNumeros: () => (mk ? mk.archive : ''), marqueurNumerotation: () => mk, coupureNumerotation: () => (mk ? Date.parse(mk.coupure) : null), numeroEcritActif: () => false, ouNumeroEcrit: () => null, lireNumeroTexte: () => ({ etat: 'vide' }),
    numerosDeSkuLot, load: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d), console, Date, Math, JSON, Map, Set, Object, String, Number, isFinite };
  vm.createContext(ctx); vm.runInContext(out.join('\n') + `\n;this.F = { ${NOMS.filter((x) => la.has(x) && /^num|^noter/.test(x)).join(', ')} };`, ctx); return ctx.F;
}
(async () => {
  const LOT = await imp('src/ebay/skuLot.js'), T = await imp('src/ebay/tamponEbay.js'), DV = await imp('api/_lib/double-vente.js'), VD = await imp('api/_lib/ebay-vente-direct.js'), ML = await imp('api/_lib/marque-lue.js');
  const PUB = '2026-12-15T10:00:00.000Z', APRES = '2026-12-20T10:00:00.000Z', AVANT = '2026-12-01T10:00:00.000Z', VENTE = '2026-12-28T10:00:00.000Z';
  const fiches = { autre: { numero: '82', auto: true, numberedAt: APRES, title: 'Autre article' }, vrai: { numero: '30', auto: true, numberedAt: AVANT, title: 'Le bon' }, lie: { numero: '41', auto: true, numberedAt: APRES }, l1: { numero: '12', auto: true, numberedAt: AVANT }, l2: { numero: '15', auto: true, numberedAt: APRES } };
  const store = () => ({ vinted_annonce_numeros: fiches, vrm_ebay_liens: { 128000000041: { pairId: 'lie', numero: '41' } } });
  const cmd = (sku, id) => ({ orderId: '07-1', creationDate: VENTE, lineItems: [{ sku, legacyItemId: id }] }), li = (o) => o.lineItems[0];
  const F = charger(store(), LOT.numerosDeSkuLot), tampon = (o, G = F) => T.numeroTamponEbay(o, { numLigne: G.numLigneEbay, numSku: (n, ord, l) => (G.numLotEbay ? G.numLotEbay(n, Date.parse(ord.creationDate), l) : G.numEbayLu('VRM-' + n, null, Date.parse(ord.creationDate))) });
  const A = cmd('VRM-82', '128000000082');
  dit(F.numLigneEbay(A, li(A)) == null, 'D1 annonce jamais lue, N°82 redonné après sa publication ⇒ la commande n’a AUCUN N° (avant : celui de l’autre article)', F.numLigneEbay(A, li(A)));
  const B = cmd('VRM-30', '128000000030');
  dit(F.numLigneEbay(B, li(B)) == null && F.numEbayLu('VRM-30', '128000000030') == null, 'D2 date inconnue, même avec un N° ancien ⇒ aucun N°, jamais deviné (commande, prix d’achat)', F.numLigneEbay(B, li(B)));
  dit(typeof F.numEbayAVerifier === 'function' && F.numEbayAVerifier(B, li(B)) === true && F.numEbayAVerifier(cmd('', '1'), { sku: '', legacyItemId: '1' }) === false, 'D3 … dit « N° à vérifier » ; une annonce sans référence reste « sans N° »');
  const C = cmd('VRM-82', '128000000041'); dit(F.numLigneEbay(C, li(C)) === '41', 'D4 un lien par identité (publié par VRM, « Relier ») n’a besoin d’aucune date', F.numLigneEbay(C, li(C)));
  const mk = { archive: 'B', coupure: '2026-10-11T00:00:00.000Z', ebayAnnonces: { 128000000053: { 553: '30' } } }, M = charger({ ...store(), vinted_annonce_numeros: { ...fiches, vieux: { numero: 'B230', numberedAt: APRES } } }, LOT.numerosDeSkuLot, mk);
  const E = cmd('VRM-553', '128000000053'), V = { ...cmd('VRM-230', '128000000230'), creationDate: '2026-10-05T10:00:00.000Z' };
  dit(M.numLigneEbay(E, li(E)) === '30' && M.numLigneEbay(V, li(V)) === 'B230', 'D5 traduit par la carte de CETTE annonce, ou « B230 » d’une vente d’avant la remise à zéro : prouvé sans date', [M.numLigneEbay(E, li(E)), M.numLigneEbay(V, li(V))]);
  const L = cmd('VRM-LOT-12-15', '128000000099');
  dit(tampon(A).tampon === '' && tampon(B).tampon === '', 'E1 l’étiquette suit la même règle : aucun N° tamponné', [tampon(A).tampon, tampon(B).tampon]);
  dit(!tampon(L).nums.length, 'E2 un lot dont l’annonce n’a pas de date : aucun de ses N°', tampon(L));
  // La date gardée par la synchro : la première lue, encore là quand l'annonce vendue a quitté la liste.
  const fus = ML.fusionDepuisEbay, carte = fus ? fus(fus({}, [{ itemId: '128000000082', depuis: PUB }, { itemId: '128000000030', depuis: PUB }, { itemId: '128000000099', depuis: PUB }]), [{ itemId: '128000000030', depuis: VENTE }, { itemId: '128000000007' }]) : null;
  dit(!!carte && carte['128000000082'] === Date.parse(PUB) && carte['128000000030'] === Date.parse(PUB) && !('128000000007' in carte), 'G1 la synchro garde la PREMIÈRE date lue, même vendue ; sans date, rien', carte);
  if (F.noterDepuisEbay) F.noterDepuisEbay(carte);
  dit(!!F.noterDepuisEbay && F.numLigneEbay(B, li(B)) === '30' && tampon(B).tampon === '30', 'G2 la date connue, le bon N° revient : commande et étiquette', [F.numLigneEbay(B, li(B)), tampon(B).tampon]);
  dit(F.numLigneEbay(A, li(A)) == null && tampon(A).tampon === '', 'G3 … et le N°82 donné APRÈS la publication reste refusé', F.numLigneEbay(A, li(A)));
  dit(tampon(L).nums.join() === '12', 'E3 le lot daté : 12 (donné avant) tamponné, 15 (donné après) jamais', tampon(L));
  dit(DV.numeroAnnonceEbay({ itemId: '128000000030', sku: 'VRM-30' }, null, fiches, {}) === '' && DV.numeroAnnonceEbay({ itemId: '128000000030', sku: 'VRM-30', depuis: PUB }, null, fiches, {}) === '30', 'S1 le serveur dit pareil (retrait, notifications)');
  const p = VD.aRetirer({ lignes: [{ itemId: '128000000030', sku: 'VRM-30' }], annonces: new Map(), mk: null, fiches, liensEbay: {}, vinted: new Map([['30', [{ id: '900000001', uid: '11' }]]]), lbc: null });
  dit(!p.masquer.length && p.pasSurs.includes('30'), 'S2 vendu sur eBay, date inconnue ⇒ rien n’est masqué sur Vinted, et c’est DIT (« à vérifier »)', p);
  const q = VD.aRetirer({ lignes: [{ itemId: '128000000030', sku: 'VRM-30' }], annonces: new Map([['128000000030', { itemId: '128000000030', depuis: Date.parse(PUB) }]]), mk: null, fiches, liensEbay: {}, vinted: new Map([['30', [{ id: '900000001', uid: '11' }]]]), lbc: null });
  dit(q.masquer.length === 1 && !q.pasSurs.length, 'S3 la date gardée ⇒ l’annonce Vinted du bon article est masquée', q);
  const S = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8'), EB = fs.readFileSync(path.join(R, 'api/ebay.js'), 'utf8');
  dit(/noterDepuisEbay\(ligne\.d\)/.test(S) && /d:data->depuis/.test(S) && /depuis: dep/.test(EB) && /numLotEbay\(n,/.test(S) && !/numero: numDeSkuEbay\(x\.sku\)/.test(S), 'G4 câblé : la synchro range la date, l’écran des colis la lit, aucune carte ne montre le N° brut du SKU');
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-date-publication${ko ? ` : ${ko} rouge(s)` : ''}`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
