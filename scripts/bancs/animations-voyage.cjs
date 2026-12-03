// ═══════════════════════════════════════════════════════════
//  BANC — L'ARTICLE QUI VOYAGE, LES DEUX QUI SE RELIENT (3 déc., lot animations-voyage)
//  Construit outils/animations-voyage/ (esbuild, hors paquet de prod) : le VRAI dossier « En attente »
//  (src/enAttente/EnAttente.jsx), la VRAIE feuille « C'est la même paire » (src/AtelierPaire.jsx) branchée comme
//  src/ecrans/FichePaire.jsx (geste annulable réel, src/gesteAnnulable.js), et la séquence eBay de src/ecrans/Ebay.jsx,
//  sur une base INVENTÉE. La file « Publier aussi » est tenue par la page et relue par l'app sur l'événement de
//  l'extension (`vrm:ext` aussifile), le chemin réel. Mesures : data-* posés par src/natif/voyage.js et relier-anim.js.
//   V1. SON « Mettre en file » ⇒ la carte se lève et se pose « en route » sous la pilule de CHAQUE site (aucun voyage) ;
//   V2. tâche FAITE avec l'identifiant de l'annonce ⇒ la carte entre dans la pilule Leboncoin (journal arrive:leboncoin,
//       pilule data-voyage-n=1, « En ligne sur Leboncoin ») ;
//   V3. tâche « pas su » (peut-être publiée) ⇒ AUCUN voyage : retour, la phrase et le geste ;
//   V4. tâche « faite » SANS identifiant ⇒ aucun voyage (la preuve est l'identifiant, pas le mot) ;
//   E1. eBay : ItemID rendu ⇒ arrive:ebay ; E2. pas de réponse ⇒ retour:ebay, rien d'entré ;
//   L1. « C'est la même paire », écriture acceptée ⇒ les cartes s'emboîtent (data-lien-fin=relie) ;
//   L2. écriture refusée ⇒ elles s'écartent (separe), la raison dite, jamais « relie » ;
//   R1. « Relier achats et ventes » (src/RelierGlisser.jsx), geste enregistré ⇒ emboîtées (N°233) ;
//   R2. geste refusé par la base ⇒ séparées ; R3. rien écrit (`onRelier` faux) ⇒ séparées, jamais « relie ».
//  `--prouve` : quatre mutations (le voyage sur « pas su » ; l'aimant sur une écriture refusée ; l'écran qui fait entrer
//  une tâche terminée sans preuve ; « Relier » qui claque sur l'intention, sans attendre le geste) ⇒ le banc DOIT rougir.
//  `VIDEO=<dossier>` : enregistre (sombre, 390 et 1512) publier-ok, publier-ko, relier ; MP4 par ffmpeg s'il est là.
//  LARGEURS / THEMES : comme les autres bancs (390,1512 · clair,sombre).
// ═══════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), cp = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || (21000 + Math.floor(Math.random() * 8000));
const PROUVE = process.argv.includes('--prouve');
const VIDEO = process.env.VIDEO || '';
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-animations-voyage');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre');
fs.mkdirSync(SHOTS, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const OUT = path.join(RACINE, 'outils', 'en-attente');
const MUTATIONS = ['voyage-sans-preuve', 'aimant-sur-refus', 'ecran-fait-entrer', 'relier-sur-intention'];
function construire(dossier, mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(dossier, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(OUT, 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(OUT, 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(OUT, 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(OUT, 'bouton-extension-banc.jsx') }));
    if (!mutation) return;
    b.onLoad({ filter: /src[\\/](natif[\\/](voyage|relier-anim)\.js|enAttente[\\/]EnAttente\.jsx|RelierGlisser\.jsx)$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation === 'voyage-sans-preuve' && /voyage\.js$/.test(a.path)) s = s.replace("if (p.etat === 'fait' && /^[\\w-]{1,40}$/.test(String(p.id || ''))) return 'arrive';", "if (['fait', 'pas-su'].includes(p.etat)) return 'arrive';");
      if (mutation === 'aimant-sur-refus' && /relier-anim\.js$/.test(a.path)) s = s.replace("r && r.ok === true ? relie()", "r && r.ok !== null ? relie()");
      if (mutation === 'ecran-fait-entrer' && /EnAttente\.jsx$/.test(a.path)) s = s.replace("else if (q === 'arrive' && voys.current[s])", "else if ((q === 'arrive' || q === 'retour') && voys.current[s])");
      if (mutation === 'relier-sur-intention' && /relier-anim\.js$/.test(a.path)) s = s.replace(": id > avant ? issueGeste(gestes, id) : Promise.resolve({ ok: null });", ": Promise.resolve({ ok: true });");
      return { contents: s, loader: /\.jsx$/.test(a.path) ? 'jsx' : 'js' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'animations-voyage', 'banc.jsx')], bundle: true, outfile: path.join(dossier, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', plugins: [muter] })
    .then(() => fs.copyFileSync(path.join(OUT, 'index.html'), path.join(dossier, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = (dossier, port) => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/rest/v1/app_data') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(dossier, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(dossier) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(port, '127.0.0.1', () => ok(s)); });

const journal = (page) => page.evaluate(() => ({ v: (document.querySelector('[data-voyage-zone]') || { getAttribute: () => '' }).getAttribute('data-voyage-journal') || '',
  l: (document.querySelector('[data-lien-zone]') || { getAttribute: () => '' }).getAttribute('data-lien-journal') || '' }));
const attendreJournal = (page, quoi, mot, ms = 6000) => page.waitForFunction(([q, m]) => { const z = document.querySelector(q === 'v' ? '[data-voyage-zone]' : '[data-lien-zone]'); return !!z && (z.getAttribute(q === 'v' ? 'data-voyage-journal' : 'data-lien-journal') || '').includes(m); }, [quoi, mot], { timeout: ms }).then(() => true, () => false);
const fermerHaut = (page) => page.evaluate(() => { const c = [...document.querySelectorAll('.n-feuille-croix')].filter((x) => x.getBoundingClientRect().height > 0).pop(); if (c) c.click(); }).then(() => page.waitForTimeout(450));

// Ouvre la fiche N°215 et met Leboncoin + Vestiaire en file (SES réponses aux champs à choisir).
async function mettreEnFile(page) {
  await page.click('[data-ea-ouvrir]');
  await page.waitForSelector('[data-ea-fiche="215"]', { timeout: 8000 });
  await page.waitForTimeout(350);
  await page.click('[data-ea-fiche="215"]');
  await page.waitForSelector('[data-ea-article="215"]', { timeout: 8000 });
  await page.waitForTimeout(500);
  await page.click('[data-ea-aussi="215"]');
  await page.waitForSelector('[data-fa-feuille]', { timeout: 8000 });
  await page.waitForTimeout(400);
  for (let i = 0; i < 4; i++) {
    const n = await page.$$eval('[data-fa-question] select', (l) => l.filter((s) => !s.value).length);
    if (!n) break;
    for (const s of await page.$$('[data-fa-question] select')) { if (!(await s.evaluate((x) => x.value))) await s.selectOption({ index: 1 }).catch(() => {}); }
    await page.waitForTimeout(150);
  }
  const pret = await page.getAttribute('[data-fa-feuille]', 'data-fa-pret');
  await page.click('[data-fa-mettre]');
  return pret;
}

async function scenarioPublier(page, nom, { preuve }) {
  const pret = await mettreEnFile(page);
  dit(pret === '1', `${nom} V0. la feuille « Autres sites » est prête (ses réponses posées)`, pret);
  await page.waitForTimeout(1500);
  const route = await page.evaluate(() => ({ cartes: [...document.querySelectorAll('[data-voyage-carte]')].map((c) => c.getAttribute('data-voyage-carte') + ':' + c.getAttribute('data-voyage-fin')),
    pilules: [...document.querySelectorAll('[data-voyage-pilule]')].map((p) => p.getAttribute('data-voyage-pilule') + ':' + p.getAttribute('data-voyage-fin')), mis: (window.__mis || []).length }));
  dit(route.mis === 2 && route.cartes.includes('leboncoin:route') && route.cartes.includes('vestiaire:route') && route.pilules.length === 2, `${nom} V1. mis en file ⇒ deux cartes « en route », aucune entrée`, route);
  if (!PROUVE && !VIDEO) await page.screenshot({ path: path.join(SHOTS, `en-route-${nom}.png`) });
  if (preuve) {
    await page.evaluate(() => window.__poserJob('leboncoin:215', { etat: 'en-cours' }));
    await page.waitForTimeout(900);
    await page.evaluate(() => window.__poserJob('leboncoin:215', { etat: 'fait', id: '2912345678', lien: 'https://www.leboncoin.fr/ad/chaussures/2912345678' }));
    const ok = await attendreJournal(page, 'v', 'arrive:leboncoin');
    await page.waitForFunction(() => { const x = document.querySelector('[data-voyage-pilule="leboncoin"]'); return x && x.getAttribute('data-voyage-fin') === 'arrive'; }, null, { timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(400);
    const p = await page.evaluate(() => { const x = document.querySelector('[data-voyage-pilule="leboncoin"]'); return x ? { fin: x.getAttribute('data-voyage-fin'), n: x.getAttribute('data-voyage-n'), txt: x.textContent, photo: !!x.querySelector('.n-voy-pastille-photo') } : null; });
    dit(ok && p && p.fin === 'arrive' && p.n === '1' && /En ligne sur Leboncoin/.test(p.txt) && p.photo, `${nom} V2. faite avec l'identifiant ⇒ la carte entre dans la pilule Leboncoin`, { ok, p });
    if (!PROUVE && !VIDEO) await page.screenshot({ path: path.join(SHOTS, `arrive-${nom}.png`) });
    // V4 : Vestiaire « faite » SANS identifiant ⇒ pas de voyage.
    await page.evaluate(() => window.__poserJob('vestiaire:215', { etat: 'fait' }));
    await page.waitForTimeout(1600);
    const j = await journal(page);
    dit(j.v.includes('retour:vestiaire') && !j.v.includes('arrive:vestiaire'), `${nom} V4. « faite » sans identifiant ⇒ aucun voyage, retour`, j.v);
  } else {
    await page.evaluate(() => window.__poserJob('leboncoin:215', { etat: 'pas-su', raison: 'clic sans réponse claire' }));
    const ret = await attendreJournal(page, 'v', 'retour:leboncoin');
    await page.waitForTimeout(700);
    const b = await page.evaluate(() => { const x = document.querySelector('[data-voyage-bulle="leboncoin"]'); return x ? x.textContent : ''; });
    if (!PROUVE && !VIDEO) await page.screenshot({ path: path.join(SHOTS, `retour-${nom}.png`) });
    await page.waitForTimeout(800);
    const j = await journal(page);
    dit(ret && !j.v.includes('arrive:leboncoin') && /peut-être publiée/.test(b) && /Regarde sur Leboncoin/.test(b), `${nom} V3. « pas su » ⇒ aucun voyage, la phrase et le geste`, { j: j.v, b });
    await page.evaluate(() => window.__poserJob('vestiaire:215', { etat: 'arrete', raison: 'onglet fermé' }));
    await attendreJournal(page, 'v', 'retour:vestiaire');
  }
  await page.waitForTimeout(VIDEO ? 2600 : 300);
}

async function scenarioEbay(page, nom) {
  await page.evaluate(() => { window.__ebayReponse = { code: 200, j: { ok: true, itemId: '326112233445', url: 'https://www.ebay.fr/itm/326112233445' } }; window.__publierEbay(); });
  const a = await attendreJournal(page, 'v', 'arrive:ebay', 6000);
  dit(a, `${nom} E1. eBay : ItemID rendu ⇒ la carte entre dans eBay`);
  await page.waitForTimeout(800);
  await page.evaluate(() => { window.__ebayReponse = { code: 0, j: null }; window.__publierEbay(); });
  const r = await attendreJournal(page, 'v', 'retour:ebay', 6000);
  const j = await journal(page);
  dit(r && (j.v.match(/arrive:ebay/g) || []).length === 1, `${nom} E2. eBay sans réponse ⇒ retour, rien d'entré`, j.v);
}

async function scenarioRelier(page, nom, { ok }) {
  await page.evaluate((x) => { window.__ecriture = x ? 'ok' : 'ko'; }, ok);
  await page.evaluate(() => window.__ouvrirFusion());
  await page.waitForSelector('[data-fusion-valider]', { timeout: 8000 });
  await page.waitForTimeout(VIDEO ? 700 : 300);
  await page.click('[data-fusion-valider]');
  const fin = ok ? 'relie' : 'separe';
  const vu = await attendreJournal(page, 'l', fin, 8000);
  await page.waitForTimeout(ok ? 1800 : 700);
  const s = await page.evaluate(() => { const sc = [...document.querySelectorAll('.n-lien-scene')].pop(); return sc ? { fin: sc.getAttribute('data-lien-fin'), mot: (sc.querySelector('.n-lien-mot') || {}).textContent || '', n: (sc.querySelector('[data-lien-numero]') || { getAttribute: () => '' }).getAttribute('data-lien-numero') } : null; });
  if (!PROUVE && !VIDEO) await page.screenshot({ path: path.join(SHOTS, `relier-${ok ? 'ok' : 'ko'}-${nom}.png`) });
  const j = await journal(page);
  if (ok) dit(vu && s && s.fin === 'relie' && s.n === '412' && /Reliés/.test(s.mot), `${nom} L1. écriture acceptée ⇒ emboîtées, une carte N°412`, { vu, s });
  else dit(vu && /separe;$/.test(j.l) && s && s.fin === 'separe' && s && /Pas reliés/.test(s.mot), `${nom} L2. écriture refusée ⇒ elles s'écartent, la raison`, { vu, s, j: j.l });
  await page.waitForTimeout(VIDEO ? 2600 : 2600);
}

async function scenarioRelierGlisser(page, nom, mode) {
  await page.evaluate((x) => { window.__relier = x; window.__ouvrirRelier(); }, mode);
  await page.waitForSelector('[data-glisser-achat="8800001"]', { timeout: 8000 });
  await page.waitForTimeout(VIDEO ? 600 : 250);
  await page.click('[data-glisser-achat="8800001"]');
  await page.waitForTimeout(250);
  if (!(await page.$('[data-glisser-cible="v:7700001"]:visible'))) { const o = await page.$('[data-glisser-onglet="cibles"]'); if (o) await o.click(); await page.waitForTimeout(200); }
  await page.click('[data-glisser-cible="v:7700001"]');
  await page.waitForSelector('[data-glisser-oui]', { timeout: 5000 });
  await page.waitForTimeout(VIDEO ? 500 : 150);
  const n0 = ((await journal(page)).l.match(/;/g) || []).length;
  await page.click('[data-glisser-oui]');
  const fin = mode === 'ok' ? 'relie' : 'separe';
  await page.waitForFunction((n) => { const z = document.querySelector('[data-lien-zone]'); return !!z && (z.getAttribute('data-lien-journal') || '').split(';').filter(Boolean).length > n; }, n0, { timeout: 8000 }).catch(() => {});
  const j = await journal(page);
  const dernier = j.l.split(';').filter(Boolean)[n0] || '';
  await page.waitForTimeout(mode === 'ok' ? 1800 : 700);
  const s = await page.evaluate(() => { const sc = [...document.querySelectorAll('.n-lien-scene')].pop(); return sc ? { fin: sc.getAttribute('data-lien-fin'), n: (sc.querySelector('[data-lien-numero]') || { getAttribute: () => '' }).getAttribute('data-lien-numero') } : null; });
  if (mode === 'ok') dit(dernier === 'relie' && s && s.n === '233', `${nom} R1. « Relier achats et ventes », geste enregistré ⇒ emboîtées, N°233`, { dernier, s });
  else dit(dernier === 'separe', `${nom} R${mode === 'ko' ? 2 : 3}. « Relier achats et ventes », ${mode === 'ko' ? 'refusé par la base' : 'rien écrit'} ⇒ séparées, jamais reliées`, { dernier, j: j.l });
  await page.waitForTimeout(2600);
  await page.evaluate(() => { const f = document.querySelector('[data-glisser-fermer]'); if (f) f.click(); });
  await page.waitForTimeout(300);
}

async function passe(nav, port, { largeur, theme, video = '' }) {
  const tactile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: tactile ? 844 : 900 }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme === 'sombre' ? 'dark' : 'light', locale: 'fr-FR',
    ...(VIDEO && video ? { recordVideo: { dir: path.join(VIDEO, 'brut'), size: { width: largeur, height: tactile ? 844 : 900 } } } : {}) });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => { erreurs.push(String(e.message || e)); if (process.env.DEBUG) console.log('PAGEERR', e.stack || e); });
  const nom = `${largeur}-${theme}${video ? '-' + video : ''}`;
  await page.goto(`http://127.0.0.1:${port}/?theme=${theme === 'sombre' ? 'dark' : 'light'}`);
  await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 });
  await page.waitForTimeout(VIDEO ? 600 : 100);
  if (!video || video === 'publier-ok') await scenarioPublier(page, nom, { preuve: true });
  if (!video) { await fermerHaut(page); await fermerHaut(page); await page.evaluate(() => { window.__jobs = {}; }); }
  if (!video) { await page.reload(); await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 }); }
  if (!video || video === 'publier-ko') await scenarioPublier(page, nom, { preuve: false });
  if (!video) { await page.reload(); await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 }); await scenarioEbay(page, nom); }
  if (!video || video === 'relier') { if (!video) { await page.reload(); await page.waitForSelector('[data-ea-dossier]'); } await scenarioRelier(page, nom, { ok: true }); }
  if (!video || video === 'relier') await scenarioRelier(page, nom, { ok: false });
  if (!video || video === 'relier') { for (const m of (video ? ['ok', 'ko'] : ['ok', 'ko', 'refus'])) await scenarioRelierGlisser(page, nom, m); }
  dit(!erreurs.length, `${nom} aucune erreur dans la page`, erreurs);
  const v = page.video();
  await ctx.close();
  if (v && VIDEO) {
    const brut = await v.path();
    const mp4 = path.join(VIDEO, `${video}-${largeur}-sombre.mp4`);
    try { cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', brut, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '24', '-r', '30', '-movflags', '+faststart', mp4]); console.log('  🎬 ' + mp4); }
    catch (e) { console.log('  (ffmpeg absent : la vidéo brute reste) ' + brut); }
  }
}

async function un(mutation) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-voyage-'));
  await construire(dossier, mutation);
  const port = PORT + (mutation ? 1 + MUTATIONS.indexOf(mutation) : 0);
  const srv = await servir(dossier, port);
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    if (VIDEO) { for (const largeur of [390, 1512]) for (const v of ['publier-ok', 'publier-ko', 'relier']) await passe(nav, port, { largeur, theme: 'sombre', video: v }); }
    else for (const largeur of (mutation ? [390] : LARGEURS)) for (const theme of (mutation ? ['sombre'] : THEMES)) { if (!PROUVE) console.log(`\n── ${largeur} · ${theme}`); await passe(nav, port, { largeur, theme }); }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(dossier, { recursive: true, force: true }); } catch (_) {} }
}

(async () => {
  if (PROUVE) {
    let tous = true;
    for (const m of MUTATIONS) {
      rouges = 0; verts = 0;
      await un(m);
      console.log(`  ${rouges ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouges} rouge(s)`);
      if (!rouges) tous = false;
    }
    process.exitCode = tous ? 0 : 1;
    console.log(tous ? '\n✅ chaque mutation rougit le banc' : '\n❌ une mutation passe inaperçue');
    return;
  }
  await un(null);
  console.log(`\n${rouges ? '❌' : '✅'} animations-voyage : ${verts} verts, ${rouges} rouges${VIDEO ? '' : ' · captures : ' + SHOTS}`);
  process.exitCode = rouges ? 1 : 0;
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exitCode = 1; });
