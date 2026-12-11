// ════════════════════════════════════════════════════════════════════════════
//  BANC — UNE PHOTO DU STUDIO SE RECONNAÎT À 100 % (11 déc. 2026, lot studio-photo-11dec)
//  src/enAttente/filigraneCle.js, src/atelier/reconnaissance.js et src/photoEmpreinte.js EXÉCUTÉS dans un vrai Chromium
//  (toile, JPEG et WebP du navigateur). Photos INVENTÉES (procédurales), clés tirées au hasard. AUCUNE photo réelle.
//
//  Julien (11 déc.) : « une photo filigranée par VRM doit être reconnue à 100 %, sans exception ». Chaque photo part comme
//  le studio la produit (grand côté 1200, filigrane à clé, JPEG 0,84), puis :
//    S  la chaîne exigée : JPEG recompressé q60 / q75 ; redimensionné 800 px q60 / q75 ; WebP 70 / 80 (f800 de Vinted) ;
//       recadré 2 / 3 / 4 / 5 % (1024 px, JPEG 80) ;
//    M  la VIGNETTE des e-mails de Vinted (mesurée sur la vraie base le 11 déc. : 47 e-mails, TOUS
//       `images1.vinted.net/t/…/150x210/….jpeg` — JPEG 150 × 200 dans une boîte 150 × 210 ; qualité JPEG de Vinted
//       inconnue : leur serveur d'images est refusé depuis ce conteneur) : f800 JPEG 80 → boîte 150 × 210 → JPEG q90 / q80 /
//       q70 / q60 ; puis 200 (q60 / q70 / q90), 250 et 300 px : la taille qui lit à 100 %.
//  Mesures : la photo désigne SON article (registre `registreDe` → N°) ; la photo exacte dans SON article par l'empreinte
//  (`photoDansArticle`) ; ZÉRO faux : photos sans filigrane, photos d'un autre vendeur (autre clé), 12 photos IDENTIQUES
//  marquées de 12 dossiers (chacune le sien).
//  Vert = S à 100 % ET 0 faux (article ET photo : l’empreinte ne désigne jamais une AUTRE photo ; « aucune » est rapporté)
//  ET la vignette à 100 % à partir de la taille annoncée (`VIGNETTE_SURE`) — la vignette de
//  150 px est MESURÉE et rapportée telle quelle (pas cachée, pas exigée à 100 % : voir la passation).
//  `--mutation=code` : le filigrane posé avec un AUTRE identifiant (id ^ 1) ⇒ le banc DOIT rougir.
//  `--n=K` : K articles de 3 photos (défaut 6). Résultat : docs/passation/2026-12-11-studio-marque-100.resultat.json.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const NA = Number((process.argv.find((a) => a.startsWith('--n=')) || '--n=6').slice(4)) || 6;
const VIGNETTE_SURE = 300;
const SEUIL_TRACE = Number((/SEUIL_TRACE_V2 = ([\d.]+)/.exec(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'src/enAttente/filigraneCle.js'), 'utf8')) || [])[1]);   // la boîte (petit côté) à partir de laquelle la vignette lit à 100 % (mesuré)
const sans = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8').replace(/^export /gm, '').replace(/^import [^\n]*\n/gm, '');
const bloc = (f, noms) => `const __${noms[0]} = (() => {\n${sans(f)}\nreturn { ${noms.join(', ')} };\n})();\nconst { ${noms.join(', ')} } = __${noms[0]};`;
const src = [sans('src/enAttente/filigraneCle.js'), bloc('src/photoEmpreinte.js', ['empreinteDepuisPixels', 'distanceEmpreintes', 'SEUIL_PHOTO']), bloc('src/atelier/reconnaissance.js', ['registreDe', 'reconnaitreAnnonce', 'photoDansArticle'])].join('\n;\n');
// `--cle=N` : les deux clés tirées de N (reproductible) ; sans lui, deux clés au hasard. La lecture DÉPEND de la clé (mesuré le
// 11 déc. : d'une clé à l'autre, la même chaîne passe de 24/24 à 18/24) : un résultat se donne sur PLUSIEURS clés.
const GRAINE = (process.argv.find((a) => a.startsWith('--cle=')) || '').split('=')[1] || '';
const CLES = Array.from({ length: 2 }, (_, i) => GRAINE ? crypto.createHash('sha256').update(`vrm-banc-cle-${GRAINE}-${i}`).digest('hex') : crypto.randomBytes(32).toString('hex'));
const SORTIE = (process.argv.find((a) => a.startsWith('--sortie=')) || '').split('=')[1] || '';

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  const page = await nav.newPage();
  page.on('console', (m) => { if (/^(photo|etape) /.test(m.text())) process.stderr.write(m.text() + '\n'); });
  page.on('pageerror', (e) => process.stderr.write('pageerror ' + e.message + '\n'));
  // Une page tuée (mémoire) laisserait le banc pendu sans rien dire : il s'arrête ROUGE et le dit.
  page.on('crash', () => { console.log('studio-marque-100 : la page du banc a planté (mémoire ?) — ROUGE, rien n\'est mesuré'); process.exit(2); });
  await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  await page.addScriptTag({ content: src + '\nwindow.F = { accordMarques, traceMarque, SEUIL_TRACE_V2, poserMarqueCle, lireMarqueCle, codeMarqueCle, empreinteDepuisPixels, distanceEmpreintes, registreDe, reconnaitreAnnonce, photoDansArticle, SEUIL_PHOTO };' });
  const res = await page.evaluate(async ([CLES, NA, MUT]) => {
    const F = window.F, [CLE, AUTRE] = CLES;
    let graine = 11; const rnd = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
    // Une photo procédurale (studio clair / fond texturé / sol ; un objet, des coutures, un grain).
    const photo = (k) => {
      const paysage = k % 5 === 4, w = paysage ? 1600 : (k % 2 ? 1200 : 1500), h = paysage ? 1200 : Math.round(w * 4 / 3);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      const fond = k % 3; const gr = g.createLinearGradient(0, 0, 0, h);
      if (fond === 0) { gr.addColorStop(0, '#f4f4f2'); gr.addColorStop(1, '#e6e5e1'); }
      else if (fond === 1) { gr.addColorStop(0, `hsl(${rnd() * 360},20%,55%)`); gr.addColorStop(1, `hsl(${rnd() * 360},25%,35%)`); }
      else { gr.addColorStop(0, '#b9a58a'); gr.addColorStop(1, '#7d6a52'); }
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (fond) for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() * 255 | 0},${rnd() * 255 | 0},${rnd() * 255 | 0},${0.05 + rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 30, 2 + rnd() * 30); }
      const cx = w * (0.35 + rnd() * 0.3), cy = h * (0.45 + rnd() * 0.2), L = Math.min(w, h) * (0.55 + rnd() * 0.2);
      g.save(); g.translate(cx, cy); g.rotate((rnd() - 0.5) * 0.6);
      g.fillStyle = '#fafafa'; g.beginPath(); g.ellipse(0, L * 0.18, L * 0.5, L * 0.09, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = `hsl(${rnd() * 360},${40 + rnd() * 40}%,${30 + rnd() * 40}%)`; g.beginPath(); g.moveTo(-L * 0.48, L * 0.15); g.quadraticCurveTo(-L * 0.4, -L * 0.25, L * 0.05, -L * 0.28); g.quadraticCurveTo(L * 0.3, -L * 0.1, L * 0.5, L * 0.12); g.closePath(); g.fill();
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect((rnd() - 0.5) * L * 0.9, (rnd() - 0.6) * L * 0.4, 2, 2); }
      g.strokeStyle = '#fff'; g.lineWidth = L * 0.012; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-L * 0.05 + i * L * 0.04, -L * 0.22); g.lineTo(L * 0.02 + i * L * 0.04, -L * 0.12); g.stroke(); }
      g.restore();
      return c;
    };
    const taille = (s) => [s.naturalWidth || s.width, s.naturalHeight || s.height];
    const dessin = (s, w, h, sx = 0, sy = 0, sw = null, sh = null) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; const [W, H] = taille(s); g.drawImage(s, sx, sy, sw || W, sh || H, 0, 0, w, h); return c; };
    const encode = (c0, type, q) => new Promise((ok) => { const c = c0.toBlob ? c0 : dessin(c0, ...taille(c0)); c.toBlob((b) => { const u = URL.createObjectURL(b); const i = new Image(); i.onload = () => ok(i); i.src = u; }, type, q); });
    const jpeg = (c, q) => encode(c, 'image/jpeg', q), webp = (c, q) => encode(c, 'image/webp', q);
    const grand = (im, cote) => { const [W, H] = taille(im), k = cote / Math.max(W, H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const boite = (im, bw, bh) => { const [W, H] = taille(im), k = Math.min(bw / W, bh / H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const rogne = (im, p) => { const [W, H] = taille(im), dx = Math.round(W * p / 2), dy = Math.round(H * p / 2); return dessin(im, W - 2 * dx, H - 2 * dy, dx, dy, W - 2 * dx, H - 2 * dy); };
    const pixels = (im) => { const c = im.getContext ? im : dessin(im, ...taille(im)); return { d: c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; };
    const empreinte = (im) => { const c = dessin(im, 64, 64); return F.empreinteDepuisPixels(c.getContext('2d').getImageData(0, 0, 64, 64).data, 64, 64); };
    const f800 = async (m) => jpeg(grand(m, 800), 0.8);
    const vignette = (cote, q) => async (m) => jpeg(boite(await f800(m), cote, Math.round(cote * 1.4)), q);
    const S = {
      'jpeg-q60': async (m) => jpeg(m, 0.6), 'jpeg-q75': async (m) => jpeg(m, 0.75),
      '800-q60': async (m) => jpeg(grand(m, 800), 0.6), '800-q75': async (m) => jpeg(grand(m, 800), 0.75),
      'webp70-f800': async (m) => webp(grand(m, 800), 0.7), 'webp80-f800': async (m) => webp(grand(m, 800), 0.8),
      'recadre2': async (m) => jpeg(grand(rogne(m, 0.02), 1024), 0.8), 'recadre3': async (m) => jpeg(grand(rogne(m, 0.03), 1024), 0.8),
      'recadre4': async (m) => jpeg(grand(rogne(m, 0.04), 1024), 0.8), 'recadre5': async (m) => jpeg(grand(rogne(m, 0.05), 1024), 0.8),
      'recadre5-800-webp75': async (m) => webp(grand(rogne(m, 0.05), 800), 0.75),
    };
    const M = { 'v150-q90': vignette(150, 0.9), 'v150-q80': vignette(150, 0.8), 'v150-q70': vignette(150, 0.7), 'v150-q60': vignette(150, 0.6),
      'v200-q60': vignette(200, 0.6), 'v200-q70': vignette(200, 0.7), 'v200-q90': vignette(200, 0.9), 'v250-q70': vignette(250, 0.7), 'v300-q60': vignette(300, 0.6), 'v300-q70': vignette(300, 0.7), 'v300-q90': vignette(300, 0.9) };
    // LE STUDIO : grand côté 1200, filigrane à clé (SA clé, l'identifiant du dossier), JPEG 0,84.
    const studio = async (brut, id, cle = CLE) => { const m = grand(brut, 1200), g = m.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, m.width, m.height);
      if (!F.poserMarqueCle(d.data, m.width, m.height, { cle, id: MUT === 'code' ? (id ^ 1) : id })) throw new Error('pose'); g.putImageData(d, 0, 0); return jpeg(m, 0.84); };
    const lireR = (im, cle = CLE) => { const p = pixels(im); return F.lireMarqueCle(p.d, p.w, p.h, cle); };
    const lire = (im, cle = CLE) => { const r = lireR(im, cle); return r.etat === 'lu' ? F.codeMarqueCle(r.id) : ''; };
    // §A L'ANNONCE (3 photos du même dossier, même chaîne) : une photo lue ⇒ l'article ; sinon l'ACCORD des 3 (coefficients
    // sommés) ; sinon une TRACE de SA marque ⇒ « relire » (aucun N° posé) ; sinon « neuf » — sur un article VRM, c'est un FAUX
    // nouveau N° : il doit rester à ZÉRO. §T : la synchronisation des photos manquées et des photos SANS marque (le seuil).
    const annonce = (rs, attendu) => { if (rs.some((r) => r.etat === 'lu')) { const ids = [...new Set(rs.filter((r) => r.etat === 'lu').map((r) => r.id))]; return ids.length === 1 && ids[0] === attendu ? 'lu' : 'faux'; }
      const a = F.accordMarques(rs, CLE); if (a && a.id != null) return a.id === attendu ? 'accord' : 'faux';
      return rs.some((r) => F.traceMarque(r)) ? 'relire' : 'neuf'; };
    const out = { A: {}, Asans: {}, T: { manquees: [], sans: [], autre: [] }, S: {}, M: {}, faux: 0, erreurs: [], photoJuste: 0, photoTotal: 0, photoRien: {}, photoAutre: {}, sansTotal: 0, autreTotal: 0, identiques: { justes: 0, total: 0 } };
    // Les dossiers (fiches), leurs photos finales, le registre.
    const fiches = {}, finales = [];
    for (let a = 0; a < NA; a++) {
      const id = 1 + ((a * 7919 + 104729) % 1048000), numero = String(800 + a), registre = [];
      for (let j = 0; j < 3; j++) { const brut = photo(a * 3 + j), fin = await studio(brut, id); const pid = `a${a}p${j}`; registre.push({ id: pid, empreinte: empreinte(fin) }); finales.push({ a, j, pid, id, numero, fin, brut }); }
      fiches['f' + a] = { id: 'f' + a, numero, marquees: true, marqueId: id, registre };
    }
    const reg = F.registreDe(fiches);
    const juger = (tab, nom, code, x, im) => {
      const c = tab[nom] || (tab[nom] = { lus: 0, total: 0, faux: 0 }); c.total++;
      const r = F.reconnaitreAnnonce({ photos: [{ cle: x.pid, code }], registre: reg });
      if (r.article && r.article.numero === x.numero) c.lus++;
      else if (r.article) { c.faux++; out.faux++; out.erreurs.push(`${nom} : ${x.pid} lu comme le N° ${r.article.numero}`); }
      if (r.article && im) { out.photoTotal++; const p = F.photoDansArticle({ empreinte: empreinte(im), article: reg.get(x.id), distance: F.distanceEmpreintes, seuil: F.SEUIL_PHOTO }); if (p && p.id === x.pid) out.photoJuste++; else if (p) out.photoAutre[nom] = (out.photoAutre[nom] || 0) + 1; else out.photoRien[nom] = (out.photoRien[nom] || 0) + 1; }
    };
    const parArticle = {};
    for (const x of finales) {
      for (const [nom, f] of Object.entries(S)) { const im = await f(x.fin); const r = lireR(im); juger(out.S, nom, r.etat === 'lu' ? F.codeMarqueCle(r.id) : '', x, im);
        if (r.etat !== 'lu') out.T.manquees.push({ nom, pid: x.pid, sync: r.sync, z: r.confiance });
        ((parArticle[nom] || (parArticle[nom] = {}))[x.a] || (parArticle[nom][x.a] = [])).push(r); }
      for (const [nom, f] of Object.entries(M)) { const im = await f(x.fin); juger(out.M, nom, lire(im), x, null); console.log(`photo ${x.pid} ${nom}`); }
    }
    for (const [nom, arts] of Object.entries(parArticle)) for (const [a, rs] of Object.entries(arts)) { const v = annonce(rs, finales.find((x) => x.a === Number(a)).id); const c = out.A[nom] || (out.A[nom] = { lu: 0, accord: 0, relire: 0, neuf: 0, faux: 0 }); c[v]++; if (v === 'faux') { out.faux++; out.erreurs.push(`annonce ${nom} a${a} : faux`); } }
    // Les annonces SANS marque (3 photos d'un article passées par le studio sans filigrane) : jamais un article ; « relire » mesuré.
    const sansArt = {};
    for (const x of finales) { const nue = await jpeg(grand(x.brut, 1200), 0.84);
      for (const nom of ['jpeg-q60', '800-q60', 'webp70-f800', 'recadre5-800-webp75']) { const r = lireR(await S[nom](nue)); out.T.sans.push({ nom, sync: r.sync, z: r.confiance });
        if (r.etat === 'lu') { out.faux++; out.erreurs.push(`sans filigrane lu k${r.id}`); }
        ((sansArt[nom] || (sansArt[nom] = {}))[x.a] || (sansArt[nom][x.a] = [])).push(r);
        const r2 = lireR(await S[nom](x.fin), AUTRE); out.T.autre.push({ nom, sync: r2.sync, z: r2.confiance }); } }
    for (const [nom, arts] of Object.entries(sansArt)) for (const rs of Object.values(arts)) { const v = annonce(rs, -1); const c = out.Asans[nom] || (out.Asans[nom] = { neuf: 0, relire: 0, faux: 0 }); if (v === 'neuf' || v === 'relire') c[v]++; else { c.faux++; out.faux++; out.erreurs.push(`annonce sans filigrane ${nom} : ${v}`); } }
    // ZÉRO FAUX : sans filigrane (la même photo passée par le studio SANS marque), et lue avec la clé d'un AUTRE vendeur.
    for (const x of finales.filter((_, i) => i % 2 === 0)) {
      const nue = await jpeg(grand(x.brut, 1200), 0.84);
      for (const nom of ['webp80-f800', 'recadre5', 'jpeg-q60']) {
        const c0 = lire(await S[nom](nue)); out.sansTotal++; if (c0 && reg.has(Number(c0.slice(1)))) { out.faux++; out.erreurs.push(`sans filigrane lu ${c0}`); } else if (c0) { out.faux++; out.erreurs.push(`sans filigrane : code ${c0}`); }
        const c1 = lire(await S[nom](x.fin), AUTRE); out.autreTotal++; if (c1) { out.faux++; out.erreurs.push(`autre clé : code ${c1}`); }
      }
      for (const nom of ['v150-q90', 'v300-q70']) { const c0 = lire(await M[nom](nue)); out.sansTotal++; if (c0) { out.faux++; out.erreurs.push(`vignette sans filigrane : ${c0}`); } }
    }
    // 12 photos IDENTIQUES marquées de 12 dossiers différents : chacune le sien.
    const brut = photo(0);
    for (let i = 0; i < 12; i++) { const id = 5000 + i * 77, fin = await studio(brut, id); const c = lire(await S['webp80-f800'](fin)); out.identiques.total++; if (c === F.codeMarqueCle(id)) out.identiques.justes++; else if (c) { out.faux++; out.erreurs.push(`identiques : ${c} au lieu de k${id}`); } }
    return out;
  }, [CLES, NA, MUT]);
  await nav.close();
  const pct = (l, t) => (t ? Math.round(l / t * 1000) / 10 : 0);
  let lS = 0, tS = 0; for (const c of Object.values(res.S)) { lS += c.lus; tS += c.total; }
  console.log('— S : la chaîne exigée (photos du studio)');
  for (const [n, c] of Object.entries(res.S)) console.log(`  ${c.lus === c.total ? '✅' : '❌'} ${n.padEnd(22)} ${c.lus}/${c.total}${c.faux ? ' · FAUX ' + c.faux : ''}`);
  console.log(`  total ${lS}/${tS} (${pct(lS, tS)} %) · la photo exacte dans son article : ${res.photoJuste}/${res.photoTotal} · aucune : ${JSON.stringify(res.photoRien)} · une AUTRE de l'article : ${JSON.stringify(res.photoAutre)}`);
  console.log('— A : l\'annonce (3 photos d\'un dossier VRM) — « neuf » sur un article VRM = un FAUX nouveau N°');
  let neufVrm = 0, relireVrm = 0, nA = 0;
  for (const [n, c] of Object.entries(res.A)) { neufVrm += c.neuf; relireVrm += c.relire; nA += c.lu + c.accord + c.relire + c.neuf + c.faux; console.log(`  ${c.neuf || c.faux ? '❌' : '✅'} ${n.padEnd(22)} lue ${c.lu} · accord ${c.accord} · relire ${c.relire} · NEUF ${c.neuf}`); }
  let relireSans = 0, nSans = 0; for (const [n, c] of Object.entries(res.Asans)) { relireSans += c.relire; nSans += c.neuf + c.relire + c.faux; console.log(`  ·· sans filigrane ${n.padEnd(20)} neuf ${c.neuf} · relire ${c.relire}`); }
  const st = (l) => { const v = l.map((x) => Number(x.sync) || 0).sort((a, b) => a - b); return v.length ? { n: v.length, min: v[0], med: v[v.length >> 1], max: v[v.length - 1] } : { n: 0 }; };
  console.log(`— T : synchronisation (seuil de trace ${SEUIL_TRACE}) · photos VRM manquées ${JSON.stringify(st(res.T.manquees))} · sans marque ${JSON.stringify(st(res.T.sans))} · autre clé ${JSON.stringify(st(res.T.autre))}`);
  console.log(`  annonces VRM « neuf » (faux nouveau N°) : ${neufVrm}/${nA} · à relire : ${relireVrm} · annonces sans filigrane à relire (attente) : ${relireSans}/${nSans}`);
  console.log('— M : la vignette des e-mails de Vinted');
  const vSure = Object.entries(res.M).filter(([n]) => Number(n.slice(1, 4)) >= VIGNETTE_SURE);
  for (const [n, c] of Object.entries(res.M)) console.log(`  ${Number(n.slice(1, 4)) >= VIGNETTE_SURE ? (c.lus === c.total ? '✅' : '❌') : '··'} ${n.padEnd(22)} ${c.lus}/${c.total} (${pct(c.lus, c.total)} %)${c.faux ? ' · FAUX ' + c.faux : ''}`);
  console.log(`— F : ${res.faux} faux (sans filigrane ${res.sansTotal}, autre clé ${res.autreTotal}, identiques ${res.identiques.justes}/${res.identiques.total})`);
  if (res.erreurs.length) console.log(res.erreurs.slice(0, 10).join('\n'));
  const vert = neufVrm === 0 && res.faux === 0 && res.identiques.justes === res.identiques.total && vSure.every(([, c]) => c.lus === c.total) && !Object.keys(res.photoAutre).length;
  if (!MUT) fs.writeFileSync(SORTIE || path.join(RACINE, 'docs', 'passation', '2026-12-11-studio-marque-100.resultat.json'), JSON.stringify({ cle: GRAINE || 'hasard', articles: NA, photos: NA * 3, S: res.S, totalS: [lS, tS], M: res.M, vignetteSure: VIGNETTE_SURE, faux: res.faux, sans: res.sansTotal, autre: res.autreTotal, identiques: res.identiques, photoExacte: [res.photoJuste, res.photoTotal], annonces: res.A, annoncesSans: res.Asans, neufVrm, relireVrm, relireSans, nSans, trace: { seuil: SEUIL_TRACE, manquees: st(res.T.manquees), sans: st(res.T.sans), autre: st(res.T.autre) }, photoAucune: res.photoRien, photoAutre: res.photoAutre }, null, 1));
  console.log(vert ? `studio-marque-100${MUT ? ' (mutation ' + MUT + ')' : ''} : VERT` : `studio-marque-100${MUT ? ' (mutation ' + MUT + ')' : ''} : ROUGE`);
  process.exit(vert ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
