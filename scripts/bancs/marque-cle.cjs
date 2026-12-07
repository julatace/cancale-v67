// ════════════════════════════════════════════════════════════════════════════
//  BANC — LA MARQUE D'IDENTIFICATION PAR VENDEUR (1er déc. 2026, lot etagere-a-poster) — src/enAttente/filigraneCle.js
//  EXÉCUTÉE dans un vrai Chromium (canvas, JPEG du navigateur). Jeu INVENTÉ : 8 « photos » procédurales (studio, texturé,
//  sol ; portrait 3:4 et paysage 4:3), deux VENDEURS inventés (deux clés de 32 octets tirées au hasard).
//  Mesures :
//    R  lecture par transformation : JPEG 60 / 70 / 80 / 85 % × grand côté 800 / 1280 · recadrage 5 % (chaque bord) puis
//       1280 JPEG 75 % · recadrage 5 % seul · double passage (1280 JPEG 80 % puis 800 JPEG 70 %) ;
//    F  faux positifs : les mêmes photos SANS marque, et les photos du vendeur A lues avec la clé du vendeur B ⇒ 0 ;
//    V  qualité : PSNR ≥ 38 dB et SSIM ≥ 0,98 (version 2 : la marque suit la texture) ; une capture côte à côte (docs/design/avant-apres/marque-cle-cote-a-cote.jpg) ;
//    S  aucun motif commun : corrélation des signaux (marquée − originale) de A et B sur la même photo ≈ 0 (|r| < 0,15, écart-type attendu 1/√D) ; la
//       moyenne des signaux de 16 vendeurs garde ≈ 1/16 de l'énergie d'un signal (< 0,15 : rien de commun ne s'additionne) ;
//    I  identifiants : 2 000 tirés, aucun suivant (écart 1), corrélation rang ↔ valeur ≈ 0 ;
//    M  fichiers : marqué et non marqué passés par le MÊME encodeur ⇒ mêmes segments (APPn), mêmes tables de quantification,
//       aucun octet « VRM », aucune métadonnée ajoutée.
//  `--mutation=cle` : la forme du signal ne dépend plus de la clé ⇒ S doit rougir. `--mutation=somme` : somme de contrôle
//  retirée ⇒ F doit rougir. Lancer : node scripts/bancs/marque-cle.cjs (lourd : via le créneau partagé).
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let src = fs.readFileSync(path.join(RACINE, 'src/enAttente/filigraneCle.js'), 'utf8').replace(/^export /gm, '');
if (MUT === 'cle') src = src.replace("if (!cleValide(cle)) return null;\n  if (_formes.has(cle))", "if (!cleValide(cle)) return null;\n  cle = '0'.repeat(64);\n  if (_formes.has(cle))");
// (2 déc., marque-irreprochable) version 2 : la somme de 40 bits et le seuil de synchro retirés.
if (MUT === 'somme') src = src.replace('  if (!idValide(id)) return null;\n  const [h1, h2] = macCle(f, id);', '  if (!idValide(id)) return null;\n  return id;\n  const [h1, h2] = macCle(f, id);').replace('if (!(p.rho >= SEUIL_SYNC_CLE)) return null;', '');
const MUTN = MUT ? 2 : 0;   // une mutation n'a besoin que de 2 photos pour rougir
const CLES = Array.from({ length: 16 }, () => crypto.randomBytes(32).toString('hex'));

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  const page = await nav.newPage();
  page.on('console', (m) => { if (/^photo /.test(m.text())) process.stderr.write(m.text() + '\n'); });
  await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
  await page.addScriptTag({ content: src + '\nwindow.F = { poserMarqueCle, lireMarqueCle, nouvelId, formeDe };' });
  const res = await page.evaluate(async ([CLES, MUTN]) => {
    const F = window.F;
    let graine = 11; const rnd = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
    const photo = (k) => {
      const paysage = k % 4 === 3, w = paysage ? 1600 : (k % 2 ? 1200 : 1500), h = paysage ? 1200 : Math.round(w * 4 / 3);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
      const fond = k % 3;   // 0 studio clair, 1 texturé, 2 sol
      const gr = g.createLinearGradient(0, 0, 0, h);
      if (fond === 0) { gr.addColorStop(0, '#f4f4f2'); gr.addColorStop(1, '#e6e5e1'); }
      else if (fond === 1) { gr.addColorStop(0, `hsl(${rnd() * 360},20%,55%)`); gr.addColorStop(1, `hsl(${rnd() * 360},25%,35%)`); }
      else { gr.addColorStop(0, '#b9a58a'); gr.addColorStop(1, '#7d6a52'); }
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      if (fond) for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() * 255 | 0},${rnd() * 255 | 0},${rnd() * 255 | 0},${0.05 + rnd() * 0.1})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 30, 2 + rnd() * 30); }
      // La « chaussure » : une semelle, une tige, des lacets, un logo.
      const cx = w * (0.35 + rnd() * 0.3), cy = h * (0.45 + rnd() * 0.2), L = Math.min(w, h) * (0.55 + rnd() * 0.2);
      g.save(); g.translate(cx, cy); g.rotate((rnd() - 0.5) * 0.6);
      g.fillStyle = '#fafafa'; g.beginPath(); g.ellipse(0, L * 0.18, L * 0.5, L * 0.09, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = `hsl(${rnd() * 360},${40 + rnd() * 40}%,${30 + rnd() * 40}%)`; g.beginPath(); g.moveTo(-L * 0.48, L * 0.15); g.quadraticCurveTo(-L * 0.4, -L * 0.25, L * 0.05, -L * 0.28); g.quadraticCurveTo(L * 0.3, -L * 0.1, L * 0.5, L * 0.12); g.closePath(); g.fill();
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`; g.fillRect((rnd() - 0.5) * L * 0.9, (rnd() - 0.6) * L * 0.4, 2, 2); }
      g.strokeStyle = '#fff'; g.lineWidth = L * 0.012; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-L * 0.05 + i * L * 0.04, -L * 0.22); g.lineTo(L * 0.02 + i * L * 0.04, -L * 0.12); g.stroke(); }
      g.restore();
      return c;
    };
    const jpeg = (c0, q) => new Promise((ok) => { const c = c0.toBlob ? c0 : dessin(c0, c0.naturalWidth, c0.naturalHeight); c.toBlob((b) => { const u = URL.createObjectURL(b); const i = new Image(); i.onload = () => ok(i); i.src = u; }, 'image/jpeg', q); });
    const dessin = (src, w, h, sx = 0, sy = 0, sw = null, sh = null) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, sx, sy, sw || src.width || src.naturalWidth, sh || src.height || src.naturalHeight, 0, 0, w, h); return c; };
    const taille = (im, court) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = court / Math.min(W, H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const carre = (im, r) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; let cw = W, ch = Math.round(W / r); if (ch > H) { ch = H; cw = Math.round(H * r); } return dessin(im, cw, ch, (W - cw) / 2, (H - ch) / 2, cw, ch); };
    const grand = (im, L) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = L / Math.max(W, H); return dessin(im, Math.round(W * k), Math.round(H * k)); };
    const rogne = (im, p) => { const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, cx = Math.round(W * p), cy = Math.round(H * p); return dessin(im, W - 2 * cx, H - 2 * cy, cx, cy, W - 2 * cx, H - 2 * cy); };
    const octets = (im) => { const c = im.getContext ? im : dessin(im, im.naturalWidth, im.naturalHeight); return { d: c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; };
    const lire = (im, cle) => { const o = octets(im); return F.lireMarqueCle(o.d, o.w, o.h, cle); };
    const blobDe = (c, q) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
    const T = {};
    for (const q of [0.6, 0.7, 0.8, 0.85]) for (const L of [800, 1280]) T[`jpeg${Math.round(q * 100)}-${L}`] = async (m) => jpeg(grand(m, L), q);
    T['rogne5-1280-jpeg75'] = async (m) => jpeg(grand(rogne(m, 0.05), 1280), 0.75);
    T['rogne5-jpeg85'] = async (m) => jpeg(rogne(m, 0.05), 0.85);
    T['double-1280-800'] = async (m) => jpeg(grand(await jpeg(grand(m, 1280), 0.8), 800), 0.7);
    const out = { t: {}, faux: 0, sans: 0, autreCle: 0, psnr: [], ssim: [], corr: [], energie: null, meta: null, erreurs: [] };
    const A = CLES[0], B = CLES[1];
    const N = MUTN || 8;
    const signal = (o, d) => { const s = new Float32Array(o.length / 4); for (let i = 0; i < s.length; i++) s[i] = (0.299 * (d[i * 4] - o[i * 4]) + 0.587 * (d[i * 4 + 1] - o[i * 4 + 1]) + 0.114 * (d[i * 4 + 2] - o[i * 4 + 2])); return s; };
    const corr = (a, b) => { let sa = 0, sb = 0, n = a.length; for (let i = 0; i < n; i++) { sa += a[i]; sb += b[i]; } sa /= n; sb /= n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { const x = a[i] - sa, y = b[i] - sb; c += x * y; va += x * x; vb += y * y; } return c / Math.sqrt(va * vb || 1); };
    for (let k = 0; k < N; k++) {
      const brut = photo(k), W = brut.width, H = brut.height;
      const o = brut.getContext('2d').getImageData(0, 0, W, H).data;
      const id = F.nouvelId(new Set(), rnd);
      const marque = (cle, idm) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(brut, 0, 0); const d = g.getImageData(0, 0, W, H); F.poserMarqueCle(d.data, W, H, { cle, id: idm }); g.putImageData(d, 0, 0); return { c, d: d.data }; };
      const mA = marque(A, id), mB = marque(B, id);
      // V : PSNR / SSIM (luminance, fenêtres 8 × 8).
      let se = 0; const la = new Float32Array(W * H), lb = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) { la[i] = 0.299 * o[i * 4] + 0.587 * o[i * 4 + 1] + 0.114 * o[i * 4 + 2]; lb[i] = 0.299 * mA.d[i * 4] + 0.587 * mA.d[i * 4 + 1] + 0.114 * mA.d[i * 4 + 2]; se += (la[i] - lb[i]) ** 2; }
      out.psnr.push(10 * Math.log10(255 * 255 / (se / (W * H))));
      let ss = 0, ns = 0; const C1 = 6.5025, C2 = 58.5225;
      for (let y = 0; y + 8 <= H; y += 8) for (let x = 0; x + 8 <= W; x += 8) { let ma = 0, mb = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { ma += la[(y + yy) * W + x + xx]; mb += lb[(y + yy) * W + x + xx]; } ma /= 64; mb /= 64; let va = 0, vb = 0, cv = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { const a = la[(y + yy) * W + x + xx] - ma, b = lb[(y + yy) * W + x + xx] - mb; va += a * a; vb += b * b; cv += a * b; } va /= 63; vb /= 63; cv /= 63; ss += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2)); ns++; }
      out.ssim.push(ss / ns);
      // S : la marque de A et celle de B, même photo, même identifiant : sans rapport.
      out.corr.push(corr(signal(o, mA.d), signal(o, mB.d)));
      if (k === 0) {
        // S : 16 vendeurs ⇒ énergie de la moyenne des signaux / énergie moyenne d'un signal.
        const sigs = CLES.map((c) => signal(o, marque(c, id).d));
        const moy = new Float32Array(sigs[0].length); for (const s of sigs) for (let i = 0; i < s.length; i++) moy[i] += s[i] / sigs.length;
        const en = (s) => { let e = 0; for (let i = 0; i < s.length; i++) e += s[i] * s[i]; return e / s.length; };
        out.energie = en(moy) / (sigs.reduce((a, s) => a + en(s), 0) / sigs.length);
        // M : même encodeur, marquée / pas marquée.
        const bm = new Uint8Array(await (await blobDe(mA.c, 0.84)).arrayBuffer()), bo = new Uint8Array(await (await blobDe(brut, 0.84)).arrayBuffer());
        const segments = (b) => { const s = [], dqt = []; let i = 2; while (i + 4 < b.length && b[i] === 0xFF) { const m = b[i + 1], L = (b[i + 2] << 8) | b[i + 3]; s.push(m.toString(16)); if (m === 0xDB) dqt.push(Array.from(b.slice(i + 4, i + 2 + L)).join(',')); if (m === 0xDA) break; i += 2 + L; } return { s: s.join(' '), dqt: dqt.join('|') }; };
        const vrm = (b) => { const t = new TextDecoder('latin1').decode(b); return /VRM/i.test(t); };
        const sm = segments(bm), so = segments(bo);
        out.meta = { memeSegments: sm.s === so.s, segments: sm.s, memesTables: sm.dqt === so.dqt && sm.dqt.length > 0, vrmMarquee: vrm(bm), vrmOriginale: vrm(bo), exif: /\be1\b/.test(sm.s) };
        // La capture côte à côte (photo entière, puis un détail à 100 %).
        const cc = document.createElement('canvas'); const ww = 600, hh = Math.round(600 * H / W); cc.width = ww * 2 + 12; cc.height = hh + 12 + 300; const g = cc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cc.width, cc.height);
        g.drawImage(brut, 0, 0, ww, hh); g.drawImage(mA.c, ww + 12, 0, ww, hh);
        g.drawImage(brut, W / 2 - 150, H / 2 - 150, 300, 300, 0, hh + 12, 300, 300); g.drawImage(mA.c, W / 2 - 150, H / 2 - 150, 300, 300, ww + 12, hh + 12, 300, 300);
        out.cote = cc.toDataURL('image/jpeg', 0.9);
      }
      console.log('photo ' + (k + 1) + '/' + N);
      const sortie = await jpeg(mA.c, 0.84), sansMarque = await jpeg(brut, 0.84);
      for (const [nom, f] of Object.entries(T)) {
        const c = out.t[nom] || (out.t[nom] = { lus: 0, total: 0, faux: 0 });
        const im = await f(sortie);
        const r = lire(im, A); c.total++;
        if (r.etat === 'lu' && r.id === id) c.lus++; else if (r.etat === 'lu') { c.faux++; out.faux++; out.erreurs.push(nom + ' lu ' + r.id + ' au lieu de ' + id); }
        const rb = lire(im, B); if (rb.etat === 'lu') { out.autreCle++; out.erreurs.push(nom + ' lu avec la clé de B'); }
        if (nom === 'jpeg80-1280' || nom === 'rogne5-1280-jpeg75') { const r0 = lire(await f(sansMarque), A); out.sans++; if (r0.etat === 'lu') { out.faux++; out.erreurs.push(nom + ' SANS marque lu ' + r0.id); } }
      }
    }
    return out;
  }, [CLES, MUTN]);
  await nav.close();
  // I : 2 000 identifiants (Node, même règle).
  const Fm = await import(require('url').pathToFileURL(path.join(RACINE, 'src/enAttente/filigraneCle.js')).href);
  const ids = []; const pris = new Set(); for (let i = 0; i < 2000; i++) { const x = Fm.nouvelId(pris); pris.add(x); ids.push(x); }
  const suivants = ids.slice(1).filter((x, i) => Math.abs(x - ids[i]) === 1).length;
  const rg = (() => { const n = ids.length, mi = (n - 1) / 2, mv = ids.reduce((a, b) => a + b, 0) / n; let c = 0, va = 0, vb = 0; ids.forEach((v, i) => { c += (i - mi) * (v - mv); va += (i - mi) ** 2; vb += (v - mv) ** 2; }); return c / Math.sqrt(va * vb); })();
  const pct = (a, b) => Math.round(1000 * a / b) / 10;
  let lusT = 0, totT = 0; let ko = 0;
  const dit = (c, m) => { if (!c) ko++; console.log((c ? 'VERT  ' : 'ROUGE ') + m); };
  console.log('transformation              lus/total   %');
  for (const [k, c] of Object.entries(res.t)) { lusT += c.lus; totT += c.total; console.log(k.padEnd(26), String(c.lus + '/' + c.total).padStart(9), String(pct(c.lus, c.total)).padStart(6), c.faux ? ' FAUX ' + c.faux : ''); }
  const min = (l) => Math.min(...l), max = (l) => Math.max(...l);
  dit(lusT / totT >= 0.95, `R lecture ${lusT}/${totT} = ${pct(lusT, totT)} % (≥ 95 %)`);
  dit(res.faux === 0 && res.autreCle === 0, `F faux positifs : ${res.faux} (dont ${res.sans} lectures sans marque) · lus avec la clé d'un autre vendeur : ${res.autreCle}`);
  dit(min(res.psnr) >= 38 && min(res.ssim) >= 0.98, `V PSNR min ${min(res.psnr).toFixed(1)} dB · SSIM min ${min(res.ssim).toFixed(4)}`);
  // (2 déc., version 2) la tuile répète D ≥ 256 cases : deux signaux INDÉPENDANTS ont une corrélation d'écart-type ≈ 1/√D ≈ 0,06 —
  // le seuil de 0,05 était sous un seul écart-type ; 0,15 (≈ 2,5 écarts-types) ; la même clé partout donne |r| ≈ 1.
  dit(max(res.corr.map(Math.abs)) < 0.15 && res.energie < 0.15, `S corrélation A↔B max |r| = ${max(res.corr.map(Math.abs)).toFixed(4)} · énergie de la moyenne de 16 vendeurs = ${res.energie.toFixed(3)} (indépendants ≈ 0,0625)`);
  dit(suivants === 0 && Math.abs(rg) < 0.08, `I identifiants : ${suivants} suivant(s) sur 2 000 · corrélation rang ↔ valeur ${rg.toFixed(3)}`);
  const m = res.meta || {};
  dit(m.memeSegments && m.memesTables && !m.vrmMarquee && !m.vrmOriginale && !m.exif, `M fichiers : mêmes segments (${m.segments}), mêmes tables de quantification, aucun « VRM », aucun EXIF ajouté`);
  if (res.erreurs.length) console.log(res.erreurs.slice(0, 8).join('\n'));
  if (!MUT && res.cote) { const dos = path.join(RACINE, 'docs/design/avant-apres'); fs.mkdirSync(dos, { recursive: true }); fs.writeFileSync(path.join(dos, 'marque-cle-cote-a-cote.jpg'), Buffer.from(res.cote.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(__dirname, 'marque-cle.resultat.json'), JSON.stringify({ t: res.t, lecture: pct(lusT, totT), faux: res.faux, autreCle: res.autreCle, psnrMin: min(res.psnr), ssimMin: min(res.ssim), corrMax: max(res.corr.map(Math.abs)), energie16: res.energie, idsSuivants: suivants, rangValeur: rg, meta: m }, null, 1)); }
  if (MUT) { console.log(ko ? `MUTATION ${MUT} : ${ko} rouge(s) ⇒ le banc sait échouer` : `MUTATION ${MUT} : tout vert — le banc ne prouve rien`); process.exit(ko ? 0 : 1); }
  console.log(ko ? `\n${ko} rouge(s)` : '\nmarque-cle : tout est vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
