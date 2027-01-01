// BANC — « MON STYLE » (30 déc. 2026, lot creation-parfaite)
//   node scripts/bancs/v18-mon-style.cjs            (SHOTS=<dossier> pour les captures ; BANC_LARGEUR=390|1512, défaut : les deux)
//   node scripts/bancs/v18-mon-style.cjs --ancien   EnAttente.jsx d'AVANT (AVANT=<commit>, défaut origin/main) : l'étape 2 n'écrit pas comme lui ⇒ DOIT rougir
// Julien : « qu'on puisse envoyer des exemples pour que l'IA puisse apprendre ». La VRAIE feuille « Mon style » et la VRAIE `Creer`,
// SES annonces INVENTÉES (3, servies par `lireAnnoncesPourStyle`), aucune IA du navigateur (la règle seule), 390 tactile et 1512 souris :
//   L  la 1re fois : « Voici ton style » tout seul (ses annonces apprises), la forme en mots, ses articles réécrits ; RIEN d'écrit avant SON toucher ;
//   C  « Choisir d'autres exemples » : ses annonces, cochées ; décocher en retire une (< 100 ms) ; coller un exemple l'ajoute ;
//   V  « C'est mon style » ⇒ `vrm_mon_style` écrit UNE fois, `valide`, ses exemples ;
//   E  étape 2 d'une nouvelle annonce, marque + modèle saisis, taille inconnue : le titre et la description écrits comme lui, AUCUNE taille
//      inventée (aucun chiffre de ses exemples), « taille » dite ; ses champs à lui NE CHANGENT PAS avant « Garder » ;
//   G  il corrige le titre proposé, « Garder » ⇒ SON texte dans le champ Titre ; « Régénérer » ⇒ un texte, et le champ Titre ne bouge pas ;
//   P  annonces pas lues (null) ⇒ « pas pu être lues », rien d'écrit ; aucune erreur de page.
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), zlib = require('zlib');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..', '..'), NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const ANCIEN = process.argv.includes('--ancien'), AVANT = process.env.AVANT || 'origin/main';
const PORT = Number(process.env.BANC_PORT) || 8976;
const LARGEURS = process.env.BANC_LARGEUR ? [Number(process.env.BANC_LARGEUR)] : [390, 1512];
const DOSSIER = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-mon-style-'));
const SHOTS = process.env.SHOTS || DOSSIER; fs.mkdirSync(SHOTS, { recursive: true });
let ko = 0; const dit = (ok, quoi, d) => { if (!ok) ko++; console.log((ok ? '✅ ' : '❌ ') + quoi + (ok ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
function png(seed, w = 300, h = 380) {
  const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
  const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * (w * 3 + 1) + 1 + x * 3, v = 60 + ((x * seed + y) % 150); raw[i] = v; raw[i + 1] = v; raw[i + 2] = v; }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))]);
}
async function construire() {
  const m = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8').match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const avant = {}; if (ANCIEN) for (const f of ['src/enAttente/EnAttente.jsx', 'src/publier/ReglagesPublier.jsx']) avant[path.join(RACINE, f)] = execFileSync('git', ['show', `${AVANT}:${f}`], { cwd: RACINE, encoding: 'utf8', maxBuffer: 1 << 26 });
  const banc = (f) => () => ({ path: path.join(RACINE, 'outils', 'en-attente', f) });
  const prise = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, banc('app-banc.js')); b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, banc('app-banc.js'));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, banc('compte-bloque-banc.js')); b.onResolve({ filter: /BoutonExtension\.jsx$/ }, banc('bouton-extension-banc.jsx'));
    b.onLoad({ filter: /\.(jsx?|css)$/ }, (a) => (avant[a.path] != null ? { contents: avant[a.path], loader: /\.css$/.test(a.path) ? 'css' : 'jsx', resolveDir: path.dirname(a.path) } : undefined)); } };
  await esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'preparer.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'), loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' },
    jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [prise] });
  fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const servir = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u.startsWith('/rest/v1/')) { r.writeHead(200, { 'content-type': 'application/json' }); r.end('[]'); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.slice(1)); if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); s.listen(PORT, '127.0.0.1', () => ok(s)); });
const ANNONCES = [
  { id: '9100000001', titre: 'Nike Air Max 90 Blanc T42 🔥', description: '👟 Nike Air Max 90\n📏 Taille 42\n✨ Très bon état\n📦 Envoi rapide et soigné\n#nike #sneakers', faits: { marque: 'Nike', taille: '42', etat: 'Très bon état' }, favoris: 9 },
  { id: '9100000002', titre: 'Adidas Samba Noir T41 🔥', description: '👟 Adidas Samba\n📏 Taille 41\n✨ Neuf avec étiquette\n📦 Envoi rapide et soigné\n#adidas #sneakers', faits: { marque: 'Adidas', taille: '41', etat: 'Neuf avec étiquette' }, favoris: 6 },
  { id: '9100000003', titre: 'Asics Gel-Kayano 14 Gris T43 🔥', description: '👟 Asics Gel-Kayano 14\n📏 Taille 43\n✨ Bon état\n📦 Envoi rapide et soigné\n#asics #sneakers', faits: { marque: 'Asics', taille: '43', etat: 'Bon état' }, favoris: 3 },
];
const VU = () => { const f = [...document.querySelectorAll('[data-ms]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
  const q = (s) => f && f.querySelector(s), a = (s, k) => { const e = q(s); return e ? e.getAttribute(k) : null; };
  return { ouverte: !!f, vue: f ? f.getAttribute('data-ms') : null, forme: q('[data-ms-forme="titre"]') ? q('[data-ms-forme="titre"]').textContent : '', desc: q('[data-ms-forme="description"]') ? q('[data-ms-forme="description"]').textContent : '',
    essais: Number(a('[data-ms-essais]', 'data-ms-essais') || 0), cands: a('[data-ms-candidats]', 'data-ms-candidats'), coches: f ? f.querySelectorAll('[data-ms-cand][aria-checked="true"]').length : 0,
    colles: Number(a('[data-ms-colles]', 'data-ms-colles') || 0), phrase: q('.ms-phrase') ? q('.ms-phrase').textContent : '', store: window.__lireStore('vrm_mon_style') || null, ecrits: (window.__ecrits || []).filter((k) => k === 'vrm_mon_style').length }; };
const CARTE = () => { const c = document.querySelector('[data-ms-carte]'), v = (s) => { const e = document.querySelector(s); return e ? e.value : null; };
  return { carte: c ? c.getAttribute('data-ms-carte') : null, entree: (document.querySelector('[data-ms-entree]') || { getAttribute: () => null }).getAttribute('data-ms-entree'),
    ptitre: v('[data-ms-prop="titre"]'), pdesc: v('[data-ms-prop="description"]'), manque: (document.querySelector('[data-ms-manque]') || { getAttribute: () => '' }).getAttribute('data-ms-manque'),
    titre: v('[data-na-saisie="titre"]'), description: v('[data-na-saisie="description"]'), garde: c ? c.getAttribute('data-ms-garde') : null }; };
const MESURE = (sel) => new Promise((ok) => { const el = [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().height > 0)[0]; if (!el) { ok({ absent: true }); return; } const t0 = performance.now(); let fini = false;
  const mo = new MutationObserver(() => { if (fini) return; fini = true; mo.disconnect(); ok({ ms: Math.round(performance.now() - t0) }); }); mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  el.click(); setTimeout(() => { if (!fini) { fini = true; mo.disconnect(); ok({ ms: 9999 }); } }, 2000); });
(async () => {
  await construire(); const srv = await servir(); if (process.env.SERVIR_SEUL) { console.log("servi", DOSSIER); return; }
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  for (const W of LARGEURS) for (const theme of (process.env.BANC_THEMES || 'light,dark').split(',')) {
    const nom = `${W}-${theme === 'dark' ? 'sombre' : 'clair'}`;
    console.log(`\n── ${W} ${W < 800 ? 'tactile' : 'souris'} · ${theme}`);
    const ctx = await nav.newContext(W < 800 ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: theme } : { viewport: { width: 1512, height: 900 }, colorScheme: theme });
    const errs = []; const pg = await ctx.newPage(); pg.setDefaultTimeout(60000); pg.on('pageerror', (e) => errs.push(e.message));
    const att = (ms) => pg.waitForTimeout(ms), vu = () => pg.evaluate(VU), carte = () => pg.evaluate(CARTE), mesure = (s) => pg.evaluate(MESURE, s);
    const toucher = async (s) => { const n = pg.locator(s).filter({ visible: true }).first(); if (!(await n.count())) return false; if (W < 800) await n.tap({ timeout: 4000 }).catch(() => {}); else await n.click({ timeout: 4000 }).catch(() => {}); await att(350); return true; };
    const ouvrirStyle = async () => { await pg.evaluate(() => window.dispatchEvent(new Event('vrm:mon-style'))); await pg.waitForSelector('[data-ms]'); await att(900); };
    const fermerFeuille = async () => { await pg.keyboard.press('Escape').catch(() => {}); await att(700); };
    try {
      await pg.addInitScript((a) => { window.__annoncesStyle = a; }, ANNONCES);
      await pg.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&habitudes=1`); await pg.waitForSelector('[data-nav-plus]'); await att(500);
      await ouvrirStyle(); let e = await vu();
      dit(e.vue === 'voici' && /\[.+\] \[.+\]/.test(e.forme) && /#sneakers/.test(e.desc) && /Envoi rapide et soigné/.test(e.desc) && e.essais >= 1 && !e.store && !e.ecrits,
        'L 1re fois : « Voici ton style » seul, la forme en mots, ses articles réécrits, rien d’écrit avant son toucher', e);
      await pg.screenshot({ path: path.join(SHOTS, `creation-mon-style-voici-${nom}.png`) });
      await toucher('[data-ms-modifier]'); e = await vu();
      dit(e.vue === 'choisir' && e.cands === '3' && e.coches === 3, 'C ses 3 annonces, cochées', e);
      const t = await mesure('[data-ms-cand="9100000003"]'); await att(200); e = await vu();
      dit(!t.absent && t.ms < 100 && e.coches === 2, 'C décocher en retire une (< 100 ms)', { t, e });
      await pg.fill('[data-ms-saisie="titre"]', 'Salomon XT-6 Vert T44 🔥'); await pg.fill('[data-ms-saisie="description"]', '👟 Salomon XT-6\n📏 Taille 44\n✨ Bon état\n📦 Envoi rapide et soigné\n#salomon #sneakers');
      await toucher('[data-ms-ajouter]'); e = await vu(); dit(e.colles === 1 && !e.ecrits, 'C coller un exemple l’ajoute, toujours rien d’écrit', e);
      await pg.screenshot({ path: path.join(SHOTS, `creation-mon-style-choisir-${nom}.png`) });
      await toucher('[data-ms-voir]'); await att(300);
      await toucher('[data-ms-valider]'); await att(900); e = await vu();
      const st = e.store || {};
      dit(e.ecrits === 1 && st.valide === true && Array.isArray(st.exemples) && st.exemples.length === 3 && st.style && /\{marque\}/.test(st.style.titre || ''), 'V « C’est mon style » ⇒ écrit UNE fois, validé, ses 3 exemples', { ecrits: e.ecrits, st: { valide: st.valide, n: (st.exemples || []).length, titre: st.style && st.style.titre } });
      if (e.ouverte) await fermerFeuille();
      // E. Une nouvelle annonce, à l'étape 2 : marque + modèle, taille inconnue.
      await toucher('[data-nav-plus]'); await pg.waitForSelector('[data-nv-action="preparer"]'); await att(400); await toucher('[data-nv-action="preparer"]'); await pg.waitForSelector('[data-ea-creer]'); await att(1000);
      if (await pg.$('[data-na-offre-nouvelle]')) await toucher('[data-na-offre-nouvelle]');
      await pg.setInputFiles('input[data-ea-fichiers]', [1, 2].map((i) => ({ name: `p${i}.png`, mimeType: 'image/png', buffer: png(i) }))); await att(1200);
      await toucher('[data-na-continuer="photos"]'); await att(2500);
      const avant = await carte();
      await pg.fill('[data-na-saisie="marque"]', 'New Balance').catch(() => {}); await pg.fill('[data-na-saisie="modele"]', '550').catch(() => {});
      await pg.waitForFunction(() => { const x = document.querySelector('[data-ms-prop="titre"]'); return x && x.value; }, null, { timeout: 8000 }).catch(() => {}); await att(400);
      let c = await carte();
      const chiffres = (s) => (String(s || '').match(/\d+/g) || []).filter((d) => d !== '550');
      dit(avant.entree === 'attend' && c.carte === 'style' && /New Balance 550/.test(c.ptitre || '') && /#newbalance/.test(c.pdesc || '') && /Envoi rapide et soigné/.test(c.pdesc || '') && !chiffres(c.ptitre).length && !chiffres(c.pdesc).length
        && /taille/.test(c.manque || '') && c.titre === avant.titre && c.description === avant.description,
        'E étape 2 : écrit comme lui, aucune taille inventée, « taille » dite, ses champs intacts avant « Garder »', { avant, c });
      await pg.locator('[data-ms-carte]').scrollIntoViewIfNeeded().catch(() => {}); await att(300);
      await pg.screenshot({ path: path.join(SHOTS, `creation-ecrire-comme-moi-${nom}.png`) });
      await pg.fill('[data-ms-prop="titre"]', 'New Balance 550 Vert 🔥 corrigé'); await att(200);
      const g = await mesure('[data-ms-garder]'); await att(400); c = await carte();
      dit(!g.absent && g.ms < 100 && c.titre === 'New Balance 550 Vert 🔥 corrigé' && /New Balance 550/.test(c.description || '') && c.garde === '1', 'G « Garder » (< 100 ms) ⇒ SON texte corrigé dans le Titre', { g, c });
      const r = await mesure('[data-ms-regenerer]'); await att(1200); const c2 = await carte();
      dit(!r.absent && r.ms < 100 && c2.titre === 'New Balance 550 Vert 🔥 corrigé' && c2.ptitre && c2.garde === '0', 'G « Régénérer » (< 100 ms) ⇒ un texte proposé, SON titre ne bouge pas', { r, c2 });
      await pg.keyboard.press('Escape').catch(() => {}); await att(600);
      // P. Annonces pas lues.
      const p2 = await ctx.newPage(); p2.on('pageerror', (x) => errs.push(x.message));
      await p2.addInitScript(() => { window.__annoncesStyle = null; }); await p2.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&habitudes=1`); await p2.waitForSelector('[data-nav-plus]');
      await p2.evaluate(() => window.dispatchEvent(new Event('vrm:mon-style'))); await p2.waitForSelector('[data-ms]'); await p2.waitForTimeout(900);
      const pz = await p2.evaluate(VU); dit(pz.cands === 'pas-su' && !pz.ecrits && pz.vue === 'choisir', 'P annonces pas lues ⇒ dit, rien d’écrit', pz);
      await p2.close();
      dit(!errs.length, 'aucune erreur de page', errs);
    } catch (err) { dit(false, 'le banc va au bout', String(err && err.message)); }
    await ctx.close();
  }
  await nav.close(); srv.close(); if (SHOTS !== DOSSIER) if (!process.env.GARDER) fs.rmSync(DOSSIER, { recursive: true, force: true });
  console.log(`\n${ko ? '❌' : '✅'} v18-mon-style : ${ko} rouge(s)${ANCIEN ? ' (code d’avant : attendu rouge)' : ''}`); process.exit(ANCIEN ? (ko ? 0 : 1) : ko ? 1 : 0);
})();
