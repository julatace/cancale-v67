// ⚠️⚠️ BANC — LE N° ET LE DÉTAIL DU LOT SUR LE BORDEREAU, POUR CHAQUE OFFRE (30 déc., v18-tampon).
//
// Julien (Elite), photos de ses bordereaux imprimés les 29–30 déc. : « pour les lots ça ne dit pas le détail du lot et en plus de
// ça je n'ai plus les numéros sur mes bordereaux, j'ai encore les noms mais pas les numéros ». Sur le papier : « Lot 2 articles »
// seul, et « Polaire … – Femme M » sans N° (pas même « N° ? »).
// Causes (mesurées) : ① la question de l'extension « Qu'écrire sur le bordereau ? » (26 déc.) range SON choix dans `vrm_tampons`,
// « Le titre » y éteint la case N° (a4.num = th.num = false, relu sur sa ligne `main`) ⇒ l'app n'écrit plus que le titre ;
// ② le tampon d'un lot n'écrivait qu'UNE ligne (les N° joints, sinon le titre de la vente « Lot 2 articles »), jamais ses articles.
//
// Ce banc EXÉCUTE le tampon de l'app (src/ecrans/Impression.js `composerBordereaux`, empaqueté depuis l'arbre par
// scripts/recopier-moteur-tampon-extension.cjs --vers) ET celui de l'extension (les fichiers que le fond injecte, `__vrmAssemblerPdf`)
// sur des bordereaux FABRIQUÉS (_bordereaux-inventes.cjs : contenu inventé, dépôt PUBLIC) — un lot de 2 articles (N° 237 et 273,
// trouvés par l'identité de chaque article) et un article seul (N° 41, puis sans N°) — pour Gratuit, Starter (9,99 €), Pro (19,99 €),
// Elite (24,99 €), avec le réglage de Julien (case N° éteinte) et le réglage d'origine. Il LIT le texte tamponné (pdf.js) :
//   · Pro / Elite : chaque article du lot sur sa ligne « N° 237 · titre » (titre entier), l'article seul « N° 41 » et son titre,
//     sans N° sûr « titre · N° ? » ;
//   · Gratuit / Starter : aucun N° de VRM, les titres des articles du lot.
// Rouge sur le code d'avant (§6.1 : copier ce banc dans `git archive` de l'arbre d'avant ; PDFJS_DIR = la copie de pdf.js 3.11).
// `CAPTURES=dossier` : les pages tamponnées en PNG (à REGARDER).
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os'), { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const NM = fs.existsSync(path.join(RACINE, 'node_modules', 'playwright')) ? path.join(RACINE, 'node_modules') : path.join(process.cwd(), 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const EXT = path.join(RACINE, 'vinted-sync-extension');
const CAPT = process.env.CAPTURES || '';
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const CHROME = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const PDFJS_DIR = process.env.PDFJS_DIR || EXT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

const BG = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const PAGE_IMPR = path.join(EXT, 'imprimer.html'), mF = /const FICHIERS_PDF = (\[[^\]]*\])/.exec(BG);   // l'extension d'avant les injectait
const FICHIERS = fs.existsSync(PAGE_IMPR) ? [...fs.readFileSync(PAGE_IMPR, 'utf8').matchAll(/<script src="([^"]*(?:pdf|tampon)[^"]*)">/g)].map((m) => m[1]) : mF ? JSON.parse(mF[1].replace(/'/g, '"')) : ['pdf-lib.min.js', 'vrm-pdf.js'];

// Inventé : deux articles d'un lot, un article seul (titres longs comme sur Vinted).
const T1 = 'Polaire sherpa moutarde et écru – Femme M';
const T2 = 'Jean droit bleu brut délavé taille 38 très bon état';
const TS = 'Veste coupe-vent légère beige à capuche – Homme L';
const LOT = [{ numero: '237', titre: T1 }, { numero: '273', titre: T2 }];
// (31 déc., v18-tampon) + le PROPRIÉTAIRE (`proprietaire: true`, ce que le fond passe quand le serveur le dit — Julien) et l'accès OFFERT
//   (`obligatoire: false` : VRM ouvert à tous) : les deux écrivent le N° de VRM comme Pro / Elite.
const ABOS = { gratuit: { ok: true, plan: 'gratuit' }, starter: { ok: true, plan: 'extension' }, pro: { ok: true, plan: 'pro' }, elite: { ok: true, plan: 'illimite' }, proprio: { ok: true, proprietaire: true }, offert: { ok: true, obligatoire: false } };
const AVEC_N = ['pro', 'elite', 'proprio', 'offert'];
// Le réglage rangé par la question de l'extension quand il a touché « Le titre » (la forme de sa ligne `main`).
const TAMPONS_TITRE = { v: 1, a4: { num: false, sku: false, titre: true, taille: false, mention: true }, th: { num: false, sku: false, titre: true, taille: false, mention: true }, place: 'auto', texte: 'M', types: {}, formes: {}, etiquetage: { vu: true, mots: 3, regle: 'titre', prefixe: '' }, placeMention: 'qr', texteMention: 'M' };
// (31 déc.) « Le dernier mot de la description » (la question de l'extension, `mots_desc`, 1 mot) : à 9,99 €, SON repère écrit dans
//   SON annonce s'imprime (jamais le N° de VRM) ; Pro et plus : le N° de VRM quand même.
const TAMPONS_DESC = { ...TAMPONS_TITRE, a4: { num: false, sku: true, titre: false, taille: false, mention: true }, th: { num: false, sku: true, titre: false, taille: false, mention: true }, etiquetage: { vu: true, mots: 1, regle: 'mots_desc', prefixe: '' } };
const DESC = 'Portée deux fois, très bon état. Rangée en K7';
const fiches = { a: { numero: '237', accountId: '111', itemId: '9001' }, b: { numero: '273', accountId: '111', itemId: '9002' }, c: { numero: '41', accountId: '111', itemId: '9003' } };

(async () => {
  console.log('Banc tampon-lot-numeros');
  const moteur = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tampon-lot-')), 'moteur.js');
  const gen = path.join(RACINE, 'scripts', 'recopier-moteur-tampon-extension.cjs');
  let moteurOk = false;
  try { execFileSync(process.execPath, [gen, '--vers=' + moteur], { cwd: RACINE, stdio: 'pipe', timeout: 240000 }); moteurOk = fs.existsSync(moteur); } catch (e) { console.log('  (moteur de l’app pas empaqueté : ' + String(e.stdout || e.message).slice(0, 200) + ')'); }
  dit(moteurOk, 'le tampon de l’app s’empaquette depuis cet arbre');
  const { fabriquer, fabriquerFormats } = require('./_bordereaux-inventes.cjs');
  const A = await fabriquer(), F = await fabriquerFormats();
  const b64 = (o) => Buffer.from(o).toString('base64');
  const srv = http.createServer((q, r) => {
    const f = decodeURIComponent(q.url.split('?')[0]); let p = '';
    if (f === '/moteur.js' && moteurOk) p = moteur;
    else if (f.startsWith('/ext/')) p = path.join(EXT, f.slice(5));
    else if (f.startsWith('/pdfjs/')) p = path.join(PDFJS_DIR, path.basename(f));
    else if (f === '/pdf-lib.js') p = path.join(EXT, 'pdf-lib.min.js');
    if (!p) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><body></body>'); }
    if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(p).pipe(r);
  });
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const LIRE = `window.__lire = async (u, png) => { const d = await pdfjsLib.getDocument({ data: u, isEvalSupported: false }).promise, out = [];
    try { for (let i = 1; i <= d.numPages; i++) { const p = await d.getPage(i); const its = (await p.getTextContent()).items, t = its.map((it) => it.str).join(' '); const tn = Math.max(0, ...its.filter((it) => /N°/.test(it.str) && !/[?]/.test(it.str)).map((it) => Math.hypot(it.transform[0], it.transform[1])));
      let im = ''; if (png) { const v = p.getViewport({ scale: 1.2 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: x, viewport: v }).promise; im = c.toDataURL('image/png'); }
      out.push({ t, im, tn }); } } finally { await d.destroy(); } return out; };
    window.__b = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
    window.__o = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));`;
  const net = (s) => String(s || '').replace(/\s+/g, ' ');
  try {
    const page = await nav.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(`http://localhost:${PORT}/`);
    for (const f of FICHIERS) { const u = /pdf(\.worker)?\.min\.js$/.test(f) ? '/pdfjs/' + path.basename(f) : '/ext/' + f; await page.addScriptTag({ url: u }); }
    if (!FICHIERS.some((f) => /pdf\.min\.js$/.test(f))) { await page.addScriptTag({ url: '/pdfjs/pdf.min.js' }); await page.addScriptTag({ url: '/pdfjs/pdf.worker.min.js' }); }
    // Le moteur de l'arbre (l'app) sous un autre nom : celui de l'extension (s'il existe) reste le sien.
    const extMoteur = await page.evaluate(() => globalThis.__vrmTamponApp || null);
    if (moteurOk) { await page.evaluate(() => { window.__extMoteur = globalThis.__vrmTamponApp; delete globalThis.__vrmTamponApp; }).catch(() => {});
      await page.addScriptTag({ url: '/moteur.js' }); await page.evaluate(() => { window.__appMoteur = globalThis.__vrmTamponApp; if (window.__extMoteur) globalThis.__vrmTamponApp = window.__extMoteur; }); }
    void extMoteur;
    await page.addScriptTag({ content: LIRE });
    const lot64 = b64(A['vinted-go']), seul64 = b64(A['mondial-relay']), et64 = b64(F['colissimo-10x15']);
    const CAS = [], tailles = {};
    for (const reglage of ['titre', 'origine', 'desc']) for (const offre of Object.keys(ABOS)) CAS.push({ reglage, offre });
    for (const { reglage, offre } of CAS) {
      const main = { vinted_annonce_numeros: fiches, ...(reglage === 'titre' ? { vrm_tampons: TAMPONS_TITRE } : reglage === 'desc' ? { vrm_tampons: TAMPONS_DESC } : {}) };
      const contexte = { main, langue: 'fr', abonnement: ABOS[offre] };
      const avecN = AVEC_N.includes(offre);
      const ventes = [
        { tx: '1', b64: lot64, tampon: { numero: '237 · 273', title: 'Lot 2 articles', site: 'vinted', lot: LOT } },
        { tx: '2', b64: seul64, tampon: { numero: '41', title: TS, itemId: '9003', site: 'vinted', ...(reglage === 'desc' ? { description: DESC } : {}) } },
        { tx: '3', b64: et64, tampon: { numero: '', title: TS, site: 'vinted' } },
      ];
      for (const cote of ['app', 'extension']) {
        if (cote === 'app' && !moteurOk) continue;
        const r = await page.evaluate(async ([ventes, contexte, cote, png]) => {
          const textes = [];
          for (const v of ventes) {
            let octets = null;
            if (cote === 'app') {
              const T = window.__appMoteur; T.poserContexte(contexte); const t = v.tampon;
              const x = await T.composerBordereaux([{ numero: t.numero, title: t.title, ...(t.itemId ? { itemId: t.itemId } : {}), ...(typeof t.description === 'string' ? { description: t.description } : {}), ...(t.lot ? { lot: t.lot } : {}), site: 'vinted', pdfBuf: window.__o(v.b64), cle: v.tx }], null, { apercu: false });
              octets = x.bytes;
            } else {
              const x = await globalThis.__vrmAssemblerPdf([v], { contexte });
              if (!x || !x.ok) { textes.push({ erreur: JSON.stringify(x).slice(0, 200) }); continue; }
              octets = x.octets;
            }
            const pages = await window.__lire(octets, png);
            textes.push({ t: pages.map((p) => p.t).join(' '), im: png ? pages[0].im : '', tn: Math.max(0, ...pages.map((p) => p.tn || 0)) });
          }
          return textes;
        }, [ventes, contexte, cote, !!process.env.CAPTURES]).catch((e) => [{ erreur: String(e && e.message || e).slice(0, 200) }]);
        const nom = `${offre} · réglage ${reglage === 'titre' ? '« Le titre » (case N° éteinte)' : reglage === 'desc' ? '« dernier mot de la description »' : 'd’origine'} · ${cote}`;
        if (r.some((x) => x.erreur)) { dit(false, nom + ' : tamponné', r.map((x) => x.erreur || 'ok').join(' | ')); continue; }
        const [lot, seul, sans] = r.map((x) => net(x.t));
        if (CAPT) { fs.mkdirSync(CAPT, { recursive: true }); r.forEach((x, i) => { if (x.im) fs.writeFileSync(path.join(CAPT, `${offre}-${reglage}-${cote}-${['lot', 'seul', 'sans'][i]}.png`), Buffer.from(x.im.split(',')[1], 'base64')); }); }
        if (avecN) {
          if (reglage === 'desc') dit(/N° 237\b/.test(lot) && /N° 273\b/.test(lot), `${nom} — lot : une ligne par article, son N° (titre éteint par SON réglage)`, lot.slice(-200));
          else dit(/N° 237 · Polaire sherpa moutarde et écru – Femme M/.test(lot) && /N° 273 · Jean droit bleu brut délavé taille 38 très bon état/.test(lot), `${nom} — lot : une ligne par article, « N° · titre » entier`, lot.slice(-200));
          // (31 déc.) La TAILLE du N° (imprimante classique, place automatique) : le N° lisible de l'app (50 pt ≈ 12 mm, `CARTOUCHES_LISIBLES`),
          //   jamais le petit cartouche ; et l'extension = l'app au point près (même moteur).
          dit(r[1].tn >= 40, `${nom} — article seul : le N° écrit en grand (${Math.round(r[1].tn)} pt ≥ 40)`);
          if (cote === 'extension' && tailles[`${offre}-${reglage}`] != null) dit(Math.abs(tailles[`${offre}-${reglage}`] - r[1].tn) < 0.5, `${nom} — même taille de N° que l'app (${Math.round(tailles[`${offre}-${reglage}`])} pt)`);
          if (cote === 'app') tailles[`${offre}-${reglage}`] = r[1].tn;
          dit(/N° 41\b/.test(seul) && (reglage === 'desc' || seul.includes(TS.slice(0, 20))), `${nom} — article seul : « N° 41 »${reglage === 'desc' ? '' : ' et son titre'}`, seul.slice(-160));
          dit(/N° \?/.test(sans) && sans.includes('Veste coupe-vent'), `${nom} — sans N° sûr : « titre · N° ? »`, sans.slice(-160));
        } else {
          dit(!/N° 2[37]/.test(lot) && lot.includes('Polaire sherpa') && lot.includes('Jean droit bleu'), `${nom} — lot : les titres des articles, aucun N° de VRM`, lot.slice(-200));
          if (reglage === 'desc' && offre === 'starter') dit(!/N° 41\b/.test(seul) && /\bK7\b/.test(seul), `${nom} — article seul : le dernier mot de SA description (K7), aucun N° de VRM`, seul.slice(-160));
          else dit(!/N° 41\b/.test(seul) && seul.includes('Veste coupe-vent'), `${nom} — article seul : le titre, aucun N° de VRM`, seul.slice(-160));
          dit(!/N° \?/.test(sans), `${nom} — sans N° : jamais « N° ? » (pas de N° de VRM dans cette offre)`, sans.slice(-160));
        }
      }
    }
    dit(errs.length === 0, 'aucune erreur dans la page', errs.join(' | ').slice(0, 300));
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} tampon-lot-numeros : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
