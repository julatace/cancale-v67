// ═══════════════════════════════════════════════════════════
//  BANC — LE PRIX CHOISI PAR L'IA, CONFIRMÉ JUSTE AVANT DE PUBLIER (24 déc. 2026, lot ia-prix-propose — décisions de Julien)
//  « [l'IA] choisit le prix et après, juste, ça demande confirmation. Juste avant de publier. » ; « c'est que sur l'estimation de
//  l'IA » ; « il faut pas que ça coûte trop de tokens ». La VRAIE feuille « Créer une annonce » (outils/en-attente/preparer.jsx :
//  base, photos, 5 ventes INVENTÉES), la route de l'IA en ligne servie sous SA VRAIE FORME (seule la sorte « prix » répond).
//  1512 sombre (Chrome simulé : marque et modèle lus ⇒ 5 ventes comparables) et 390 tactile clair (aucun comparable) :
//   A. UNE demande « prix », compacte (≤ 1 400 car., ≤ 8 comparables, sans photo), 70 € proposé, raison affichée, confiance ;
//   P. « Créer » ⇒ « Prix : 70 € — Publier à ce prix ? » ; RIEN de créé avant « Publier » ; « Publier » ⇒ créé à 70 € ;
//      « Changer le prix » ⇒ SA saisie, puis aucune 2e confirmation ; sans comparable : « Confiance faible » et la phrase dite ;
//   B. sans abonnement : aucune demande de prix. (Le plancher est prouvé par scripts/audit-ia-prix.cjs P3 : 400 tirages, eBay.)
//  `--prouve` : le code d'AVANT (d4755cac0) puis chaque MUTATION — chacun DOIT rougir. Captures : SHOTS.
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
const PORT = Number(process.env.BANC_PORT) || 8973;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ia-prix');
const DOSSIER = path.join(os.tmpdir(), 'banc-ia-prix-build-' + process.pid);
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
  // la garde de « Créer » retirée : l'article part sans la feuille « Publier à ce prix ? »
  'sans-garde': { fichier: 'src/enAttente/EnAttente.jsx', de: "    if (!publicationPermise(etatPrix()) && etatPrix().etat === 'demander') { setConfPrix(true); return ''; }", vers: '' },
  // « Publier tout seul » sans accord : publie au lieu d'ouvrir la feuille
  'seul-sans-feuille': { fichier: 'src/publier/publierSeul.js', de: "  return { geste: 'prix', champ: 'prix', raison:", vers: "  return { geste: 'publier', champ: 'prix', raison:" },
  // l'estimation de l'IA jamais demandée : la proposition retombe sur la règle (ou rien)
  'sans-demande': { fichier: 'src/publier/prixIALecture.js', de: '  if (!enLigne) return null;', vers: '  return null;' },
  // la confiance « faible » plus forcée sans comparable
  'confiance': { fichier: 'src/publier/prixIA.js', de: "  if (n === 0) confiance = 'faible';", vers: '' },
};
function construire({ ancien = false, mutation = '' } = {}) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  let base = null;
  // L'AVANT de ce lot : le parent de son 1er commit (38a04d40f0) — train 7 a depuis fusionné une branche qui le contient (ebay-publier-ia).
  if (ancien) base = process.env.ANCIEN || 'd4755cac0';   // l'AVANT de ce lot (tête du train app 7 au départ de la branche)
  const montre = (f) => execFileSync('git', ['show', `${base}:${f}`], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 });
  const remplace = {};
  if (ancien) for (const f of ['src/enAttente/EnAttente.jsx', 'src/enAttente/QuestionPrix.jsx', 'src/publier/AnnonceAutonome.jsx', 'src/iaEnLigne.js']) remplace[path.join(RACINE, f)] = montre(f);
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



// La réponse de la route serveur, SOUS SA VRAIE FORME (api/_lib/ia-en-ligne.js `routeIaEnLigne`) : état { ok, branche, plan, actif,
// annonces: { utilise, total }, ouverte } ; demande ⇒ { ok, texte (le JSON du modèle), credit, utilise, total }. Seule la sorte
// « prix » répond (l'annonce est refusée : les règles remplissent, comme une IA en panne).
const SORTIE_IA = { prix: 68, min: 62, max: 75, confiance: 'forte', raison: 'Modèle recherché, ventes proches parties vite, très bon état.' };
async function routeIA(page, { abonne = true } = {}) {
  const vu = { etat: 0, prix: [], autres: 0 };
  await page.route('**/api/ai?mode=en-ligne*', async (r) => {
    let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (_) { b = {}; }
    if (b.action === 'etat') { vu.etat++; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(abonne
      ? { ok: true, branche: true, plan: 'pro', actif: true, generationsParCredit: 3, offertes: false, illimite: false, annonces: { utilise: 3, total: 25 }, reponses: { utilise: 0, total: 500 }, ouverte: true }
      : { ok: true, branche: true, plan: null, actif: false, generationsParCredit: 3, offertes: false, illimite: false, annonces: { utilise: 0, total: 0 }, reponses: { utilise: 0, total: 0 }, ouverte: true }) }); }
    if (b.action === 'demande' && b.sorte === 'prix') { vu.prix.push({ texte: String(b.texte || ''), images: Array.isArray(b.images) ? b.images.length : 0, schema: b.schema ? Object.keys(b.schema.properties || {}).join(',') : '', contexte: b.contexte });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, texte: JSON.stringify(SORTIE_IA), credit: true, utilise: 4, total: 25 }) }); }
    vu.autres++; return r.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ ok: false, raison: 'pas-su' }) });
  });
  return vu;
}
const ETAT = () => {
  const f = [...document.querySelectorAll('[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
  const box = f ? (f.closest('[role="dialog"]') || f) : document.body;
  const vis = (e) => e && e.getClientRects().length > 0;
  const et = box.querySelector('[data-na-etape]');
  const fe = f && f.hasAttribute('data-ea-fait') ? f : box.querySelector('[data-ea-fait]');
  const cp = [...document.querySelectorAll('[data-na-confirmer-prix]')].find(vis);
  const pp = box.querySelector('[data-na-prix-propose]');
  const champ = box.querySelector('[data-na-saisie="prix"]');
  return {
    etape: et ? et.getAttribute('data-na-etape') : (fe ? 'fait' : null),
    feuille: cp ? cp.getAttribute('data-na-confirmer-prix') : null, feuilleSource: cp ? cp.getAttribute('data-na-cp-source') : null, feuilleConfiance: cp ? cp.getAttribute('data-na-cp-confiance') : null,
    feuilleRaison: cp ? ((cp.querySelector('[data-na-cp-raison]') || {}).textContent || '') : '', feuilleRaisonIA: cp ? ((cp.querySelector('[data-na-cp-raison-ia]') || {}).textContent || '') : '',
    feuilleFourchette: cp ? ((cp.querySelector('[data-na-cp-fourchette]') || { getAttribute: () => '' }).getAttribute('data-na-cp-fourchette')) : '',
    feuilleFaible: !!(cp && vis(cp.querySelector('[data-na-cp-faible]'))), feuilleGestes: cp ? [!!cp.querySelector('[data-na-cp-publier]'), !!cp.querySelector('[data-na-cp-changer]')] : [],
    propose: pp ? pp.getAttribute('data-na-prix-propose') : null, proposeSource: pp ? pp.getAttribute('data-na-prix-source') : null, proposeConfiance: pp ? pp.getAttribute('data-na-prix-confiance') : null,
    proposeRaison: pp ? ((pp.querySelector('[data-na-prix-raison]') || {}).textContent || '') : '', prixChamp: champ ? champ.value : null,
    fait: fe ? fe.getAttribute('data-ea-fait') : null, numeros: window.__lireStore ? (window.__lireStore('vinted_used_numeros') || []).length : 0,
    fiches: window.__lireStore ? Object.values(window.__lireStore('vrm_fiches_neuves') || {}).filter((x) => x && x.origine === 'en-attente').map((x) => ({ n: x.numero, prix: x.prix })) : [],
  };
};
async function contexte(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme, ...(tactile ? { userAgent: UA_IPHONE } : {}) });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const toucher = (sel) => (tactile ? page.tap(sel, { timeout: 6000 }) : page.click(sel, { timeout: 6000 }));
  const etat = () => page.evaluate(ETAT);
  const ouvrir = async (q) => {
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&habitudes=1&ventes=1&plan=pro${q}`, { timeout: 120000 });
    await page.waitForSelector('nav[data-n-onglets] [data-nav-plus]', { timeout: 60000 });
    await toucher('[data-nav-plus]'); await page.waitForSelector('[data-nv-action="preparer"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(350);
    await toucher('[data-nv-action="preparer"]'); await page.waitForSelector('[data-ea-creer][data-ea-global="1"]', { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(500);
    await page.setInputFiles('input[data-ea-fichiers]', [fichier(1), fichier(2), fichier(3)]);
    await page.waitForFunction(() => { const g = document.querySelector('[data-ea-photos]'); return g && g.getAttribute('data-ea-photos') === '3'; }, null, { timeout: 12000 }).catch(() => {});
  };
  return { ctx, page, erreurs, toucher, etat, ouvrir };
}
// Jusqu'au prix : l'analyse, le robot fini, la taille si elle manque, « Continuer ».
async function jusquAuPrix(C) {
  await C.toucher('[data-na-continuer="photos"]').catch(() => {});
  await C.page.waitForSelector('[data-na-robot-etat="fini"]', { timeout: 40000 }).catch(() => {});
  await C.page.waitForTimeout(600);
  const mq = '[data-na-saisie="marque"]'; if (!(await C.page.inputValue(mq).catch(() => ''))) { await C.page.locator(mq).scrollIntoViewIfNeeded().catch(() => {}); await C.toucher(mq).catch(() => {}); await C.page.fill(mq, 'Nike').catch(() => {}); }
  const tq = (await C.page.$('[data-na-saisie="taille"]')) ? '[data-na-saisie="taille"]' : '[data-na-choix="taille"][data-na-valeur="44"]';
  await C.page.locator(tq).first().scrollIntoViewIfNeeded().catch(() => {});
  if (tq.includes('saisie')) { if (!(await C.page.inputValue(tq).catch(() => ''))) { await C.toucher(tq).catch(() => {}); await C.page.fill(tq, '44').catch(() => {}); } } else await C.page.locator(tq).first().click({ timeout: 3000 }).catch(() => {});
  await C.page.locator('[data-na-etape]').first().click({ timeout: 3000 }).catch(() => {}); await C.page.waitForTimeout(300);
  if ((await C.etat()).etape === 'details') await C.toucher('[data-na-continuer="details"]').catch(() => {});
  await C.page.waitForSelector('[data-na-etape="prix"]', { timeout: 8000 }).catch(() => {});
  await C.page.waitForTimeout(400);
}

// A. L'IA choisit, la feuille confirme : `ia` (Chrome simulé : marque et modèle lus ⇒ 5 ventes comparables) ou sans (aucune).
async function passe(nav, p) {
  const nom = `${p.largeur}-${p.theme}${p.ia ? '-ia' : ''}`;
  const C = await contexte(nav, p); const vu = await routeIA(C.page, { abonne: true });
  const photo = async (n) => { if (!PROUVE) await C.page.screenshot({ path: path.join(SHOTS, `${n}-${nom}.png`) }); };
  await C.ouvrir(p.ia ? '&ia=1&iams=300' : '');
  const avant = (await C.etat()).numeros;
  await jusquAuPrix(C);
  let e = await C.etat();
  const d = vu.prix[0] || { texte: '' };
  const lignes = d.texte.split('\n').filter((l) => l.startsWith('- '));
  dit(vu.prix.length === 1 && d.texte.length > 0 && d.texte.length <= 1400 && lignes.length <= 8 && d.images === 0 && d.schema === 'prix,min,max,confiance,raison' && (d.contexte == null || d.contexte === ''),
    `${nom} A. UNE demande « prix », compacte (${d.texte.length} car., ${lignes.length} comparable(s)), sans photo ni contexte, le schéma { prix, min, max, confiance, raison }`, { n: vu.prix.length, d });
  dit(p.ia ? lignes.length === 5 && /médiane \d+ €/.test(d.texte) : lignes.length === 0 && /aucun/.test(d.texte), `${nom} A. ${p.ia ? 'SES 5 ventes du modèle et le calcul fait en code' : 'aucun comparable : dit tel quel'} dans la demande`, d.texte);
  dit(e.etape === 'prix' && e.propose === '70' && e.proposeSource === 'ia' && e.proposeRaison.length > 0 && e.proposeConfiance === (p.ia ? 'forte' : 'faible'),
    `${nom} A. à l’étape du prix : 70 € proposé par l’IA, sa raison affichée, confiance « ${p.ia ? 'forte' : 'faible'} »`, { etape: e.etape, propose: e.propose, src: e.proposeSource, c: e.proposeConfiance, r: e.proposeRaison });
  await photo('1-prix');
  await C.toucher('[data-na-continuer="prix"]').catch(() => {}); await C.page.waitForTimeout(400);
  await C.toucher('[data-ea-reserver]').catch(() => {});
  await C.page.waitForSelector('[data-na-confirmer-prix]', { timeout: 6000 }).catch(() => {}); await C.page.waitForTimeout(700);
  e = await C.etat();
  dit(e.feuille === '70' && e.feuilleSource === 'ia' && e.feuilleGestes.join() === 'true,true', `${nom} P. « Créer » ⇒ « Prix : 70 € — Publier à ce prix ? », deux gestes (Publier, Changer le prix)`, { f: e.feuille, s: e.feuilleSource, g: e.feuilleGestes });
  dit(p.ia ? /5/.test(e.feuilleRaison) && e.feuilleFourchette === '62-75' && !e.feuilleFaible && e.feuilleRaisonIA.length > 0 : e.feuilleFaible && e.feuilleRaison.length > 0,
    `${nom} P. la raison en une ligne ${p.ia ? '(« d’après tes 5 ventes proches… », la fourchette 62–75 €, la raison de l’IA)' : '(« Pas assez de ventes comparables », « Confiance faible »)'}`, { r: e.feuilleRaison, ia: e.feuilleRaisonIA, f: e.feuilleFourchette, faible: e.feuilleFaible });
  await C.page.waitForTimeout(1200);
  e = await C.etat();
  dit(e.numeros === avant && !e.fait && !e.fiches.length, `${nom} P. tant qu’il n’a pas touché « Publier » : RIEN de créé`, { avant, n: e.numeros, fait: e.fait, fiches: e.fiches });
  await photo('2-feuille');
  if (p.ia) {
    await C.toucher('[data-na-cp-publier]').catch(() => {});
    await C.page.waitForFunction(() => !!document.querySelector('[data-ea-fait]'), null, { timeout: 20000 }).catch(() => {});
    await C.page.waitForTimeout(600); e = await C.etat();
    dit(!!e.fait && e.numeros === avant + 1 && e.fiches.some((f) => Number(f.prix) === 70), `${nom} P. « Publier » ⇒ l’article créé au prix confirmé (70 €)`, { fait: e.fait, fiches: e.fiches });
  } else {
    await C.toucher('[data-na-cp-changer]').catch(() => {});
    await C.page.waitForSelector('[data-na-etape="prix"]', { timeout: 6000 }).catch(() => {}); await C.page.waitForTimeout(400);
    const sel = '[data-na-saisie="prix"]'; await C.page.fill(sel, '80').catch(() => {}); await C.page.waitForTimeout(200);
    await C.toucher('[data-na-continuer="prix"]').catch(() => {}); await C.page.waitForTimeout(300);
    await C.toucher('[data-ea-reserver]').catch(() => {});
    await C.page.waitForFunction(() => !!document.querySelector('[data-ea-fait]'), null, { timeout: 20000 }).catch(() => {});
    await C.page.waitForTimeout(600); e = await C.etat();
    dit(!!e.fait && !e.feuille && e.fiches.some((f) => Number(f.prix) === 80), `${nom} P. « Changer le prix » ⇒ SA saisie (80 €) ; son prix à lui : aucune 2e confirmation, créé`, { fait: e.fait, feuille: e.feuille, fiches: e.fiches });
  }
  await photo('3-apres');
  dit(!C.erreurs.length, `${nom} aucune erreur de page`, C.erreurs);
  await C.ctx.close();
}
// B. Sans abonnement : aucune demande de prix à l'IA ; la règle de SES ventes reste (5 ventes de la marque/modèle) ou rien.
async function passeSansAbonnement(nav, p) {
  const nom = `${p.largeur}-${p.theme}-sans-abonnement`;
  const C = await contexte(nav, p); const vu = await routeIA(C.page, { abonne: false });
  await C.ouvrir('&ia=1&iams=300'); await jusquAuPrix(C);
  const e = await C.etat();
  dit(vu.prix.length === 0 && e.proposeSource !== 'ia', `${nom} B. sans IA en ligne permise : AUCUNE demande de prix, la règle de SES ventes reste`, { n: vu.prix.length, src: e.proposeSource, p: e.propose });
  await C.ctx.close();
}
(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const passes = [{ largeur: 1512, hauteur: 900, tactile: false, theme: 'dark', ia: true }, { largeur: 390, hauteur: 844, tactile: true, theme: 'light' }];
  let echec = 0;
  try {
    if (PROUVE) {
      const essais = [['ancien', { ancien: true }, passes[0]], ['sans-garde', { mutation: 'sans-garde' }, passes[0]], ['sans-demande', { mutation: 'sans-demande' }, passes[0]], ['confiance', { mutation: 'confiance' }, passes[1]]];
      for (const [nomE, opt, p] of essais) {
        await construire(opt); rouges = 0; verts = 0;
        try { await passe(nav, p); } catch (err) { rouges++; }
        console.log(rouges ? `  ✅ ${nomE} : ${rouges} rouge(s)` : `  ❌ ${nomE} : passe (le banc ne le voit pas)`);
        if (!rouges) echec++;
      }
      rouges = echec;
    } else {
      await construire(process.env.MUTER ? { mutation: process.env.MUTER } : {});
      for (const p of passes) await passe(nav, p);
      await passeSansAbonnement(nav, passes[1]);
    }
  } catch (err) { rouges++; console.log('❌ ' + (err && err.stack || err)); }
  await nav.close(); serveur.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(PROUVE ? (rouges ? '\n❌ le banc ne sait pas échouer' : '\n✅ le banc sait échouer') : `\n${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
