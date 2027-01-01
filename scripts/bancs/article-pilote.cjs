// ═══════════════════════════════════════════════════════════
//  BANC — « CRÉER UNE ANNONCE », DES PHOTOS À LA MISE EN LIGNE (23 déc. 2026, lot article-pilote)
//  Julien (23 déc.) : « on doit pouvoir intervenir à tout moment : si le titre ou la description ne nous convient pas, on modifie,
//  et l'intelligence artificielle continue le travail comme si de rien n'était » ; « full auto, sauf pour le prix : "Est-ce que tu
//  es bien d'accord avec ces prix-là ?" » ; « au bout de 10-15 publications, demander au vendeur que VRM enlève cette question ».
//  La VRAIE feuille (`Creer` global) bâtie par outils/en-attente/preparer.jsx (base, photos, ventes et compte INVENTÉS), « Publier
//  tout seul » ALLUMÉ (?seul=1) et l'offre à 20 € servie ; 390 × 844 tactile (les règles) et 1512 × 900 (l'IA SIMULÉE, dont la
//  réponse est une REQUÊTE TENUE : /banc/ia-tenue). Jugé par attributs et valeurs :
//   H. PENDANT la génération tenue : il allume le détourage (3 photos détourées ICI, l'original gardé), écrit SON titre, SA taille
//      (l'IA dira « 42 ») et SA description ; la requête relâchée, le robot remplit LE RESTE (catégorie, état, couleur) et ne
//      réécrit AUCUN de ses champs ; la génération n'a pas recommencé (une seule requête) ;
//   Q. le prix — (24 déc., ia-prix-propose : « juste avant de publier ») sur « Créer », la feuille « Prix : N € — Publier à ce prix ? »
//      (« Publier » le seul plein de la feuille) ; TANT QU'IL N'A PAS TOUCHÉ « Publier », RIEN n'est créé ni mis en file, même
//      « Publier tout seul » allumé ; « Publier » ⇒ créé, son accord compté ;
//   N. 11 accords ⇒ pas de question ; le 12e ⇒ « Ne plus te demander ? » ; « Oui » éteint « Valider le prix » ; un prix CHANGÉ
//      remet le compteur à zéro ; éteint (?valider=0) : pas de question, le prix posé seul, la fiche dit « prix posé par VRM ».
//  `--prouve` : le code d'AVANT puis chaque MUTATION — chacun DOIT rougir. Captures : SHOTS.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8971;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-article-pilote');
const DOSSIER = path.join(os.tmpdir(), 'banc-article-pilote-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 500) : '')); } };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
// Un PNG INVENTÉ : un fond clair, un objet gris (la teinte varie par photo pour les distinguer).
function png(seed, w = 360, h = 450) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w * 0.34), dy = (y - h / 2) / (h * 0.22); const dans = dx * dx + dy * dy < 1;
    const v = dans ? 80 + seed * 18 + 14 * Math.sin((x + seed * 7) / 9) : 238 - (y / h) * 18; const i = y * (w * 3 + 1) + 1 + x * 3; raw[i] = v; raw[i + 1] = v; raw[i + 2] = dans ? v + 4 : v - 2; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ihdr), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
const fichier = (i) => ({ name: `photo-${i}.png`, mimeType: 'image/png', buffer: png(i) });


const MUTATIONS = {
  ecrase: { fichier: 'src/enAttente/EnAttente.jsx', de: "    if (R.touches.has(k)) return false;\n    if (String(refV.current[k] || '').trim() && !R.refaire.has(k)) return false;\n", vers: '',
    et: [{ fichier: 'src/enAttente/EnAttente.jsx', de: "ORDRE_ANALYSE.filter((k) => props[k] && !String(refV.current[k] || '').trim() && !refRb.current.touches.has(k))", vers: 'ORDRE_ANALYSE.filter((k) => props[k])' },
      { fichier: 'src/enAttente/EnAttente.jsx', de: 'if (id !== R.id || R.pause || R.touches.has(x.cle)) break;', vers: 'if (id !== R.id || R.pause) break;' },
      // (sa saisie relue par l'analyse est une 4e couche : sans elle aussi, la réponse de l'IA arrivée après DOIT l'écraser — le banc le voit)
      { fichier: 'src/enAttente/EnAttente.jsx', de: 'fusionnerIA(props, tout, refV.current, titreRegle)', vers: 'fusionnerIA(props, tout, {}, titreRegle)' },
      { fichier: 'src/enAttente/EnAttente.jsx', de: 'saisi: { ...refV.current }, feuilles', vers: 'saisi: {}, feuilles' },
      { fichier: 'src/enAttente/EnAttente.jsx', de: "const saisiDe = (k) => String((refDit.current[k]) || (marques[k] ? '' : refV.current[k]) || '').trim();", vers: "const saisiDe = (k) => '';" },
      { fichier: 'src/enAttente/robotRemplit.js', de: '    if (touches.has(x.cle) || faits.has(x.cle)) continue;\n    if (s(v[x.cle]) && !refaire.has(x.cle)) continue;\n', vers: '    if (faits.has(x.cle)) continue;\n' }] },
  'sans-oui': { fichier: 'src/publier/publierSeul.js', de: "  return { geste: 'prix', champ: 'prix', raison:", vers: "  return { geste: 'publier', champ: 'prix', raison:" },
  'sans-question': { fichier: 'src/enAttente/EnAttente.jsx', de: "    if (!publicationPermise(etatPrix()) && etatPrix().etat === 'demander') { setConfPrix(true); return ''; }", vers: '' },   // (24 déc.) la garde de la feuille retirée
  'sans-proposition': { fichier: 'src/enAttente/EnAttente.jsx', de: '      if (proposerNePlusDemander(R1)) setNePlus(true);', vers: '' },
  // (1er janv. 2027) la décision pas refaite quand il a complété la fiche : « Valider le prix » éteint reste muet, le manque réglé reste dit.
  'sans-reprise': { fichier: 'src/enAttente/EnAttente.jsx', de: "    if (refSeul.current && refSeul.current.geste !== 'publier') deciderSeul(null, { feuille: false });\n", vers: '' },
  'change-compte': { fichier: 'src/publier/prixAccord.js', de: '  return memePrix(propose, final) ? Math.min(a + 1, 1000) : 0;', vers: '  return Math.min(a + 1, 1000);' },
  'detour-arrete': { fichier: 'src/enAttente/EnAttente.jsx', de: "    setDetour((o) => ({ ...o, encours: true, rates: 0 }));", vers: "    setDetour((o) => ({ ...o, encours: true, rates: 0 })); refAn.current += 1;" },   // le détourage « recommence » l'analyse : sa réponse est jetée, le robot ne remplit rien
};
function construire({ ancien = false, mutation = '' } = {}) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  let base = null;
  // L'AVANT de ce lot : le parent de son 1er commit (38a04d40f0) — train 7 a depuis fusionné une branche qui le contient (ebay-publier-ia).
  if (ancien) base = process.env.ANCIEN || '38a04d40f0^';
  const montre = (f) => execFileSync('git', ['show', `${base}:${f}`], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 });
  const remplace = {};
  if (ancien) for (const f of ['src/enAttente/EnAttente.jsx', 'src/enAttente/FicheGuidee.jsx', 'src/publier/publierSeul.js', 'src/publier/reglagesPublier.js', 'src/publier/annonceEnLigne.js', 'outils/en-attente/preparer.jsx']) remplace[path.join(RACINE, f)] = montre(f);
  // Une mutation peut toucher plusieurs endroits (`et`) : la règle tenue À DEUX niveaux (la règle pure ET la garde de l'écran).
  if (mutation) for (const M of [MUTATIONS[mutation], ...(MUTATIONS[mutation].et || [])]) { const f = path.join(RACINE, M.fichier); const t = remplace[f] || fs.readFileSync(f, 'utf8'); if (!t.includes(M.de)) throw new Error('mutation introuvable : ' + mutation); remplace[f] = t.replace(M.de, M.vers); }
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /detourParcours\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'detour-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    b.onLoad({ filter: /\.(jsx?|cjs)$/ }, (a) => (remplace[a.path] != null ? { contents: remplace[a.path], loader: 'jsx', resolveDir: path.dirname(a.path) } : undefined));
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'preparer.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [muter] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/v1/')) { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });


const MON_TITRE = 'Mes baskets Nike à moi';   // SON titre (≠ celui de l'IA) ; « baskets » garde la catégorie sûre
const MA_TAILLE = '44';                       // l'IA simulée lit « 42 » : SA saisie est DIFFÉRENTE de la réponse
const MA_DESC = 'Ma description à moi, écrite pendant la lecture.';
const ETAT = () => {
  const f = [...document.querySelectorAll('[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
  const box = f ? (f.closest('[role="dialog"]') || f) : document.body;
  const vis = (e) => e && e.getClientRects().length > 0;
  const et = box.querySelector('[data-na-etape]'); const rb = box.querySelector('[data-na-robot-etat]');
  const val = (k) => { const e = box.querySelector(`[data-na-saisie="${k}"]`); return e ? e.value : null; };
  const choisi = (k) => { const e = box.querySelector(`[data-na-choix="${k}"][aria-checked="true"]`); return e ? e.getAttribute('data-na-valeur') : ''; };
  const fe = f && f.hasAttribute('data-ea-fait') ? f : box.querySelector('[data-ea-fait]');
  const dt = box.querySelector('[data-na-detour]'); const q = [...document.querySelectorAll('[data-na-question-prix]')].find(vis); const fcp = q ? (q.closest('[role="dialog"]') || q) : null;
  const R = window.__lireStore ? window.__lireStore('vrm_publier_reglages') : null;
  return {
    etape: et ? et.getAttribute('data-na-etape') : (fe ? 'fait' : null),
    robot: rb ? rb.getAttribute('data-na-robot-etat') : null,
    remplis: [...box.querySelectorAll('[data-na-champ][data-na-rempli]')].map((e) => e.getAttribute('data-na-champ')),
    titre: val('titre'), taille: val('taille') != null ? val('taille') : choisi('taille'), description: val('description'), etat: choisi('etat'), couleur: choisi('couleur'),
    categorie: ((box.querySelector('[data-na-ouvrir="categorie"]') || {}).textContent || '').trim(),
    detour: dt ? dt.getAttribute('data-na-detour') : null, detourees: dt ? Number(dt.getAttribute('data-na-detourees')) : 0,
    galerieDetouree: [...box.querySelectorAll('.na-galerie img')].filter((i) => /^data:image\/jpeg/.test(i.getAttribute('src') || '')).length,
    question: q ? q.getAttribute('data-na-question-prix') : null, oui: !!(fcp && vis(fcp.querySelector('[data-na-prix-oui]'))),
    pleinsFeuille: fcp ? [...fcp.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length : 0,
    pleins: [...box.querySelectorAll('[data-n-variante="plein"]')].filter(vis).length,
    nePlus: vis(box.querySelector('[data-na-neplus]')), fait: fe ? fe.getAttribute('data-ea-fait') : null,
    prixPar: vis(box.querySelector('[data-na-prix-par="vrm"]')),
    numeros: window.__lireStore ? (window.__lireStore('vinted_used_numeros') || []).length : 0,
    file: window.__lireStore ? window.__lireStore('vrm_aussi_file') || null : null,
    accords: R && typeof R === 'object' ? R.accords : null, validerPrix: R && typeof R === 'object' ? R.validerPrix : null,
    seulJournal: window.__lireStore ? window.__lireStore('vrm_publier_seul_journal') || null : null,
  };
};

async function contexte(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme, ...(tactile ? { userAgent: UA_IPHONE } : {}) });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const toucher = (sel) => (tactile ? page.tap(sel, { timeout: 6000 }) : page.click(sel, { timeout: 6000 }));
  const etat = () => page.evaluate(ETAT);
  const ouvrir = async (q) => {
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&habitudes=1&ventes=1&plan=pro${q}`);
    await page.waitForSelector('nav[data-n-onglets] [data-nav-plus]', { timeout: 15000 });
    await toucher('[data-nav-plus]'); await page.waitForSelector('[data-nv-action="preparer"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(350);
    await toucher('[data-nv-action="preparer"]'); await page.waitForSelector('[data-ea-creer][data-ea-global="1"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(500);
    await page.setInputFiles('input[data-ea-fichiers]', [fichier(1), fichier(2), fichier(3)]);
    await page.waitForFunction(() => { const g = document.querySelector('[data-ea-photos]'); return g && g.getAttribute('data-ea-photos') === '3'; }, null, { timeout: 12000 }).catch(() => {});
  };
  return { ctx, page, erreurs, toucher, etat, ouvrir };
}
// Jusqu'au prix, sans geste : l'analyse, le robot fini, « Continuer ».
async function jusquAuPrix(C) {
  await C.toucher('[data-na-continuer="photos"]').catch(() => {});
  await C.page.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 30000 }).catch(() => {});
  await C.page.waitForTimeout(500);
  // Il tape la marque (l'analyse des règles ne la lit pas sur les photos du banc) : le prix proposé part de SES ventes de la marque.
  const mq = '[data-na-saisie="marque"]'; await C.page.locator(mq).scrollIntoViewIfNeeded().catch(() => {}); await C.toucher(mq).catch(() => {}); await C.page.fill(mq, 'Nike').catch(() => {});
  // la taille : une saisie, ou les pointures en boutons (selon la catégorie lue)
  const tq = (await C.page.$('[data-na-saisie="taille"]')) ? '[data-na-saisie="taille"]' : '[data-na-choix="taille"][data-na-valeur="44"]';
  await C.page.locator(tq).first().scrollIntoViewIfNeeded().catch(() => {});
  if (tq.includes('saisie')) { await C.toucher(tq).catch(() => {}); await C.page.fill(tq, '44').catch(() => {}); } else await C.page.locator(tq).first().click({ timeout: 3000 }).catch(() => {});
  await C.page.locator('[data-na-etape]').first().click({ timeout: 3000 }).catch(() => {}); await C.page.waitForTimeout(300);
  if ((await C.etat()).etape === 'details') await C.toucher('[data-na-continuer="details"]').catch(() => {});
  await C.page.waitForSelector('[data-na-question-prix], [data-na-etape="prix"]', { timeout: 8000 }).catch(() => {});
  await C.page.waitForTimeout(400);
}

// (24 déc.) Du prix à la feuille : « Continuer » (le prix proposé posé), puis « Créer » ⇒ « Publier à ce prix ? ».
async function jusquALaFeuille(C) {
  if ((await C.etat()).question) return;
  if ((await C.etat()).etape === 'prix') await C.toucher('[data-na-continuer="prix"]').catch(() => {});
  await C.page.waitForTimeout(300);
  if (!(await C.etat()).question) await C.toucher('[data-ea-reserver]').catch(() => {});
  await C.page.waitForSelector('[data-na-question-prix]', { timeout: 8000 }).catch(() => {});
  await C.page.waitForTimeout(500);
}

async function passe(nav, p) {
  const { largeur, tactile, theme, ia } = p;
  const nom = `${largeur}-${theme}${ia ? '-ia' : ''}`;
  const C = await contexte(nav, p); const { page, toucher, etat } = C;
  const photo = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${nom}.png`) }); };
  // La génération TENUE : le catalogue (toujours) et la réponse de l'IA (1512) ; relâchées ensemble par SON geste fini.
  let relacher = null; const tenir = new Promise((ok) => { relacher = ok; }); let tenue = 0, nIA = 0;
  await page.route('**/rest/v1/app_data?id=eq.vinted_catalogue*', async (r) => { tenue++; await tenir; await r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }).catch(() => {}); });
  await page.route('**/banc/ia-tenue*', async (r) => { nIA++; tenue++; await tenir; await r.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' }).catch(() => {}); });
  await C.ouvrir(`&seul=1${ia ? '&ia=1&iatenue=1&etatia=' + encodeURIComponent('Bon état') : ''}`);
  const avant = (await etat()).numeros;
  await toucher('[data-na-continuer="photos"]').catch(() => {});
  for (let i = 0; i < 80 && !tenue; i++) await page.waitForTimeout(100);
  if (ia) for (let i = 0; i < 80 && !nIA; i++) await page.waitForTimeout(100);
  await page.waitForTimeout(300);
  // H. PENDANT : le détourage, puis SES trois champs.
  await page.locator('[data-na-detour-pli] [data-na-pli-ouvrir]').first().click({ timeout: 4000 }).catch(() => {});   // (1er janv. 2027) sous « Réglages des photos »
  await page.locator('[data-na-detour] input[type="checkbox"], [data-na-detour] [role="switch"]').first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForFunction(() => { const d = document.querySelector('[data-na-detour]'); return d && Number(d.getAttribute('data-na-detourees')) >= 3; }, null, { timeout: 10000 }).catch(() => {});
  let e = await etat();
  dit(tenue > 0 && (!ia || nIA === 1) && e.detour === 'oui' && e.detourees === 3 && e.galerieDetouree >= 1 && e.robot !== 'fini' && !e.remplis.length,
    `${nom} H. pendant la génération TENUE : le détourage allumé, 3 photos détourées ICI (la galerie les montre), rien d'écrit`, { tenue, nIA, ...e, file: undefined });
  await photo('1-detour');
  for (const [k, x] of [['titre', MON_TITRE], ['marque', 'Nike'], ['taille', MA_TAILLE], ['description', MA_DESC]]) {
    const sel = `[data-na-saisie="${k}"]`;
    await page.locator(sel).scrollIntoViewIfNeeded().catch(() => {});
    await toucher(sel).catch(() => {}); await page.fill(sel, x).catch(() => {});
  }
  await page.locator('[data-na-etape]').first().click({ timeout: 3000 }).catch(() => {});   // il sort du champ : le robot reprend seul
  await page.waitForTimeout(500);
  e = await etat();
  dit(e.titre === MON_TITRE && e.taille === MA_TAILLE && e.description === MA_DESC && e.robot !== 'pause', `${nom} H. SES champs écrits pendant la lecture ; sorti du champ, le robot n'est plus en pause`, e.robot);
  await photo('2-saisie');
  relacher();
  await page.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(600);
  e = await etat();
  dit(e.titre === MON_TITRE && e.taille === MA_TAILLE && e.description === MA_DESC && !['titre', 'marque', 'taille', 'description'].some((k) => e.remplis.includes(k)),
    `${nom} H. la réponse arrivée APRÈS sa saisie est ignorée pour SES champs (titre, taille « ${MA_TAILLE} »${ia ? ' — l’IA disait « 42 »' : ''}, description)`, { titre: e.titre, taille: e.taille, d: e.description, remplis: e.remplis });
  dit(['categorie', 'etat', 'couleur'].every((k) => e.remplis.includes(k)) && e.robot === 'fini' && (!ia || nIA === 1),
    `${nom} H. le robot remplit LE RESTE (catégorie, état, couleur) sans recommencer (une génération)`, { remplis: e.remplis, robot: e.robot, nIA });
  await photo('3-fini');
  // Q. le prix.
  if (e.etape === 'details') await toucher('[data-na-continuer="details"]').catch(() => {});
  await page.waitForSelector('[data-na-etape="prix"]', { timeout: 8000 }).catch(() => {});
  await jusquALaFeuille(C);
  e = await etat();
  dit(e.etape === 'ou' && Number(e.question) > 0 && e.oui && e.pleinsFeuille === 1, `${nom} Q. sur « Créer » : « Prix : ${e.question} € — Publier à ce prix ? » (de SES ventes) ; « Publier » est le seul plein de la feuille`, { etape: e.etape, q: e.question, oui: e.oui, pleins: e.pleinsFeuille });
  await page.waitForTimeout(1500);   // « Publier tout seul » a eu le temps d'agir s'il le pouvait
  e = await etat();
  dit(e.numeros === avant && !e.fait && !(e.file && JSON.stringify(e.file).includes('vinted')), `${nom} Q. « Publier tout seul » allumé : SANS son « Publier » au prix, RIEN n'est créé ni mis en file`, { avant, numeros: e.numeros, fait: e.fait, file: e.file });
  await photo('4-question');
  await toucher('[data-na-prix-oui]').catch(() => {});
  await page.waitForFunction(() => !!document.querySelector('[data-ea-fait]') || !!document.querySelector('[data-na-etape="ou"]'), null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  e = await etat();
  dit(e.accords === 1, `${nom} Q. son « Oui » est compté (1 accord d'affilée)`, e.accords);
  // (la catégorie reste en doute ici : catalogue tenu puis vide, sans IA d'accord ⇒ « Publier tout seul » garde un brouillon, c'est juste ;
  //  « Oui » ⇒ créé se prouve dans passeAccords, catalogue servi.)
  await photo('5-apres-oui');
  dit(!C.erreurs.length, `${nom} aucune erreur de page`, C.erreurs);
  await C.ctx.close();
}

// N. Le compteur, « Ne plus te demander ? », le prix changé, « Valider le prix » éteint (390, les règles, sans tenue).
async function passeAccords(nav, p) {
  const nom = `${p.largeur}-${p.theme}`;
  const essai = async (q, geste, feuille = true) => { const C = await contexte(nav, p); await C.ouvrir(q); await jusquAuPrix(C); if (feuille) await jusquALaFeuille(C); const r = await geste(C); await C.ctx.close(); return r; };
  const r11 = await essai('&accords=10', async (C) => { await C.toucher('[data-na-prix-oui]').catch(() => {}); await C.page.waitForTimeout(700); return C.etat(); });
  dit(r11.accords === 11 && !r11.nePlus, `${nom} N. 11 accords d'affilée ⇒ pas de question « Ne plus te demander ? »`, { a: r11.accords, n: r11.nePlus });
  const r12 = await essai('&accords=11', async (C) => {
    await C.toucher('[data-na-prix-oui]').catch(() => {}); await C.page.waitForSelector('[data-na-neplus]', { timeout: 5000 }).catch(() => {}); await C.page.waitForTimeout(400);
    const a = await C.etat(); if (!PROUVE) await C.page.screenshot({ path: path.join(SHOTS, `6-neplus-${nom}.png`) });
    await C.toucher('[data-na-neplus-oui]').catch(() => {}); await C.page.waitForTimeout(400); return { a, b: await C.etat() };
  });
  dit(r12.a.accords === 12 && r12.a.nePlus, `${nom} N. le 12e accord ⇒ « Ne plus te demander ? » (une fois)`, { a: r12.a.accords, n: r12.a.nePlus });
  dit(r12.b.validerPrix === false && !r12.b.nePlus, `${nom} N. « Oui » ⇒ « Valider le prix » éteint`, { v: r12.b.validerPrix });
  const rc = await essai('&accords=11', async (C) => {
    const sel = '[data-na-saisie="prix"]'; await C.toucher('[data-na-prix-changer]').catch(() => {}); await C.page.fill(sel, '99').catch(() => {});
    await C.page.waitForTimeout(300); const a = await C.etat();
    await C.toucher('[data-na-continuer="prix"]').catch(() => {}); await C.page.waitForTimeout(600); return { a, b: await C.etat() };
  });
  dit(!rc.a.question && rc.b.accords === 0 && !rc.b.nePlus, `${nom} N. un prix CHANGÉ (99 €) : la question s'efface, le compteur repart de zéro, aucune proposition`, { q: rc.a.question, a: rc.b.accords, n: rc.b.nePlus });
  const ro = await essai('&seul=1', async (C) => {
    const a = await C.etat(); await C.page.waitForTimeout(1200); const a2 = await C.etat();
    const note = await C.page.evaluate(() => { const n = document.querySelector('[data-na-seul="brouillon"]'); return n ? n.getAttribute('data-na-seul-champ') : ''; });
    await C.toucher('[data-na-prix-oui]').catch(() => {});
    await C.page.waitForFunction(() => JSON.stringify((window.__lireStore && window.__lireStore('vrm_aussi_file')) || {}).includes('vinted'), null, { timeout: 20000 }).catch(() => {});
    await C.page.waitForTimeout(800); const b = await C.etat(); if (!PROUVE) await C.page.screenshot({ path: path.join(SHOTS, `8-oui-cree-${nom}.png`) }); return { a, a2, b, note };
  });
  dit(Number(ro.a.question) > 0 && !ro.a2.fait && !(ro.a2.file && JSON.stringify(ro.a2.file).includes('vinted')), `${nom} N. « Publier tout seul » : la question, et RIEN créé ni en file sans « Oui »`, { q: ro.a.question, fait: ro.a2.fait });
  dit(ro.note === '', `${nom} N. la marque tapée après le robot : « il manque la marque » n'est plus dit à « Où »`, ro.note);
  dit(!!ro.b.fait && ro.b.numeros === ro.a.numeros + 1 && JSON.stringify(ro.b.file || {}).includes('vinted'), `${nom} N. « Oui » ⇒ l'article créé ET mis en file pour Vinted par VRM (« Publier tout seul »), sans autre geste`, { fait: ro.b.fait, n0: ro.a.numeros, n1: ro.b.numeros, etape: ro.b.etape, seul: ro.b.seul });
  const rv = await essai('&valider=0&seul=1', async (C) => {
    const a = await C.etat();
    if (!a.fait) await C.toucher('[data-na-continuer="prix"]').catch(() => {});
    await C.page.waitForFunction(() => !!document.querySelector('[data-na-prix-par]') || JSON.stringify((window.__lireStore && window.__lireStore('vrm_publier_seul_journal')) || []).includes('"prixSeul":true'), null, { timeout: 20000 }).catch(() => {});
    await C.page.waitForTimeout(800); const b = await C.etat(); if (!PROUVE) await C.page.screenshot({ path: path.join(SHOTS, `7-pose-seul-${nom}.png`) }); return { a, b };
  }, false);
  dit(!rv.a.question && (rv.b.prixPar || JSON.stringify(rv.b.seulJournal || []).includes('"prixSeul":true')), `${nom} N. « Valider le prix » éteint : pas de question, le prix posé seul, « prix posé par VRM » dit`, { q: rv.a.question, par: rv.b.prixPar, j: rv.b.seulJournal, fait: rv.b.fait, etape: rv.b.etape });
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const passes = [{ largeur: 390, hauteur: 844, tactile: true, theme: 'light' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'dark', ia: true },
    { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light', ia: true },
    { largeur: 360, hauteur: 780, tactile: true, theme: 'light' }];
  let echec = 0;
  try {
    if (PROUVE) {
      const essais = [['ancien', { ancien: true }, 'passe', passes[0]], ...Object.keys(MUTATIONS).map((m) => [m, { mutation: m }, ['sans-proposition', 'change-compte', 'sans-reprise'].includes(m) ? 'accords' : 'passe', m === 'ecrase' ? passes[1] : passes[0]])];
      if (process.env.SEULES) { const garder = new Set(process.env.SEULES.split(',')); for (let i = essais.length - 1; i >= 0; i--) if (!garder.has(essais[i][0])) essais.splice(i, 1); }
      for (const [nomE, opt, quoi, p] of essais) {
        await construire(opt); rouges = 0; verts = 0;
        try { if (quoi === 'accords') await passeAccords(nav, p); else await passe(nav, p); } catch (err) { rouges++; }
        console.log(rouges ? `  ✅ ${nomE} : ${rouges} rouge(s)` : `  ❌ ${nomE} : passe (le banc ne le voit pas)`);
        if (!rouges) echec++;
      }
      rouges = echec;
    } else {
      await construire(process.env.MUTER ? { mutation: process.env.MUTER } : {});
      for (const p of (process.env.PASSES ? process.env.PASSES.split(',').map(Number).map((i) => passes[i]) : passes)) await passe(nav, p);
      if (!process.env.SANS_ACCORDS) await passeAccords(nav, passes[0]);
    }
  } catch (err) { rouges++; console.log('❌ ' + (err && err.stack || err)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ le banc ne sait pas échouer' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
