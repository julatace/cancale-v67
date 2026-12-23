#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// BANC — LES PHOTOS DE L'ANNONCE COMPLÈTE (22 déc., annonce-complete). Le VRAI src/serie/traitement.js (`traiterPhoto`, esbuild)
// dans Chromium, sur DIX photos FICTIVES dessinées ici (formes et motifs inventés, aucune vraie photo) : penchées, décentrées,
// sombres. Pour chacune, la sortie ATTENDUE :
//   · redressée (l'angle rendu ≈ − l'inclinaison dessinée, à 1,5° près ; une photo droite reste droite) ;
//   · au format (4:5 par défaut, carré au choix) ;
//   · recadrée sur l'article (son centre près du centre, il occupe une bonne part du cadre) ;
//   · l'objet jamais changé : sa teinte moyenne garde sa couleur (aucune couleur changée).
// Et une PLANCHE avant / après (PNG) pour la regarder : `PLANCHE=<chemin>` (sinon dans le dossier temporaire).
// Échoue sur le code d'avant (cadre 3:4 fixe, ni redressement ni recadrage). `--mutation=<nom>` : la mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'); const path = require('path'); const os = require('os');
require('./_garde-reseau.cjs');   // (23 déc., train app 6) la garde réseau, chargée par le banc lui-même (audit-garde-bancs G1)
const R = path.resolve(__dirname, '..', '..');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const { chromium } = require(path.join(R, 'node_modules', 'playwright'));
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const MUTATIONS = {
  'sans-redresser': ['src/serie/cadrage.js', 'export const ANGLE_MIN = 0.8;', 'export const ANGLE_MIN = 99;'],
  'sans-recadrer': ['src/serie/traitement.js', "  if (!reglage || reglage.recadrer !== false) {", "  if (false) {"],
  'format-fixe': ['src/serie/traitement.js', "  const ratio = FORMATS[reglage && reglage.format] || FORMATS[FORMAT_DEFAUT];", "  const ratio = 3 / 4;"],
};
const JEUX = [
  { nom: 'baskets penchées +6°', forme: 'basket', couleur: '#d23c3c', angle: 6, dx: 0, dy: 0 },
  { nom: 'pull penché −8°', forme: 'pull', couleur: '#2f5d9e', angle: -8, dx: 0, dy: 0 },
  { nom: 'sac décentré', forme: 'sac', couleur: '#2b2b2b', angle: 0, dx: 0.22, dy: 0.15 },
  { nom: 'jean penché +4°, décentré', forme: 'jean', couleur: '#3a5a86', angle: 4, dx: -0.18, dy: 0 },
  { nom: 't-shirt droit, petit', forme: 'tshirt', couleur: '#2f8f5b', angle: 0, dx: 0, dy: 0, petit: true },
  { nom: 'bottines penchées −5°', forme: 'basket', couleur: '#6b4a2e', angle: -5, dx: 0.1, dy: -0.1 },
  { nom: 'robe penchée +10°', forme: 'robe', couleur: '#b84d8a', angle: 10, dx: 0, dy: 0 },
  { nom: 'casquette décentrée, sombre', forme: 'sac', couleur: '#c9a227', angle: 0, dx: -0.2, dy: 0.2, sombre: true },
  { nom: 'veste penchée −3°', forme: 'pull', couleur: '#4e6b3c', angle: -3, dx: 0.05, dy: 0.05 },
  { nom: 'baskets droites, carré', forme: 'basket', couleur: '#e6e6e6', angle: 0, dx: 0, dy: 0, format: '1:1' },
];

async function paquet() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-annonce-photos-'));
  const entree = path.join(dir, 'e.js');
  fs.writeFileSync(entree, `import { traiterPhoto } from ${JSON.stringify(path.join(R, 'src', 'serie', 'traitement.js'))}; window.__traiter = traiterPhoto;`);
  const m = MUT ? MUTATIONS[MUT] : null;
  const r = await esbuild.build({ entryPoints: [entree], bundle: true, format: 'iife', write: false, logLevel: 'silent', define: { 'import.meta.url': '"http://banc.invalid/"' },
    plugins: [{ name: 'm', setup(b) {
      b.onResolve({ filter: /App\.jsx$/ }, () => ({ path: 'app', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const SUPABASE_URL = ""; export const sbAuth = () => ({});', loader: 'js' }));
      if (m) b.onLoad({ filter: new RegExp(path.basename(m[0]).replace('.', '\\.') + '$') }, (a) => {
        if (!a.path.endsWith(m[0].split('/').join(path.sep))) return undefined;
        const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(m[1])) throw new Error('mutation introuvable : ' + MUT);
        return { contents: s.replace(m[1], m[2]), loader: 'js' };
      });
    } }] });
  return r.outputFiles[0].text;
}

(async () => {
  const code = await paquet();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const page = await nav.newPage();
  await page.setContent('<!doctype html><html><body style="margin:0;background:#fff"></body></html>');
  await page.evaluate(() => { window.__vrmSerieSansWorker = true; });
  await page.addScriptTag({ content: code });
  const res = await page.evaluate(async (JEUX) => {
    const W = 1000, H = 800;
    // Une photo fictive : un fond clair un peu bruité, une ombre douce, l'article (forme inventée + motif), penché et décalé.
    const dessiner = (j) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, j.sombre ? '#8d8a85' : '#efece6'); g.addColorStop(1, j.sombre ? '#7a7670' : '#e2ded6'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * 0.04})`; x.fillRect(rnd() * W, rnd() * H, 2, 2); }
      const k = j.petit ? 0.45 : 0.7; const bw = W * 0.55 * k / 0.7, bh = H * 0.62 * k / 0.7;
      x.save(); x.translate(W / 2 + j.dx * W, H / 2 + j.dy * H); x.rotate(j.angle * Math.PI / 180);
      x.fillStyle = j.couleur; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 4;
      const corps = () => {
        x.beginPath();
        if (j.forme === 'basket') { x.moveTo(-bw / 2, bh * 0.1); x.lineTo(-bw / 2, -bh * 0.2); x.lineTo(-bw * 0.1, -bh * 0.3); x.lineTo(bw * 0.2, -bh * 0.05); x.lineTo(bw / 2, bh * 0.05); x.lineTo(bw / 2, bh * 0.3); x.lineTo(-bw / 2, bh * 0.3); x.closePath(); }
        else if (j.forme === 'pull' || j.forme === 'tshirt') { x.moveTo(-bw * 0.3, -bh / 2); x.lineTo(bw * 0.3, -bh / 2); x.lineTo(bw / 2, -bh * 0.25); x.lineTo(bw * 0.38, -bh * 0.1); x.lineTo(bw * 0.3, -bh * 0.2); x.lineTo(bw * 0.3, bh / 2); x.lineTo(-bw * 0.3, bh / 2); x.lineTo(-bw * 0.3, -bh * 0.2); x.lineTo(-bw * 0.38, -bh * 0.1); x.lineTo(-bw / 2, -bh * 0.25); x.closePath(); }
        else if (j.forme === 'jean') { x.moveTo(-bw * 0.3, -bh / 2); x.lineTo(bw * 0.3, -bh / 2); x.lineTo(bw * 0.32, bh / 2); x.lineTo(bw * 0.05, bh / 2); x.lineTo(0, -bh * 0.1); x.lineTo(-bw * 0.05, bh / 2); x.lineTo(-bw * 0.32, bh / 2); x.closePath(); }
        else if (j.forme === 'robe') { x.moveTo(-bw * 0.15, -bh / 2); x.lineTo(bw * 0.15, -bh / 2); x.lineTo(bw * 0.2, -bh * 0.1); x.lineTo(bw * 0.4, bh / 2); x.lineTo(-bw * 0.4, bh / 2); x.lineTo(-bw * 0.2, -bh * 0.1); x.closePath(); }
        else { x.rect(-bw * 0.4, -bh * 0.3, bw * 0.8, bh * 0.6); }
      };
      x.save(); x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = 30; x.shadowOffsetY = 12; corps(); x.fill(); x.restore();
      corps(); x.fill(); x.stroke();
      // Le motif (lignes parallèles à l'article : ce que le redressement lit), dans la forme.
      x.save(); corps(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 6; for (let yy = -bh; yy < bh; yy += 26) { x.beginPath(); x.moveTo(-bw, yy); x.lineTo(bw, yy); x.stroke(); } x.restore();
      x.restore();
      return c.toDataURL('image/jpeg', 0.92);
    };
    const charger = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = src; });
    // La part « article » d'une image : ce qui s'éloigne de la couleur du bord ; sa boîte, son centre, sa teinte moyenne.
    const mesurer = async (src) => {
      const im = await charger(src); const w = 200, h = Math.round(200 * im.height / im.width);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h).data; const bord = [0, 0, 0]; let nb = 0;
      for (let i = 0; i < w; i++) for (const j of [0, h - 1]) { const p = (j * w + i) * 4; bord[0] += d[p]; bord[1] += d[p + 1]; bord[2] += d[p + 2]; nb++; }
      for (let k = 0; k < 3; k++) bord[k] /= nb;
      let n = 0, sx = 0, sy = 0, r = 0, g = 0, b = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (j * w + i) * 4; const dist = Math.abs(d[p] - bord[0]) + Math.abs(d[p + 1] - bord[1]) + Math.abs(d[p + 2] - bord[2]); if (dist > 90) { n++; sx += i; sy += j; r += d[p]; g += d[p + 1]; b += d[p + 2]; } }
      return { w: im.width, h: im.height, part: n / (w * h), cx: n ? sx / n / w : 0.5, cy: n ? sy / n / h : 0.5, rgb: n ? [r / n, g / n, b / n] : [0, 0, 0] };
    };
    const teinte = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 18) return null; let hh = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn); hh *= 60; return (hh + 360) % 360; };
    const out = [];
    for (const j of JEUX) {
      const avant = dessiner(j);
      const t = await window.__traiter(avant, { fondPropre: false, format: j.format || '4:5' });
      const ma = await mesurer(avant), mb = t && t.img ? await mesurer(t.img) : null;
      out.push({ nom: j.nom, j, angle: t && t.angle, format: t && t.format, avant, apres: t && t.img, ma, mb });
    }
    // La planche : avant | après, une ligne par photo.
    const L = 360, Hc = 300; const pl = document.createElement('canvas'); pl.width = L * 2 + 30; pl.height = out.length * (Hc + 34) + 10; const px = pl.getContext('2d');
    px.fillStyle = '#fff'; px.fillRect(0, 0, pl.width, pl.height); px.font = '15px sans-serif'; px.fillStyle = '#222';
    for (let i = 0; i < out.length; i++) {
      const y = 10 + i * (Hc + 34); px.fillText(out[i].nom + (out[i].angle ? `  (redressée ${(+out[i].angle).toFixed(1)}°)` : ''), 10, y + 16);
      for (const [k, src] of [[0, out[i].avant], [1, out[i].apres]]) { if (!src) continue; const im = await charger(src); const s = Math.min(L / im.width, Hc / im.height); px.drawImage(im, 10 + k * (L + 10) + (L - im.width * s) / 2, y + 26, im.width * s, im.height * s); }
    }
    for (const o of out) { delete o.avant; delete o.apres; }
    return { out, planche: pl.toDataURL('image/png'), teintes: out.map((o) => [o.ma && teinte(o.ma.rgb), o.mb && teinte(o.mb.rgb)]) };
  }, JEUX);
  await nav.close();
  const planche = process.env.PLANCHE || path.join(os.tmpdir(), 'annonce-complete-planche.png');
  fs.writeFileSync(planche, Buffer.from(res.planche.split(',')[1], 'base64'));
  const verts = []; const rouges = []; const dit = (ok, q, d) => (ok ? verts : rouges).push(q + (ok || d === undefined ? '' : ' → ' + JSON.stringify(d)));
  res.out.forEach((o, i) => {
    const attendu = -o.j.angle;
    dit(typeof o.angle === 'number' && Math.abs(o.angle - attendu) <= 1.5, `${o.nom} : redressée (${o.angle} pour ${attendu})`, o.angle);
    const ratio = o.mb ? o.mb.w / o.mb.h : 0; const vise = (o.j.format || '4:5') === '1:1' ? 1 : 0.8;
    dit(Math.abs(ratio - vise) < 0.02, `${o.nom} : au format ${o.j.format || '4:5'}`, ratio);
    // Centré sur chaque axe — sauf quand le cadre touche déjà le bord de la photo (le cadre reste DANS l'image, aucun pixel inventé) :
    // l'article doit alors s'être nettement RAPPROCHÉ du centre sur cet axe (casquette large tout en bas d'une photo paysage).
    const axe = (b, a, tol) => Math.abs(b - 0.5) < tol || Math.abs(b - 0.5) <= Math.abs(a - 0.5) - 0.05;
    dit(o.mb && axe(o.mb.cx, o.ma.cx, 0.1) && axe(o.mb.cy, o.ma.cy, 0.12), `${o.nom} : l'article au centre du cadre (ou plus près, au bord de la photo)`, o.mb && [o.ma.cx, o.ma.cy, o.mb.cx, o.mb.cy]);
    dit(o.mb && o.mb.part >= Math.min(0.25, o.ma.part * 1.3), `${o.nom} : recadrée (l'article occupe plus du cadre : ${o.ma.part.toFixed(2)} → ${o.mb && o.mb.part.toFixed(2)})`, o.mb && o.mb.part);
    const [ta, tb] = res.teintes[i];
    dit(ta == null || tb == null || Math.min(Math.abs(ta - tb), 360 - Math.abs(ta - tb)) < 12, `${o.nom} : la couleur de l'article n'est pas changée`, [ta, tb]);
  });
  for (const v of verts) console.log('  ✅ ' + v); for (const r of rouges) console.log('  ❌ ' + r);
  console.log(`\nPlanche avant / après : ${planche}`);
  console.log(`${rouges.length ? '❌' : '✅'} banc annonce-complete-photos${MUT ? ' (mutation ' + MUT + ')' : ''} : ${verts.length} verts, ${rouges.length} rouge(s)`);
  process.exit(rouges.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
