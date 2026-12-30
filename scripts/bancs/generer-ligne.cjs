// ════════════════════════════════════════════════════════════════════════════
// Banc : « GÉNÉRER » SUR LA RANGÉE D'UNE VENTE SANS BORDEREAU (30 déc., lot genbord)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « à côté des ventes où les bordereaux ne sont pas encore générés, je voudrais un bouton où on peut générer le bordereau
// directement depuis l'extension ou depuis VRM si jamais l'extension est connectée ». Le décor d'imprimer-ligne.cjs (recopié), deux
// ventes SANS bordereau, un pont simulé à jour sur CE compte. Données INVENTÉES.
//  G1 chaque vente sans bordereau porte SA touche « Générer » (≥ 44 px), celles qui en ont un gardent « Imprimer » ;
//  G2 un toucher (deux, même) ⇒ UNE commande `bordereau` pour CETTE transaction ; G3 la touche suit le job (Chez Vinted… → PDF… → Prêt) ;
//  G4 rien ne déborde, aucune erreur. 390 tactile et 1512, clair et sombre (GL_VUES).
// Lancer : construire dist/, puis BANC_PORT=… SHOTS=<dossier> node scripts/bancs/generer-ligne.cjs   (BANC_DIST=… pour un autre dist)
'use strict';
const path = require('path');
const fs = require('fs'), http = require('http');
const { pathToFileURL } = require('url');
const { lancer } = require('./_navigateur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const NM = path.join(__dirname, '..', '..', 'node_modules');
const PDFJS = fs.existsSync(path.join(NM, 'pdfjs-dist')) ? path.join(NM, 'pdfjs-dist') : '/opt/npm-tools/node_modules/pdfjs-dist';
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 4637);
const SHOTS = process.env.SHOTS || '';
const AVANT = !!process.env.GL_AVANT;   // l'arbre d'avant : seulement les captures (aucun « Générer » attendu)
const VUES = process.env.IL_VUES ? process.env.IL_VUES.split(',') : ['T', 'O', 'T-sombre', 'O-sombre'];
const MAINTENANT = Date.now(), H = 3600000, J = 24 * H;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const dansJ = (j) => new Date(MAINTENANT + j * J).toISOString();
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const V = [
  { tx: 9301, titre: 'Alpha Nike taille 42', suivi: '41234567', num: '21' },
  { tx: 9302, titre: 'Bravo Adidas taille 40', suivi: 'XW123456789TS', num: '22' },
  { tx: 9303, titre: 'Charlie Asics taille 41', suivi: '42234567', num: '23' },
  { tx: 9304, titre: 'Delta Puma taille 39', suivi: 'XW223456789TS', num: '24' },
];
const VC_TITRE = 'Foxtrot Cabas cuir';
const AVEC_PDF = [9301, 9302];   // 9303 et 9304 : à expédier, AUCUN bordereau
const EXT_ATTENDUE = (/const EXT_ATTENDUE = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1] || '?';
const TEST_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();

async function pdfDeTest(code) {
  const { PDFDocument, StandardFonts } = require(path.join(NM, 'pdf-lib'));
  const d = await PDFDocument.load(Buffer.from(TEST_B64, 'base64'));
  const f = await d.embedFont(StandardFonts.Helvetica);
  d.getPages()[0].drawText('ETIQUETTE ' + code, { x: 40, y: 760, size: 14, font: f });
  return Buffer.from(await d.save()).toString('base64');
}
async function lirePdf(b64) {
  const pdfjs = await import(pathToFileURL(path.join(PDFJS, 'legacy', 'build', 'pdf.mjs')).href);
  const doc = await pdfjs.getDocument({ data: new Uint8Array(Buffer.from(b64, 'base64')), verbosity: 0 }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) { const p = await doc.getPage(i); const v = p.getViewport({ scale: 1 }); out.push({ w: Math.round(v.width), h: Math.round(v.height), texte: (await p.getTextContent()).items.map((x) => x.str).join(' ').replace(/\s+/g, ' ') }); }
  return out;
}
// Une page « porte » un bordereau : son ETIQUETTE, et le N° (texte du tampon, `N° 21`) sur elle ou la fiche qui la suit.
const codesEtNums = (pages) => {
  const r = [];
  pages.forEach((p, i) => { const m = /ETIQUETTE (\d+)/.exec(p.texte); if (!m) return; const suite = pages[i + 1] && !/ETIQUETTE/.test(pages[i + 1].texte) ? pages[i + 1].texte : ''; const z = (p.texte + ' ' + suite).replace(/ETIQUETTE \d+/g, ''); const nums = [...z.matchAll(/N°\s*(\d+)/g)].map((x) => x[1]); r.push({ code: m[1], nums }); });
  return r;
};

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = f.startsWith('/__pdfjs/') ? path.join(PDFJS, 'build', path.basename(f)) : path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};

async function donnees({ aVerifier = null } = {}) {
  return [
    { id: 'main', data: { vinted_used_numeros: [12, 21, 22, 23, 24], vinted_annonce_numeros: Object.fromEntries(V.map((v) => [`i${v.tx}`, { numero: v.num, title: v.titre, auto: v.num === aVerifier ? undefined : false, numberedAt: v.num === aVerifier ? '2026-10-15T10:00:00.000Z' : ilYaH(200) }])) } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), payload: { my_orders: V.map((v, i) => ({ transaction_id: v.tx, title: v.titre, price: { amount: '50', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: ilYaH(20 + i) })) } } },
    ...V.map((v) => ({ id: `harvest_111_txn_${v.tx}`, data: { capturedAt: ilYaH(1), payload: { transaction: { id: v.tx, item_id: `i${v.tx}` } } } })),
    ...await Promise.all(V.filter((v) => AVEC_PDF.includes(v.tx)).map(async (v) => ({ id: 'email_bord_' + v.tx, data: { transaction: String(v.tx), uid: '111', filename: `bordereau-${v.tx}.pdf`, modele: v.titre, article: v.titre, receivedAt: ilYaH(2), pdfB64: await pdfDeTest(String(v.tx)), suivi: v.suivi } }))),
    // Le bordereau Vestiaire est ANNONCÉ (rangé) mais sa ligne n'a pas de PDF : il doit être DIT, jamais sauté.
    { id: 'vc_ventes', data: { lectures: { 'a-expedier': { at: ilYaH(0.3), complet: true }, ventes: { at: ilYaH(0.3) } }, ventes: {
      V1: { productId: '71000001', aExpedier: true, limite: dansJ(3), date: ilYaH(5), titre: VC_TITRE, etat: 'ACTION_NEEDED', num: '12',
        montant: { valeur: 180.5, devise: 'EUR', cle: 'sellerEarning' }, transporteur: 'Chronopost', suivi: 'XW000000001FR', etiquette: true, bordereau: { id: 'vc_label_71000001', at: ilYaH(1) } },
    } } },
  ];
}

// Le pont simulé (celui de tout-generer.cjs) : l'extension À JOUR, connectée à CE compte VRM, compte_a (111) dans l'onglet.
// `bordereau` : la commande est notée (window.__cmds), acceptée « en file » ; le banc fait avancer le job par `evt`.
const PONT = (o) => {
  window.__cmds = [];
  if (o.absente) return;   // aucune extension dans ce navigateur (la porte dit non)
  const post = (m) => window.postMessage(m, '*');
  window.__etatCmds = {};
  window.__avancer = (jobId, etape) => { window.__etatCmds[jobId] = { etape, at: Date.now(), vivant: etape !== 'fait' }; post({ __vmr: 'evt', evt: { type: 'cmd', jobId, etape, at: Date.now(), vivant: etape !== 'fait' } }); };
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version: o.version });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: o.version, code: o.version, vrm: { ok: true, connecte: true, email: '' }, vinted: o.connecte ? { uid: o.connecte, login: 'compte_a' } : null, cmds: window.__etatCmds } });
    if (d.__vmr === 'cmd' && d.cmd === 'ventes') post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, etape: 'recent' } });
    if (d.__vmr === 'cmd' && d.cmd === 'bordereau') {
      window.__cmds.push(String(d.tx));
      const jobId = `bord:${d.uid}:${d.tx}`;
      window.__etatCmds[jobId] = { etape: 'file', at: Date.now(), vivant: true };
      post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: true, jobId, etape: 'file', vivant: true } });
    }
  });
  post({ __vmr: 'ready', version: o.version });
};
async function ouvrir(b, { tactile, sombre = false, imprimante = null, LIGNES, pont = { version: EXT_ATTENDUE, connecte: '111' } }) {
  const vue = tactile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: IPHONE } : { viewport: { width: 1512, height: 950 } };
  const ctx = await b.newContext({ ...vue, colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const compte = { pdf: 0 };   // les lectures de PDF dans la base (la ligne lourde, §4.4)
  const mainData = LIGNES.find((r) => r.id === 'main').data;
  await pg.addInitScript(({ m, sombre: s, impr }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', 'true'); localStorage.setItem('vinted_dark', JSON.stringify(s));
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        localStorage.setItem('vinted_annonce_numeros', JSON.stringify(m.vinted_annonce_numeros)); localStorage.setItem('vinted_used_numeros', JSON.stringify(m.vinted_used_numeros));
        if (impr) localStorage.setItem('vrm_imprimante', JSON.stringify(impr)); else localStorage.removeItem('vrm_imprimante');
      }
    } catch (_) {}
    // Ce que le navigateur ouvre, et SI c'est dans le geste : `window.event` est le toucher en cours, ou rien (après
    // une attente). Safari d'iPhone n'ouvre la feuille de partage / une fenêtre que dans le geste.
    window.__ouvertures = []; window.__pdfs = [];
    const o = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => { const u = o(blob); try { if (blob && blob.type === 'application/pdf') window.__pdfs.push({ u, blob }); } catch (_) {} return u; };
    const geste = () => (window.event && /^(click|pointerup|touchend|keydown|keyup|mouseup)$/.test(window.event.type)) ? window.event.type : '';
    try { Object.defineProperty(navigator, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) }); } catch (_) {}
    try { Object.defineProperty(navigator, 'share', { configurable: true, value: (d) => { window.__ouvertures.push({ voie: 'partage', geste: geste(), at: Date.now(), blob: d && d.files && d.files[0] }); return Promise.resolve(); } }); } catch (_) {}
    window.open = (u) => { window.__ouvertures.push({ voie: 'onglet', geste: geste(), at: Date.now(), url: String(u) }); return null; };
    window.print = () => {};
  }, { m: mainData, sombre, impr: imprimante });
  await pg.addInitScript(PONT, pont);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**://cdn.jsdelivr.net/npm/pdfjs-dist@*/**', (r) => {
    const n = path.basename(new URL(r.request().url()).pathname);
    const f = path.join(PDFJS, 'build', n.replace(/\.js$/, '.mjs'));
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) });
  });
  await pg.addInitScript((port) => { import(`http://localhost:${port}/__pdfjs/pdf.min.mjs`).then((m) => { m.GlobalWorkerOptions.workerSrc = `http://localhost:${port}/__pdfjs/pdf.worker.min.mjs`; window.pdfjsLib = { ...m, GlobalWorkerOptions: { workerSrc: '' }, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } }; }).catch(() => {}); }, PORT);
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    if (/select=(b:data->>pdfB64|b64:data->>b64)/.test(u)) { compte.pdf++; if (process.env.IS_DIAG) console.log('    (lecture) ' + u.slice(0, 200)); }
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z_]+)=(not\.)?is\.null/g)].map((m) => ({ k: m[1], non: !!m[2] }));
    const passe = (r) => filtres.every((f) => (f.non ? r.data[f.k] != null : r.data[f.k] == null));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  // (29 déc.) La réponse VRAIE de l'offre (`/api/compte?mode=abonnement`, la forme d'api/compte.js : le propriétaire). Depuis le
  // lot tampon2 (28 déc., 088ba91f90) une offre PAS LUE tamponne le titre seul (audit-tampon-sites) : servir `{"pret":true}` à
  // cette route mesurait une offre jamais lue, pas ce banc. La garantie reste : CE bordereau, tamponné de SON N°.
  await pg.route(/\/api\/compte\?(.*&)?mode=abonnement(&|$)/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, proprietaire: true, acces: true, statut: 'active', configure: true }) }));
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await srvPret;
  await pg.goto(`http://localhost:${PORT}/?tab=cat_bord`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction((n) => { const t = document.body.innerText; return n.every((x) => t.includes('N°' + x)); }, V.map((v) => v.num), { timeout: 45000 }).catch(() => {});
  return { ctx, pg, errs, compte };
}

let nShot = 0;
const shot = async (pg, nom) => { if (SHOTS) { try { await pg.screenshot({ path: path.join(SHOTS, `generer-ligne-${String(++nShot).padStart(2, '0')}-${nom}.png`), timeout: 60000 }); } catch (_) {} } };
const gen = (tx) => `[data-vn-generer-ligne][data-tx="${tx}"]`;
const lireG = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-vn-generer-ligne]')].filter((b) => b.getClientRects().length).map((b) => {
  const r = b.getBoundingClientRect(), w = b.closest('[data-genbord]');
  return { tx: b.getAttribute('data-tx'), etat: w && w.getAttribute('data-genbord'), pas: w && w.getAttribute('data-genbord-pas'), mot: b.innerText.trim(), h: Math.round(r.height), off: b.getAttribute('aria-disabled') === 'true' };
}));
const VUES2 = process.env.GL_VUES ? process.env.GL_VUES.split(',') : ['390', '1512', '390-sombre', '1512-sombre', '390-eteint', '1512-eteint'];
let srvPret;
(async () => {
  let b;
  try {
    srvPret = new Promise((r) => srv.listen(PORT, r));
    b = await lancer(PW, { executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const v of VUES2) {
      console.log('\n— ' + v);
      const tactile = v.startsWith('390'), sombre = /sombre/.test(v);
      const eteint = /eteint/.test(v);
      const o = await ouvrir(b, { tactile, sombre, imprimante: 'normale', LIGNES: await donnees(), ...(eteint ? { pont: { absente: true } } : {}) });
      const { pg } = o;
      try {
        if (!tactile) { await pg.waitForTimeout(1500); }
        const la = await pg.waitForFunction(() => document.querySelectorAll('[data-vn-imprimer-ligne]').length >= 1, null, { timeout: 45000 }).then(() => true).catch(() => false);
        await pg.waitForTimeout(2500);
        let g = await lireG(pg);
        await shot(pg, v + '-1-rangees');
        if (eteint && !AVANT) {
          // G5 — sans extension : la touche reste VISIBLE, éteinte ; le toucher dit pourquoi et ne commande rien.
          dit(la && g.length === 2 && g.every((x) => x.etat === 'grise' && x.off), `${v} : G5 sans extension ⇒ « Générer » visible, éteint`, JSON.stringify(g));
          const l0 = pg.locator(gen(9303)).first();
          if (tactile) await l0.tap({ force: true }); else await l0.click({ force: true });   // aria-disabled : Playwright attendrait « actif » ; le doigt, lui, touche
          await pg.waitForTimeout(700);
          const dit0 = await pg.evaluate(() => [...document.querySelectorAll('[role="status"], [role="alert"], .n-toast, [data-toast]')].map((x) => x.innerText.trim()).filter(Boolean).join(' | '));
          dit(!!dit0, `${v} : G5 le toucher dit pourquoi`, dit0.slice(0, 200));
          dit((await pg.evaluate(() => (window.__cmds || []).length)) === 0, `${v} : G5 aucune commande`);
          await shot(pg, v + '-2-raison');
          dit(o.errs.length === 0, `${v} : G4 aucune erreur d'app`, o.errs.join(' | ').slice(0, 200));
          await o.ctx.close(); continue;
        }
        if (AVANT) { dit(true, `${v} : capture d'avant (${g.length} « Générer »)`); await o.ctx.close(); continue; }
        dit(la && g.length === 2 && g.map((x) => x.tx).sort().join() === '9303,9304' && g.every((x) => x.etat === 'pret' && !x.off), `${v} : G1 les deux ventes SANS bordereau portent « Générer », prêt`, JSON.stringify(g));
        dit(g.every((x) => x.h >= 44), `${v} : G1 cible ≥ 44 px`, JSON.stringify(g.map((x) => x.h)));
        const imp = await pg.evaluate(() => [...document.querySelectorAll('[data-vn-imprimer-ligne]')].filter((b) => b.getClientRects().length).map((b) => b.getAttribute('data-vn-imprimer-ligne')));
        dit(imp.includes('v:9301') && imp.includes('v:9302') && !imp.some((x) => /9303|9304/.test(x)), `${v} : G1 « Imprimer » sur les ventes qui ont un bordereau, jamais sur les autres`, JSON.stringify(imp));
        const l = pg.locator(gen(9303)).first();
        if (tactile) { await l.tap(); await l.tap().catch(() => {}); } else { await l.click(); await l.click().catch(() => {}); }
        await pg.waitForTimeout(600);
        const cmds = await pg.evaluate(() => window.__cmds.slice());
        g = await lireG(pg);
        const g3 = g.find((x) => x.tx === '9303');
        dit(cmds.length === 1 && cmds[0] === '9303', `${v} : G2 deux touchers ⇒ UNE commande, pour CETTE vente`, JSON.stringify(cmds));
        dit(g3 && g3.etat === 'encours' && g3.off, `${v} : G2 la touche dit « en cours » et ne commande plus`, JSON.stringify(g3));
        await pg.evaluate(() => window.__avancer('bord:111:9303', 'generation')); await pg.waitForTimeout(700);
        await shot(pg, v + '-2-en-cours');
        g = await lireG(pg);
        dit((g.find((x) => x.tx === '9303') || {}).pas === 'vinted', `${v} : G3 « Chez Vinted… »`, JSON.stringify(g));
        await pg.evaluate(() => window.__avancer('bord:111:9303', 'fait')); await pg.waitForTimeout(900);
        g = await lireG(pg);
        const f3 = g.find((x) => x.tx === '9303');
        dit(!f3 || f3.etat === 'fait', `${v} : G3 fini ⇒ « Prêt » (puis « Imprimer » quand le PDF est relu)`, JSON.stringify(f3));
        await shot(pg, v + '-3-pret');
        dit((await pg.evaluate(() => window.__cmds.length)) === 1, `${v} : G3 aucune commande de plus`);
        dit((await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, `${v} : G4 rien ne déborde`);
        dit(o.errs.length === 0, `${v} : G4 aucune erreur d'app`, o.errs.join(' | ').slice(0, 200));
      } catch (e) { dit(false, `${v} : le scénario s'exécute`, String(e.message).slice(0, 200)); await shot(pg, v + '-erreur'); }
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.stack || e.message || e).slice(0, 300)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\nKO generer-ligne : ${ko} contrôle(s) non conforme(s), ${ok} conforme(s)` : `\nOK generer-ligne : ${ok} conformes`);
    process.exit(ko ? 1 : 0);
  }
})();
