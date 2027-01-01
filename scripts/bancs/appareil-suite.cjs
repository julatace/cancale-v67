// ═══════════════════════════════════════════════════════════
//  BANC — TOUTES LES PHOTOS À LA SUITE, DANS VRM (31 déc. 2026, écran blanc de Julien)
//  Julien (iPhone) : « ça me demande à chaque photo "Utiliser la photo"… j'ai essayé de revenir en arrière, ça m'a amené sur un
//  écran blanc ». L'appareil du téléphone mettait la page derrière une autre app à chaque photo. Le VRAI atelier (esbuild), agent
//  Safari d'iPhone, 390 tactile, une caméra INVENTÉE (un canvas), aucune vraie photo. Mesures (data-* et nombres) :
//   A  douze touchers rapides ⇒ douze photos dans l'ordre, l'appareil reste ouvert, aucun sélecteur de fichiers ouvert ;
//   B  la caméra change de taille en s'allumant (320 × 240, puis 960 × 720) ⇒ une seule taille VUE ; noir avant ;
//   C  « Terminé » touché pendant une prise ⇒ la photo est là ; chaque piste arrêtée ;
//   D  la page meurt en pleine série (fermée sans prévenir) ⇒ les photos reviennent à la réouverture, dans l'ordre ;
//   E  caméra refusée ⇒ la photothèque, plusieurs d'un coup, dit ; aucun `capture` ;
//   F  mémoire : quinze photos de 4032 × 3024 ⇒ la bande décode ≤ 6 Mo (avant : 48,8 Mo par photo, 731 Mo) ;
//   G  « Reprendre » remplace LA photo, à sa place.
//   H  un décodage qui ne répond jamais (vu sur iPhone) ⇒ la photo arrive quand même, la suivante aussi ;
//   U  une photo UNIQUE (ticket, carton, message : un champ `capture`) ⇒ le viseur de VRM, une prise, remise au même champ ;
//  Moteur : `NAVIGATEUR=webkit` (celui de l'iPhone ; job « Bancs sous WebKit » de la CI) ou Chromium.
//  `--prouve` : mutations ⇒ le banc DOIT rougir. SHOTS : captures.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..'), NM = path.join(RACINE, 'node_modules');
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const PW = require(path.join(NM, 'playwright')), { lancer } = require('./_navigateur.cjs'); const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8987, PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const DOSSIER = path.join(os.tmpdir(), 'banc-appareil-suite-' + process.pid); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, process.env.DETAIL ? 1600 : 500) : '')); } };
const MUTATIONS = {
  'une-prise-perdue': ['src/atelier/Studio.jsx', 'refPrises.current = l; setPrises(l);\n    if (onPrise) onPrise(rendre(l));\n    if (reste === 1)', 'refPrises.current = l.length > 6 ? l.slice(0, 6) : l; setPrises(refPrises.current);\n    if (onPrise) onPrise(rendre(l));\n    if (reste === 1)'],
  'image-montree-trop-tot': ['src/imageStable.js', 'if (n >= images && t - depuis >= duree && (t - premiere >= ATTENTE_VRAIE_MS || !provisoire(video, w, h))) dire(true);', 'dire(true);'],
  'liste-recopiee': ['src/atelier/Studio.jsx', '  const refPrises = React.useRef(prises);', '  const refPrises = React.useRef(prises); refPrises.current = prises.slice(0, Math.max(0, prises.length - (prises.length > 4 ? 1 : 0)));'],
  'terminer-sans-attendre': ['src/atelier/Studio.jsx', "const terminer = () => { refFile.current.then(() => {", "const terminer = () => { Promise.resolve().then(() => {"],
  'prises-pas-gardees': ['src/atelier/reprise.js', "for (const [k, v] of neuves) s.put(v, cle + '/' + k);", ''],
  'bande-pleine-taille': ['src/atelier/miniature.jsx', 'export const COTE_MINI = 240;', 'export const COTE_MINI = 4000;'],
  'appareil-du-telephone': ['src/atelier/Studio.jsx', 'multiple={reste > 1} className="atv-fichier" onChange={galerie} data-stu-choisir-input=""', 'capture="environment" className="atv-fichier" onChange={galerie} data-stu-choisir-input=""'],
  'piste-vivante': ['src/atelier/camera.js', 'try { t.stop(); n++; } catch (_) {}', 'void t;'],
  'decodage-sans-delai': ['src/atelier/camera.js', 'await avantDelai(createImageBitmap(blob, { imageOrientation: \'from-image\' }), DELAI_PHOTO_MS)', 'await createImageBitmap(blob, { imageOrientation: \'from-image\' })'],
  'photo-unique-native': ['src/atelier/appareilPartout.js', 'e.preventDefault(); ouvrir(e.target);', ''],
  'telephone-sans-camera': ['src/atelier/camera.js', 'export const cameraDirectPossible = () => { try', 'export const cameraDirectPossible = () => { if (cameraNative()) return false; try'],
};
// Le scénario qui doit voir chaque mutation.
const OU = { 'liste-recopiee': 'A', 'decodage-sans-delai': 'H', 'une-prise-perdue': 'A', 'image-montree-trop-tot': 'B', 'terminer-sans-attendre': 'A', 'prises-pas-gardees': 'D', 'bande-pleine-taille': 'E', 'appareil-du-telephone': 'E', 'piste-vivante': 'U', 'photo-unique-native': 'U', 'telephone-sans-camera': 'B' };
function construire(mutation) {
  const m = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8').match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plug = { name: 'banc', setup(b) {
    const vers = (f) => () => ({ path: path.join(RACINE, 'outils', 'en-attente', f) });
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, vers('app-banc.js')); b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, vers('app-banc.js'));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, vers('compte-bloque-banc.js')); b.onResolve({ filter: /BoutonExtension\.jsx$/ }, vers('bouton-extension-banc.jsx'));
    if (mutation) { const [f, de, a] = MUTATIONS[mutation]; let faite = false;
      b.onLoad({ filter: new RegExp(f.split('/').pop().replace(/\./g, '\\.') + '$') }, (x) => { if (!x.path.endsWith(f)) return undefined; const s = fs.readFileSync(x.path, 'utf8'); if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation); faite = true; return { contents: s.split(de).join(a), loader: 'jsx' }; });
      b.onEnd(() => { if (!faite) throw new Error('mutation jamais lue : ' + mutation); }); }
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'atelier-vente', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'), loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' },
    jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'atelier-vente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const servir = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u.startsWith('/rest/')) { r.writeHead(503); return r.end(); }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.slice(1)); if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); s.listen(PORT, '127.0.0.1', () => ok(s)); });
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1';
// LA CAMÉRA INVENTÉE : un canvas (une table, un objet, le numéro de l'image), rendu par getUserMedia. `?saute` : elle s'allume en
// 320 × 240 puis passe à sa vraie taille (ce que fait l'iPhone). `takePhoto` du même capteur, une demi-seconde comme un téléphone.
const CAMERA = ({ refus, saute, fige }) => {
  if (fige) window.createImageBitmap = () => new Promise(() => {});   // un décodage qui ne répond jamais (vu sur iPhone)
  // WebKit : `mediaDevices` peut manquer sur http, et son objet est RECRÉÉ s'il n'est tenu par personne (les fonctions posées dessus partent
  // avec lui) : posé s'il manque, et tenu.
  if (!navigator.mediaDevices) Object.defineProperty(navigator, 'mediaDevices', { value: {}, configurable: true });
  const md = window.__mediaDevicesTenu = navigator.mediaDevices; if (!md.enumerateDevices) md.enumerateDevices = async () => [];
  window.__fichiers = 0; const clic = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') window.__fichiers++; return clic.call(this); };
  document.addEventListener('click', (e) => { if (e.target && e.target.matches && e.target.matches('input[type=file]')) window.__fichiers++; }, true);
  let n = 0; const W = 960, H = 720;   // légère : trois bancs à la fois en CI, sans carte graphique
  const peindre = (c) => { const g = c.getContext('2d'), w = c.width, h = c.height; n++; const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#8b7a66'); d.addColorStop(1, '#5e5245'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e9e4da'; g.fillRect(w * .3, h * .3, w * .4, h * .42); g.fillStyle = '#2f5d62'; g.fillRect(w * .3, h * .46, w * .4, h * .08); g.fillStyle = '#ffffff22'; g.fillRect((n * 9) % w, 0, w * .02, h); };
  // Un canvas NEUF par demande : WebKit ne rend plus d'image d'un canvas dont le premier flux a été arrêté.
  let cv = null, montre = 0;
  const allumer = () => { clearInterval(montre); cv = document.createElement('canvas'); cv.width = saute ? 320 : W; cv.height = saute ? 240 : H; peindre(cv); const c = cv; montre = setInterval(() => peindre(c), saute ? 50 : 100); };
  md.getUserMedia = async (c) => { window.__demandes = (window.__demandes || []).concat([c]); window.__appelsBanc = (window.__appelsBanc || 0) + 1; if (refus) throw new DOMException('refus', 'NotAllowedError');
    allumer(); const c0 = cv; const f = cv.captureStream(30); (window.__vrais = window.__vrais || []).push(f); if (saute) setTimeout(() => { c0.width = W; c0.height = H; peindre(c0); }, 420); return f; };
  window.__photo = 0;
  window.ImageCapture = class { constructor(t) { this.t = t; } async getPhotoCapabilities() { return {}; }
    async takePhoto() { await new Promise((r) => setTimeout(r, 350)); const k = ++window.__photo; const c = document.createElement('canvas'); c.width = 1280; c.height = 960; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, 1280, 960);
      g.fillStyle = '#111'; g.font = '700 165px sans-serif'; g.textAlign = 'center'; g.fillText(String(k), 640, 555); return new Promise((r) => c.toBlob(r, 'image/jpeg', .8)); }
    async grabFrame() { window.__grab = (window.__grab || 0) + 1; return createImageBitmap(cv); } };
};
const VIVANTES = () => (window.__vrais || []).reduce((n, f) => n + f.getTracks().filter((t) => t.readyState === 'live').length, 0);
async function page(ctx, o = {}) { const p = await ctx.newPage(); p.erreurs = []; p.on('pageerror', (e) => p.erreurs.push(String(e.message || e))); await p.addInitScript(CAMERA, o); await p.goto(`http://127.0.0.1:${PORT}/?camera=1&theme=dark`); await p.waitForSelector('[data-banc-ouvrir]'); return p; }
const V = (p) => p.evaluate(() => { const v = document.querySelector('[data-stu-viseur]'); return v ? { n: Number(v.getAttribute('data-stu-prises')), etat: v.getAttribute('data-etat'), mode: v.getAttribute('data-stu-mode'), image: v.hasAttribute('data-stu-image'), appels: window.__appelsBanc || 0, posee: !!navigator.mediaDevices, capture: typeof HTMLCanvasElement.prototype.captureStream } : null; });
const attendre = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const ouvrirCam = async (p) => { await p.evaluate(() => window.__ouvrir({ appareil: true })); return attendre(p, () => { const v = document.querySelector('[data-stu-viseur]'); return v && v.getAttribute('data-etat') === 'pret'; }); };
// Le numéro de la prise : la vignette comparée à la photo rendue ? Non : l'ordre des clés rangées sur l'appareil.
const RANGEES = () => new Promise((ok) => { const r = indexedDB.open('vrm-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('prises'); r.onsuccess = () => { const s = r.result.transaction('prises').objectStore('prises'); const q = s.get('courante'); q.onsuccess = () => { const x = q.result; const k = s.getAllKeys(); k.onsuccess = () => ok({ ordre: x && x.ordre ? x.ordre.map((y) => y.cle) : [], photos: k.result.filter((c) => String(c).startsWith('courante/')).length }); }; }; r.onerror = () => ok(null); });
const DECODE = (sel) => [...document.querySelectorAll(sel)].reduce((n, i) => n + i.naturalWidth * i.naturalHeight * 4, 0) / 1e6;
const shot = (p, n) => (SHOTS && !PROUVE ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null);

async function jouer(nav, quoi = 'AUHBDE') {
  const neuf = () => nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark', userAgent: UA });
  A: if (quoi.includes('A')) { // A, C
    const ctx = await neuf(); const p = await page(ctx);
    const pret = await ouvrirCam(p); dit(pret, 'A iPhone : la caméra est DANS la page', await V(p)); if (!pret) { await ctx.close(); break A; }
    await shot(p, '1-pret');
    // Douze touchers dès que le déclencheur l'accepte sans attendre la photo d'avant.
    let ensemble = 0; const T0 = Date.now();
    for (let i = 0; i < 12; i++) { await attendre(p, () => !document.querySelector('[data-stu-declencheur]').disabled, null, 20000);
      await p.evaluate(() => document.querySelector('[data-stu-declencheur]').click()); await p.waitForTimeout(60);
      if (process.env.DETAIL) console.log('   ', i, Date.now() - T0, JSON.stringify(await p.evaluate(() => { const v = document.querySelector('[data-stu-viseur]'), x = v.querySelector('video'); return { n: v.getAttribute('data-stu-prises'), enCours: v.getAttribute('data-stu-en-cours'), image: v.hasAttribute('data-stu-image'), eteint: v.querySelector('[data-stu-declencheur]').disabled, src: v.getAttribute('data-stu-source'), w: x && x.videoWidth, ct: x && x.currentTime, photos: window.__photo, grab: window.__grab || 0 }; })));
      ensemble = Math.max(ensemble, await p.evaluate(() => Number(document.querySelector('[data-stu-viseur]').getAttribute('data-stu-en-cours') || 0))); }
    await attendre(p, () => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '12', null, 60000);
    dit(ensemble >= 2, 'A un toucher n’attend pas la photo d’avant', ensemble);
    const a = await V(p); dit(a && a.n === 12, 'A douze touchers rapides ⇒ douze photos, l’appareil reste ouvert', a);
    await attendre(p, () => document.querySelectorAll('[data-stu-photo-bande] img[data-miniature]').length === 12, null, 40000);
    await shot(p, '2-douze');
    dit(await p.evaluate(() => window.__fichiers) === 0 && await p.evaluate(() => !document.querySelector('input[capture]')), 'A aucun sélecteur ouvert, aucun champ `capture` : jamais « Utiliser la photo »');
    const d = await p.evaluate(() => window.__demandes); dit(d.every((x) => x.audio === false), 'A le micro n’est jamais demandé', d);
    await p.evaluate(() => { document.querySelector('[data-stu-declencheur]').click(); document.querySelector('[data-stu-terminer]').click(); });
    await p.waitForSelector('[data-stu-viseur]', { state: 'detached', timeout: 25000 }).catch(() => {});
    const n = await p.evaluate(() => Number((document.querySelector('[data-atv-n]') || { getAttribute: () => -1 }).getAttribute('data-atv-n')));
    dit(n === 13, 'C « Terminé » pendant une prise ⇒ les treize photos sont dans l’atelier', n);
    dit(await p.evaluate(VIVANTES) === 0, 'C la caméra est rendue en quittant');
    await shot(p, '3-atelier');
    // G — reprendre la 2e
    await p.evaluate(() => document.querySelectorAll('[data-atv-photo]')[1].click()); await p.waitForTimeout(200);
    const av = await p.evaluate(() => [...document.querySelectorAll('[data-atv-photo]')].map((x) => x.getAttribute('data-atv-photo')));
    await p.evaluate(() => { const b = document.querySelector('[data-atv-reprendre]'); if (b) b.click(); });
    if (process.env.DETAIL) console.log('    0 0 hors app', JSON.stringify(await p.evaluate(async () => { const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: true }); const v = document.createElement('video'); v.muted = true; v.playsInline = true; document.body.appendChild(v); v.srcObject = f; v.play().catch(() => {}); await new Promise((r) => setTimeout(r, 3000)); const o = { w: v.videoWidth, rs: v.readyState, ct: v.currentTime };
      const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); let n = 0; const t = setInterval(() => { g.fillStyle = 'hsl(' + (n++ % 360) + ' 50% 50%)'; g.fillRect(0, 0, 400, 300); }, 50); const v2 = document.createElement('video'); v2.muted = true; document.body.appendChild(v2); v2.srcObject = c.captureStream(30); v2.play().catch(() => {}); await new Promise((r) => setTimeout(r, 3000)); clearInterval(t); o.brut = { w: v2.videoWidth, rs: v2.readyState }; v.remove(); v2.remove(); return o; })));
    if (process.env.DETAIL) for (let k = 0; k < 7; k++) { await p.waitForTimeout(1200); console.log('    0 0 rouverte', JSON.stringify(await p.evaluate(() => { const v = document.querySelector('[data-stu-video]'), t = v && v.srcObject && v.srcObject.getVideoTracks()[0]; return { etat: (document.querySelector('[data-stu-viseur]') || { getAttribute: () => null }).getAttribute('data-etat'), v: v && { w: v.videoWidth, h: v.videoHeight, rs: v.readyState, ct: v.currentTime, pause: v.paused, piste: t && t.readyState, muette: t && t.muted, s: t && t.getSettings() }, flux: (window.__vrais || []).map((f) => f.getTracks().map((x) => x.readyState).join()) }; }))); }
    await attendre(p, () => { const v = document.querySelector('[data-stu-viseur]'); return v && v.getAttribute('data-etat') === 'pret'; }, null, 15000);
    await attendre(p, () => { const b = document.querySelector('[data-stu-declencheur]'); return b && !b.disabled; }, null, 30000);
    await p.evaluate(() => { const b = document.querySelector('[data-stu-declencheur]'); if (b) b.click(); }); await p.waitForSelector('[data-stu-viseur]', { state: 'detached', timeout: 45000 }).catch(() => {});
    await p.evaluate(() => { const b = document.querySelector('[data-stu-terminer]'); if (b) b.click(); }); await p.waitForSelector('[data-stu-viseur]', { state: 'detached', timeout: 6000 }).catch(() => {}); await p.waitForTimeout(300);
    const ap = await p.evaluate(() => [...document.querySelectorAll('[data-atv-photo]')].map((x) => x.getAttribute('data-atv-photo')));
    dit(ap.length === 13 && ap.every((x, i) => (i === 1 ? x !== av[1] : x === av[i])), 'G « Reprendre » remplace la photo à sa place, les autres ne bougent pas', { av, ap, v: await V(p), importe: await p.evaluate(() => document.querySelectorAll('[data-atv-reprendre]').length) });
    dit(!p.erreurs.length, 'A aucune erreur de page', p.erreurs); await ctx.close();
  }
  if (quoi.includes('U')) { // U
    const ctx = await neuf(); const p = await page(ctx); let selecteurs = 0; p.on('filechooser', () => { selecteurs++; });
    await p.evaluate(() => { window.__recues = []; const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.setAttribute('capture', 'environment'); i.id = 'ticket'; i.hidden = true; i.addEventListener('change', () => { for (const f of i.files) window.__recues.push({ type: f.type, taille: f.size }); }); document.body.appendChild(i); i.click(); });
    const la = await attendre(p, () => { const v = document.querySelector('[data-stu-viseur]'); return v && v.getAttribute('data-etat') === 'pret'; }, null, 15000);
    await attendre(p, () => { const b = document.querySelector('[data-stu-declencheur]'); return b && !b.disabled; }, null, 15000);
    await p.evaluate(() => { const b = document.querySelector('[data-stu-declencheur]'); if (b) b.click(); }); await attendre(p, () => window.__recues.length > 0, null, 60000); await p.waitForTimeout(300);
    const u = await p.evaluate(() => ({ r: window.__recues, viseur: (() => { const v = document.querySelector('[data-stu-viseur]'); return v ? v.getAttributeNames().filter((x) => /^data-/.test(x)).map((x) => x + '=' + v.getAttribute(x)).join(' ') : null; })(), reste: !!document.querySelector('[data-stu-viseur],[data-appareil-partout]') })); const viv = await p.evaluate(VIVANTES);
    dit(la && selecteurs === 0 && u.r.length === 1 && /image/.test(u.r[0].type) && u.r[0].taille > 10000 && !u.reste && viv === 0, 'U une photo unique : le viseur de VRM, une prise, remise au champ, caméra rendue', { la, selecteurs, ...u, viv }); await ctx.close();
  }
  if (quoi.includes('H')) { // H
    const ctx = await neuf(); const p = await page(ctx, { fige: true }); await ouvrirCam(p); await attendre(p, () => { const b = document.querySelector('[data-stu-declencheur]'); return b && !b.disabled; }, null, 30000);
    await p.evaluate(() => { document.querySelector('[data-stu-declencheur]').click(); document.querySelector('[data-stu-declencheur]').click(); });
    const la = await attendre(p, () => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === '2', null, 45000); dit(la, 'H un décodage qui ne répond jamais ⇒ les deux photos arrivent quand même', await V(p)); await ctx.close();
  }
  if (quoi.includes('B')) { // B
    const ctx = await neuf(); const p = await page(ctx, { saute: true });
    await p.evaluate(() => { window.__vu = []; const t = () => { const v = document.querySelector('[data-stu-video]'); if (v && Number(getComputedStyle(v).opacity) > 0.01 && v.videoWidth) window.__vu.push(v.videoWidth + 'x' + v.videoHeight); requestAnimationFrame(t); }; t(); });
    await ouvrirCam(p); await attendre(p, () => window.__vu.length > 5, null, 30000); await p.waitForTimeout(700);
    const b = await p.evaluate(() => ({ tailles: [...new Set(window.__vu)], n: window.__vu.length, fond: getComputedStyle(document.querySelector('[data-stu-cadre]')).backgroundColor }));
    dit(b.n > 5 && b.tailles.length === 1 && b.tailles[0] === '960x720', 'B la caméra change de taille en s’allumant ⇒ une seule taille vue', { ...b, v: await V(p), video: await p.evaluate(() => { const v = document.querySelector('[data-stu-video]'); const t = v && v.srcObject && v.srcObject.getVideoTracks()[0]; return v && { w: v.videoWidth, h: v.videoHeight, rs: v.readyState, ct: v.currentTime, s: t && t.getSettings(), etat: t && t.readyState, pause: v.paused }; }) }); dit(b.fond === 'rgb(0, 0, 0)', 'B noir pendant l’allumage', b.fond); await ctx.close();
  }
  if (quoi.includes('D')) { // D
    const ctx = await neuf(); let p = await page(ctx); await ouvrirCam(p);
    for (let i = 1; i <= 5; i++) { await p.evaluate(() => document.querySelector('[data-stu-declencheur]').click()); await attendre(p, (k) => document.querySelector('[data-stu-viseur]').getAttribute('data-stu-prises') === String(k), i, 20000); }
    await p.waitForTimeout(500); p.on('crash', () => console.log('   (page tuée)')); const r = await p.evaluate(RANGEES).catch((e) => ({ erreur: String(e.message).slice(0, 200), ordre: [] })); await p.close().catch(() => {});   // la page meurt : ni « Terminé », ni sortie
    p = await page(ctx); await p.evaluate(() => window.__ouvrir({})); await attendre(p, () => { const x = document.querySelector('[data-stu-repris]'); return !!x; }, null, 8000); await p.waitForTimeout(700);
    const n = await p.evaluate(() => ({ repris: (document.querySelector('[data-stu-repris]') || { getAttribute: () => null }).getAttribute('data-stu-repris'), n: document.querySelectorAll('[data-atv-photo]').length }));
    dit(r && r.ordre.length === 5 && r.photos === 5 && n.repris === '5' && n.n === 5, 'D la page meurt en pleine série ⇒ les cinq photos reviennent', { r, n }); await shot(p, '4-reprise'); await ctx.close();
  }
  if (quoi.includes('E')) { // E, F
    const ctx = await neuf(); const p = await page(ctx, { refus: true }); await p.evaluate(() => window.__ouvrir({ appareil: true })); await p.waitForSelector('[data-stu-repli]', { timeout: 8000 }).catch(() => {});
    const e = await p.evaluate(() => { const i = document.querySelector('[data-stu-choisir-input]'); return { repli: (document.querySelector('[data-stu-repli]') || { getAttribute: () => null }).getAttribute('data-stu-repli'), multiple: !!(i && i.multiple), capture: !!document.querySelector('input[capture]') }; });
    dit(e.repli === 'refus' && e.multiple && !e.capture, 'E caméra refusée ⇒ dit, et la photothèque (plusieurs d’un coup)', e); await shot(p, '5-refus');
    const jpg = Buffer.from(await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 4032; c.height = 3024; const g = c.getContext('2d'); g.fillStyle = '#7a6b58'; g.fillRect(0, 0, 4032, 3024); g.fillStyle = '#ece7dc'; g.fillRect(1200, 900, 1600, 1300); return c.toDataURL('image/jpeg', .7).split(',')[1]; }), 'base64');
    await p.setInputFiles('[data-stu-galerie-input]', Array.from({ length: 15 }, (_, i) => ({ name: `IMG_${i}.jpg`, mimeType: 'image/jpeg', buffer: jpg })));
    await attendre(p, () => [...document.querySelectorAll('[data-stu-photo-bande] img')].filter((i) => i.naturalWidth).length === 15, null, 60000);
    const mo = await p.evaluate(DECODE, '[data-stu-photo-bande] img'); const nb = await p.evaluate(() => document.querySelectorAll('[data-stu-photo-bande] img').length);
    dit(nb === 15 && mo > 0 && mo <= 6, `F quinze photos de 12 millions de points : la bande décode ${mo.toFixed(1)} Mo (≤ 6)`, { nb, mo }); dit(!p.erreurs.length, 'E aucune erreur de page', p.erreurs); await ctx.close();
  }
}
(async () => {
  const s = await servir(); const nav = await lancer(PW, { args: ['--use-angle=swiftshader', '--no-sandbox'], ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  let ok = true;
  try {
    if (!PROUVE) { console.log('Banc — toutes les photos à la suite, dans VRM'); await construire(); await jouer(nav, process.env.SCENES || undefined); ok = !rouges; console.log(`\n${ok ? '✅' : '❌'} ${verts} vert(s), ${rouges} rouge(s)`); }
    else for (const m of Object.keys(MUTATIONS).filter((x) => !process.env.MUTATION || x === process.env.MUTATION)) { rouges = 0; verts = 0; await construire(m); await jouer(nav, OU[m] || 'A').catch(() => { rouges++; }); console.log(`${rouges ? '  ✅' : '  ❌'} mutation « ${m} » : ${rouges} rouge(s)`); if (!rouges) ok = false; }
  } finally { await nav.close(); s.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.log('❌ banc tombé', e); process.exit(1); });
