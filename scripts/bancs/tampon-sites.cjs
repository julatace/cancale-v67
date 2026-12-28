// ⚠️⚠️ BANC — LE TAMPON DES BORDEREAUX LEBONCOIN, VESTIAIRE ET eBAY, RENDU (28 déc., lot tampon2).
//
// EXÉCUTE le vrai `poserBordereau` (App.jsx + src/ecrans/Impression.js, recollés par _source-app.cjs) dans Chromium avec
// pdf.js, sur des bordereaux FABRIQUÉS ici (_bordereaux-inventes.cjs : adresse INVENTÉE, codes factices — dépôt PUBLIC).
// Le N° de chaque bordereau vient de LA règle d'identité de son site, exécutée ici (jamais d'un titre) :
//   · Leboncoin : `numeroLbcIdentite` (App.jsx) — l'annonce porte la référence « VRM-12 » ;
//   · Vestiaire : `numVcVente` (api/_lib/vestiaire-regle.js) — le N° donné au produit (« 40 ») ;
//   · eBay : `numeroTamponEbay` (src/ebay/tamponEbay.js) — une commande de DEUX annonces `VRM-12` et `VRM-15` ⇒ « 12 · 15 ».
// Pour chaque site, deux offres :
//   T1 offre LUE (19,99 €) : le N° s'écrit (cartouche ET texte du PDF tamponné, lu par pdf.js) avec le titre ;
//   T2 offre PAS LUE (aucune réponse du serveur, aucune règle gardée) : le TITRE seul, aucun N°, `offrePasLue` rendu (dit).
// `CAPTURES=dossier` : chaque page tamponnée en PNG (à REGARDER). `BANC_MUTATION=pasSu` (offre pas lue = permis, l'ancien
// défaut de l'app) : le banc DOIT rougir (§6.1).
require('./_garde-reseau.cjs');
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http'), { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const APP = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
const MUT = process.env.BANC_MUTATION || '';
const CAPT = process.env.CAPTURES || '';
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const CHROME = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

const CI = require('./_code-impression.cjs');
const imp = CI.impression(APP);
if (!imp) { console.log('❌ le code d’impression est introuvable'); process.exit(1); }
let regles = CI.regles();
if (MUT === 'pasSu') regles = regles.split("if (offreLue === false && plan == null) return { numero: '', sansNumVrm: true, offrePasLue: true };").join('');
const DEBUT = '// ── LE TAMPON DU BORDEREAU', FIN = '// ── IMPRIMANTE NORMALE OU THERMIQUE';
const tampon = APP.slice(APP.indexOf(DEBUT), APP.indexOf(FIN));   // tamponnerBordereau, le réglage des tampons (comme tampons-reglages.cjs)
const opt = (re) => { const x = re.exec(APP); return x ? x[0] : ''; };
const LIBRE = [opt(/const TYPES_BORDEREAU = \[[\s\S]*?\n\];/), /const typeBordereau = /.test(imp) ? '' : opt(/const typeBordereau = \([\s\S]*?\n\};/),
  opt(/const TAMPON_ANNULE = [\s\S]*?\nconst choisirTampon = \([\s\S]*?\n\};/)].join('\n');
const SCRIPT = `const chargerPdfjs=async()=>window.pdfjsLib;
let __store={}; const load=(k,d)=>(k in __store?JSON.parse(JSON.stringify(__store[k])):d); const save=(k,v)=>{__store[k]=JSON.parse(JSON.stringify(v));}; const libererOngletPdf=()=>{};
${regles}\n${tampon}\n${imp}\n${LIBRE}
window.__vrm={poserBordereau};`;

const srv = http.createServer((q, r) => {
  const f = q.url.split('?')[0]; let p = '';
  if (f.startsWith('/pdfjs/')) p = path.join(NM, 'pdfjs-dist', 'build', path.basename(f));
  else if (f === '/pdf-lib.js') p = path.join(NM, 'pdf-lib', 'dist', 'pdf-lib.min.js');
  if (!p) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><html><body></body></html>'); }
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(p).pipe(r);
});
// L'offre de la page : posée AVANT le code (les remplaçants de _code-impression.cjs ne s'appliquent qu'à un nom absent).
const OFFRE = `window.__plan = null; window.__abo = undefined; window.reglePlanCourante = () => ({ plan: window.__plan }); window.abonnementPublie = () => window.__abo;
  window.droitsDuPlan = (p) => ({ numerosVrm: ['pro', 'solo', 'illimite'].includes(p) });   // (la grille réelle : audit-offres-finales)`;
const DANS_PAGE = `
window.__tamponner = async (b64, numero, titre, site, offre) => {
  window.__plan = offre === 'lue' ? 'pro' : null; window.__abo = offre === 'lue' ? { ok: true, plan: 'pro' } : undefined;
  const PL = window.PDFLib, octets = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const src = await PL.PDFDocument.load(octets.slice()), out = await PL.PDFDocument.create();
  const r0 = await __vrm.poserBordereau(PL, out, src, { numero, title: titre, pos: null, thermique: false, impression: { site } });
  const o = await out.save(), d = await pdfjsLib.getDocument({ data: o, isEvalSupported: false }).promise;
  let texte = '', png = '';
  try {
    const p = await d.getPage(1); texte = (await p.getTextContent()).items.map((it) => it.str).join(' | ');
    const v = p.getViewport({ scale: 1.3 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: x, viewport: v }).promise; png = c.toDataURL('image/png');
  } finally { await d.destroy(); }
  return { cartouche: r0.cartouche, offrePasLue: r0.offrePasLue === true, mode: (r0.tampons || [])[0], texte, png };
};`;

(async () => {
  console.log('Banc tampon-sites' + (MUT ? ` (mutation ${MUT})` : ''));
  const { fabriquer, fabriquerFormats } = require('./_bordereaux-inventes.cjs');
  const A = await fabriquer(), F = await fabriquerFormats();
  // ── Les N°, par LA règle d'identité de chaque site (exécutée ici) ──
  const { cleNum } = await import(pathToFileURL(path.join(RACINE, 'src', 'ebay', 'skuLot.js')).href);
  const blocApp = (nom) => { const i = APP.indexOf(`const ${nom} = `), j = APP.indexOf('\n};', i); return APP.slice(i, j + 3); };
  const refVRMDe = new Function('cleNum', blocApp('refVRMDe') + '\nreturn refVRMDe;')(cleNum);
  const numeroLbcIdentite = new Function('cleNum', 'refVRMDe', 'numeroExterne', 'numeroEcritLbc', blocApp('numeroLbcIdentite') + '\nreturn numeroLbcIdentite;')(cleNum, refVRMDe, (k) => k, () => '');
  const numDeSkuEbay = new Function('cleNum', 'NUM_OK', blocApp('numDeSkuEbay') + '\nreturn numDeSkuEbay;')(cleNum, /^([A-Z]{1,3})?\d{1,6}$/);
  const { numVcVente } = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'vestiaire-regle.js')).href);
  const { numeroTamponEbay } = await import(pathToFileURL(path.join(RACINE, 'src', 'ebay', 'tamponEbay.js')).href);
  const T = 'Nike Air Max 90 blanches 42';
  const lbc = numeroLbcIdentite({ itemId: '30000000007' }, { 30000000007: { id: '30000000007', subject: T, customRef: 'VRM-12' } }, {});
  const vc = numVcVente({ productId: 'p2', titre: T }, {}, { p2: { numero: '40' } });
  const eb = numeroTamponEbay({ creationDate: '2026-12-20T10:00:00Z', lineItems: [{ sku: 'VRM-12', title: T }, { sku: 'VRM-15', title: 'Veste en jean' }] }, { numLigne: (o, li) => numDeSkuEbay(li.sku), numSku: (k) => numDeSkuEbay('VRM-' + k) }).tampon;
  dit(lbc === '12' && vc === '40' && eb === '12 · 15', 'les N° viennent de LA règle d’identité de chaque site', JSON.stringify({ lbc, vc, eb }));
  const CAS = [['leboncoin', A['mondial-relay'], lbc, T], ['vestiaire', A.chronopost, vc, T], ['ebay', F['colissimo-10x15'], eb, T + ' + Veste en jean']];
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    const pg = await nav.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(`http://localhost:${PORT}/`);
    await pg.addScriptTag({ url: '/pdf-lib.js' });
    await pg.addScriptTag({ type: 'module', content: `import * as m from '/pdfjs/pdf.min.mjs'; m.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'; window.pdfjsLib = { ...m, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } };` });
    await pg.waitForFunction(() => !!window.pdfjsLib, null, { timeout: 30000 });
    await pg.addScriptTag({ content: OFFRE });
    await pg.addScriptTag({ content: SCRIPT });
    await pg.addScriptTag({ content: DANS_PAGE });
    for (const [site, octets, num, titre] of CAS) {
      console.log(`\n── ${site} (N° ${num}) ──`);
      for (const offre of ['lue', 'pas-lue']) {
        let r = null;
        try { r = await pg.evaluate(([b, n, t, s, o]) => __tamponner(b, n, t, s, o), [Buffer.from(octets).toString('base64'), num, titre, site, offre]); } catch (e) { dit(false, `${site} · ${offre} : le vrai code s’exécute`, String(e.message).slice(0, 200)); continue; }
        const c = r.cartouche || {}, ecrit = [c.grand, c.numero, c.titre].filter(Boolean).join(' / ');
        const premier = String(num).split(' · ')[0];
        if (offre === 'lue') {
          dit(String(c.numero || '') === num && !r.offrePasLue && r.texte.includes(premier), `${site} · T1 offre lue : « ${num} » tamponné (cartouche et PDF)`, ecrit);
          dit(!!c.titre, `${site} · T1 le titre aussi`, c.titre);
        } else {
          dit(!c.numero && !/N°/.test(String(c.grand || '')) && !new RegExp('(^|\\D)' + premier + '(\\D|$)').test(String(c.grand || '') + ' ' + String(c.titre || '')) && !!c.titre && r.offrePasLue, `${site} · T2 offre PAS lue : le titre seul, aucun N°, et c’est dit (offrePasLue)`, ecrit + ' · offrePasLue=' + r.offrePasLue);
        }
        if (CAPT && r.png) { fs.mkdirSync(CAPT, { recursive: true }); fs.writeFileSync(path.join(CAPT, `tampon-${site}-${offre}.png`), Buffer.from(r.png.split(',')[1], 'base64')); }
      }
    }
    dit(errs.length === 0, 'aucune erreur dans la page', errs.join(' | ').slice(0, 300));
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} tampon-sites : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
