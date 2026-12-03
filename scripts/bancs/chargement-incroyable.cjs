// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE CHARGEMENT INCROYABLE » (3 déc. — Julien : « tu vois les grands chargements, je trouve trop moche… beaucoup
//  trop simple, fais-moi vraiment quelque chose d'incroyable »). Récit : docs/passation/2026-12-03-chargement-incroyable.md
//
//    node scripts/bancs/chargement-incroyable.cjs <dist> [port]     ·  LARGEURS=390,1512 · THEMES=dark,light · FILM=<dossier>
//
//  Ce qui est jugé, dans le VRAI build servi (aucune base : sans session, l'app ouvre l'accueil public), le morceau App
//  RETENU par le banc tant qu'il le veut (l'ouverture lente d'un téléphone, à volonté) :
//    I1 · la marque est DESSINÉE, pas une image : #vrm-demarrage ne contient aucune <img>, il porte le monogramme `.vrm-mono`
//         (12 traits) — visible dès la 1re image (le filigrane des traits n'est pas transparent) ;
//    I2 · tout ce qui bouge sur l'écran de démarrage n'anime QUE transform et opacity (document.getAnimations, images clés lues)
//         — le compositeur les joue pendant que le fil principal lit l'app ;
//    I3 · les étapes sont VRAIES : le morceau App retenu 3 s, l'étape reste « app » (rien n'avance au temps qui passe), les
//         étapes sont montrées (opacité 1 après 1,2 s) avec le mot « Mise en route » ; le morceau lâché, l'étape passe à
//         « connexion » ou l'écran part ; jamais un pourcentage écrit ;
//    I4 · l'animation ne retient pas l'app : la page montre autre chose qu'une attente ⇒ l'écran de démarrage est retiré
//         au plus 300 ms après (mesuré sur la mutation elle-même) ;
//    I5 · mouvement réduit : aucun tracé (le monogramme entier), aucune lumière qui court ;
//    I6 · le film (une image toutes les 50 ms, diffusion d'écran de Chromium) : aucune image « vide » (fond uni sans marque)
//         entre la 1re peinture et le départ de l'écran, aucun flash (luminance médiane qui saute de > 10 niveaux).
//  Sur main (le logo PNG et son rail) : I1, I2 (rail en `width`), I3 sont rouges.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), zlib = require('zlib');
const RACINE = path.join(__dirname, '..', '..');
const pw = require(path.join(RACINE, 'node_modules', 'playwright'));
const DIST = path.resolve(process.argv[2] || path.join(RACINE, 'dist'));
const PORT = +(process.argv[3] || process.env.BANC_PORT || (21000 + Math.floor(Math.random() * 9000)));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const THEMES = String(process.env.THEMES || 'dark,light').split(',');
const FILM = process.env.FILM || '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  const t = types[path.extname(p)] || 'application/octet-stream';
  const corps = fs.readFileSync(p);
  r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'cache-control': 'no-store' });
  r.end(zlib.gzipSync(corps, { level: 1 }));
});
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d !== undefined && !c ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };

// Ce que l'écran de démarrage montre et anime, lu dans la page.
const lireBoot = () => {
  const d = document.getElementById('vrm-demarrage');
  if (!d) return { absent: true };
  const mono = d.querySelector('.vrm-mono');
  const trait = mono && mono.querySelector('i');
  const anims = document.getAnimations().filter((a) => a.effect && a.effect.target && d.contains(a.effect.target));
  const props = new Set();
  for (const a of anims) {
    for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'computedOffset', 'easing', 'composite'].includes(p)) props.add(p);
    if (a.transitionProperty) props.add(a.transitionProperty);
  }
  const pas = d.querySelector('.vrm-boot-pas');
  const lib = d.querySelector('.vrm-boot-lib [data-pas="' + d.getAttribute('data-etape') + '"]');
  return {
    img: d.querySelectorAll('img').length,
    traits: mono ? mono.querySelectorAll(':scope > i').length : 0,
    fantome: trait ? getComputedStyle(trait).backgroundColor : '',
    monoVisible: !!mono && mono.getBoundingClientRect().width > 80 && getComputedStyle(mono).visibility !== 'hidden',
    props: [...props], nAnims: anims.length,
    etape: d.getAttribute('data-etape'),
    pasOpacite: pas ? +getComputedStyle(pas).opacity : null,
    mot: lib ? lib.textContent : null, motOpacite: lib ? +getComputedStyle(lib).opacity : null,
    pourcent: /\d+ ?%/.test(d.textContent || ''),
    trace: trait ? getComputedStyle(trait.querySelector('b')).animationName : '',
    courant: trait && trait.querySelector('s') ? getComputedStyle(trait.querySelector('s')).display + '/' + getComputedStyle(trait.querySelector('s')).animationName : '',
  };
};

async function ouverture(browser, { L, theme, reduit = false, film = '' }) {
  const H = L >= 1000 ? 945 : 844;
  const ctx = await browser.newContext({ viewport: { width: L, height: H }, deviceScaleFactor: 1, hasTouch: L < 1000, isMobile: L < 1000, reducedMotion: reduit ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
  await ctx.addInitScript((t) => { try { localStorage.setItem('vrm_apparence', JSON.stringify(t === 'dark' ? 'sombre' : 'clair')); } catch (_) {} }, theme);
  // La fin de l'attente, mesurée DANS la page : la 1re mutation où la racine montre autre chose qu'une attente, et le retrait.
  await ctx.addInitScript(() => {
    window.__ci = { fin: null, retrait: null };
    const SEL = '[data-demarrage-attente]:not([data-squelette]),[data-demarrage-vrm],[data-equipe-attente],[data-confidentialite="verification"]';
    const voir = () => {
      const root = document.getElementById('root');
      if (root && window.__ci.fin == null && root.childElementCount && !root.querySelector(SEL)) window.__ci.fin = performance.now();
      if (window.__ci.retrait == null && document.readyState !== 'loading' && !document.getElementById('vrm-demarrage')) window.__ci.retrait = performance.now();
    };
    new MutationObserver(voir).observe(document, { childList: true, subtree: true, attributes: true });
  });
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  let lacher; const porte = new Promise((r) => { lacher = r; });
  await pg.route(/\/assets\/App-[^/]+\.js(?:\?.*)?$/, async (route) => { await porte; await route.continue(); });
  await pg.route(/^https?:\/\/(?!localhost)/, (route) => route.fulfill({ status: 404, body: '' }));
  let cdp = null; const images = [];
  if (film) {
    cdp = await ctx.newCDPSession(pg);
    cdp.on('Page.screencastFrame', (f) => { images.push({ t: f.metadata.timestamp * 1000, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  }
  await pg.goto(`http://localhost:${PORT}/?connexion=1`, { waitUntil: 'commit' });
  await pg.waitForSelector('#vrm-demarrage', { timeout: 20000 }).catch(() => {});
  await attendre(120);
  const tot = await pg.evaluate(lireBoot).catch(() => null);
  await attendre(3000);
  const tard = await pg.evaluate(lireBoot).catch(() => null);
  lacher();
  await pg.waitForFunction(() => window.__ci && window.__ci.retrait != null, null, { timeout: 30000, polling: 20 }).catch(() => {});
  if (cdp) await cdp.send('Page.stopScreencast').catch(() => {});   // le film s'arrête au départ de l'écran de démarrage
  await attendre(400);
  const fin = await pg.evaluate(() => window.__ci).catch(() => null);
  await ctx.close();
  return { tot, tard, fin, erreurs, images };
}

// Un film : luminance médiane, et la part de cases qui ne sont pas le fond (la marque) au centre.
function juger_film(images, dossier, nom) {
  // Décodage par ffmpeg (images rééchantillonnées à 50 ms → gris 78 × N, cases de 5 px) : aucune dépendance de plus.
  const { spawnSync } = require('child_process');
  if (!images.length || spawnSync('ffmpeg', ['-version']).status !== 0) return { analyse: false };
  const dir = path.join(dossier || require('os').tmpdir(), nom); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const debut = images[0].t, fin = images[images.length - 1].t;
  let j = 0, n = 0;
  for (let t = debut; t <= fin; t += 50) {
    while (j + 1 < images.length && images[j + 1].t <= t) j++;
    fs.writeFileSync(path.join(dir, String(n++).padStart(3, '0') + '.png'), Buffer.from(images[j].d, 'base64'));
  }
  const W = 78;
  const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(dir, '%03d.png'), '-vf', `scale=${W}:-2,format=gray`, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
  const brut = r.stdout || Buffer.alloc(0); const taille = brut.length / n; const Hh = taille / W;
  let vides = 0, flashs = 0, avant = null;
  for (let k = 0; k < n; k++) {
    const lum = brut.subarray(k * taille, (k + 1) * taille);
    const tri = Array.from(lum).sort((a, b) => a - b); const med = tri[tri.length >> 1];
    let marque = 0; for (const v of lum) if (Math.abs(v - med) > 40) marque++;
    if (marque / lum.length < 0.002) vides++;
    if (avant != null && Math.abs(med - avant) > 10) flashs++;
    avant = med;
  }
  if (!dossier) fs.rmSync(dir, { recursive: true, force: true });
  return { analyse: Hh > 0, n, vides, flashs };
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ pas de build dans ' + DIST); process.exit(2); }
  await new Promise((r) => srv.listen(PORT, r));
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const L of LARGEURS) for (const theme of THEMES) {
      const nom = `${L}-${theme}`;
      console.log(`— ${nom}`);
      const { tot, tard, fin, erreurs, images } = await ouverture(browser, { L, theme, film: FILM ? nom : '' });
      dit(!!tot && !tot.absent && tot.img === 0 && tot.traits === 12 && tot.monoVisible && !/rgba\(0, 0, 0, 0\)|transparent/.test(tot.fantome), `${nom} I1 la marque est dessinée (aucune image, 12 traits, visible dès la 1re image)`, tot);
      const permis = (p) => /^(transform|opacity)$/.test(p);
      dit(!!tot && tot.props && tot.props.length > 0 && tot.props.every(permis) && tard && tard.props.every(permis), `${nom} I2 n'anime que transform et opacity (${tot && tot.nAnims} animations)`, tot && tot.props.concat(tard ? tard.props : []).filter((p) => !permis(p)));
      dit(!!tard && !tard.absent && tard.etape === 'app' && tard.pasOpacite === 1 && tard.motOpacite === 1 && /Mise en route/.test(tard.mot || '') && !tard.pourcent, `${nom} I3 l'app retenue 3 s : l'étape reste « Mise en route », montrée, aucun pourcentage`, tard);
      const ecart = fin && fin.fin != null && fin.retrait != null ? Math.round(fin.retrait - fin.fin) : null;
      dit(ecart != null && ecart <= 300, `${nom} I4 la page prête, l'écran de démarrage part en ≤ 300 ms`, { ecart, fin });
      dit(!erreurs.length, `${nom} aucune erreur JavaScript`, erreurs.slice(0, 3));
      if (FILM) {
        const r = juger_film(images, FILM, nom);
        if (r.analyse) {
          // Le film s'arrête au départ de l'écran (la page publique arrive ensuite) : les images retenues sont celles du démarrage.
          dit(r.vides <= 1, `${nom} I6 aucune image vide pendant le démarrage (${r.n} images de 50 ms)`, r);
          dit(r.flashs === 0, `${nom} I6 aucun flash`, r);
        }
      }
    }
    console.log('— mouvement réduit');
    const { tot } = await ouverture(browser, { L: 390, theme: 'dark', reduit: true });
    dit(!!tot && tot.trace === 'none' && /^none\//.test(tot.courant), 'I5 mouvement réduit : le monogramme entier, aucune lumière qui court', tot && [tot.trace, tot.courant]);
  } finally { await browser.close(); srv.close(); }
  console.log(ko ? `\n❌ chargement-incroyable : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ chargement-incroyable : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
