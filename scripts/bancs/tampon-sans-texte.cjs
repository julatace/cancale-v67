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
if (MUT.includes('sansCadre')) tampon = muter(tampon, 'if (e && !cible && !o.seulementCadre) passes.push(', 'if (false) passes.push(', 'sansCadre');
const opt = (re) => { const x = re.exec(APP); return x ? x[0] : ''; };
const LIBRE = [opt(/const TYPES_BORDEREAU = \[[\s\S]*?\n\];/), /const typeBordereau = /.test(code) ? '' : opt(/const typeBordereau = \([\s\S]*?\n\};/),
  opt(/const TAMPON_ANNULE = [\s\S]*?\nconst choisirTampon = \([\s\S]*?\n\};/)].join('\n');
const SCRIPT = `const chargerPdfjs=async()=>window.pdfjsLib;
let __store={}; const load=(k,d)=>(k in __store?JSON.parse(JSON.stringify(__store[k])):d); const save=(k,v)=>{__store[k]=JSON.parse(JSON.stringify(v));}; const libererOngletPdf=()=>{};
${code}\n${tampon}\n${LIBRE}
window.__vrm={poserBordereau};`;

// ── Les bordereaux fabriqués (formes réalistes, contenu inventé) ─────────────
const NOIR = PL.rgb(0, 0, 0), GRIS = PL.rgb(0.82, 0.82, 0.82), JAUNE = PL.rgb(1, 0.953, 0.627);   // luminances 209 et ≈ 237
const NUMERO = '260', TITRE = 'Nike Air Max 90 Infrared taille 43';
const CONSIGNES = ['1. On imprime l’étiquette sur une feuille A4, sans la réduire ni l’agrandir.', '2. On découpe l’étiquette en suivant les pointillés, sans couper le code-barres.',
  '3. On colle l’étiquette bien à plat sur le plus grand côté du colis.', '4. On emballe l’article dans un carton solide et on ferme avec du ruban adhésif.',
  '5. On dépose le colis dans le point relais choisi par l’acheteur avant la date limite.'];
const ASTUCE = 'Astuce : gardez la preuve de dépôt jusqu’à la confirmation de la livraison.';
async function fabriquer() {
  const qr = require(path.join(NM, 'qrcode-generator'));
  const { pathToFileURL } = require('url');
  const { dessinerEtiquette } = await import(pathToFileURL(path.join(RACINE, 'src', 'impression', 'bordereauExemple.js')).href);
  const nouveau = async (t) => { const d = await PL.PDFDocument.create(); return { d, p: d.addPage(t), f: await d.embedFont(PL.StandardFonts.Helvetica), fb: await d.embedFont(PL.StandardFonts.HelveticaBold) }; };
  const ecrire = (txt, f, s) => txt.replace(/[’]/g, "'");
  const consignes = (p, f, fb, x, yHaut, w, titre, couleur = GRIS) => {
    p.drawText(titre, { x, y: yHaut, size: 15, font: fb, color: NOIR });
    let y = yHaut - 26;
    for (const l of CONSIGNES) { let t = ecrire(l); while (t.length > 3 && f.widthOfTextAtSize(t, 10) > w) t = t.slice(0, -1); p.drawText(t, { x, y, size: 10, font: f, color: couleur }); y -= 17; }
    let a = ecrire(ASTUCE); while (a.length > 3 && f.widthOfTextAtSize(a, 10) > w) a = a.slice(0, -1);
    p.drawText(a, { x, y: y - 6, size: 10, font: f, color: JAUNE });
    // pictogrammes des quatre gestes : des cadres gris clair
    for (let i = 0; i < 4; i++) p.drawRectangle({ x: x + i * (w / 4), y: y - 80, width: 46, height: 46, borderColor: GRIS, borderWidth: 1.2 });
    return y - 80;
  };
  const pointilles = (p, x1, y1, x2, y2) => { const n = Math.hypot(x2 - x1, y2 - y1); for (let t = 0; t < n; t += 8) { const a = t / n, b = Math.min(1, (t + 4) / n); p.drawLine({ start: { x: x1 + (x2 - x1) * a, y: y1 + (y2 - y1) * a }, end: { x: x1 + (x2 - x1) * b, y: y1 + (y2 - y1) * b }, thickness: 0.6, color: NOIR }); } };
  const et = (p, f, fb, x, y, w, h, transporteur, suivi) => dessinerEtiquette(p, PL, qr, f, fb, x, y, w, h, { transporteur, suivi, service: 'Point Relais · 24R' });
  const out = {};
  { const { d, p, f, fb } = await nouveau([595.28, 841.89]); consignes(p, f, fb, 36, 800, 520, 'Vinted Go : comment envoyer ton colis'); pointilles(p, 10, 450, 585, 450); et(p, f, fb, 155, 20, 283.46, 425.2, 'Vinted Go', '30123456789012'); out['vinted-go'] = await d.save(); }
  { const { d, p, f, fb } = await nouveau([595.28, 841.89]); consignes(p, f, fb, 36, 800, 520, 'Mondial Relay : votre étiquette', GRIS); pointilles(p, 10, 450, 585, 450); et(p, f, fb, 155, 20, 283.46, 425.2, 'Mondial Relay', '40123456789012'); out['mondial-relay'] = await d.save(); }
  { const { d, p, f, fb } = await nouveau([595.28, 841.89]); et(p, f, fb, 85, 520, 425.2, 283.46, 'Relais Colis', '50123456789012'); pointilles(p, 10, 500, 585, 500); consignes(p, f, fb, 36, 460, 520, 'Relais Colis : à conserver'); out['relais-colis'] = await d.save(); }
  { const { d, p, f, fb } = await nouveau([841.89, 595.28]); consignes(p, f, fb, 24, 550, 360, 'Chronopost Shop2Shop : fiche destinataire'); pointilles(p, 405, 10, 405, 585); et(p, f, fb, 425, 20, 400, 555, 'Chronopost', '60123456789012'); out.chronopost = await d.save(); }
  { const { d, p, f, fb } = await nouveau([283.46, 425.2]); et(p, f, fb, 0, 0, 283.46, 425.2, 'Colissimo', '70123456789012'); p.drawText('Preuve de depot a conserver', { x: 20, y: 150, size: 9, font: f, color: GRIS }); p.drawText('Conservez ce recu jusqu a la livraison', { x: 20, y: 190, size: 9, font: f, color: JAUNE }); out.colissimo = await d.save(); }
  return out;
}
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
  const res = { mode: pose ? pose.mode : (r0.tampons || [])[0], place: pose && pose.place, zone: pose ? pose.zone || '' : '', etiquette: pose ? pose.etiquette || null : null, encre: null, textes: null };
  // Le rendu de la page d'ORIGINE (sans tampon) : ce qu'il y avait sous la boîte du tampon.
  const S = 2, d = await pdfjsLib.getDocument({ data: octets.slice(), isEvalSupported: false }).promise;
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
    for (const [nom, octets] of Object.entries(pdfs)) {
      console.log(`\n── ${nom} ──`);
      let r = null;
      try { r = await pg.evaluate(([b, n, t, c]) => __mesurer(b, n, t, c), [Buffer.from(octets).toString('base64'), NUMERO, TITRE, !!CAPT]); } catch (e) { dit(false, `${nom} : le vrai code s'exécute`, String(e.message).slice(0, 200)); continue; }
      dit(['blanc', 'marge', 'fiche', 'libre'].includes(r.mode) && (r.mode === 'fiche' || !!r.place), `${nom} : S1 le tampon est posé`, `${r.mode}${r.zone ? ' · ' + r.zone : ''}`);
      if (r.place) {
        dit(r.encre === 0, `${nom} : S2 aucun pixel imprimé sous le tampon (mesuré sur le rendu)`, `${r.encre} px · boîte ${r.place.x.toFixed(0)},${r.place.y.toFixed(0)} ${r.place.w.toFixed(0)}×${r.place.h.toFixed(0)}`);
        dit((r.textes || []).length === 0, `${nom} : S3 aucun texte du PDF sous le tampon`, (r.textes || []).join(' | '));
      }
      if (ETIQUETTE_ATTENDUE[nom]) dit(r.zone === 'etiquette' && r.etiquette && r.place && r.place.x >= r.etiquette.x - 1 && r.place.y >= r.etiquette.y - 1 && r.place.x + r.place.w <= r.etiquette.x + r.etiquette.w + 1 && r.place.y + r.place.h <= r.etiquette.y + r.etiquette.h + 1, `${nom} : S4 le tampon est SUR l'étiquette (visible dans l'aperçu)`, JSON.stringify({ zone: r.zone, etiquette: r.etiquette && [r.etiquette.x, r.etiquette.y, r.etiquette.w, r.etiquette.h].map(Math.round) }));
      if (nom !== 'colissimo') dit(!!r.etiquette, `${nom} : S5 la pose dit où est l'étiquette`);
      if (CAPT && r.png) { fs.mkdirSync(CAPT, { recursive: true }); fs.writeFileSync(path.join(CAPT, `tampon-${nom}.png`), Buffer.from(r.png.split(',')[1], 'base64')); }
    }
    dit(errs.length === 0, 'aucune erreur dans la page', errs.join(' | ').slice(0, 200));
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} tampon-sans-texte : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
