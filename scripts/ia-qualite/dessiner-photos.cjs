#!/usr/bin/env node
// Banc qualité IA — LES PHOTOS DESSINÉES (22 déc. 2026). Aucune photo réelle, aucun logo : chaque article est dessiné ici en
// SVG (formes simples), la marque n'apparaît qu'en TEXTE sur une étiquette cousue dessinée. Rendu en JPEG 640 px par le
// Chromium du banc (/opt/pw-browsers/chromium), écrit dans scripts/ia-qualite/photos/<id>-<n>.jpg.
// Relancer : node scripts/ia-qualite/dessiner-photos.cjs (les JPEG sont versionnés : le banc ne redessine rien).
const fs = require('fs'), path = require('path');
const ICI = __dirname;
const CAS = JSON.parse(fs.readFileSync(path.join(ICI, 'cas-annonces.json'), 'utf8')).cas;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;');
// Une couleur plus sombre (contours, ombres).
function sombre(hex, k = 0.6) {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (x) => Math.max(0, Math.min(255, Math.round(x * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const FORMES = {
  basket: (c) => `<path d="M90 380 Q100 300 190 290 L300 250 Q360 240 400 300 Q470 330 540 350 Q570 360 560 400 L560 420 L90 420 Z" fill="${c}" stroke="${sombre(c)}" stroke-width="6"/>
    <rect x="85" y="418" width="480" height="34" rx="12" fill="#f5f5f5" stroke="#999" stroke-width="4"/>
    <path d="M220 300 L330 280 M230 320 L340 300 M240 340 L350 320" stroke="${sombre(c, 0.4)}" stroke-width="6"/>`,
  botte: (c) => `<path d="M230 110 L370 110 L380 360 Q470 370 520 400 L520 440 L210 440 L220 300 Z" fill="${c}" stroke="${sombre(c)}" stroke-width="6"/>
    <rect x="205" y="436" width="320" height="26" rx="8" fill="${sombre(c, 0.4)}"/>`,
  tshirt: (c) => `<path d="M220 120 L280 100 Q320 130 360 100 L420 120 L520 190 L470 250 L430 220 L430 520 L210 520 L210 220 L170 250 L120 190 Z" fill="${c}" stroke="${sombre(c, c === '#ffffff' ? 0.75 : 0.6)}" stroke-width="6"/>`,
  sweat: (c) => `<path d="M215 120 L285 100 Q320 125 355 100 L425 120 L540 260 L490 300 L430 240 L430 520 L210 520 L210 240 L150 300 L100 260 Z" fill="${c}" stroke="${sombre(c)}" stroke-width="6"/>
    <rect x="210" y="490" width="220" height="30" fill="${sombre(c, 0.8)}"/>`,
  capuche: (c) => `<path d="M215 140 Q320 30 425 140 L540 270 L490 310 L430 250 L430 520 L210 520 L210 250 L150 310 L100 270 Z" fill="${c}" stroke="${sombre(c, c === '#121212' ? 2.5 : 0.6)}" stroke-width="6"/>
    <path d="M270 150 Q320 90 370 150 Q320 200 270 150 Z" fill="${sombre(c, 0.5)}"/>
    <rect x="250" y="330" width="140" height="70" rx="10" fill="${sombre(c, 0.85)}" stroke="${sombre(c, 0.5)}" stroke-width="3"/>`,
  jean: (c) => `<path d="M230 90 L410 90 L440 540 L345 540 L320 250 L295 540 L200 540 Z" fill="${c}" stroke="${sombre(c, c === '#1b1b1b' ? 2.5 : 0.6)}" stroke-width="6"/>
    <rect x="230" y="90" width="180" height="26" fill="${sombre(c, 0.8)}"/>`,
  robe: (c) => `<path d="M270 90 L370 90 L390 200 L480 540 L160 540 L250 200 Z" fill="${c}" stroke="${sombre(c)}" stroke-width="6"/>
    <path d="M250 200 L390 200" stroke="${sombre(c, 0.5)}" stroke-width="8"/>`,
  jupe: (c) => `<path d="M240 160 L400 160 L470 460 L170 460 Z" fill="${c}" stroke="${sombre(c, 2.5)}" stroke-width="6"/>
    <rect x="240" y="150" width="160" height="22" fill="${sombre(c, 2)}"/>`,
  sac: (c) => `<path d="M250 230 Q320 100 390 230" fill="none" stroke="${sombre(c)}" stroke-width="16"/>
    <rect x="170" y="230" width="300" height="230" rx="26" fill="${c}" stroke="${sombre(c)}" stroke-width="6"/>
    <rect x="300" y="300" width="40" height="22" rx="4" fill="#c9a227"/>`,
  casquette: (c) => `<path d="M170 330 Q190 170 330 160 Q460 170 470 330 Z" fill="${c}" stroke="${sombre(c, 3)}" stroke-width="6"/>
    <path d="M440 320 Q560 320 590 360 Q520 380 430 350 Z" fill="${sombre(c, 1.6)}" stroke="${sombre(c, 3)}" stroke-width="5"/>`,
  doudoune: (c) => `<path d="M215 120 L285 100 Q320 125 355 100 L425 120 L540 270 L490 310 L430 250 L430 530 L210 530 L210 250 L150 310 L100 270 Z" fill="${c}" stroke="${sombre(c, 2.2)}" stroke-width="6"/>
    <path d="M210 200 L430 200 M210 280 L430 280 M210 360 L430 360 M210 440 L430 440" stroke="${sombre(c, 2)}" stroke-width="5"/>
    <path d="M320 110 L320 530" stroke="#cfcfcf" stroke-width="6"/>`,
};
// L'étiquette cousue : un rectangle blanc, la marque en capitales, la taille dessous. Placée sur l'article (en bas à droite).
function etiquette(e) {
  if (!e) return '';
  const l = Math.max(150, 18 * Math.max(e.marque.length, e.taille.length) + 40);
  return `<g transform="translate(${600 - l - 30} 480)">
    <rect width="${l}" height="120" rx="6" fill="#ffffff" stroke="#444" stroke-width="3"/>
    <rect x="8" y="8" width="${l - 16}" height="104" rx="4" fill="none" stroke="#bbb" stroke-dasharray="6 5" stroke-width="2"/>
    <text x="${l / 2}" y="55" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="32" text-anchor="middle" fill="#111">${esc(e.marque)}</text>
    <text x="${l / 2}" y="95" font-family="Arial, Helvetica, sans-serif" font-size="28" text-anchor="middle" fill="#222">${esc(e.taille)}</text></g>`;
}
const tache = () => '<ellipse cx="330" cy="330" rx="34" ry="22" fill="#8d6e63" opacity="0.85"/><ellipse cx="350" cy="340" rx="14" ry="10" fill="#6d4c41" opacity="0.8"/>';
function svgDe(p) {
  const corps = (FORMES[p.forme] || FORMES.tshirt)(p.couleur);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
    <rect width="640" height="640" fill="#e9e6e0"/><ellipse cx="320" cy="560" rx="260" ry="30" fill="#d6d2ca"/>
    ${corps}${p.tache ? tache() : ''}${etiquette(p.etiquette)}</svg>`;
}

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (_) { console.error('playwright absent : npm ci'); process.exit(1); }
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const page = await nav.newPage({ viewport: { width: 640, height: 640 } });
  const dossier = path.join(ICI, 'photos'); fs.mkdirSync(dossier, { recursive: true });
  let n = 0;
  for (const c of CAS) {
    for (let i = 0; i < c.photos.length; i++) {
      await page.setContent(`<html><body style="margin:0">${svgDe(c.photos[i])}</body></html>`);
      await page.screenshot({ path: path.join(dossier, `${c.id}-${i + 1}.jpg`), type: 'jpeg', quality: 78, clip: { x: 0, y: 0, width: 640, height: 640 } });
      n++;
    }
  }
  await nav.close();
  console.log(`${n} photos dessinées dans ${path.relative(process.cwd(), dossier)}`);
})();
