// ⚠️⚠️ BANC — LE TAMPON DE L'EXTENSION EST CELUI DE L'APP, PIXEL POUR PIXEL (30 déc., v18-tampon).
//
// Julien : « Dans l'extension, le tamponnage des bordereaux n'est pas du tout exactement pareil que sur l'application […]
// c'est une grave erreur […] il ne faut pas que ça se reproduise. »
//
// Deux pages Chromium, les MÊMES bordereaux (fabriqués ici, _bordereaux-inventes.cjs : adresse INVENTÉE — dépôt PUBLIC),
// les MÊMES réglages (la mémoire de l'app ↔ le contexte que le fond relit dans `main`), la MÊME offre :
//   · APP : le VRAI code de l'app, empaqueté depuis src/ (src/ecrans/Impression.js `composerBordereaux` — le lot de l'app,
//     composerLot ; src/App.jsx `tamponPourPage` + `tamponnerBordereau` + `posePrefsImpression` — le retour, preparerRetourPdf),
//     la mémoire posée dans localStorage, l'offre publiée par `publierAbonnement`, pdf.js 3.11.174 (celui que l'app charge) ;
//   · EXTENSION : les fichiers que charge la page d'impression (imprimer.html), dans leur ordre, puis
//     `__vrmAssemblerPdf(liste, { contexte })` comme le panneau (vrm-badge.js `unSeulPdf`).
// Chaque page des deux PDF est rendue par le même pdf.js et comparée PIXEL POUR PIXEL (0 pixel différent exigé), le texte
// aussi. Cas : A4 de chaque transporteur, étiquettes 10×15 (posées sur A4), offre lue Pro 19,99 € / Elite 24,99 € /
// Extension 9,99 € (N° de VRM pas compris : SON N° écrit) / pas lue (le titre seul), N° à lettres, titre très long,
// imprimante thermique, réglage « N° seul », un RETOUR.
// `CAPTURES=dossier` : les deux rendus de chaque cas côte à côte (à REGARDER, §6.2). Rouge sur le code d'avant (bande en haut).
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = fs.existsSync(path.join(RACINE, 'node_modules', 'playwright')) ? path.join(RACINE, 'node_modules') : path.join(process.cwd(), 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const EXT = path.join(RACINE, 'vinted-sync-extension');
const CAPT = process.env.CAPTURES || '';
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const CHROME = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let ok = 0, ko = 0;
const limite = (p, ms, quoi) => Promise.race([p, new Promise((_, ko) => setTimeout(() => ko(new Error(quoi + ' : pas de réponse en ' + ms / 1000 + ' s')), ms))]);
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

// Les fichiers de la page d'impression (lus dans imprimer.html : la liste réelle, pas une copie).
const BG = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const PAGE_IMPR = path.join(EXT, 'imprimer.html'), mF = /const FICHIERS_PDF = (\[[^\]]*\])/.exec(BG);   // l'extension d'avant les injectait
const FICHIERS = fs.existsSync(PAGE_IMPR) ? [...fs.readFileSync(PAGE_IMPR, 'utf8').matchAll(/<script src="([^"]*(?:pdf|tampon)[^"]*)">/g)].map((m) => m[1]) : mF ? JSON.parse(mF[1].replace(/'/g, '"')) : [];
// pdf.js de l'app (App.jsx `PDFJS_V`), servi depuis la copie de l'extension (même version, vérifiée par le recopieur), sinon npm.
const APPJSX = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
const PDFJS_V = (/const PDFJS_V = '([^']+)'/.exec(APPJSX) || [])[1] || '';
// (30 déc.) Côté APP : la copie OFFICIELLE de pdf.js (celle que l'app charge, scripts/vendor/) ; côté extension : SA copie retouchée
// sans eval (scripts/recopier-pdfjs-extension.cjs) — le banc prouve que la retouche ne change aucun pixel.
const VENDOR = path.join(RACINE, 'scripts', 'vendor', 'pdfjs-' + (PDFJS_V || '3.11.174'));
const PDFJS_DIR = fs.existsSync(path.join(VENDOR, 'pdf.min.js')) ? VENDOR : fs.existsSync(path.join(EXT, 'pdf.min.js')) ? EXT : null;

async function paquetApp() {
  const vide = /^(crypto|fs|path|zlib|stream|util|http|https|url|os|buffer|events|net|tls|child_process|node:.*)$/;
  const r = await esbuild.build({
    stdin: { contents: "import * as I from './src/ecrans/Impression.js'; import * as A from './src/App.jsx'; import * as B from './src/abonnement/etatAbonnement.js'; import * as PL from 'pdf-lib'; window.__app = { I, A, B, PL };", resolveDir: RACINE, loader: 'js' },
    bundle: true, write: false, format: 'esm', splitting: true, outdir: path.join(RACINE, '.banc-tampon-pareil'), platform: 'browser', target: 'es2020', jsx: 'automatic', logLevel: 'error', legalComments: 'none', minify: true,
    loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl', '.woff': 'dataurl', '.mp3': 'dataurl', '.json': 'json' },
    define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': '"production"', 'process.env.NODE_ENV': '"production"' },
    plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /\?raw$/ }, (a) => ({ path: path.resolve(a.resolveDir, a.path.replace(/\?raw$/, '')), namespace: 'brut' }));
      b.onLoad({ filter: /.*/, namespace: 'brut' }, (a) => ({ contents: fs.readFileSync(a.path, 'utf8'), loader: 'text' }));
      b.onResolve({ filter: vide }, (a) => ({ path: a.path, namespace: 'vide' }));
      b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: 'export default {};', loader: 'js' }));
    } }],
  });
  // Les morceaux (les écrans chargés à la demande restent à part : jamais demandés ici) : servis par leur nom.
  return new Map(r.outputFiles.map((o) => [path.basename(o.path), o.contents]));
}

// ── Les cas : la mémoire de l'app (= `main` relu par le fond), l'offre (= la réponse publiée), les bordereaux ──
const T = 'Nike Air Max 90 Infrared taille 43';
const LONG = 'Baskets Nike Air Max 90 Infrared édition 2020 taille 43 très bon état avec boîte d’origine et lacets de rechange';
const fiche = (numero, itemId) => ({ numero, accountId: '111', itemId, title: T, at: '2026-12-01T10:00:00Z' });
const PRO = { ok: true, plan: 'pro' }, ELITE = { ok: true, plan: 'illimite' }, EXTN = { ok: true, plan: 'extension' };

(async () => {
  console.log('Banc tampon-extension-pareil');
  dit(FICHIERS.length >= 2 && FICHIERS.every((f) => fs.existsSync(path.join(EXT, f))), 'les fichiers de la page d’impression existent', FICHIERS.join(', '));
  const { fabriquer, fabriquerFormats } = require('./_bordereaux-inventes.cjs');
  const A = await fabriquer(), F = await fabriquerFormats();
  const b64 = (o) => Buffer.from(o).toString('base64');
  const v = (tx, pdf, numero, titre, extra = {}) => ({ tx, b64: b64(pdf), tampon: { numero, title: titre, itemId: extra.itemId || '', site: 'vinted', ...(extra.description !== undefined ? { description: extra.description } : {}) } });
  const main0 = { vinted_annonce_numeros: { a: fiche('12', '9001'), b: fiche('B125', '9002'), c: fiche('7', '9003') } };
  const CAS = [
    { nom: 'Pro 19,99 € · A4 de chaque transporteur', abo: PRO, main: main0, liste: [v('1', A['vinted-go'], '12', T, { itemId: '9001' }), v('2', A['mondial-relay'], 'B125', T, { itemId: '9002' }), v('3', A['relais-colis'], '7', LONG, { itemId: '9003' }), v('4', A.chronopost, '12', T)] },
    { nom: 'Elite 24,99 € · étiquettes 10×15 posées sur A4', abo: ELITE, main: main0, liste: [v('5', F['colissimo-10x15'], '12', T, { itemId: '9001' }), v('6', F['mondial-relay-103x153'], 'B125', T), v('7', F['relais-colis-150x100'], '7', T), v('8', F['colissimo-2-pages'], '12', T)] },
    { nom: 'Extension 9,99 € · N° de VRM pas compris (SON N° écrit seulement)', abo: EXTN, main: main0, liste: [v('9', A['vinted-go'], '12', T + ' N°44', { description: 'Très bon état. N°44' }), v('10', A['mondial-relay'], '12', T)] },
    { nom: 'offre pas lue · le titre seul', abo: null, main: main0, liste: [v('11', A['vinted-go'], '12', T), v('12', F['colissimo-10x15'], '12', T)] },
    { nom: 'Pro · sans N° sûr (« titre · N° ? »)', abo: PRO, main: main0, liste: [v('13', A['vinted-go'], '', T)] },
    { nom: 'Pro · imprimante thermique', abo: PRO, main: { ...main0, vrm_imprimante: 'thermique' }, liste: [v('14', A['vinted-go'], '12', T), v('15', F['colissimo-10x15'], '7', T)] },
    { nom: 'Pro · réglage « N° seul »', abo: PRO, main: { ...main0, vrm_tampons: { contenu: 'num' } }, liste: [v('16', A['mondial-relay'], '12', T)] },
    { nom: 'Pro · un RETOUR', abo: PRO, main: main0, liste: [{ tx: '17', b64: b64(A['vinted-go']), tampon: { retour: true, numero: '12', title: T } }] },
  ];

  const appJs = await paquetApp();
  const srv = http.createServer((q, r) => {
    const f = decodeURIComponent(q.url.split('?')[0]);
    let p = '';
    if (f.startsWith('/ext/')) p = path.join(EXT, f.slice(5));
    else if (f.startsWith('/pdfjs/') && PDFJS_DIR) p = path.join(PDFJS_DIR, path.basename(f));
    else if (f.startsWith('/app/') && appJs.has(path.basename(f))) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(Buffer.from(appJs.get(path.basename(f)))); }
    else if (/\.js$/.test(f) && fs.existsSync(path.join(RACINE, 'public', f))) p = path.join(RACINE, 'public', f);   // ce que l'app demande à son site (public/)
    if (!p) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>'); }
    if (!p.startsWith(RACINE) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(p).pipe(r);
  });
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  // Rendu : pdf.js 3.11 (le même pour les deux), page par page, en RGBA.
  const RENDU = `window.__rendre = async (b64, echelle) => {
    const o = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const d = await pdfjsLib.getDocument({ data: o, isEvalSupported: false }).promise, pages = [];
    try { for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i), vp = p.getViewport({ scale: echelle }), c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      await p.render({ canvasContext: x, viewport: vp }).promise; const t = (await p.getTextContent()).items.map((it) => it.str).join(' | ');
      const px = x.getImageData(0, 0, c.width, c.height).data; let h = 2166136261 >>> 0; for (let k = 0; k < px.length; k += 4) { h = Math.imul(h ^ px[k] ^ (px[k + 1] << 8) ^ (px[k + 2] << 16), 16777619) >>> 0; }
      pages.push({ w: c.width, h: c.height, texte: t, empreinte: h, png: c.toDataURL('image/png'), px: Array.from(px.filter((_, k) => k % 4 !== 3)).join(',').length }); } } finally { await d.destroy(); }
    return pages; };
    window.__diff = async (a, b) => { const lire = (u) => new Promise((ok) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); ok(x.getImageData(0, 0, im.width, im.height)); }; im.src = u; });
      const A = await lire(a), B = await lire(b); if (A.width !== B.width || A.height !== B.height) return -1; let n = 0; for (let k = 0; k < A.data.length; k += 4) if (A.data[k] !== B.data[k] || A.data[k + 1] !== B.data[k + 1] || A.data[k + 2] !== B.data[k + 2]) n++; return n; };`;
  const sansSecret = (x) => JSON.parse(JSON.stringify(x));
  try {
    for (const cas of CAS.filter((c, i) => !process.env.CAS || process.env.CAS.split(',').includes(String(i + 1)))) {
      console.log(`\n── ${cas.nom} ──`);
      // ── APP ──
      const ctxA = await nav.newContext(); const pa = await ctxA.newPage(); const errA = []; pa.on('pageerror', (e) => errA.push(e.message)); if (process.env.DEBUG) pa.on('request', (q) => console.log('  req', q.url()));
      await ctxA.addInitScript(([main]) => { try { localStorage.clear(); localStorage.setItem('vrm_langue', JSON.stringify('fr')); for (const [k, x] of Object.entries(main)) localStorage.setItem(k, JSON.stringify(x)); } catch (_) {} }, [sansSecret(cas.main)]);
      await pa.goto(`http://localhost:${PORT}/app`);
      await pa.addScriptTag({ url: '/pdfjs/pdf.min.js' }); await pa.addScriptTag({ url: '/pdfjs/pdf.worker.min.js' });
      await pa.addScriptTag({ type: 'module', url: '/app/stdin.js' }); await pa.waitForFunction(() => !!window.__app, null, { timeout: 120000 });
      await pa.addScriptTag({ content: RENDU });
      const rA = await limite(pa.evaluate(async ([liste, abo]) => {
        const { I, A, B } = window.__app; if (abo) B.publierAbonnement(abo);
        const oct = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
        const PL = window.__app.PL;
        const ventes = liste.filter((x) => !x.tampon.retour), retours = liste.filter((x) => x.tampon.retour);
        const parties = [];
        if (ventes.length) { const r = await I.composerBordereaux(ventes.map((x) => { const t = x.tampon; return { numero: t.numero, title: t.title, itemId: t.itemId || undefined, ...(typeof t.description === 'string' ? { description: t.description } : {}), site: 'vinted', pdfBuf: oct(x.b64), cle: x.tx }; }), null, { apercu: false }); parties.push(r.bytes); }
        for (const x of retours) {
          // preparerRetourPdf (src/ecrans/Comptabilite.jsx), mot pour mot hors lecture du PDF.
          parties.push(await (async () => { const PL2 = PL; const pdf = await PL2.PDFDocument.load(oct(x.b64)); const tp = A.tamponPourPage(PL2, pdf, { famille: 'retour' });
            await A.tamponnerBordereau(PL2, pdf, { numero: x.tampon.numero || '', titre: String(x.tampon.title || '').replace(/\s+/g, ' ').trim().slice(0, 90), choix: tp.choix, tampon: tp.tampon, retour: true }); A.posePrefsImpression(PL2, pdf); return pdf.save(); })());
        }
        const b = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
        const pages = []; for (const p of parties) pages.push(...(await window.__rendre(b(p), 1.5)));
        return pages;
      }, [cas.liste, cas.abo]), 120000, 'app').catch((e) => ({ erreur: String(e && e.message || e).slice(0, 300) }));
      // ── EXTENSION ──
      const ctxE = await nav.newContext(); const pe = await ctxE.newPage(); const errE = []; pe.on('pageerror', (e) => errE.push(e.message));
      await pe.goto(`http://localhost:${PORT}/ext`);
      for (const f of FICHIERS) await pe.addScriptTag({ url: '/ext/' + f });
      if (!FICHIERS.some((f) => /pdf\.min\.js$/.test(f))) { await pe.addScriptTag({ url: '/pdfjs/pdf.min.js' }); await pe.addScriptTag({ url: '/pdfjs/pdf.worker.min.js' }); }
      await pe.addScriptTag({ content: RENDU });
      const contexte = { main: cas.main, langue: 'fr', abonnement: cas.abo };
      const rE = await limite(pe.evaluate(async ([liste, contexte]) => {
        const x = await globalThis.__vrmAssemblerPdf(liste, { contexte });
        if (!x || !x.ok) return { erreur: 'assembleur : ' + JSON.stringify(x) };
        const u = x.octets; let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
        return { pages: await window.__rendre(btoa(s), 1.5), inclus: x.inclus };
      }, [cas.liste, contexte]), 120000, 'extension').catch((e) => ({ erreur: String(e && e.message || e).slice(0, 300) }));
      if (rA.erreur || rE.erreur) { dit(false, 'les deux côtés tamponnent', `app : ${rA.erreur || 'ok'} · extension : ${rE.erreur || 'ok'}`); await ctxA.close(); await ctxE.close(); continue; }
      const pA = rA, pE = rE.pages;
      dit(pA.length === pE.length, `même nombre de pages (${pA.length})`, `app ${pA.length} · extension ${pE.length}`);
      for (let i = 0; i < Math.min(pA.length, pE.length); i++) {
        const n = await pe.evaluate(([a, b]) => window.__diff(a, b), [pA[i].png, pE[i].png]);
        dit(n === 0, `page ${i + 1} : pixel pour pixel (${pA[i].w}×${pA[i].h})`, n === 0 ? '' : n < 0 ? 'tailles différentes' : `${n} pixels différents`);
        dit(pA[i].texte === pE[i].texte, `page ${i + 1} : même texte`, pA[i].texte === pE[i].texte ? '' : `app « ${pA[i].texte.slice(-140)} » · extension « ${pE[i].texte.slice(-140)} »`);
        if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); const nom = cas.nom.replace(/[^a-z0-9]+/gi, '-').slice(0, 40);
          fs.writeFileSync(path.join(CAPT, `${nom}-p${i + 1}-app.png`), Buffer.from(pA[i].png.split(',')[1], 'base64')); fs.writeFileSync(path.join(CAPT, `${nom}-p${i + 1}-ext.png`), Buffer.from(pE[i].png.split(',')[1], 'base64')); }
      }
      if (process.env.DEBUG) console.log('errA', errA, 'errE', errE);
      const E = [...errA, ...errE].filter((m) => !/Failed to fetch|NetworkError|ERR_|net::|supabase|Load failed/i.test(m));
      dit(E.length === 0, 'aucune erreur dans les pages', E.join(' | ').slice(0, 300));
      await ctxA.close(); await ctxE.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} tampon-extension-pareil : ${ok} verts, ${ko} rouges${PDFJS_V ? ` (pdf.js ${PDFJS_V})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
