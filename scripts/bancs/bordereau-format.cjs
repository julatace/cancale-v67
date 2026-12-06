// ⚠️⚠️ BANC — IMPRIMANTE CLASSIQUE = UNE FEUILLE A4, THERMIQUE = UNE ÉTIQUETTE 10×15 (2 déc., lot bordereau-format).
//
// Julien, capture de l'aperçu (9 bordereaux, réglage « Normale · A4 ») : « Pourquoi ici j'ai un bordereau d'imprimante
// thermique alors que j'ai sélectionné classique ? ». Un PDF livré DÉJÀ au format étiquette (Colissimo 10×15…) partait
// tel quel en imprimante classique : une page 10×15, et un tampon N° minuscule dessus.
//
// Ce banc EXÉCUTE le vrai `poserBordereau` d'App.jsx (et tout ce qu'il appelle) dans Chromium avec pdf.js, sur des
// bordereaux FABRIQUÉS (pdf-lib, `_bordereaux-inventes.cjs` : étiquettes 10×15 Colissimo et Chronopost, Mondial Relay
// 103×153, Relais Colis couchée 150×100, Colissimo à 2 pages, une A4 Mondial Relay avec consignes) — aucun vrai
// bordereau, aucune vraie adresse (dépôt PUBLIC). Il juge le PDF IMPRIMÉ :
//   CLASSIQUE (normale)
//     F1 chaque page du PDF imprimé est une A4 (595×842 pt ; une A4 couchée reste une A4) ;
//     F2 l'étiquette est à sa TAILLE RÉELLE : la boîte de son encre sur la feuille = celle de la page d'origine (± 1,5 pt) ;
//     F3 son pointillé de découpe l'entoure (encre sur les quatre côtés, à 4 mm) ;
//     F4 le N° du tampon fait au moins 12 mm de haut, MESURÉ sur le rendu (rangées d'encre de sa 1ʳᵉ ligne) ;
//     F5 le tampon ne recouvre AUCUN pixel ni AUCUN texte de la page sans tampon (la même page posée sans N° ni titre) ;
//     F6 le tampon est sur l'étiquette, sinon dans la marge de la feuille À CÔTÉ d'elle (≤ 25 mm de son bord) ;
//     F7 une 2ᵉ page au format étiquette a SA feuille A4 (aucune page 10×15 imprimée en classique).
//   THERMIQUE
//     T1 chaque page est une étiquette 100×150 mm (283×425 pt) ;
//     T2 une étiquette par page (le PDF d'une étiquette seule donne une page, plus au plus la fiche de préparation).
// `BANC_MUTATION=sansA4` (la page au format étiquette repart telle quelle) ou `petit` (le N° lisible retiré) : le banc
// DOIT rougir (§6.1). Sur origin/main d'avant ce lot : rouge (F1, F4).
// `CAPTURES=dossier` : le rendu de chaque page imprimée (PNG).
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http');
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

// ── Le VRAI code, extrait d'App.jsx (comme tampon-sans-texte.cjs) ────────────
const m = (re, quoi) => { const x = re.exec(APP); if (!x) throw Error(quoi + ' introuvable dans App.jsx'); return x[0]; };
const bloc = (n) => m(new RegExp(`const ${n} = (?:async )?\\([\\s\\S]*?\\n\\};`), n);
const ligne = (n) => m(new RegExp(`const ${n} = [^\\n]*\\n`), n);
const DEBUT = '// ── LE TAMPON DU BORDEREAU', FIN = '// ── IMPRIMANTE NORMALE OU THERMIQUE';
let tampon = APP.slice(APP.indexOf(DEBUT), APP.indexOf(FIN));
let code = [m(/const PAS_L_ETIQUETTE = \/[^\n]*\n/, 'PAS_L_ETIQUETTE'), m(/const _mulM = \([^\n]*\n/, '_mulM'), m(/const _apM = \([^\n]*\n/, '_apM'),
  ligne('MM_PT'), ligne('ETIQ_TH'), ligne('TAILLES_ETIQUETTE'), ligne('TH_MARGE'),
  bloc('relevePage'), bloc('_couperSelon'), bloc('estTailleEtiquette'), bloc('avecSens'), bloc('zoneEtiquette'),
  bloc('placementThermique'), bloc('poserEtiquettesThermiques'), bloc('poserBordereau')].join('\n');
{ const CI = require('./_code-impression.cjs'); const imp = CI.impression(APP); if (imp) code = CI.regles() + '\n' + imp; }
const muter = (s, a, b, quoi) => { if (!s.includes(a)) { dit(false, `mutation « ${quoi} » applicable`, 'motif absent'); return s; } return s.split(a).join(b); };
if (MUT === 'sansA4') code = muter(code, 'if (!thermique && estPageEtiquette(first)) {', 'if (false) {', 'sansA4');
if (MUT === 'petit') tampon = muter(tampon, 'const VARS = o.lisible ? CARTOUCHES_LISIBLES : CARTOUCHES;', 'const VARS = CARTOUCHES;', 'petit');
const opt = (re) => { const x = re.exec(APP); return x ? x[0] : ''; };
const LIBRE = [opt(/const TYPES_BORDEREAU = \[[\s\S]*?\n\];/), /const typeBordereau = /.test(code) ? '' : opt(/const typeBordereau = \([\s\S]*?\n\};/),
  opt(/const TAMPON_ANNULE = [\s\S]*?\nconst choisirTampon = \([\s\S]*?\n\};/)].join('\n');
const SCRIPT = `const chargerPdfjs=async()=>window.pdfjsLib;
let __store={}; const load=(k,d)=>(k in __store?JSON.parse(JSON.stringify(__store[k])):d); const save=(k,v)=>{__store[k]=JSON.parse(JSON.stringify(v));}; const libererOngletPdf=()=>{};
${code}\n${tampon}\n${LIBRE}
window.__vrm={poserBordereau};`;

const { fabriquerFormats, NUMERO, TITRE } = require('./_bordereaux-inventes.cjs');

const srv = http.createServer((q, r) => {
  const f = q.url.split('?')[0]; let p = '';
  if (f.startsWith('/pdfjs/')) p = path.join(NM, 'pdfjs-dist', 'build', path.basename(f));
  else if (f === '/pdf-lib.js') p = path.join(NM, 'pdf-lib', 'dist', 'pdf-lib.min.js');
  if (!p) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><html><body></body></html>'); }
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(p).pipe(r);
});
const DANS_PAGE = `
const __S = 3;   // px par point
const __rendreBanc = async (octets, n) => {
  const d = await pdfjsLib.getDocument({ data: octets.slice(), isEvalSupported: false }).promise;
  try {
    const pg = await d.getPage(n), v = pg.getViewport({ scale: __S }), v1 = pg.getViewport({ scale: 1 });
    const c = document.createElement('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height);
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: v }).promise;
    const items = (await pg.getTextContent()).items.filter(it => it.str && it.str.trim()).map(it => { const t = pdfjsLib.Util.transform(v1.transform, it.transform), h = Math.hypot(t[2], t[3]); return { s: it.str, x: t[4], y: t[5] - h, w: it.width, h }; });
    return { c, x, W: v1.width, H: v1.height, items, n: d.numPages };
  } finally { await d.destroy(); }
};
const __encreBoiteBanc = (R, b, seuil = 245) => { const px = R.x.getImageData(Math.floor(b.x * __S), Math.floor(b.y * __S), Math.max(1, Math.ceil(b.w * __S)), Math.max(1, Math.ceil(b.h * __S))).data; let n = 0; for (let i = 0; i < px.length; i += 4) if (Math.min(px[i], px[i + 1], px[i + 2]) < seuil) n++; return n; };
// La boîte de l'encre d'une zone (points) : colonnes / rangées qui portent au moins 2 px sombres.
const __boiteEncreBanc = (R, z, seuil = 200) => {
  const x0 = Math.max(0, Math.floor(z.x * __S)), y0 = Math.max(0, Math.floor(z.y * __S)), w = Math.min(R.c.width - x0, Math.ceil(z.w * __S)), h = Math.min(R.c.height - y0, Math.ceil(z.h * __S));
  const d = R.x.getImageData(x0, y0, w, h).data, cols = new Uint32Array(w), rangs = new Uint32Array(h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < seuil) { cols[x]++; rangs[y]++; } }
  let a = -1, b = -1, c = -1, e = -1; for (let x = 0; x < w; x++) if (cols[x] >= 2) { if (a < 0) a = x; b = x; } for (let y = 0; y < h; y++) if (rangs[y] >= 2) { if (c < 0) c = y; e = y; }
  return b < 0 ? null : { x: (x0 + a) / __S, y: (y0 + c) / __S, w: (b - a + 1) / __S, h: (e - c + 1) / __S };
};
// La hauteur de la 1ʳᵉ ligne d'encre dans la boîte du tampon (le N°) : la 1ʳᵉ suite de rangées sombres.
const __hauteurBanc = (R, b) => {
  const x0 = Math.floor(b.x * __S), y0 = Math.floor(b.y * __S), w = Math.ceil(b.w * __S), h = Math.ceil(b.h * __S), d = R.x.getImageData(x0, y0, w, h).data;
  let debut = -1, fin = -1;
  for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 128) n++; }
    if (n >= 2) { if (debut < 0) debut = y; fin = y; } else if (debut >= 0) break; }
  return debut < 0 ? 0 : (fin - debut + 1) / __S;
};
window.__mesurer = async (b64, numero, titre, thermique, captures) => {
  const PL = window.PDFLib, octets = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const poser = async (n, t) => { const src = await PL.PDFDocument.load(octets.slice()), out = await PL.PDFDocument.create(); const r0 = await __vrm.poserBordereau(PL, out, src, { numero: n, title: t, pos: null, thermique }); return { r0, bytes: await out.save(), pages: out.getPages().map((p) => { const s = p.getSize(); return [s.width, s.height]; }) }; };
  const A = await poser(numero, titre), B = thermique ? null : await poser('', '');
  const src = await PL.PDFDocument.load(octets.slice()), tailleSrc = src.getPages().map((p) => { const s = p.getSize(); return [s.width, s.height]; });
  const pose = (A.r0.poses || [])[0] || null;
  const res = { pages: A.pages, tailleSrc, mode: pose ? pose.mode : (A.r0.tampons || [])[0], place: pose && pose.place, zone: pose ? pose.zone || '' : '', etiquette: pose ? pose.etiquette || null : null, isole: !!A.r0.isole, png: [] };
  if (!thermique && res.place) {
    const RA = await __rendreBanc(A.bytes, 1), RB = await __rendreBanc(B.bytes, 1);
    res.hauteurN = __hauteurBanc(RA, res.place);
    res.encreSous = __encreBoiteBanc(RB, res.place);
    const b = res.place; res.textesSous = RB.items.filter(it => it.x < b.x + b.w && it.x + it.w > b.x && it.y < b.y + b.h && it.y + it.h > b.y).map(it => it.s.slice(0, 30));
    if (res.etiquette) {
      const e = res.etiquette, RS = await __rendreBanc(octets, 1);
      res.encreSrc = __boiteEncreBanc(RS, { x: 0, y: 0, w: RS.W, h: RS.H });
      res.encreEtiq = __boiteEncreBanc(RB, { x: e.x - 1, y: e.y - 1, w: e.w + 2, h: e.h + 2 });
      const c = 4 * 72 / 25.4, bande = (z) => __encreBoiteBanc(RB, z, 200) > 0;
      res.coupe = { haut: bande({ x: e.x, y: e.y - c - 1, w: e.w, h: 2 }), bas: bande({ x: e.x, y: e.y + e.h + c - 1, w: e.w, h: 2 }), gauche: bande({ x: e.x - c - 1, y: e.y, w: 2, h: e.h }), droite: bande({ x: e.x + e.w + c - 1, y: e.y, w: 2, h: e.h }) };
    }
  }
  if (captures) for (let i = 1; i <= A.pages.length; i++) { const R = await __rendreBanc(A.bytes, i); res.png.push(R.c.toDataURL('image/png')); }
  return res;
};`;

const A4 = [595.28, 841.89], TH = [283.46, 425.2];
const estA4 = ([w, h]) => (Math.abs(w - A4[0]) < 1 && Math.abs(h - A4[1]) < 1) || (Math.abs(w - A4[1]) < 1 && Math.abs(h - A4[0]) < 1);
const estTh = ([w, h]) => Math.abs(w - TH[0]) < 1 && Math.abs(h - TH[1]) < 1;
const MM = 72 / 25.4;
(async () => {
  console.log('Banc bordereau-format' + (MUT ? ` (mutation ${MUT})` : ''));
  const pdfs = await fabriquerFormats();
  await new Promise((ok2) => srv.listen(PORT, ok2));
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    const pg = await nav.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(`http://localhost:${PORT}/`);
    await pg.addScriptTag({ url: '/pdf-lib.js' });
    await pg.addScriptTag({ type: 'module', content: `import * as m from '/pdfjs/pdf.min.mjs'; m.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'; window.pdfjsLib = { ...m, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } };` });
    await pg.waitForFunction(() => !!window.pdfjsLib, null, { timeout: 30000 });
    await pg.addScriptTag({ content: SCRIPT });
    await pg.addScriptTag({ content: DANS_PAGE });
    for (const [nom, octets] of Object.entries(pdfs)) {
      for (const thermique of [false, true]) {
        const mode = thermique ? 'thermique' : 'classique';
        console.log(`\n── ${nom} · ${mode} ──`);
        let r = null;
        try { r = await pg.evaluate(([b, n, t, th, c]) => __mesurer(b, n, t, th, c), [Buffer.from(octets).toString('base64'), NUMERO, TITRE, thermique, !!CAPT]); } catch (e) { dit(false, `${nom} ${mode} : le vrai code s'exécute`, String(e.message).slice(0, 200)); continue; }
        const tailles = r.pages.map(([w, h]) => `${w.toFixed(0)}×${h.toFixed(0)}`).join(', ');
        if (!thermique) {
          dit(r.pages.every(estA4), `${nom} classique : F1 chaque page imprimée est une A4`, tailles);
          const etiqSrc = estTh([Math.min(...r.tailleSrc[0]), Math.max(...r.tailleSrc[0])]) || Math.max(...r.tailleSrc[0]) < 530;
          if (etiqSrc) {
            const a = r.encreSrc, b = r.encreEtiq;
            dit(!!(a && b && Math.abs(a.w - b.w) <= 1.5 && Math.abs(a.h - b.h) <= 1.5), `${nom} classique : F2 l'étiquette à sa taille réelle (encre ${a ? a.w.toFixed(1) + '×' + a.h.toFixed(1) : '?'} pt à l'origine)`, b ? `${b.w.toFixed(1)}×${b.h.toFixed(1)} pt sur la feuille` : 'aucune étiquette repérée sur la feuille');
            dit(!!(r.coupe && r.coupe.haut && r.coupe.bas && r.coupe.gauche && r.coupe.droite), `${nom} classique : F3 le pointillé de découpe l'entoure`, JSON.stringify(r.coupe || null));
            if (r.tailleSrc.length > 1) dit(r.pages.length >= r.tailleSrc.length && r.pages.every(estA4), `${nom} classique : F7 la page suivante (format étiquette) a sa feuille A4`, tailles);
          }
          if (r.place) {
            dit(r.hauteurN >= 12 * MM, `${nom} classique : F4 le N° fait au moins 12 mm de haut (mesuré sur le rendu)`, `${(r.hauteurN / MM).toFixed(1)} mm`);
            dit(r.encreSous === 0 && (r.textesSous || []).length === 0, `${nom} classique : F5 le tampon ne recouvre aucun pixel ni aucun texte`, `${r.encreSous} px · ${(r.textesSous || []).join(' | ')}`);
            const e = r.etiquette, p = r.place;
            const dedans = e && p.x >= e.x - 1 && p.y >= e.y - 1 && p.x + p.w <= e.x + e.w + 1 && p.y + p.h <= e.y + e.h + 1;
            const ecart = e ? Math.max(0, e.x - (p.x + p.w), p.x - (e.x + e.w), e.y - (p.y + p.h), p.y - (e.y + e.h)) : Infinity;
            dit(!e || dedans || ecart <= 25 * MM, `${nom} classique : F6 le tampon est sur l'étiquette, sinon à côté d'elle`, dedans ? 'sur l’étiquette' : `${(ecart / MM).toFixed(1)} mm de son bord`);
          } else dit(r.mode === 'fiche', `${nom} classique : le tampon est posé`, r.mode);
        } else {
          dit(r.pages.every(estTh), `${nom} thermique : T1 chaque page est une étiquette 100×150 mm`, tailles);
          const nEtiq = r.tailleSrc.length;
          dit(r.pages.length <= nEtiq + 1, `${nom} thermique : T2 une étiquette par page`, `${r.pages.length} page(s) pour ${nEtiq} page(s) d'origine`);
        }
        if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); r.png.forEach((u, i) => fs.writeFileSync(path.join(CAPT, `${nom}-${mode}-p${i + 1}.png`), Buffer.from(u.split(',')[1], 'base64'))); }
      }
    }
    dit(errs.length === 0, 'aucune erreur dans la page', errs.join(' | ').slice(0, 200));
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} bordereau-format : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
