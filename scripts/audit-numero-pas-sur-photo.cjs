#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE N° N'EST JAMAIS DESSINÉ SUR UNE PHOTO (12 déc. 2026, décision de Julien)
//  Julien : « le numéro ne doit pas être imprimé sur les photos du tout. Il doit être à côté de chaque dossier, mais pas du
//  tout sur les photos. C'est le filigrane justement qui va permettre de décoder et de reconnaître le code avec le numéro. »
//  Sur les PIXELS d'une photo qui sort (téléchargée, partagée, rangée, publiée) : la photo + la marque invisible, rien d'autre.
//    D1  le VRAI `marquerPhotosCle` (src/enAttente/photos.js : atelier, En attente, studio de l'app, sorties de dossier) exécuté
//        sur une photo inventée : la photo produite, DÉCODÉE, ne diffère de la source que du bruit de la marque et du JPEG,
//        bloc par bloc (un N° dessiné, même petit, fait un bloc qui s'écarte) ; et la marque se relit ;
//    D2  l'extension (`marquerDataUrl` du VRAI background.js, « Nouvel article ») : même jugement, quand la fonction existe ;
//    S   aucun module qui fabrique une photo de sortie n'écrit de texte sur une toile (fillText, strokeText, font) ;
//    N   le N° est À CÔTÉ : une plaque HTML posée sur la vignette / l'en-tête, jamais dans l'image.
//  `--prouve` : chaque mutation (le N° « brûlé » dans la photo) doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RAC = path.join(__dirname, '..');
const { createCanvas } = require(path.join(RAC, 'node_modules', '@napi-rs', 'canvas'));
const jpeg = require(path.join(RAC, 'node_modules', 'jpeg-js'));
const CLE = 'ab'.repeat(32), ID = 123457;
const W = 600, H = 800, BLOC = 24, SEUIL_BLOC = 9;   // écart moyen max d'un bloc 24×24 (marque + JPEG : ~2–4 ; un N° dessiné : ≫ 9)

// Une toile du navigateur pour les modules de l'app : @napi-rs/canvas, JPEG par jpeg-js (qualité 0–1 comme le navigateur).
function installerNavigateur() {
  const enJpeg = (c, q) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height); return 'data:image/jpeg;base64,' + Buffer.from(jpeg.encode({ data: Buffer.from(d.data.buffer), width: c.width, height: c.height }, Math.round((q == null ? 0.92 : q) * 100)).data).toString('base64'); };
  const toile = () => {
    const c = createCanvas(1, 1); const gc = c.getContext.bind(c);
    c.getContext = (...a) => { const x = gc(...a); if (!x.__vrm) { const di = x.drawImage.bind(x); x.drawImage = (im, ...r) => di(im && im._c ? im._c : im, ...r); x.__vrm = 1; } return x; };
    c.toDataURL = (m, q) => enJpeg(c, q);
    return c;
  };
  globalThis.document = { createElement: () => toile() };
  globalThis.Image = class { set src(v) { try { const im = jpeg.decode(Buffer.from(String(v).split(',')[1], 'base64'), { useTArray: true, formatAsRGBA: true }); const c = createCanvas(im.width, im.height); const x = c.getContext('2d'); const d = x.createImageData(im.width, im.height); d.data.set(im.data); x.putImageData(d, 0, 0); this._c = c; this.width = this.naturalWidth = im.width; this.height = this.naturalHeight = im.height; setTimeout(() => this.onload && this.onload(), 0); } catch (e) { setTimeout(() => this.onerror && this.onerror(e), 0); } } };
}
function photoInventee() {
  const cv = createCanvas(W, H); const c = cv.getContext('2d');
  c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, W, H);
  const d = c.getImageData(0, 0, W, H); let s = 99;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = (s % 21) - 10; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  c.putImageData(d, 0, 0);
  c.fillStyle = '#2b3fbf'; c.beginPath(); c.ellipse(W / 2, H * 0.55, W * 0.36, H * 0.12, -0.1, 0, Math.PI * 2); c.fill();
  const p = c.getImageData(0, 0, W, H);
  return { px: p.data, url: 'data:image/jpeg;base64,' + Buffer.from(jpeg.encode({ data: Buffer.from(p.data.buffer), width: W, height: H }, 95).data).toString('base64') };
}
const decoder = (u) => jpeg.decode(Buffer.from(String(u).split(',')[1], 'base64'), { useTArray: true, formatAsRGBA: true });
// Le bloc qui s'écarte le plus de la source (écart moyen par pixel, R+G+B / 3).
function pireBloc(a, b, w, h) {
  let pire = 0, ou = null;
  for (let by = 0; by + BLOC <= h; by += BLOC) for (let bx = 0; bx + BLOC <= w; bx += BLOC) {
    let s = 0;
    for (let y = by; y < by + BLOC; y++) for (let x = bx; x < bx + BLOC; x++) { const i = (y * w + x) * 4; s += (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) / 3; }
    const m = s / (BLOC * BLOC); if (m > pire) { pire = m; ou = [bx, by]; }
  }
  return { pire: Math.round(pire * 10) / 10, ou };
}

async function juger(src) {
  const ko = []; const dit = (c, m, d) => { if (!c) ko.push({ m, d }); if (!process.env.AUDIT_MUET) console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
  const lire = (rel) => (src[rel] != null ? src[rel] : (fs.existsSync(path.join(RAC, rel)) ? fs.readFileSync(path.join(RAC, rel), 'utf8') : null));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'num-photo-'));
  fs.cpSync(path.join(RAC, 'src'), path.join(dir, 'src'), { recursive: true, filter: (f) => !/\.(png|jpe?g|webp|svg|woff2?|css)$/i.test(f) });
  for (const [rel, t] of Object.entries(src)) if (rel.startsWith('src/')) fs.writeFileSync(path.join(dir, rel), t);
  // (21 déc. soir) Le filigrane est de l'offre Tout VRM (src/abonnement/filigraneOffre.js) : la règle du plan voyage avec src/,
  // et l'abonnement publié est Tout VRM (ce banc juge la MARQUE ; la porte de l'offre a son audit, audit-offres-finales F1–F2).
  for (const f of ['api/_lib/plan-regle.js', 'api/_lib/plan-offres.js', 'api/_lib/plateformes-ouvertes.js']) { fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true }); fs.copyFileSync(path.join(RAC, f), path.join(dir, f)); }
  try { const EAB = await import(pathToFileURL(path.join(dir, 'src/abonnement/etatAbonnement.js')).href); EAB.publierAbonnement({ ok: true, plan: 'pro', obligatoire: true }); } catch (_) {}
  installerNavigateur();
  const ph = photoInventee();

  // ── D1 le vrai marquerPhotosCle ──
  let P = null, FC = null;
  try { P = await import(pathToFileURL(path.join(dir, 'src/enAttente/photos.js')).href + '?v=' + Math.random()); FC = await import(pathToFileURL(path.join(dir, 'src/enAttente/filigraneCle.js')).href); }
  catch (e) { dit(false, 'D1 src/enAttente/photos.js se charge', e.message); }
  if (P && typeof P.marquerPhotosCle === 'function') {
    let r = null; try { r = await P.marquerPhotosCle([ph.url], { cle: CLE, id: ID }); } catch (e) { r = null; }
    if (!Array.isArray(r) || typeof r[0] !== 'string') dit(false, 'D1 `marquerPhotosCle` rend la photo marquée', r);
    else {
      const o = decoder(r[0]); const b = pireBloc(ph.px, o.data, Math.min(W, o.width), Math.min(H, o.height));
      const lu = FC.lireMarqueCle(o.data, o.width, o.height, CLE);
      dit(o.width === W && o.height === H && b.pire <= SEUIL_BLOC && lu && lu.etat === 'lu' && Number(lu.id) === ID,
        `D1 atelier / En attente / studio / sorties de dossier : la photo qui sort = la photo + la marque invisible, aucun N° dessiné (pire bloc ${b.pire} ≤ ${SEUIL_BLOC})`, { pire: b, lu: lu && lu.etat });
    }
  } else dit(false, 'D1 `marquerPhotosCle` existe');

  // ── D2 l'extension, « Nouvel article » ──
  const bg = lire('vinted-sync-extension/background.js');
  if (bg && /async function marquerDataUrl\(/.test(bg)) {
    const { faireFond } = require(path.join(RAC, 'scripts', '_fond-vm.cjs'));
    const f = path.join(dir, 'background.js'); fs.writeFileSync(f, bg);
    class FauxBitmap { constructor(img) { this.width = img.width; this.height = img.height; this.data = img.data; } close() {} }
    const glob = {
      createImageBitmap: async (blob) => new FauxBitmap(jpeg.decode(Buffer.from(await blob.arrayBuffer()), { useTArray: true, formatAsRGBA: true })),
      OffscreenCanvas: class { constructor(w, h) { this.width = w; this.height = h; this.px = new Uint8ClampedArray(w * h * 4); }
        getContext() { const c = this; return { fillStyle: '', font: '', fillRect(x, y, w, h) { /* fond blanc : recouvert par la photo */ }, fillText() { c.texte = true; for (let y = 20; y < 70; y++) for (let x = 20; x < 160; x++) { const i = (y * c.width + x) * 4; c.px[i] = c.px[i + 1] = c.px[i + 2] = 0; } }, strokeText() { this.fillText(); },
          drawImage(bm) { c.px.set(bm.data.subarray(0, c.px.length)); }, getImageData() { return { data: new Uint8ClampedArray(c.px) }; }, putImageData(d) { c.px.set(d.data); } }; }
        async convertToBlob({ quality = 0.84 } = {}) { return new Blob([jpeg.encode({ data: Buffer.from(this.px), width: this.width, height: this.height }, Math.round(quality * 100)).data], { type: 'image/jpeg' }); } },
      Blob, atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    };
    const F = faireFond({ src: f, connecte: '111', lignes: {}, globales: glob });
    let r = null; try { r = await F.ctx.marquerDataUrl(ph.url, CLE, ID); } catch (e) { r = { erreur: e.message }; }
    if (!r || typeof r.img !== 'string') dit(false, 'D2 `marquerDataUrl` (extension) rend la photo marquée', r);
    else {
      const o = decoder(r.img); const b = pireBloc(ph.px, o.data, W, H);
      dit(b.pire <= SEUIL_BLOC, `D2 extension « Nouvel article » : la photo rangée = la photo + la marque invisible, aucun N° dessiné (pire bloc ${b.pire} ≤ ${SEUIL_BLOC})`, b);
    }
  }

  // ── S aucun texte sur une toile dans les modules qui fabriquent une photo de sortie ──
  const MODULES = ['src/enAttente/photos.js', 'src/studioPhoto.js', 'src/StudioPhoto.jsx', 'src/studioMarque.js', 'src/sortieMarquee.js', 'src/atelier/Studio.jsx', 'src/atelier/camera.js', 'src/atelier/Atelier.jsx',
    'src/enAttente/Rafale.jsx', 'src/enAttente/EnAttente.jsx', 'src/republierReglages.js', 'src/republierMainTravail.js', 'src/ecrans/Republier.jsx', 'src/ameliorerPhoto.js', 'src/enAttente/autoPhoto.js',
    'vinted-sync-extension/vrm-studio.js'];
  const texte = [];
  for (const rel of MODULES) { const t = lire(rel); if (t == null) continue; const sans = t.replace(/\/\/[^\n]*/g, ''); if (/\.(?:fillText|strokeText)\s*\(|\.font\s*=/.test(sans)) texte.push(rel); }
  const bgSans = bg ? bg.replace(/\/\/[^\n]*/g, '') : '';
  const fMd = (() => { const i = bgSans.indexOf('async function marquerDataUrl('); return i < 0 ? '' : bgSans.slice(i, bgSans.indexOf('\n}', i)); })();
  if (/\.(?:fillText|strokeText)\s*\(|\.font\s*=/.test(fMd)) texte.push('background.js:marquerDataUrl');
  dit(texte.length === 0, 'S aucun module qui fabrique une photo de sortie n’écrit de texte sur la toile (le N° n’est jamais dessiné)', texte);

  // ── N le N° à côté : une plaque HTML sur la vignette / dans l'en-tête, jamais dans l'image ──
  const vs = lire('vinted-sync-extension/vrm-studio.html');
  if (vs) dit(/data-studio-plaque/.test(vs) && !/<canvas[^>]*data-studio-plaque/.test(vs), 'N le studio de l’extension : la plaque du N° est un élément de la page posé sur le viseur (jamais dans la photo)');
  const at = lire('src/atelier/Atelier.jsx');
  if (at && /stu-mini-plaque/.test(at)) dit(/<span className="stu-mini-plaque"[^>]*>\{cree\.numero\}<\/span>/.test(at), 'N l’atelier : le N° à côté de chaque vignette (plaque HTML)');
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  return ko;
}

const brule = "g.font = 'bold 42px sans-serif'; g.fillStyle = '#000'; g.fillText('N° 131', 24, 64);";
const MUTATIONS = {
  app_brule: { f: 'src/enAttente/photos.js', m: (s) => s.replace("    g.putImageData(d, 0, 0);\n    const url = cv.toDataURL('image/jpeg', QUALITE);", "    g.putImageData(d, 0, 0); " + brule + "\n    const url = cv.toDataURL('image/jpeg', QUALITE);") },
  app_brule_avant_marque: { f: 'src/enAttente/photos.js', m: (s) => s.replace("g.drawImage(im, 0, 0);\n    const d = g.getImageData(0, 0, cv.width, cv.height);", "g.drawImage(im, 0, 0); " + brule + "\n    const d = g.getImageData(0, 0, cv.width, cv.height);") },
  ext_brule: { f: 'vinted-sync-extension/background.js', m: (s) => s.replace("  g.putImageData(d, 0, 0);\n  const out = await c.convertToBlob(", "  g.putImageData(d, 0, 0); g.font = 'bold 42px sans-serif'; g.fillText('N° 901', 24, 64);\n  const out = await c.convertToBlob(") },
  studio_ext_brule: { f: 'vinted-sync-extension/vrm-studio.js', m: (s) => s.replace("g.drawImage(source, sx, sy, sw, sh, 0, 0, cv.width, cv.height);", "g.drawImage(source, sx, sy, sw, sh, 0, 0, cv.width, cv.height); g.font = 'bold 40px sans-serif'; g.fillText('N° ' + (article && article.numero), 20, 60);") },
  republier_brule: { f: 'src/republierReglages.js', m: (s) => s.replace('ctx.drawImage(img, -w / 2, -h / 2, w, h);', "ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.font = 'bold 40px sans-serif'; ctx.fillText('N° 127', 0, 0);") },
};

(async () => {
  if (process.argv.includes('--prouve')) {
    process.env.AUDIT_MUET = '1';
    let rouges = 0, n = 0;
    for (const [nom, { f, m }] of Object.entries(MUTATIONS)) {
      if (!fs.existsSync(path.join(RAC, f))) { console.log(`·  mutation ${nom} : ${f} absent sur cette branche`); continue; }
      const base = fs.readFileSync(path.join(RAC, f), 'utf8'); const mute = m(base);
      if (mute === base) { console.log(`·  mutation ${nom} : ancre absente sur cette branche`); continue; }
      n++; const ko = await juger({ [f]: mute }); if (ko.length) rouges++;
      console.log(`${ko.length ? '✅' : '❌'} mutation ${nom} : ${ko.length} contrôle(s) rouge(s)${ko.length ? ' — ' + ko[0].m : ''}`);
    }
    console.log(`\n${rouges}/${n} mutations attrapées`);
    process.exit(n > 0 && rouges === n ? 0 : 1);
  }
  const ko = await juger({});
  console.log(ko.length ? `\n❌ ${ko.length} contrôle(s) rouge(s)` : '\n✅ le N° n’est jamais dessiné sur une photo : il est à côté, la marque invisible le relie');
  process.exit(ko.length ? 1 : 0);
})();
