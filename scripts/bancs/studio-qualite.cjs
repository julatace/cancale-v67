// ═══════════════════════════════════════════════════════════
//  BANC — LA QUALITÉ DU STUDIO PHOTO (12 déc. 2026, lot studio-qualite-12dec)
//  Julien, sur son iPhone : « grisâtre, moche » ; « le voyant ROUGE en haut à gauche » ; « l'aperçu est zoomé mais la photo
//  est plus large » ; « arrête de supposer des chaussures » ; « je veux retrouver les photos déjà prises, par N°, des
//  articles pas encore postés ». Le VRAI atelier (src/atelier/Atelier.jsx + Studio.jsx + camera.js), la VRAIE mise au format
//  et la VRAIE marque (src/enAttente/photos.js), une base INVENTÉE, une caméra INVENTÉE : Chromium lit une MIRE de couleurs
//  connues (fichier .y4m fabriqué ici, `--use-file-for-fake-video-capture`). Aucune vraie photo.
//  Mesures (data-* et nombres, jamais un libellé) :
//   D  (390 tactile et 1512) la caméra EN DIRECT par défaut, sur le modèle envoyé par Julien : « Annuler » à gauche,
//      « Terminé » à droite (éteint à 0 photo), le viseur de bord à bord à 390, la bande des prises (≥ 7 cases) sous le
//      viseur, la galerie à gauche et le déclencheur au centre sous la bande ; le micro n'est JAMAIS demandé
//      (`audio === false`), aucun MediaRecorder construit, la définition demandée ≥ 4032 × 3024 ; la photo = EXACTEMENT
//      le viseur montré (capture de l'écran comparée à la photo : écart moyen ≤ 12/255), au rapport 3:4, à la pleine
//      définition du flux ; une prise revue puis supprimée sort de la bande ; les pistes sont ARRÊTÉES quand l'app passe
//      derrière (puis la caméra revient) et à la fermeture ;
//   N  (390 tactile) caméra REFUSÉE : dit, et la photothèque (plusieurs d'un coup) — jamais l'appareil du téléphone (31 déc.) ;
//      la photo rendue = le fichier choisi, octet pour octet ;
//   C  couleurs : la mire (24 couleurs connues) relue dans la photo — ΔE76 moyen entre l'aperçu et la photo (ce que VRM
//      fait) et entre la mire et la photo ; puis la chaîne entière jusqu'à la photo FILIGRANÉE du dossier ;
//   I  (31 déc., écran blanc — remplace le 12 déc.) iPhone et iPad (agent Safari, tactile, caméra AUTORISÉE) : la caméra est DANS la
//      page (« Utiliser la photo » jamais) ; aucun champ `capture`, aucun sélecteur ouvert ; micro jamais demandé ; une prise + deux
//      importées ⇒ « 3 photos », on reste ; la prise fait au moins les 1200 px de la copie envoyée ; caméra rendue en quittant.
//   S  aucun mot de chaussure ni guide de vue dans le studio (texte visible, aria-label, alt, title, data-*) ;
//   P  « Pas encore en ligne » : les N° des articles en attente dont aucune annonce ne porte le N° (228, 231), jamais 232
//      (en ligne), 233 (retiré), 240 (pas du studio) ; chacun sa couverture ; toucher ⇒ ses 3 photos lues ;
//   +  déclencheur au centre, sous le cadre ; cibles ≥ 44 ; aucun débordement ; aucune erreur de page.
//  `--prouve` : mutations (micro demandé ; photo = image entière du capteur ; piste jamais arrêtée ; un guide de vue remis ;
//  une liste « Pas encore en ligne » remise sous le studio ; les couleurs de la photo décalées pendant que l'aperçu dérive ; un enregistreur construit ; deux entrées vers l'appareil) ⇒ le banc DOIT rougir.
//  SHOTS (captures, dont les photos enregistrées) ; BANC_PORT. Une seule instance de Chromium.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8971;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-studio-qualite');
const DOSSIER = path.join(os.tmpdir(), 'banc-studio-qualite-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const mesures = {};
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const MUTATIONS = {
  'micro-demande': ['src/atelier/camera.js', 'audio: false,\n  video: Object.freeze', 'audio: true,\n  video: Object.freeze'],
  'capteur-entier': ['src/atelier/camera.js', 'const z = zoneCover(sw, sh, ratio > 0 ? ratio : sw / sh); if (!z) return null;', 'const z = { x: 0, y: 0, w: sw, h: sh };'],
  'piste-vivante': ['src/atelier/camera.js', "try { if (flux) for (const t of flux.getTracks()) { try { t.stop(); n++; } catch (_) {} } } catch (_) {}", 'void flux;'],
  'guide-remis': ['src/atelier/Studio.jsx', 'data-stu-fente-vide=""', 'data-stu-fente-vide="" data-stu-vue="semelle"'],
  'enregistreur': ['src/atelier/Studio.jsx', '      refFlux.current = flux;\n', '      refFlux.current = flux; try { new MediaRecorder(flux); } catch (_) {}\n'],
  'deux-entrees': ['src/atelier/Atelier.jsx', "{enregistrer}</> : ordinateur ? appareilBouton(true)", "{enregistrer}</> : ordinateur ? appareilBouton(true) : !ordinateur ? <>{appareilBouton(true)}<BoutonFichier onFichiers={ajouter} attrs={{ 'data-atv-galerie-bouton': '' }}>G</BoutonFichier></>"],
  // (31 déc.) le téléphone privé de la caméra de la page, ou l'appareil du téléphone remis ⇒ I et N DOIVENT rougir.
  'iphone-sans-camera': ['src/atelier/camera.js', 'export const cameraDirectPossible = () => { try', 'export const cameraDirectPossible = () => { if (cameraNative()) return false; try'],
  'appareil-du-telephone': ['src/atelier/Studio.jsx', 'multiple={reste > 1} className="atv-fichier" onChange={galerie} data-stu-choisir-input=""', 'capture="environment" className="atv-fichier" onChange={galerie} data-stu-choisir-input=""'],
  // (20 déc.) les couleurs de la PHOTO décalées, pendant que l'aperçu dérive comme sur le runner sans GPU (APERCU_DERIVE) :
  // la référence passe à la mire et la photo décalée DOIT rougir quand même.
  'photo-decalee': ['src/atelier/camera.js', 'try { g.drawImage(src, z.x, z.y, z.w, z.h, 0, 0, W, H); }', "try { g.filter = 'brightness(1.12) saturate(1.25)'; g.drawImage(src, z.x, z.y, z.w, z.h, 0, 0, W, H); }"],
  // (20 déc.) « Pas encore en ligne » retiré le 16 déc. (« Mes articles » est la seule liste) : la mutation REMET une liste sous le
  // studio ⇒ P DOIT rougir. (L'ancienne mutation visait la règle de la liste, qui n'existe plus.)
  'liste-remise': ['src/atelier/Atelier.jsx', "data-atv-grande=\"\" data-atv-grande-etat={vue ? vue.etat : 'vide'}>", "data-atv-grande=\"\" data-atv-grande-etat={vue ? vue.etat : 'vide'}><div data-stu-pel=\"\">228</div>"],
};

// ── LA MIRE : 1600 × 1200 (4:3), 8 × 6 cases de 200 px. Les 4 colonnes du centre (x 400–1200, dans la zone 3:4 de 900 px)
// portent les 24 couleurs de la charte ColorChecker (sRGB D65, valeurs publiées) ; les colonnes du bord, une rampe de teintes
// (elles disent si la photo est plus large que le cadre).
const CHARTE = [[115, 82, 68], [194, 150, 130], [98, 122, 157], [87, 108, 67], [133, 128, 177], [103, 189, 170], [214, 126, 44], [80, 91, 166], [193, 90, 99], [94, 60, 108], [157, 188, 64], [224, 163, 46],
  [56, 61, 150], [70, 148, 73], [175, 54, 60], [231, 199, 31], [187, 86, 149], [8, 133, 161], [243, 243, 242], [200, 200, 200], [160, 160, 160], [122, 122, 121], [85, 85, 85], [52, 52, 52]];
const W = 1600, H = 1200, CASE = 200;
const couleurCase = (cx, cy) => {
  if (cx >= 2 && cx <= 5) return CHARTE[cy * 4 + (cx - 2)];
  const k = (cx < 2 ? cx : cx - 4) * 6 + cy; const h = k / 24 * 6; const f = h - Math.floor(h); const q = 1 - f;
  const t = [[1, f, 0], [q, 1, 0], [0, 1, f], [0, q, 1], [f, 0, 1], [1, 0, q]][Math.floor(h) % 6];
  return t.map((v) => Math.round(40 + v * 180));
};
function mireRgb(x, y) { const cx = Math.floor(x / CASE), cy = Math.floor(y / CASE); const bx = x % CASE, by = y % CASE; if (bx < 6 || by < 6) return [20, 20, 20]; return couleurCase(cx, cy); }
function fabriquerY4m(fichier) {
  const Y = Buffer.alloc(W * H), U = Buffer.alloc(W * H / 4), V = Buffer.alloc(W * H / 4);
  // BT.601, plage limitée (16–235) : la forme habituelle d'une caméra.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [r, g, b] = mireRgb(x, y); Y[y * W + x] = Math.round(16 + (65.481 * r + 128.553 * g + 24.966 * b) / 255); }
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const [r, g, b] = mireRgb(x, y); const i = (y / 2) * (W / 2) + x / 2;
    U[i] = Math.round(128 + (-37.797 * r - 74.203 * g + 112 * b) / 255); V[i] = Math.round(128 + (112 * r - 93.786 * g - 18.214 * b) / 255); }
  const tete = Buffer.from(`YUV4MPEG2 W${W} H${H} F30:1 Ip A1:1 C420jpeg\n`), cadre = Buffer.from('FRAME\n');
  fs.writeFileSync(fichier, Buffer.concat([tete, cadre, Y, U, V, cadre, Y, U, V]));
}

let MUT_COURANTE = '';
// Aperçu qui dérive comme le <video> composé en logiciel sur le runner (sans GPU) : imposé par la mutation photo-decalee,
// ou à la main (BANC_APERCU_DERIVE=1) pour voir la branche « mire » passer au vert sur une photo juste.
const apercuDerive = () => MUT_COURANTE === 'photo-decalee' || process.env.BANC_APERCU_DERIVE === '1';
function construire(mutation) {
  MUT_COURANTE = mutation || '';
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plug = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    b.onLoad({ filter: /src[\\/]atelier[\\/](Studio\.jsx|camera\.js|Atelier\.jsx)$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation) { const [f, de, vers] = MUTATIONS[mutation]; if (a.path.endsWith(f.split('/').pop())) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); s = s.split(de).join(vers); } }
      return { contents: s, loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'atelier-vente', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'atelier-vente', 'index.html'), path.join(DOSSIER, 'index.html')));
}

// Les dossiers du studio (lignes `studio_photos_{N°}`), servis dans LA forme de la base : projection de la 1re image
// (`select=id,p:data->photos->0->>img`) et lecture d'un dossier (`or=(id.eq.…,id.like.…)&select=id,data->photos`).
const svg = (n, k, coul) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="${coul}"/><text x="150" y="210" font-size="60" text-anchor="middle" fill="#fff">${n}·${k}</text></svg>`);
const DOSSIERS = { 228: ['#3a6ea5', '#5a8ec5', '#7aaee5'].map((c, i) => ({ id: 'p228-' + i, img: svg(228, i + 1, c) })), 231: ['#6a4c93', '#8a6cb3'].map((c, i) => ({ id: 'p231-' + i, img: svg(231, i + 1, c) })), 232: [{ id: 'p232', img: svg(232, 1, '#999') }] };
const lus = [];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const brut = req.url; const u = decodeURIComponent(brut.split('?')[0]);
  if (u.startsWith('/rest/v1/app_data')) {
    const q = decodeURIComponent(brut.split('?')[1] || ''); lus.push(q);
    const json = (x) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
    let m = /id=in\.\(([^)]*)\)&select=id,p:data->photos->0->>img/.exec(q);
    if (m) return json(m[1].split(',').map((id) => { const n = id.replace('studio_photos_', ''); return DOSSIERS[n] ? { id, p: DOSSIERS[n][0].img } : null; }).filter(Boolean));
    m = /or=\(id\.eq\.studio_photos_(\w+),/.exec(q);
    if (m && /select=id,data->photos/.test(q)) return json(DOSSIERS[m[1]] ? [{ id: 'studio_photos_' + m[1], photos: DOSSIERS[m[1]] }] : []);
    res.writeHead(503); res.end(); return;
  }
  if (u.startsWith('/rest/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// ── Mesures dans la page ─────────────────────────────────────────────────────────────────────────────────────────────
const CIBLES = (sel) => { const out = []; for (const box of document.querySelectorAll(sel)) for (const el of box.querySelectorAll('button, [role="button"], [role="radio"], label')) {
  const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
  if (b.width < 43.5 || b.height < 43.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || el.className || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
// Les mots de chaussure (et les noms de « vues » imposées) : texte visible, aria-label, alt, title, et toute valeur data-*.
const MOTS = /semelle|chaussure|sneaker|basket|\bpaires?\b|face avant|étiquette|talon|lacet|\bsole\b|\bshoe|insole|\bcôté\b|arrière/i;
const CHAUSSURES = (sel) => { const out = []; const box = document.querySelector(sel); if (!box) return ['(absent)'];
  const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.trim(); if (t && MOTS_RE.test(t)) out.push('texte:' + t.slice(0, 40)); }
  for (const el of box.querySelectorAll('*')) for (const a of el.attributes) if ((/^data-|^aria-label$|^alt$|^title$/.test(a.name)) && (MOTS_RE.test(a.value) || /^data-(stu-case|stu-vue|pg-)/.test(a.name))) out.push(a.name + '=' + a.value.slice(0, 30));
  return [...new Set(out)].slice(0, 8); };
// La couleur moyenne au centre de chaque case de la charte, dans une image de la ZONE 3:4 (900 × 1200 de la mire) mise à l'échelle.
const LIRE_CHARTE = async (src) => {
  const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  const w = im.naturalWidth, h = im.naturalHeight; const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const k = w / 900, x0 = -350 * k; const out = [];
  for (let cy = 0; cy < 6; cy++) for (let cx = 2; cx <= 5; cx++) {
    const mx = Math.round(x0 + (cx * 200 + 100) * k), my = Math.round((cy * 200 + 100) * (h / 1200)), r = Math.max(2, Math.round(40 * k));
    const d = g.getImageData(mx - r, my - r, 2 * r, 2 * r).data; let s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; }
    const n = d.length / 4; out.push(s.map((v) => v / n));
  }
  return { w, h, couleurs: out };
};
// Écart entre deux images (même rapport attendu) : réduites à 30 × 40, écart moyen par canal (0–255), et rapports.
const ECART = async ([a, b]) => {
  const charge = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
  const [A, B] = await Promise.all([charge(a), charge(b)]);
  const px = (im) => { const c = document.createElement('canvas'); c.width = 30; c.height = 40; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 30, 40); return g.getImageData(0, 0, 30, 40).data; };
  const p = px(A), q = px(B); let s = 0, n = 0; for (let i = 0; i < p.length; i += 4) { for (let k = 0; k < 3; k++) s += Math.abs(p[i + k] - q[i + k]); n += 3; }
  return { ecart: s / n, ra: A.naturalWidth / A.naturalHeight, rb: B.naturalWidth / B.naturalHeight, wb: B.naturalWidth, hb: B.naturalHeight };
};
const LIRE_REPRISE = () => new Promise((ok) => { const r = indexedDB.open('vrm-studio', 1);
  r.onupgradeneeded = () => { try { r.result.createObjectStore('prises'); } catch (_) {} };
  // (31 déc.) l'index (`courante`) dit l'ordre, chaque photo a SA ligne (`courante/<clé>`).
  r.onsuccess = () => { try { const st = r.result.transaction('prises', 'readonly').objectStore('prises'); const t = st.get('courante'); t.onsuccess = async () => { const x = t.result; if (!x || !x.ordre) { ok([]); return; }
    const photos = (await Promise.all(x.ordre.map((p) => new Promise((k) => { const q = st.get('courante/' + p.cle); q.onsuccess = () => k({ blob: q.result && q.result.octets ? new Blob([q.result.octets], { type: q.result.type }) : q.result }); q.onerror = () => k({}); })))).filter((p) => p.blob instanceof Blob);
    const out = []; for (const p of photos) { const b = p.blob; let w = 0, h = 0; try { const bm = await createImageBitmap(b); w = bm.width; h = bm.height; bm.close(); } catch (_) {}
      const url = await new Promise((k) => { const f = new FileReader(); f.onload = () => k(f.result); f.readAsDataURL(b); }); out.push({ taille: b.size, type: b.type, w, h, url }); } ok(out); }; t.onerror = () => ok(null); } catch (_) { ok(null); } };
  r.onerror = () => ok(null); });

// sRGB (0–255) → Lab, ΔE76.
const lab = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; const R = f(r), G = f(g), B = f(b);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))]; };
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const moyDE = (A, B) => A.reduce((s, a, i) => s + dE(a, B[i]), 0) / A.length;
const ecrireDataUrl = (url, fichier) => { if (PROUVE) return; const m = /^data:([^;]+);base64,(.*)$/.exec(url || ''); if (m) fs.writeFileSync(fichier, Buffer.from(m[2], 'base64')); };

async function ouvrirPage(nav, { largeur, hauteur, tactile, pel = false, camera = true, theme = 'dark', userAgent = undefined }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme === 'dark' ? 'dark' : 'light', permissions: ['camera'], ...(userAgent ? { userAgent } : {}) });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  await page.goto(`http://127.0.0.1:${PORT}/?${camera ? 'camera=1&' : ''}theme=${theme}${pel ? '&pel=1' : ''}`);
  await page.waitForSelector('[data-banc-ouvrir]');
  await page.addScriptTag({ content: `window.MOTS_RE = ${MOTS.toString()}; window.__lireCharte = ${LIRE_CHARTE.toString()};` });
  return { ctx, page, erreurs };
}
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));

async function passeNatif(nav, jpegMire) {
  const nom = 'N390';
  console.log('— 390 tactile, sombre : caméra refusée ⇒ la photothèque');
  const { ctx, page, erreurs } = await ouvrirPage(nav, { largeur: 390, hauteur: 844, tactile: true, camera: false });
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `390-${n}.png`) }); };
  await page.evaluate(() => window.__ouvrir({ appareil: true }));
  await page.waitForSelector('[data-stu-viseur]', { timeout: 15000 });
  await page.waitForTimeout(700);
  const e0 = await page.evaluate(() => { const v = document.querySelector('[data-stu-viseur]'); const inp = v.querySelector('[data-stu-choisir-input]');
    const t = v.querySelector('[data-stu-terminer]');
    return { mode: v.getAttribute('data-stu-mode'), repli: !!v.querySelector('[data-stu-repli]'), vivantes: window.__flux.reduce((n, f) => n + f.getTracks().filter((t) => t.readyState === 'live').length, 0), capture: !!document.querySelector('input[capture]'), multiple: !!(inp && inp.multiple), accept: inp ? inp.getAttribute('accept') : null, etat: v.getAttribute('data-etat'), declencheurEteint: !!v.querySelector('button[data-stu-declencheur]:disabled'), terminerEteint: !!(t && t.disabled) }; });
  dit(e0.mode === 'galerie' && e0.etat === 'refus' && e0.repli && e0.vivantes === 0 && e0.declencheurEteint, `${nom} N caméra refusée : la raison est dite, aucun flux vivant`, e0);
  dit(!e0.capture && e0.multiple && /^image\//.test(e0.accept || ''), `${nom} N « Choisir dans mes photos » : plusieurs d’un coup, jamais l’appareil du téléphone`, e0);
  dit(e0.terminerEteint, `${nom} N « Terminé » éteint tant qu’aucune photo n’est prise`, e0);
  await shot('07-camera-refusee');
  const geo = await page.evaluate(() => { const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, cx: (b.left + b.right) / 2 }; };
    return { cadre: r('[data-stu-cadre]'), decl: r('[data-stu-declencheur]'), w: innerWidth }; });
  dit(geo.cadre && geo.decl && Math.abs(geo.decl.cx - geo.w / 2) <= 2 && geo.decl.t >= geo.cadre.b - 0.5, `${nom} + déclencheur au centre, SOUS le cadre (rien sur l’image)`, geo);
  const s0 = await page.evaluate(CHAUSSURES, '[data-stu-viseur]');
  dit(!s0.length, `${nom} S le viseur : aucun mot de chaussure, aucune vue imposée`, s0);
  await page.setInputFiles('[data-stu-choisir-input]', { name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: jpegMire.buffer });
  await page.waitForFunction(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '1', null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(500);
  const e1 = await page.evaluate(() => ({ n: document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises'), terminer: !document.querySelector('[data-stu-terminer]').disabled, bande: !!document.querySelector('[data-stu-photo-bande="1"] img') }));
  dit(e1.n === '1' && e1.terminer && e1.bande, `${nom} N une photo choisie ⇒ dans la bande, « Terminé » allumé`, e1);
  await shot('08-camera-refusee-photo');
  const c1 = await page.evaluate(CIBLES, '[data-stu-viseur]'); dit(!c1.length, `${nom} + viseur : cibles ≥ 44`, c1);
  await toucher(page, true, '[data-stu-terminer]');
  await page.waitForSelector('[data-stu-viseur]', { state: 'detached', timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(800);
  const rep = await page.evaluate(LIRE_REPRISE);
  const p0 = rep && rep[0];
  dit(!!p0 && p0.taille === jpegMire.buffer.length && p0.w === jpegMire.w && p0.h === jpegMire.h, `${nom} N la photo gardée = le fichier choisi, octet pour octet (${jpegMire.w} × ${jpegMire.h})`, p0 ? { taille: p0.taille, attendu: jpegMire.buffer.length, w: p0.w, h: p0.h } : rep);
  // C — la chaîne entière : la photo de l'appareil → la mise au format → la marque → la photo du DOSSIER.
  await page.waitForFunction(() => { const b = document.querySelector('[data-stu-enregistrer-bouton]'); return b && !b.disabled; }, null, { timeout: 15000 }).catch(() => {});
  await toucher(page, true, '[data-stu-enregistrer-bouton]');
  await page.waitForSelector('[data-stu-go]', { timeout: 8000 });
  await toucher(page, true, '[data-stu-go]');
  await page.waitForSelector('[data-stu-dossier-enregistre]', { timeout: 30000 }).catch(() => {});
  const fin = await page.evaluate(async () => { const u = (window.__finales || [])[0]; if (!u) return null; return { url: u, lu: await window.__lireCharte(u) }; });
  const src = await page.evaluate(async (u) => window.__lireCharte(u), 'data:image/jpeg;base64,' + jpegMire.buffer.toString('base64'));
  if (fin && fin.lu) {
    const deMire = moyDE(fin.lu.couleurs, CHARTE), deSource = moyDE(fin.lu.couleurs, src.couleurs), deSourceMire = moyDE(src.couleurs, CHARTE);
    mesures.natif = { dossier: `${fin.lu.w} × ${fin.lu.h}`, dE_mire_vers_photoAppareil: +deSourceMire.toFixed(2), dE_photoAppareil_vers_dossier: +deSource.toFixed(2), dE_mire_vers_dossier: +deMire.toFixed(2) };
    dit(deSource <= 2.5, `${nom} C la photo du DOSSIER (mise au format + filigrane) garde les couleurs de la photo de l’appareil : ΔE76 moyen ${deSource.toFixed(2)} (≤ 2,5)`, mesures.natif);
    ecrireDataUrl(fin.url, path.join(SHOTS, 'photo-dossier-natif.jpg'));
  } else dit(false, `${nom} C la photo du dossier est lue`, fin);
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

// ── I : l'iPhone et l'iPad (31 déc., écran blanc de Julien — remplace la règle du 12 déc. « jamais de flux au téléphone »). Un vrai
// agent Safari (l'iPad se dit « Macintosh » avec des points de toucher), écran tactile, la fausse caméra AUTORISÉE : elle est dans la
// page ; aucun champ `capture`, aucun sélecteur ouvert par le déclencheur.
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
async function passeIphone(nav, jpegMire, theme, appareil = 'iphone') {
  const ipad = appareil === 'ipad';
  const largeur = ipad ? 820 : 390, hauteur = ipad ? 1180 : 844;
  const nom = `I${largeur}${theme === 'dark' ? 's' : 'c'}`;
  console.log(`— ${ipad ? 'iPad' : 'iPhone'} ${largeur} tactile, ${theme === 'dark' ? 'sombre' : 'clair'} : la caméra dans VRM`);
  const { ctx, page, erreurs } = await ouvrirPage(nav, { largeur, hauteur, tactile: true, camera: true, theme, userAgent: ipad ? UA_IPAD : UA_IPHONE });
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${ipad ? 'ipad' : 'iphone'}-${largeur}-${theme}-${n}.png`) }); };
  await page.evaluate(() => window.__ouvrir({ appareil: true }));
  await page.waitForSelector('[data-stu-viseur]', { timeout: 15000 });
  let selecteurs = 0; page.on('filechooser', () => { selecteurs++; });
  await page.waitForFunction(() => document.querySelector('[data-stu-viseur]').getAttribute('data-etat') === 'pret', null, { timeout: 15000 }).catch(() => {});
  const e0 = await page.evaluate(() => { const v = document.querySelector('[data-stu-viseur]'); const gal = v.querySelector('[data-stu-galerie] input[type="file"]'), vi = v.querySelector('video');
    return { gum: window.__getUserMedia, c: window.__contraintes, video: vi ? vi.videoWidth : 0, vue: vi ? getComputedStyle(vi).opacity : '0', mode: v.getAttribute('data-stu-mode'), etat: v.getAttribute('data-etat'),
      capture: !!document.querySelector('input[capture]'), galerie: gal ? { multiple: gal.multiple, accept: gal.getAttribute('accept') } : null }; });
  dit(e0.gum === 1 && e0.video > 0 && e0.mode === 'direct' && e0.etat === 'pret', `${nom} I la caméra est DANS la page, demandée une fois`, e0);
  dit(e0.c.every((x) => x && x.audio === false && Math.max(x.video.width.ideal, x.video.height.ideal) >= 1920 && Math.min(x.video.width.ideal, x.video.height.ideal) >= 1440), `${nom} I sans micro, au moins 1920 × 1440 demandés (plus que les 1200 px envoyés)`, e0.c);
  dit(!e0.capture, `${nom} I aucun champ capture : jamais « Utiliser la photo »`, e0);
  dit(!!e0.galerie && e0.galerie.multiple && /^image\//.test(e0.galerie.accept || ''), `${nom} I « Importer » : plusieurs photos de la galerie`, e0.galerie);
  const s0 = await page.evaluate(CHAUSSURES, '[data-stu-viseur]');
  dit(!s0.length, `${nom} S aucun mot de chaussure ni vue imposée sur l’écran de prise`, s0);
  const c0 = await page.evaluate(CIBLES, '[data-stu-viseur]'); dit(!c0.length, `${nom} + cibles ≥ 44`, c0);
  await shot('1-pret');
  await toucher(page, true, '[data-stu-declencheur]');
  await page.waitForFunction(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '1', null, { timeout: 8000 }).catch(() => {});
  await page.setInputFiles('[data-stu-galerie] input[type="file"]', [1, 2].map((k) => ({ name: `IMG_000${k + 1}.jpg`, mimeType: 'image/jpeg', buffer: jpegMire.buffer })));
  await page.waitForFunction(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '3', null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  const e1 = await page.evaluate(() => { const v = document.querySelector('[data-stu-viseur]'); const c = v.querySelector('[data-stu-compte]');
    return { n: v.getAttribute('data-stu-prises'), compte: c ? c.getAttribute('data-stu-compte') : null, bande: v.querySelectorAll('[data-stu-photo-bande] img').length, gum: window.__getUserMedia, ouvert: !!v.isConnected }; });
  dit(e1.n === '3' && e1.compte === '3' && e1.bande === 3 && selecteurs === 0, `${nom} I une prise + deux importées ⇒ « 3 photos », on reste dans le studio, aucun sélecteur ouvert`, { ...e1, selecteurs });
  await shot('2-trois-photos');
  const prise = (await page.evaluate(LIRE_REPRISE) || [])[0];
  dit(!!prise && Math.max(prise.w, prise.h) >= 1200 && Math.abs(prise.w / prise.h - 0.75) < 0.01, `${nom} I la prise (${prise ? prise.w + ' × ' + prise.h : '—'}) : 3:4, au moins les 1200 px de la copie envoyée`, prise && { w: prise.w, h: prise.h });
  await toucher(page, true, '[data-stu-terminer]'); await page.waitForSelector('[data-stu-viseur]', { state: 'detached', timeout: 8000 }).catch(() => {});
  const viv = await page.evaluate(() => window.__flux.reduce((n, f) => n + f.getTracks().filter((t) => t.readyState === 'live').length, 0));
  dit(viv === 0, `${nom} I la caméra est rendue en quittant`, viv);
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

async function passeDirect(nav, { largeur, hauteur, tactile }) {
  const nom = `D${largeur}`;
  console.log(`— ${largeur} ${tactile ? 'tactile' : 'souris'}, sombre : la caméra en direct (modèle de Julien)`);
  const { ctx, page, erreurs } = await ouvrirPage(nav, { largeur, hauteur, tactile });
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${largeur}-${n}.png`) }); };
  await page.evaluate(() => window.__ouvrir({ appareil: true }));
  await page.waitForSelector('[data-stu-viseur]', { timeout: 15000 });
  await page.waitForTimeout(400);
  const modeDepart = await page.evaluate(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-mode'));
  dit(modeDepart === 'direct', `${nom} D la caméra EN DIRECT par défaut (${tactile ? 'téléphone' : 'ordinateur'})`, modeDepart);
  let pret = true; try { await page.waitForFunction(() => { const v = document.querySelector('[data-stu-viseur] video'); return v && v.videoWidth > 0 && document.querySelector('[data-stu-viseur]').getAttribute('data-etat') === 'pret'; }, null, { timeout: 15000 }); } catch (_) { pret = false; }
  dit(pret, `${nom} D la vidéo de la (fausse) caméra arrive dans le cadre`);
  if (!pret) { await shot('00-direct-ko'); await ctx.close(); return; }
  await page.waitForTimeout(900);
  const c = await page.evaluate(() => ({ c: window.__contraintes, reglages: window.__flux.map((f) => { const t = f.getVideoTracks()[0]; const s = t.getSettings(); return { w: s.width, h: s.height }; }), audio: window.__flux.reduce((n, f) => n + f.getAudioTracks().length, 0) }));
  const toutes = c.c || [];
  dit(toutes.length >= 1 && toutes.every((x) => x && x.audio === false) && c.audio === 0, `${nom} D le micro n’est jamais demandé (audio:false sur ${toutes.length} demande(s), 0 piste son)`, c);
  const v0 = toutes[0] && toutes[0].video || {};
  const idealW = Math.max(Number(v0.width && v0.width.ideal) || 0, Number(v0.height && v0.height.ideal) || 0), idealH = Math.min(Number(v0.width && v0.width.ideal) || 0, Number(v0.height && v0.height.ideal) || 0);
  dit(idealW >= 4032 && idealH >= 3024, `${nom} D la plus haute définition est demandée (${idealW} × ${idealH} ; la caméra du banc donne ${c.reglages.map((r) => r.w + '×' + r.h).join(', ')})`, v0);
  // LA DISPOSITION du modèle de Julien (data-* et géométrie, jamais un libellé).
  const geo = await page.evaluate(() => { const r = (q) => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, cx: (b.left + b.right) / 2 }; };
    const t = document.querySelector('[data-stu-terminer]');
    return { w: innerWidth, fermer: r('[data-stu-fermer]'), terminer: r('[data-stu-terminer]'), terminerEteint: !!(t && t.disabled), cadre: r('[data-stu-cadre]'), bande: r('[data-stu-bande]'), decl: r('[data-stu-declencheur]'), galerie: r('[data-stu-galerie]'),
      vides: document.querySelectorAll('[data-stu-fente-vide]').length, surImage: [...document.querySelectorAll('[data-stu-cadre] > :not(video)')].filter((e) => !e.matches('[role="status"]') && e.getBoundingClientRect().width > 0).length }; });
  const ok = (x) => !!x;
  dit(ok(geo.fermer) && ok(geo.terminer) && geo.fermer.cx < geo.w / 4 && geo.terminer.cx > geo.w * 3 / 4 && geo.fermer.b <= geo.cadre.t + 0.5 && geo.terminer.b <= geo.cadre.t + 0.5,
    `${nom} + en haut : « Annuler » à gauche, « Terminé » à droite, au-dessus du viseur`, geo);
  dit(geo.terminerEteint, `${nom} + « Terminé » éteint tant qu’aucune photo n’est prise`, geo);
  if (tactile) dit(geo.cadre.w >= geo.w - 1, `${nom} + le viseur va de bord à bord (${geo.cadre.w.toFixed(0)} px sur ${geo.w})`, geo.cadre);
  dit(ok(geo.bande) && geo.bande.t >= geo.cadre.b - 0.5 && geo.vides >= 7, `${nom} + la bande des prises (${geo.vides} cases vides) sous le viseur`, geo);
  dit(ok(geo.decl) && Math.abs(geo.decl.cx - geo.w / 2) <= 2 && geo.decl.t >= geo.bande.b - 0.5 && ok(geo.galerie) && geo.galerie.r <= geo.decl.l && Math.abs((geo.galerie.t + geo.galerie.b) / 2 - (geo.decl.t + geo.decl.b) / 2) <= 4,
    `${nom} + le déclencheur au centre sous la bande, la galerie à sa gauche`, geo);
  dit(geo.surImage === 0, `${nom} + rien n’est posé sur l’image (ni cadre, ni repère, ni guide)`, geo.surImage);
  await shot('03-direct-apercu');
  // L'APERÇU : ce que l'écran montre dans le cadre (capture de l'écran, sans l'éclair), puis la prise.
  if (apercuDerive()) await page.addStyleTag({ content: '[data-stu-cadre] video { filter: brightness(1.06) saturate(0.9) !important; }' });
  const apercu = (await page.locator('[data-stu-cadre]').screenshot()).toString('base64');
  if (apercuDerive()) await page.addStyleTag({ content: '[data-stu-cadre] video { filter: none !important; }' });
  await toucher(page, tactile, '[data-stu-declencheur]');
  await page.waitForFunction(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '1', null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const e1 = await page.evaluate(() => ({ bande: !!document.querySelector('[data-stu-photo-bande="1"] img'), terminer: !document.querySelector('[data-stu-terminer]').disabled, source: document.querySelector('[data-stu-viseur]').getAttribute('data-stu-source') }));
  dit(e1.bande && e1.terminer, `${nom} D la prise remplit la 1re case de la bande, « Terminé » s’allume`, e1);
  mesures['source' + largeur] = e1.source;
  await shot('04-direct-prise');
  const cl = await page.evaluate(CIBLES, '[data-stu-viseur]'); dit(!cl.length, `${nom} + viseur : cibles ≥ 44`, cl);
  const db = await page.evaluate(DEBORD); dit(db <= 0, `${nom} + aucun débordement`, db);
  const s0 = await page.evaluate(CHAUSSURES, '[data-stu-viseur]');
  dit(!s0.length, `${nom} S le viseur : aucun mot de chaussure, aucune vue imposée`, s0);
  // Une 2e prise, revue puis supprimée : elle sort de la bande, la 1re reste.
  await toucher(page, tactile, '[data-stu-declencheur]');
  await page.waitForFunction(() => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '2', null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  await toucher(page, tactile, '[data-stu-photo-bande="2"]');
  await page.waitForSelector('[data-stu-revoir="2"]', { timeout: 4000 }).catch(() => {});
  await shot('05-direct-revoir');
  const revu = await page.$('[data-stu-revoir="2"] img');
  await toucher(page, tactile, '[data-stu-supprimer]');
  await page.waitForTimeout(400);
  const apres = await page.evaluate(() => ({ n: document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises'), revoir: !!document.querySelector('[data-stu-revoir]'), cases: document.querySelectorAll('[data-stu-photo-bande]').length }));
  dit(!!revu && apres.n === '1' && apres.cases === 1 && !apres.revoir, `${nom} D une prise revue puis supprimée sort de la bande (la 1re reste)`, apres);
  // L'app passe derrière : plus aucune piste vivante ; au retour, la caméra revient.
  const fond = await page.evaluate(async () => { const etat = (v) => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
    const vivantes = () => window.__flux.reduce((n, f) => n + f.getTracks().filter((t) => t.readyState === 'live').length, 0);
    etat('hidden'); document.dispatchEvent(new Event('visibilitychange')); await new Promise((k) => setTimeout(k, 300)); const cache = vivantes();
    etat('visible'); document.dispatchEvent(new Event('visibilitychange'));
    for (let i = 0; i < 60 && document.querySelector('[data-stu-viseur]').getAttribute('data-etat') !== 'pret'; i++) await new Promise((k) => setTimeout(k, 100));
    await new Promise((k) => setTimeout(k, 300)); return { cache, retour: vivantes(), etat: document.querySelector('[data-stu-viseur]').getAttribute('data-etat') }; });
  dit(fond.cache === 0 && fond.retour >= 1 && fond.etat === 'pret', `${nom} D l’app passe derrière ⇒ caméra ARRÊTÉE ; au retour elle revient`, fond);
  await toucher(page, tactile, '[data-stu-terminer]');
  await page.waitForSelector('[data-stu-viseur]', { state: 'detached', timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);
  const fin = await page.evaluate(() => ({ flux: window.__flux.length, vivantes: window.__flux.reduce((n, f) => n + f.getTracks().filter((t) => t.readyState === 'live').length, 0) }));
  dit(fin.flux >= 1 && fin.vivantes === 0, `${nom} D à la sortie, la caméra est ARRÊTÉE (${fin.flux} flux, 0 piste vivante)`, fin);
  const enr = await page.evaluate(() => window.__enregistreurs);
  dit(enr === 0, `${nom} D rien n’est enregistré (aucun MediaRecorder construit)`, enr);
  const rep = await page.evaluate(LIRE_REPRISE);
  const p0 = rep && rep[0];
  if (!p0) { dit(false, `${nom} D la photo prise est gardée`, rep); await ctx.close(); return; }
  ecrireDataUrl(p0.url, path.join(SHOTS, `photo-direct-${largeur}.jpg`));
  if (!PROUVE) fs.writeFileSync(path.join(SHOTS, `apercu-cadre-${largeur}.png`), Buffer.from(apercu, 'base64'));
  const flux = c.reglages[0] || {};
  const e = await page.evaluate(ECART, ['data:image/png;base64,' + apercu, p0.url]);
  mesures['direct' + largeur] = { photo: `${p0.w} × ${p0.h}`, flux: `${flux.w} × ${flux.h}`, ecartApercuPhoto: +e.ecart.toFixed(2), rapportApercu: +e.ra.toFixed(4), rapportPhoto: +e.rb.toFixed(4) };
  dit(Math.abs(e.ra - e.rb) <= 0.02 && Math.abs(e.rb - 0.75) <= 0.01, `${nom} D la photo a le rapport du cadre montré (3:4) : aperçu ${e.ra.toFixed(3)}, photo ${e.rb.toFixed(3)}`, mesures['direct' + largeur]);
  dit(e.ecart <= 12, `${nom} D la photo = EXACTEMENT le cadre montré (écart moyen aperçu/photo ${e.ecart.toFixed(1)}/255, ≤ 12)`, mesures['direct' + largeur]);
  const hMax = Math.min(flux.h || 0, flux.w || 0) || 0, attenduW = Math.round(Math.min(flux.w, flux.h) * 0.75);
  dit(p0.h >= hMax && p0.w >= attenduW - 2, `${nom} D à la pleine définition du flux : ${p0.w} × ${p0.h} (le cadre 3:4 du flux ${flux.w} × ${flux.h} = ${attenduW} × ${hMax})`, { w: p0.w, h: p0.h, flux });
  // Couleurs : l'aperçu (ce que la caméra montre) et la photo, case par case de la charte.
  const lA = await page.evaluate(async (u) => window.__lireCharte(u), 'data:image/png;base64,' + apercu);
  const lP = await page.evaluate(async (u) => window.__lireCharte(u), p0.url);
  const dAP = moyDE(lA.couleurs, lP.couleurs), dMP = moyDE(CHARTE, lP.couleurs), dMA = moyDE(CHARTE, lA.couleurs);
  const rgb = lA.couleurs.reduce((s, a, i) => s + Math.abs(a[0] - lP.couleurs[i][0]) + Math.abs(a[1] - lP.couleurs[i][1]) + Math.abs(a[2] - lP.couleurs[i][2]), 0) / (3 * lA.couleurs.length);
  Object.assign(mesures['direct' + largeur], { dE_apercu_vers_photo: +dAP.toFixed(2), rgb_apercu_vers_photo: +rgb.toFixed(2), dE_mire_vers_apercu: +dMA.toFixed(2), dE_mire_vers_photo: +dMP.toFixed(2),
    // (17 déc.) case par case (aperçu | photo), pour lire un écart de la CI sans ses captures.
    cases_apercu_photo: lA.couleurs.map((a, i) => a.join(',') + '|' + lP.couleurs[i].join(',')).join(' ') });
  // (20 déc., décision du coordinateur) Le runner GitHub n'a PAS de GPU : il compose le <video> de l'aperçu en logiciel, et sa
  // conversion YUV→RVB dérive (~3,5/255 par canal ; CI : mire→aperçu 3,42, mire→photo 0,55, pixels de la photo IDENTIQUES à
  // ceux d'ici où mire→aperçu vaut 0,42). L'aperçu ne sert de référence que s'il est lui-même fidèle à la mire (≤ 2) ;
  // sinon la photo est jugée contre la MIRE, au même seuil (≤ 3), et le journal dit pourquoi. Le seuil ne bouge pas.
  const apercuFidele = dMA <= 2;
  mesures['direct' + largeur].reference = apercuFidele ? 'apercu' : `mire (aperçu infidèle à la mire : ΔE76 ${dMA.toFixed(2)} > 2 — rendu logiciel de la vidéo, pas de GPU)`;
  if (apercuFidele) dit(dAP <= 3, `${nom} C la photo garde les couleurs de l’aperçu : ΔE76 moyen ${dAP.toFixed(2)} (≤ 3), écart RVB ${rgb.toFixed(1)}/255`, mesures['direct' + largeur]);
  else dit(dMP <= 3, `${nom} C la photo garde les couleurs de la mire (l’aperçu dérive : mire→aperçu ${dMA.toFixed(2)} > 2, rendu logiciel de la vidéo) : ΔE76 moyen ${dMP.toFixed(2)} (≤ 3)`, mesures['direct' + largeur]);
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

async function passePel(nav, { largeur, hauteur, tactile }) {
  const nom = `P${largeur}`;
  console.log(`— ${largeur} sombre : « Pas encore en ligne »`);
  const { ctx, page, erreurs } = await ouvrirPage(nav, { largeur, hauteur, tactile, pel: true });
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${largeur}-${n}.png`) }); };
  await page.evaluate(() => window.__ouvrir({}));
  await page.waitForSelector('[data-atv-ecran="photos"]', { timeout: 15000 });
  // (16 déc., décision : « Mes articles » de l'atelier reste la SEULE liste des articles pas encore publiés) Plus de
  // « Pas encore en ligne » sous le studio, même avec des articles en attente (228 et 231 dans la base du banc).
  await page.waitForTimeout(1500);
  const pel = await page.evaluate(() => document.querySelectorAll('[data-stu-pas-en-ligne], [data-stu-pel]').length);
  dit(pel === 0, `${nom} P aucune liste « Pas encore en ligne » sous le studio (« Mes articles » est la seule)`, pel);
  const s0 = await page.evaluate(CHAUSSURES, '[data-atv]');
  dit(!s0.length, `${nom} S l’écran du studio : aucun mot de chaussure, aucune vue imposée`, s0);
  const c1 = await page.evaluate(CIBLES, '[data-atv]'); dit(!c1.length, `${nom} + studio : cibles ≥ 44`, c1);
  // (12 déc., revue) UNE entrée vers l'appareil photo et UNE vers la galerie sur l'écran vide (la grande case et un bouton
  // « Appareil » faisaient la même chose) ; la pastille du haut n'est qu'une étiquette (aucune action).
  const entrees = await page.evaluate(() => { const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1; };
    const ecran = document.querySelector('[data-atv-ecran="photos"]');
    // (24 déc.) Depuis « Créer une nouvelle annonce » (f035f38930), les deux gestes sont EN HAUT (`data-stu-geste`) : on compte
    // toute entrée CLIQUABLE vers l'appareil ou la galerie (la grande case vide et la zone de dépôt ne sont plus que des images).
    const clic = (e) => e.matches('button, a, label, input, [role="button"]') || !!e.closest('button, a, label, [role="button"]');
    const cam = [...ecran.querySelectorAll('[data-stu-geste="prendre"], [data-atv-vide], [data-stu-ouvrir], [data-stu-pied-appareil], [data-atv-photo-bouton], label:has([data-atv-appareil-input])')].filter(vis).filter(clic);
    const gal = [...ecran.querySelectorAll('[data-stu-geste="importer"], [data-atv-galerie-bouton], [data-atv-depot]')].filter(vis).filter(clic);
    const pastille = ecran.querySelector('[data-stu-article-tete]');
    return { camera: new Set(cam).size, galerie: gal.length, pastilleAction: !!(pastille && (pastille.closest('button, a, label, [role="button"]') || pastille.onclick)) }; });
  dit(entrees.camera === 1 && entrees.galerie === 1 && !entrees.pastilleAction, `${nom} + une seule entrée vers l’appareil photo, une seule vers la galerie (${entrees.camera} / ${entrees.galerie})`, entrees);
  await shot('05-studio-vide');
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const y4m = path.join(DOSSIER, 'mire.y4m'); fabriquerY4m(y4m);
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined,
    args: ['--use-angle=swiftshader', '--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-video-capture=' + y4m] });
  const serveur = await servir();
  // La photo d'un appareil de téléphone (portrait 3:4, 1536 × 2048 : la mire, zone 3:4 au centre), JPEG 0,95, fabriquée dans Chromium.
  // (Un fichier de 3024 × 4032 fait tomber l'onglet du banc sur une machine chargée — swiftshader ; la règle est la même.)
  const jpegMire = await (async () => { const ctx = await nav.newContext(); const p = await ctx.newPage(); await p.setContent("<html><body></body></html>");
    const r = await p.evaluate(async ({ W, H, CASE, CHARTE }) => {
      const c = document.createElement('canvas'); c.width = 1536; c.height = 2048; const g = c.getContext('2d'); const k = 1536 / 900;
      g.fillStyle = 'rgb(20,20,20)'; g.fillRect(0, 0, c.width, c.height);
      for (let cy = 0; cy < 6; cy++) for (let cx = 2; cx <= 5; cx++) { const [r, gg, b] = CHARTE[cy * 4 + cx - 2]; g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect((cx * CASE - 350 + 6) * k, (cy * CASE + 6) * k, (CASE - 6) * k, (CASE - 6) * k); }
      const u = c.toDataURL('image/jpeg', 0.95); return u.slice(u.indexOf(',') + 1); }, { W, H, CASE, CHARTE });
    await ctx.close(); return { buffer: Buffer.from(r, 'base64'), w: 1536, h: 2048 }; })();
  const PASSES = [() => passeNatif(nav, jpegMire), () => passeIphone(nav, jpegMire, 'light'), () => passeIphone(nav, jpegMire, 'dark'), () => passeIphone(nav, jpegMire, 'dark', 'ipad'), () => passeDirect(nav, { largeur: 390, hauteur: 844, tactile: false }), () => passeDirect(nav, { largeur: 1512, hauteur: 945, tactile: false }),
    () => passePel(nav, { largeur: 390, hauteur: 844, tactile: true }), () => passePel(nav, { largeur: 1512, hauteur: 945, tactile: false })];
  const lancer = async () => { for (const p of PASSES) { try { await p(); } catch (e) { dit(false, 'passe : ' + String(e.message || e).slice(0, 240)); } } };
  try {
    if (!PROUVE) {
      await construire('');
      await lancer();
      console.log('\nMesures : ' + JSON.stringify(mesures, null, 1));
      if (!PROUVE) fs.writeFileSync(path.join(SHOTS, 'mesures.json'), JSON.stringify(mesures, null, 1));
      console.log(`\n${rouges ? '❌' : '✅'} ${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
    } else {
      let attrapees = 0;
      for (const m of Object.keys(MUTATIONS)) {
        rouges = 0; verts = 0;
        await construire(m); await lancer();
        console.log((rouges ? '  ✅ rougit : ' : '  ❌ NE rougit PAS : ') + m + ` (${rouges})`); if (rouges) attrapees++;
      }
      rouges = attrapees === Object.keys(MUTATIONS).length ? 0 : 1;
      console.log(rouges ? '❌ --prouve : une mutation passe' : '✅ --prouve : chaque mutation rougit');
    }
  } finally { serveur.close(); await nav.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  process.exit(rouges ? 1 : 0);
})();
