// ⚠️⚠️ BANC — LE TAMPON PAR DÉFAUT NE RECOUVRE JAMAIS UN TEXTE IMPRIMÉ (1er déc., lot apercu-bordereaux).
//
// Julien, capture de l'aperçu « 5 bordereaux » : le tampon « N° 260 + titre » posé PAR-DESSUS les consignes du
// transporteur (« 1. On imprime l'étiquette… 4. On emballe… »), illisible. La recherche d'un blanc ne voyait que
// l'encre sombre (luminance < 200) : un texte gris clair ou jaune pâle passait pour du papier.
//
// Ce banc EXÉCUTE le vrai `poserBordereau` d'App.jsx (et tout ce qu'il appelle) dans Chromium avec pdf.js, sur des
// bordereaux FABRIQUÉS ici (pdf-lib) : consignes du transporteur + étiquette (adresse INVENTÉE, code-barres et QR
// factices) — aucun vrai bordereau (dépôt PUBLIC). Formes : Vinted Go, Mondial Relay, Relais Colis, Chronopost
// (A4 paysage, deux colonnes), Colissimo (10×15). Consignes en gris clair (0,82 ⇒ luminance 209) et une ligne
// surlignée jaune pâle (luminance ≈ 237) : réalistes, et invisibles pour l'ancien seuil.
// Pour chaque forme (imprimante normale), il juge sur le RENDU de la page d'ORIGINE (sans tampon) :
//   S1 le tampon est posé (zone blanche, marge de l'étiquette ou fiche colis — jamais rien) ;
//   S2 dans la boîte du tampon, AUCUN pixel imprimé (min(R,G,B) < 245, à 2 px/pt) ;
//   S3 aucune boîte de texte (pdf.js) ne touche la boîte du tampon ;
//   S4 quand l'étiquette a un blanc, le tampon y est (`zone: 'etiquette'`) : il se voit dans l'aperçu (étiquette en grand) ;
//   S5 la pose dit où est l'étiquette (`pose.etiquette`) pour les A4.
// `BANC_MUTATION=sansBoites` (les boîtes de texte ignorées) ou `sansBoites+seuilAncien` (en plus le seuil 200 seul) ou
// `sansCadre` (l'étiquette pas préférée) : le banc DOIT rougir (§6.1). Sur origin/main d'avant ce lot : rouge.
// `CAPTURES=dossier` : le rendu de chaque page tamponnée (PNG), la boîte du tampon cerclée.
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const PL = require(path.join(NM, 'pdf-lib'));
const APP = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
const MUT = process.env.BANC_MUTATION || '';
const CAPT = process.env.CAPTURES || '';
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const CHROME = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

// ── Le VRAI code, extrait d'App.jsx (comme tampon-bordereau.cjs) ─────────────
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
if (MUT.includes('sansBoites')) tampon = muter(tampon, 'const textes = (rendu.boitesTexte || [])', 'const textes = [].concat([])', 'sansBoites');
if (MUT.includes('seuilAncien')) tampon = muter(tampon, 'const TAMPON_STRICT = 235;', 'const TAMPON_STRICT = 200;', 'seuilAncien');
if (MUT.includes('sansCadre')) { tampon = muter(tampon, 'if (e && !cible && !o.seulementCadre) passes.push(', 'if (false) passes.push(', 'sansCadre'); tampon = muter(tampon, '(ps.zone === \'etiquette\' || o.versCadre) && e ?', 'false ?', 'sansCadre (vers l’étiquette)'); }
const opt = (re) => { const x = re.exec(APP); return x ? x[0] : ''; };
const LIBRE = [opt(/const TYPES_BORDEREAU = \[[\s\S]*?\n\];/), /const typeBordereau = /.test(code) ? '' : opt(/const typeBordereau = \([\s\S]*?\n\};/),
  opt(/const TAMPON_ANNULE = [\s\S]*?\nconst choisirTampon = \([\s\S]*?\n\};/)].join('\n');
const SCRIPT = `const chargerPdfjs=async()=>window.pdfjsLib;
let __store={}; const load=(k,d)=>(k in __store?JSON.parse(JSON.stringify(__store[k])):d); const save=(k,v)=>{__store[k]=JSON.parse(JSON.stringify(v));}; const libererOngletPdf=()=>{};
${code}\n${tampon}\n${LIBRE}
window.__vrm={poserBordereau};`;

const { fabriquer, NUMERO, TITRE } = require('./_bordereaux-inventes.cjs');
// L'étiquette d'une forme a-t-elle un blanc pour un tampon ? (S4 seulement là où on l'attend)
const ETIQUETTE_ATTENDUE = { 'vinted-go': true, 'mondial-relay': true, 'relais-colis': null, chronopost: true, colissimo: null };

const srv = http.createServer((q, r) => {
  const f = q.url.split('?')[0]; let p = '';
  if (f.startsWith('/pdfjs/')) p = path.join(NM, 'pdfjs-dist', 'build', path.basename(f));
  else if (f === '/pdf-lib.js') p = path.join(NM, 'pdf-lib', 'dist', 'pdf-lib.min.js');
  if (!p) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><html><body></body></html>'); }
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(p).pipe(r);
});
const DANS_PAGE = `
window.__mesurer = async (b64, numero, titre, captures) => {
  const PL = window.PDFLib, octets = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const src = await PL.PDFDocument.load(octets.slice()), out = await PL.PDFDocument.create();
  const r0 = await __vrm.poserBordereau(PL, out, src, { numero, title: titre, pos: null, thermique: false });
  const pose = (r0.poses || [])[0] || null;
  const res = { surA4: !!r0.surA4, mode: pose ? pose.mode : (r0.tampons || [])[0], place: pose && pose.place, zone: pose ? pose.zone || '' : '', etiquette: pose ? pose.etiquette || null : null, encre: null, textes: null };
  // Le rendu de la page d'ORIGINE (sans tampon) : ce qu'il y avait sous la boîte du tampon.
  // (2 déc., lot bordereau-format) Une étiquette 10×15 en imprimante classique est posée sur une feuille A4 : la page
  // d'origine est alors CETTE feuille, posée sans N° ni titre.
  let ref = octets;
  if (r0.surA4) { const s2 = await PL.PDFDocument.load(octets.slice()), o2 = await PL.PDFDocument.create(); await __vrm.poserBordereau(PL, o2, s2, { numero: '', title: '', pos: null, thermique: false }); ref = await o2.save(); }
  const S = 2, d = await pdfjsLib.getDocument({ data: ref.slice(), isEvalSupported: false }).promise;
  try {
    const pg = await d.getPage(1), v = pg.getViewport({ scale: S });
    const c = document.createElement('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height);
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: v }).promise;
    if (res.place) {
      const b = res.place, px = x.getImageData(Math.floor(b.x * S), Math.floor(b.y * S), Math.max(1, Math.ceil(b.w * S)), Math.max(1, Math.ceil(b.h * S))).data;
      let n = 0; for (let i = 0; i < px.length; i += 4) if (Math.min(px[i], px[i + 1], px[i + 2]) < 245) n++;
      res.encre = n;
      const v1 = pg.getViewport({ scale: 1 });
      const items = (await pg.getTextContent()).items.filter(it => it.str && it.str.trim());
      res.textes = items.filter(it => { const t = pdfjsLib.Util.transform(v1.transform, it.transform), h = Math.hypot(t[2], t[3]), x0 = t[4], y1 = t[5], y0 = y1 - h; return x0 < b.x + b.w && x0 + it.width > b.x && y0 < b.y + b.h && y1 > b.y; }).map(it => it.str.slice(0, 40));
    }
    if (captures) {
      const o = await out.save(), d2 = await pdfjsLib.getDocument({ data: o, isEvalSupported: false }).promise;
      try { const p2 = await d2.getPage(1), v2 = p2.getViewport({ scale: 1.4 }); const c2 = document.createElement('canvas'); c2.width = v2.width; c2.height = v2.height; const x2 = c2.getContext('2d'); x2.fillStyle = '#fff'; x2.fillRect(0, 0, c2.width, c2.height); await p2.render({ canvasContext: x2, viewport: v2 }).promise;
        if (res.place) { x2.strokeStyle = '#d00'; x2.lineWidth = 2; x2.strokeRect(res.place.x * 1.4 - 2, res.place.y * 1.4 - 2, res.place.w * 1.4 + 4, res.place.h * 1.4 + 4); }
        if (res.etiquette) { x2.strokeStyle = '#0a6'; x2.setLineDash([6, 4]); x2.strokeRect(res.etiquette.x * 1.4, res.etiquette.y * 1.4, res.etiquette.w * 1.4, res.etiquette.h * 1.4); }
        res.png = c2.toDataURL('image/png'); } finally { await d2.destroy(); }
    }
  } finally { await d.destroy(); }
  return res;
};`;

(async () => {
  console.log('Banc tampon-sans-texte' + (MUT ? ` (mutation ${MUT})` : ''));
  const pdfs = await fabriquer();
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
    // (2 déc., lot bordereau-format) Une forme de plus : des consignes JAUNE PÂLE (luminance ≈ 237, au-dessus de l'encre
    // stricte) remplissent la bande juste au-dessus de l'étiquette — le blanc le plus proche d'elle. Seules les boîtes de
    // texte du PDF les protègent (mutation `sansBoites`).
    { const { dessinerEtiquette } = await import(require('url').pathToFileURL(path.join(RACINE, 'src', 'impression', 'bordereauExemple.js')).href);
      const d = await PL.PDFDocument.create(), p = d.addPage([595.28, 841.89]), f = await d.embedFont(PL.StandardFonts.Helvetica), fb = await d.embedFont(PL.StandardFonts.HelveticaBold);
      p.drawText('Vinted Go : comment envoyer ton colis', { x: 36, y: 800, size: 15, font: fb, color: PL.rgb(0, 0, 0) });
      for (let y = 452; y < 780; y += 13) p.drawText('Astuce : gardez la preuve de depot jusqu a la confirmation de la livraison du colis.', { x: 36, y, size: 11, font: f, color: PL.rgb(1, 0.953, 0.627) });
      for (let t = 0; t < 575; t += 8) p.drawLine({ start: { x: 10 + t, y: 446 }, end: { x: 14 + t, y: 446 }, thickness: 0.6, color: PL.rgb(0, 0, 0) });
      dessinerEtiquette(p, PL, require(path.join(NM, 'qrcode-generator')), f, fb, 155, 20, 283.46, 425.2, { transporteur: 'Vinted Go', suivi: '30123456789014', service: 'Point Relais · 24R' });
      pdfs['vinted-go-jaune'] = await d.save(); ETIQUETTE_ATTENDUE['vinted-go-jaune'] = null; }
    for (const [nom, octets] of Object.entries(pdfs)) {
      console.log(`\n── ${nom} ──`);
      let r = null;
      try { r = await pg.evaluate(([b, n, t, c]) => __mesurer(b, n, t, c), [Buffer.from(octets).toString('base64'), NUMERO, TITRE, !!CAPT]); } catch (e) { dit(false, `${nom} : le vrai code s'exécute`, String(e.message).slice(0, 200)); continue; }
      dit(['blanc', 'marge', 'fiche', 'libre'].includes(r.mode) && (r.mode === 'fiche' || !!r.place), `${nom} : S1 le tampon est posé`, `${r.mode}${r.zone ? ' · ' + r.zone : ''}`);
      if (r.place) {
        dit(r.encre === 0, `${nom} : S2 aucun pixel imprimé sous le tampon (mesuré sur le rendu)`, `${r.encre} px · boîte ${r.place.x.toFixed(0)},${r.place.y.toFixed(0)} ${r.place.w.toFixed(0)}×${r.place.h.toFixed(0)}`);
        dit((r.textes || []).length === 0, `${nom} : S3 aucun texte du PDF sous le tampon`, (r.textes || []).join(' | '));
      }
      // (2 déc., lot bordereau-format) Le N° fait désormais 12 mm au moins (imprimante classique) : il va SUR l'étiquette
      // quand il y tient, sinon dans le blanc le plus proche d'ELLE (≤ 25 mm de son bord), jamais au hasard de la page.
      if (ETIQUETTE_ATTENDUE[nom]) { const e = r.etiquette, p = r.place, dedans = r.zone === 'etiquette' && e && p && p.x >= e.x - 1 && p.y >= e.y - 1 && p.x + p.w <= e.x + e.w + 1 && p.y + p.h <= e.y + e.h + 1; const ecart = e && p ? Math.max(0, e.x - (p.x + p.w), p.x - (e.x + e.w), e.y - (p.y + p.h), p.y - (e.y + e.h)) : Infinity;
        dit(dedans || ecart <= 25 * 72 / 25.4, `${nom} : S4 le tampon est SUR l'étiquette, sinon à côté d'elle (visible dans l'aperçu)`, JSON.stringify({ zone: r.zone, ecartMm: Number.isFinite(ecart) ? +(ecart * 25.4 / 72).toFixed(1) : null, etiquette: e && [e.x, e.y, e.w, e.h].map(Math.round) })); }
      if (nom !== 'colissimo') dit(!!r.etiquette, `${nom} : S5 la pose dit où est l'étiquette`);
      if (CAPT && r.png) { fs.mkdirSync(CAPT, { recursive: true }); fs.writeFileSync(path.join(CAPT, `tampon-${nom}.png`), Buffer.from(r.png.split(',')[1], 'base64')); }
    }
    dit(errs.length === 0, 'aucune erreur dans la page', errs.join(' | ').slice(0, 200));
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} tampon-sans-texte : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
