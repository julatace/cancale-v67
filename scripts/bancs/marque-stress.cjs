// ════════════════════════════════════════════════════════════════════════════
//  BANC — LA MARQUE À CLÉ À L'ÉPREUVE (2 déc. 2026, lot marque-irreprochable — Julien : « le filigrane doit être
//  irréprochable » ; « pas reconnu à part la photo quand elle est modifiée » : la PHOTO doit rester reconnue après SES retouches)
//
//  Ce que le banc mesure, sur 12 photos INVENTÉES (fond studio uni, dégradé, béton, parquet, sombre, surexposé, tissu, herbe,
//  produit avec ombre, paysage, carré, bruit de capteur — aucune donnée réelle) et deux VENDEURS inventés (clés tirées au hasard) :
//    · l'app pose la marque (la VRAIE règle, dans un vrai Chromium) et exporte le JPEG 0,84 de photos.js ;
//    · chaque CHAÎNE refait ce que la photo subit ensuite : tailles servies par les sites (valeurs documentées, voir
//      docs/passation/2026-12-02-marque-irreprochable.md), recompressions JPEG / WebP / AVIF (Pillow), recadrages jusqu'à 20 %,
//      rotations, miroir, lumière, contraste, saturation, chaleur, gamma, filtres, netteté, texte et autocollant, fond changé,
//      téléphone (HEIC → JPEG simulé), copie d'écran, doubles et triples passages, et le réglage photo de Republier refait
//      AU PIXEL PRÈS dans Chromium (le code de `photoReglee` de l'extension : filtre CSS, rotation, zoom, JPEG 0,92) ;
//    · la lecture est celle de l'extension (createImageBitmap → getImageData → lireMarqueCle) avec SA clé.
//  Par chaîne : lues justes / total, lectures FAUSSES (autre identifiant), lectures sur la photo NON marquée, lectures avec la
//  clé d'un AUTRE vendeur. Et l'invisibilité : PSNR, SSIM, grain des aplats (écart-type de la marque là où la photo est unie).
//
//  `--regle=chemin` : la règle à mesurer (par défaut src/enAttente/filigraneCle.js) — « avant » = la règle de main.
//  `--sortie=chemin.json` : le tableau. `--images=N` `--chaines=a,b` : un sous-ensemble. `--pages=3` : pages en parallèle.
//  `--captures=dossier` : les vues côte à côte (100 % et 200 %).
//  Lourd : lancer par le créneau partagé. Pillow manquant ⇒ les chaînes Pillow sont dites « non mesurées », jamais vertes.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const RACINE = path.join(__dirname, '..', '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const REGLE = path.resolve(arg('regle', path.join(RACINE, 'src/enAttente/filigraneCle.js')));
const SORTIE = arg('sortie', '');
const NB_IMAGES = Number(arg('images', 12));
const PAGES = Number(arg('pages', 3));
const FILTRE = (arg('chaines', '') || '').split(',').filter(Boolean);
const CAPTURES = arg('captures', '');
const FAUX_TOUS = Number(arg('faux-tous', 2));   // les lectures « sans marque » et « autre vendeur » : sur une image sur N (défaut 2)
const TMP = fs.mkdtempSync(path.join(process.env.MARQUE_TMP || os.tmpdir(), 'marque-stress-'));

// ── LES CHAÎNES ───────────────────────────────────────────────────────────────
// Une opération dont le nom commence par « c_ » ou « reglee » se fait dans Chromium ; les autres dans Pillow.
const F800 = [['long', 800], ['jpeg', 80]];
const REGLEE_NEUTRE = { rot: 0, bright: 1, contrast: 1, sat: 1, zoom: 1 };
const CHAINES = [
  // Les tailles servies (documentées ; voir la passation) — groupe « sites »
  ['vinted-f800', 'sites', F800],
  ['vinted-f800-q70', 'sites', [['long', 800], ['jpeg', 70]]],
  ['vinted-468x624', 'sites', [['boite', 468, 624], ['jpeg', 80]]],
  ['leboncoin-1200', 'sites', [['long', 1200], ['jpeg', 75]]],
  ['leboncoin-640-webp', 'sites', [['long', 640], ['webp', 75]]],
  ['vestiaire-w1024-webp', 'sites', [['court', 1024], ['webp', 75]]],
  ['vestiaire-carre-cadre', 'sites', [['cadre_carre'], ['long', 1024], ['jpeg', 80]]],
  ['ebay-s-l1600', 'sites', [['long', 1600], ['jpeg', 80]]],
  ['ebay-s-l500-webp', 'sites', [['long', 500], ['webp', 75]]],
  ['cdn-avif-1000', 'sites', [['long', 1000], ['avif', 50]]],
  // Recompressions
  ['jpeg50-1280', 'compression', [['long', 1280], ['jpeg', 50]]],
  ['jpeg60-1280', 'compression', [['long', 1280], ['jpeg', 60]]],
  ['jpeg90-444', 'compression', [['jpeg', 90, 0]]],
  ['webp50-1280', 'compression', [['long', 1280], ['webp', 50]]],
  ['avif35-1000', 'compression', [['long', 1000], ['avif', 35]]],
  ['navigateur-webp70', 'compression', [['c_webp', 0.7]]],
  ['double-1280-800', 'compression', [['long', 1280], ['jpeg', 80], ['long', 800], ['jpeg', 70]]],
  ['triple-1280-1000w-800', 'compression', [['long', 1280], ['jpeg', 80], ['long', 1000], ['webp', 70], ['long', 800], ['jpeg', 75]]],
  // Ses retouches : cadrage, rotation, miroir
  ['rogne-4-asym', 'retouche', [['rogne', 0.04, 0.02, 0, 0.03], ...F800]],
  ['rogne-10', 'retouche', [['rogne', 0.05, 0.05, 0.05, 0.05], ...F800]],
  ['rogne-15', 'retouche', [['rogne', 0.075, 0.075, 0.075, 0.075], ...F800]],
  ['rogne-20', 'retouche', [['rogne', 0.1, 0.1, 0.1, 0.1], ...F800]],
  ['rogne-20-coin', 'retouche', [['rogne', 0.2, 0.2, 0, 0], ...F800]],
  ['carre', 'retouche', [['carre'], ...F800]],
  ['tourne+1', 'retouche', [['tourne', 1], ...F800]],
  ['tourne-2', 'retouche', [['tourne', -2], ...F800]],
  ['redresse+3', 'retouche', [['redresse', 3], ...F800]],
  ['tourne+5', 'retouche', [['tourne', 5], ...F800]],
  ['quart-de-tour', 'retouche', [['quart'], ...F800]],
  ['miroir', 'retouche', [['miroir'], ...F800]],
  ['renverse', 'retouche', [['renverse'], ...F800]],
  ['miroir+rogne10+tourne2', 'retouche', [['miroir'], ['rogne', 0.05, 0.05, 0.05, 0.05], ['tourne', 2], ...F800]],
  // Ses retouches : couleur, filtres
  ['lumiere+20', 'couleur', [['lumiere', 1.2], ...F800]],
  ['lumiere-20', 'couleur', [['lumiere', 0.8], ...F800]],
  ['contraste+25', 'couleur', [['contraste', 1.25], ...F800]],
  ['contraste-20', 'couleur', [['contraste', 0.8], ...F800]],
  ['noir-et-blanc', 'couleur', [['saturation', 0], ...F800]],
  ['saturation+50', 'couleur', [['saturation', 1.5], ...F800]],
  ['chaleur', 'couleur', [['chaleur', 14], ...F800]],
  ['gamma-0.8', 'couleur', [['gamma', 0.8], ...F800]],
  ['gamma-1.25', 'couleur', [['gamma', 1.25], ...F800]],
  ['filtre-vif', 'couleur', [['contraste', 1.15], ['saturation', 1.3], ['vignette'], ...F800]],
  ['nettete', 'couleur', [['nettete', 2, 80], ...F800]],
  ['flou-0.8', 'couleur', [['flou', 0.8], ...F800]],
  ['debruitage', 'couleur', [['debruite'], ...F800]],
  // Ses retouches : texte, autocollant, fond
  ['texte-autocollant-5', 'ajout', [['texte', 0.05], ...F800]],
  ['texte-autocollant-12', 'ajout', [['texte', 0.12], ...F800]],
  ['fond-uni', 'ajout', [['fond', 'uni'], ...F800]],
  ['fond-texture', 'ajout', [['fond', 'texture'], ...F800]],
  // Téléphone, copie d'écran
  ['iphone-heic-jpeg', 'appareil', [['iphone', 80], ...F800]],
  ['photos-reenregistre', 'appareil', [['nettete', 1, 40], ['jpeg', 90], ...F800]],
  ['copie-ecran', 'appareil', [['echelle', 0.71], ['srgb'], ['png'], ...F800]],
  // Republier (le réglage photo refait au pixel près : photoReglee de l'extension)
  ['republier-neutre', 'republier', [...F800, ['reglee', REGLEE_NEUTRE], ...F800]],
  ['republier-regle', 'republier', [...F800, ['reglee', { rot: 3, bright: 1.1, contrast: 1.1, sat: 1.2, zoom: 1.1 }], ...F800]],
  ['republier-max', 'republier', [...F800, ['reglee', { rot: 15, bright: 1.3, contrast: 1.3, sat: 1.6, zoom: 1.5 }], ...F800]],
  // Republier AVEC la marque reposée après le réglage (5.567.0 : `marqueApresReglage` de l'extension, refait ici)
  ['republier-regle+remarque', 'republier', [...F800, ['reglee_marque', { rot: 3, bright: 1.1, contrast: 1.1, sat: 1.2, zoom: 1.1 }], ...F800]],
  ['republier-max+remarque', 'republier', [...F800, ['reglee_marque', { rot: 15, bright: 1.3, contrast: 1.3, sat: 1.6, zoom: 1.5 }], ...F800]],
  // Le studio de l'app : « Améliorer en un geste » (lumière, fond uniforme, recadrage — ameliorerPixels), puis la marque du
  // dossier RELUE et reposée si besoin (src/enAttente/marqueDossier.js), JPEG 0,86 à 900 px, puis le site
  ['app-ameliorer+remarque', 'app', [['app_ameliore', { lumiere: true, recadrage: true, fond: true }], ...F800]],
  ['app-ameliorer+neuve', 'app', [['app_ameliore', { lumiere: true, recadrage: true, fond: true, neuve: true }], ...F800]],
  ['app-ameliorer+remarque-900', 'app', [['app_ameliore', { lumiere: true, recadrage: true, fond: true }]]],
  ['app-ameliorer-sans-remarque', 'app', [['app_ameliore', { lumiere: true, recadrage: true, fond: true, sansRemarque: true }], ...F800]],
  ['republier-deux-fois', 'republier', [...F800, ['reglee', { rot: -2, bright: 0.95, contrast: 1, sat: 1, zoom: 1.05 }], ...F800, ['reglee', { rot: 2, bright: 1.05, contrast: 1.05, sat: 1, zoom: 1.05 }], ...F800]],
  // ── LA VRAIE CHAÎNE (2 déc., Julien : l'APP fait les retouches, la marque se pose EN DERNIER et se RELIT ; après elle, seulement
  // le site). Photo du téléphone SANS marque → traitement de l'app → `marquerVerifie` (simulateur du navigateur de l'app :
  // export, 800/0,8, 640/0,75 ; renforcée si besoin) → export de l'app → forme servie par le site. Contrôles sur CHAQUE image.
  ...[['prepa', { traitement: 'aucun', q: 0.84 }], ['ameliorer', { traitement: 'ameliorer', q: 0.86 }], ['republier-regle', { traitement: 'reglee', q: 0.92, r: { rot: 3, bright: 1.1, contrast: 1.1, sat: 1.2, zoom: 1.1 } }], ['republier-max', { traitement: 'reglee', q: 0.92, r: { rot: 15, bright: 1.3, contrast: 1.3, sat: 1.6, zoom: 1.5 } }]]
    .flatMap(([nom, o]) => [
      ['v:' + nom + '·vinted-f800-q80', 'verifiee', [['app_verifie', o], ['long', 800], ['jpeg', 80]]],
      ['v:' + nom + '·vinted-f800-q70', 'verifiee', [['app_verifie', o], ['long', 800], ['jpeg', 70]]],
      ['v:' + nom + '·lbc-640-q75', 'verifiee', [['app_verifie', o], ['long', 640], ['jpeg', 75]]],
      ['v:' + nom + '·vc-w1024-webp75', 'verifiee', [['app_verifie', o], ['court', 1024], ['webp', 75]]],
      ['v:' + nom + '·vign-310x430', 'vignette', [['app_verifie', o], ['long', 800], ['jpeg', 80], ['boite', 310, 430], ['jpeg', 80]]],
      ['v:' + nom + '·mail-150x210-q90', 'vignette', [['app_verifie', o], ['long', 800], ['jpeg', 80], ['boite', 150, 210], ['jpeg', 90]]],
      ['v:' + nom + '·mail-150x210-q80', 'vignette', [['app_verifie', o], ['long', 800], ['jpeg', 80], ['boite', 150, 210], ['jpeg', 80]]],
      ['v:' + nom + '·mail-150x210-q70', 'vignette', [['app_verifie', o], ['long', 800], ['jpeg', 70], ['boite', 150, 210], ['jpeg', 70]]],
    ]),
  // Petites tailles (la promesse minimale se décide sur ces lignes)
  ['court-480', 'taille', [['court', 480], ['jpeg', 80]]],
  ['court-400', 'taille', [['court', 400], ['jpeg', 80]]],
  ['vinted-310x430', 'taille', [['boite', 310, 430], ['jpeg', 80]]],
  ['court-300', 'taille', [['court', 300], ['jpeg', 80]]],
].filter(([n]) => !FILTRE.length || FILTRE.includes(n));

// ── PILLOW (un processus, une ligne par demande) ──────────────────────────────
let pil = null, pilOk = true;
const attente = [];
function demarrerPil() {
  pil = spawn(process.env.PYTHON || 'python3', ['-I', path.join(__dirname, 'marque-stress-pil.py')], { stdio: ['pipe', 'pipe', 'inherit'] });
  let tampon = '';
  pil.stdout.on('data', (b) => { tampon += b; let i; while ((i = tampon.indexOf('\n')) >= 0) { const l = tampon.slice(0, i); tampon = tampon.slice(i + 1); const f = attente.shift(); if (f) f(JSON.parse(l)); } });
  pil.on('error', () => { pilOk = false; });
}
const pilFaire = (req) => new Promise((ok) => { if (!pilOk) return ok({ ok: false, erreur: 'pillow absent' }); attente.push(ok); pil.stdin.write(JSON.stringify(req) + '\n'); });

// ── LA PAGE (Chromium) ────────────────────────────────────────────────────────
const PAGE_JS = `
window.B = (() => {
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const deB64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const versB64 = async (blob) => b64(new Uint8Array(await blob.arrayBuffer()));
  const bitmap = (s, type) => createImageBitmap(new Blob([deB64(s)], { type: type || 'image/jpeg' }));
  let graine = 1; const rnd = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
  // Bruit SANS GRILLE (une grille aléatoire agrandie ferait une texture PÉRIODIQUE au pas de la grille — un décor qui
  // n'existe pas, mesuré le 2 déc.) : grain fin = un tirage par pixel légèrement flouté ; gros grain = des taches rondes
  // posées au hasard, floutées.
  const bruit = (g, w, h, cellule, alpha, teinte) => {
    if (cellule <= 3) {
      const c = new OffscreenCanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h);
      for (let i = 0; i < w * h; i++) { const v = rnd() * 255; d.data[i * 4] = v * teinte[0]; d.data[i * 4 + 1] = v * teinte[1]; d.data[i * 4 + 2] = v * teinte[2]; d.data[i * 4 + 3] = 255; }
      x.putImageData(d, 0, 0); g.save(); g.globalAlpha = alpha; g.filter = 'blur(' + (cellule / 3).toFixed(2) + 'px)'; g.drawImage(c, 0, 0); g.restore(); return;
    }
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d');
    x.fillStyle = 'rgb(' + (128 * teinte[0] | 0) + ',' + (128 * teinte[1] | 0) + ',' + (128 * teinte[2] | 0) + ')'; x.fillRect(0, 0, w, h);
    const n = Math.round(2.5 * w * h / (cellule * cellule));
    for (let i = 0; i < n; i++) { const v = rnd() * 255, r = cellule * (0.3 + rnd()); x.fillStyle = 'rgba(' + (v * teinte[0] | 0) + ',' + (v * teinte[1] | 0) + ',' + (v * teinte[2] | 0) + ',0.5)'; x.beginPath(); x.arc(rnd() * w, rnd() * h, r, 0, Math.PI * 2); x.fill(); }
    g.save(); g.globalAlpha = alpha; g.filter = 'blur(' + (cellule / 4).toFixed(1) + 'px)'; g.drawImage(c, 0, 0); g.restore();
  };
  const TYPES = ['studio-blanc', 'studio-degrade', 'beton', 'parquet', 'sombre', 'surexpose', 'tissu', 'herbe', 'produit-ombre', 'beton-paysage', 'carre-beton', 'bruit-capteur'];
  function generer(k) {
    graine = 1000 + k * 7919;
    const type = TYPES[k % TYPES.length];
    const w = type === 'beton-paysage' ? 1600 : type === 'carre-beton' ? 1440 : k === 3 ? 1500 : 1200;
    const h = type === 'beton-paysage' ? 1200 : type === 'carre-beton' ? 1440 : Math.round(w * 4 / 3);
    const c = new OffscreenCanvas(w, h), g = c.getContext('2d');
    const fond = { 'studio-blanc': '#f6f6f4', 'studio-degrade': null, beton: '#8a8a86', parquet: '#9a6b43', sombre: '#1c1c1f', surexpose: '#fdfdfd', tissu: '#c8c2b8', herbe: '#4f7a33', 'produit-ombre': '#ffffff', 'beton-paysage': '#7d7b76', 'carre-beton': '#90908a', 'bruit-capteur': '#9a9a9a' }[type];
    if (fond) { g.fillStyle = fond; g.fillRect(0, 0, w, h); } else { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ededeb'); gr.addColorStop(1, '#c9c8c4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    if (/beton/.test(type)) { bruit(g, w, h, 60, 0.35, [1, 1, 0.97]); bruit(g, w, h, 9, 0.25, [1, 1, 1]); bruit(g, w, h, 2, 0.18, [1, 1, 1]); }
    if (type === 'parquet') { for (let y = 0; y < h; y += 90) { g.fillStyle = 'hsl(' + (25 + rnd() * 8) + ',45%,' + (30 + rnd() * 15) + '%)'; g.fillRect(0, y, w, 88); } bruit(g, w, h, 3, 0.15, [1, 0.8, 0.6]); g.save(); g.globalAlpha = 0.08; for (let i = 0; i < 300; i++) { g.fillStyle = '#000'; g.fillRect(0, rnd() * h, w, 1); } g.restore(); }
    if (type === 'sombre') bruit(g, w, h, 3, 0.05, [1, 1, 1]);
    if (type === 'tissu') { bruit(g, w, h, 2, 0.2, [1, 0.97, 0.92]); bruit(g, w, h, 40, 0.15, [1, 1, 1]); }
    if (type === 'herbe') { bruit(g, w, h, 2, 0.35, [0.6, 1, 0.4]); bruit(g, w, h, 25, 0.3, [0.5, 1, 0.3]); }
    if (type === 'bruit-capteur') { const gr = g.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w); gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); bruit(g, w, h, 1, 0.1, [1, 1, 1]); }
    // L'objet : une « chaussure » (semelle, tige, lacets, logo, texture), son ombre.
    const cx = 0.5 + (rnd() - 0.5) * 0.2, cy = 0.55 + (rnd() - 0.5) * 0.1, L = Math.min(w, h) * (0.6 + rnd() * 0.15);
    g.save(); g.translate(w * cx, h * cy); g.rotate((rnd() - 0.5) * 0.5);
    if (type === 'produit-ombre' || /studio/.test(type)) { const sh = g.createRadialGradient(0, L * 0.25, 10, 0, L * 0.25, L * 0.6); sh.addColorStop(0, 'rgba(0,0,0,0.25)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(-L, -L, 2 * L, 2 * L); }
    const sombre = type === 'sombre', clair = type === 'surexpose';
    g.fillStyle = sombre ? '#2a2a2e' : '#fafafa'; g.beginPath(); g.ellipse(0, L * 0.18, L * 0.5, L * 0.09, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = sombre ? 'hsl(220,10%,16%)' : clair ? 'hsl(40,20%,92%)' : 'hsl(' + (rnd() * 360) + ',' + (40 + rnd() * 40) + '%,' + (30 + rnd() * 35) + '%)';
    g.beginPath(); g.moveTo(-L * 0.48, L * 0.15); g.quadraticCurveTo(-L * 0.4, -L * 0.25, L * 0.05, -L * 0.28); g.quadraticCurveTo(L * 0.3, -L * 0.1, L * 0.5, L * 0.12); g.closePath(); g.fill();
    g.save(); g.clip(); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(' + (sombre ? 255 : 0) + ',' + (sombre ? 255 : 0) + ',' + (sombre ? 255 : 0) + ',' + (rnd() * 0.12) + ')'; g.fillRect((rnd() - 0.5) * L, (rnd() - 0.6) * L * 0.5, 2 + rnd() * 3, 2 + rnd() * 3); } g.restore();
    g.strokeStyle = sombre ? '#bbb' : '#fff'; g.lineWidth = L * 0.012; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-L * 0.05 + i * L * 0.04, -L * 0.22); g.lineTo(L * 0.02 + i * L * 0.04, -L * 0.12); g.stroke(); }
    g.fillStyle = sombre ? '#ddd' : '#111'; g.beginPath(); g.ellipse(-L * 0.12, 0, L * 0.12, L * 0.04, -0.3, 0, Math.PI * 2); g.fill();
    g.restore();
    return { c, w, h, type, objet: [cx, cy, 0.42 * L / w, 0.3 * L / h] };
  }
  const originaux = new Map();
  async function original(k) { if (!originaux.has(k)) { const o = generer(k); const d = o.c.getContext('2d').getImageData(0, 0, o.w, o.h); originaux.set(k, { ...o, d }); } return originaux.get(k); }
  // L'APP : la marque posée sur les pixels, puis le JPEG 0,84 de photos.js.
  async function marquer(k, cle, id) {
    const o = await original(k);
    const c = new OffscreenCanvas(o.w, o.h), g = c.getContext('2d', { willReadFrequently: true });
    const d = new ImageData(new Uint8ClampedArray(o.d.data), o.w, o.h);
    if (cle) window.R.poserMarqueCle(d.data, o.w, o.h, { cle, id });
    g.putImageData(d, 0, 0);
    return { jpeg: await versB64(await c.convertToBlob({ type: 'image/jpeg', quality: 0.84 })), type: o.type, objet: o.objet, w: o.w, h: o.h, px: cle ? d.data : null };
  }
  // Ce que fait l'extension avant de republier (photoReglee, recopié tel quel), et deux encodages du navigateur.
  async function photoReglee(blob, r) {
    const neutres = r.rot === 0 && r.bright === 1 && r.contrast === 1 && r.sat === 1 && r.zoom === 1;
    if (neutres && /^image\\/jpe?g$/i.test(String(blob.type || ''))) return blob;
    const bmp = await createImageBitmap(blob); const w = bmp.width, h = bmp.height;
    const cv = new OffscreenCanvas(w, h); const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.filter = 'brightness(' + r.bright + ') contrast(' + r.contrast + ') saturate(' + r.sat + ')';
    ctx.translate(w / 2, h / 2); ctx.rotate(r.rot * Math.PI / 180); ctx.scale(r.zoom, r.zoom);
    ctx.drawImage(bmp, -w / 2, -h / 2, w, h);
    return await cv.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
  }
  const pixels = async (blob) => { const bmp = await createImageBitmap(blob); const c = new OffscreenCanvas(bmp.width, bmp.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0); return { c, x, w: bmp.width, h: bmp.height, d: x.getImageData(0, 0, bmp.width, bmp.height) }; };
  // La marque du dossier relue après un traitement, reposée si perdue (comme marqueApresReglage / marquerPourDossier).
  async function remarquer(blob, cle, id, qualite, neuve = false) {
    const b = await pixels(blob); const lu = neuve ? { etat: 'rien' } : window.R.lireMarqueCle(b.d.data, b.w, b.h, cle);
    if (lu.etat === 'lu' && lu.id !== id) return blob;   // autre dossier : jamais une deuxième marque
    // Comme l'app et l'extension : la marque qui se lit encore est renforcée ALIGNÉE (70 %) ; sinon une marque neuve.
    window.R.poserMarqueCle(b.d.data, b.w, b.h, { cle, id, ...(lu.etat === 'lu' && lu.geometrie ? { geometrie: lu.geometrie } : {}) }); b.x.putImageData(b.d, 0, 0);
    return b.c.convertToBlob({ type: 'image/jpeg', quality: qualite });
  }
  async function chrome(s, type, op, cle, idm) {
    const blob = new Blob([deB64(s)], { type });
    if (op[0] === 'reglee') { const b = await photoReglee(blob, op[1]); return { s: await versB64(b), type: b.type }; }
    // Comme marqueApresReglage : l'identifiant LU sur la photo d'origine ; aucun (photo sans SA marque) ⇒ rien n'est posé.
    if (op[0] === 'reglee_marque') { const o = await pixels(blob), lu = window.R.lireMarqueCle(o.d.data, o.w, o.h, cle); let b = await photoReglee(blob, op[1]); if (lu.etat === 'lu') b = await remarquer(b, cle, lu.id, 0.92); return { s: await versB64(b), type: b.type }; }
    if (op[0] === 'app_verifie') {
      // La photo du téléphone (sans marque de ce passage) → le traitement de l'app → la marque EN DERNIER, vérifiée → l'export.
      const o = op[1]; let b = blob;
      if (o.traitement === 'reglee') b = await photoReglee(b, o.r);
      const bmp = await createImageBitmap(b); const k = o.traitement === 'ameliorer' ? Math.min(1, 900 / bmp.width) : 1, w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
      const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0, w, h);
      let d = x.getImageData(0, 0, w, h);
      if (o.traitement === 'ameliorer') { const r = window.AM(d, { lumiere: true, recadrage: true, fond: true }); d = new ImageData(r.image.data, r.image.width, r.image.height); }
      const W = d.width, H = d.height, px = d.data;
      let v = { ok: true, pas: -1 };
      const avant = cle ? new Uint8ClampedArray(px) : null;
      if (cle) v = await window.R.marquerVerifie(px, W, H, { cle, id: idm, simuler: window.R.simulateurSites(o.q) });
      // L'invisibilité de la marque RÉELLEMENT posée (renforcée comprise) : PSNR des pixels marqués contre les mêmes sans marque.
      let psnr = null; if (avant && v.ok) { let se = 0, n = 0; for (let i = 0; i < px.length; i++) { if ((i & 3) === 3) continue; const e = px[i] - avant[i]; se += e * e; n++; } psnr = se ? 10 * Math.log10(255 * 255 / (se / n)) : 99; }
      const oc = new OffscreenCanvas(W, H); oc.getContext('2d').putImageData(new ImageData(px, W, H), 0, 0);
      const e = await oc.convertToBlob({ type: 'image/jpeg', quality: o.q });
      return { s: await versB64(e), type: e.type, verif: cle ? (v.ok ? v.pas : -9) : null, psnr };
    }
    if (op[0] === 'app_ameliore') {
      const bmp = await createImageBitmap(blob); const k = Math.min(1, 900 / bmp.width), w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
      const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0, w, h);
      const r = window.AM(x.getImageData(0, 0, w, h), op[1]);
      const o = new OffscreenCanvas(r.image.width, r.image.height); o.getContext('2d').putImageData(new ImageData(r.image.data, r.image.width, r.image.height), 0, 0);
      let b = await o.convertToBlob({ type: 'image/jpeg', quality: 0.86 });
      if (!op[1].sansRemarque) b = await remarquer(b, cle, idm, 0.86, !!op[1].neuve);
      return { s: await versB64(b), type: b.type };
    }
    const bmp = await createImageBitmap(blob); const c = new OffscreenCanvas(bmp.width, bmp.height); c.getContext('2d').drawImage(bmp, 0, 0);
    if (op[0] === 'c_webp') { const b = await c.convertToBlob({ type: 'image/webp', quality: op[1] }); return { s: await versB64(b), type: b.type }; }
    if (op[0] === 'c_jpeg') { const b = await c.convertToBlob({ type: 'image/jpeg', quality: op[1] }); return { s: await versB64(b), type: b.type }; }
    throw new Error('op ' + op[0]);
  }
  // L'EXTENSION : createImageBitmap → getImageData → lireMarqueCle, pour chaque clé.
  async function lire(s, type, cles) {
    const bmp = await createImageBitmap(new Blob([deB64(s)], { type })); const w = bmp.width, h = bmp.height;
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0);
    const px = x.getImageData(0, 0, w, h).data;
    return { w, h, r: cles.map((cle) => { const t = performance.now(); const r = window.R.lireMarqueCle(px, w, h, cle); return { etat: r.etat, id: r.id, score: r.score, ms: Math.round(performance.now() - t) }; }) };
  }
  // L'INVISIBILITÉ : PSNR, SSIM (luminance, 8 × 8), grain des aplats (écart-type de la marque là où la photo est unie).
  async function qualite(k, cle, id) {
    const o = await original(k);
    const m = await marquer(k, cle, id);
    const W = o.w, H = o.h, a = o.d.data, b = m.px;
    const la = new Float32Array(W * H), lb = new Float32Array(W * H); let se = 0;
    for (let i = 0; i < W * H; i++) { la[i] = 0.299 * a[i * 4] + 0.587 * a[i * 4 + 1] + 0.114 * a[i * 4 + 2]; lb[i] = 0.299 * b[i * 4] + 0.587 * b[i * 4 + 1] + 0.114 * b[i * 4 + 2]; se += (la[i] - lb[i]) ** 2; }
    const psnr = 10 * Math.log10(255 * 255 / (se / (W * H) || 1e-9));
    let ss = 0, ns = 0, gs = 0, gn = 0; const C1 = 6.5025, C2 = 58.5225;
    for (let y = 0; y + 8 <= H; y += 8) for (let x = 0; x + 8 <= W; x += 8) {
      let ma = 0, mb = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { ma += la[(y + yy) * W + x + xx]; mb += lb[(y + yy) * W + x + xx]; } ma /= 64; mb /= 64;
      let va = 0, vb = 0, cv = 0, vd = 0; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { const p = la[(y + yy) * W + x + xx] - ma, q = lb[(y + yy) * W + x + xx] - mb; va += p * p; vb += q * q; cv += p * q; const dd = (lb[(y + yy) * W + x + xx] - la[(y + yy) * W + x + xx]); vd += dd * dd; }
      ss += ((2 * ma * mb + C1) * (2 * cv / 63 + C2)) / ((ma * ma + mb * mb + C1) * (va / 63 + vb / 63 + C2)); ns++;
      if (va / 63 < 1 && ma > 8 && ma < 247) { gs += vd / 64; gn++; }   // un aplat (écart-type < 1 niveau), hors noir et blanc purs
    }
    // Le studio de l'app : améliorée (lumière, fond, recadrage) PUIS marquée, comparée à la même photo améliorée SANS marque.
    const c0 = new OffscreenCanvas(W, H); c0.getContext('2d').putImageData(o.d, 0, 0);
    const k9 = Math.min(1, 900 / W), w9 = Math.round(W * k9), h9 = Math.round(H * k9), c9 = new OffscreenCanvas(w9, h9), x9 = c9.getContext('2d', { willReadFrequently: true }); x9.drawImage(c0, 0, 0, w9, h9);
    const am = window.AM(x9.getImageData(0, 0, w9, h9), { lumiere: true, recadrage: true, fond: true }).image;
    const amM = new Uint8ClampedArray(am.data); window.R.poserMarqueCle(amM, am.width, am.height, { cle, id });
    let sa = 0, sb2 = 0, na2 = 0; for (let i = 0; i < am.width * am.height; i++) { const p = 0.299 * am.data[i * 4] + 0.587 * am.data[i * 4 + 1] + 0.114 * am.data[i * 4 + 2], q = 0.299 * amM[i * 4] + 0.587 * amM[i * 4 + 1] + 0.114 * amM[i * 4 + 2]; sa += (p - q) ** 2; }
    const psnrApp = 10 * Math.log10(255 * 255 / (sa / (am.width * am.height) || 1e-9));
    return { psnr, ssim: ss / ns, grain: gn ? Math.sqrt(gs / gn) : null, aplats: gn / ns, psnrApp };
  }
  // La vue côte à côte : original | marqué (cette règle), un détail à 100 % et 200 %, et la différence ×12.
  async function vue(k, cle, id, x0, y0, taille) {
    const o = await original(k); const m = await marquer(k, cle, id);
    const c0 = new OffscreenCanvas(o.w, o.h); c0.getContext('2d').putImageData(o.d, 0, 0);
    const c1 = new OffscreenCanvas(o.w, o.h); c1.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(m.px), o.w, o.h), 0, 0);
    const diff = new ImageData(taille, taille);
    for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) { const i = ((y0 + y) * o.w + x0 + x) * 4, j = (y * taille + x) * 4;
      for (let cc = 0; cc < 3; cc++) diff.data[j + cc] = Math.max(0, Math.min(255, 128 + 12 * (m.px[i + cc] - o.d.data[i + cc]))); diff.data[j + 3] = 255; }
    const cd = new OffscreenCanvas(taille, taille); cd.getContext('2d').putImageData(diff, 0, 0);
    const out = { };
    for (const z of [1, 2]) {
      const t = taille * z, sortie = new OffscreenCanvas(t * 3 + 24, t), g = sortie.getContext('2d'); g.imageSmoothingEnabled = false;
      g.fillStyle = '#888'; g.fillRect(0, 0, sortie.width, t);
      g.drawImage(c0, x0, y0, taille, taille, 0, 0, t, t); g.drawImage(c1, x0, y0, taille, taille, t + 12, 0, t, t); g.drawImage(cd, 0, 0, taille, taille, 2 * t + 24, 0, t, t);
      out['z' + z] = await versB64(await sortie.convertToBlob({ type: 'image/png' }));
    }
    return out;
  }
  const png = async (k) => { const o = await original(k); const c = new OffscreenCanvas(o.w, o.h); c.getContext('2d').putImageData(o.d, 0, 0); return { s: await versB64(await c.convertToBlob({ type: 'image/png' })), type: o.type, objet: o.objet }; };
  return { marquer, chrome, lire, qualite, vue, png, nouvelId: (r) => window.R.nouvelId(new Set()) };
})();`;

// (2 déc.) Le simulateur du navigateur de l'app (src/enAttente/marqueVerifiee.js), chargé tel quel à côté de la règle.
const VERIFIEE = fs.readFileSync(path.join(RACINE, 'src/enAttente/marqueVerifiee.js'), 'utf8').replace(/^import .*$/gm, '').replace(/^export /gm, '')
  .replace(/BRUIT_MARGE = [0-9.]+;/, (t) => (process.env.MARQUE_BRUIT ? `BRUIT_MARGE = ${Number(process.env.MARQUE_BRUIT)};` : t));   // essai d'une autre marge
(async () => {
  const regle = fs.readFileSync(REGLE, 'utf8').replace(/^export /gm, '');
  demarrerPil();
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--disable-gpu', '--disable-accelerated-2d-canvas'] });
  const pages = [];
  for (let i = 0; i < PAGES; i++) {
    const p = await nav.newPage();
    await p.setContent('<!doctype html><meta charset="utf-8"><body></body>');
    // Le module du simulateur dans SA portée (un module ne partage rien : son `decoder` ne doit pas masquer celui de la règle).
    await p.addScriptTag({ content: regle + '\nconst MV = (() => {\n' + VERIFIEE + '\nreturn { simulateurSites };\n})();\nwindow.R = { poserMarqueCle, lireMarqueCle, nouvelId, marquerVerifie, simulateurSites: MV.simulateurSites };' });
    await p.addScriptTag({ content: 'window.AM = (() => {\n' + fs.readFileSync(path.join(RACINE, 'src/ameliorerPhoto.js'), 'utf8').replace(/^export /gm, '') + '\nreturn ameliorerPixels;\n})();' });
    await p.addScriptTag({ content: PAGE_JS });
    pages.push(p);
  }
  if (arg('originaux', '')) { const d = arg('originaux', ''); fs.mkdirSync(d, { recursive: true }); for (let k = 0; k < NB_IMAGES; k++) { const o = await pages[0].evaluate((k) => B.png(k), k); fs.writeFileSync(path.join(d, `${k}-${o.type}.png`), Buffer.from(o.s, 'base64')); fs.writeFileSync(path.join(d, `${k}-${o.type}.json`), JSON.stringify(o.objet)); } await nav.close(); pil.stdin.end(); process.exit(0); }
  const A = crypto.randomBytes(32).toString('hex'), Bk = crypto.randomBytes(32).toString('hex');
  const res = {};      // chaîne → { groupe, lus, total, faux, sansMarque, autreCle, nonMesure, ms: [] }
  const qual = [];
  let n = 0;
  const travail = [];
  for (let k = 0; k < NB_IMAGES; k++) travail.push(k);
  const parPage = async (page) => {
    while (travail.length) {
      const k = travail.shift();
      const cacheApp = new Map();
      const id = await page.evaluate(() => B.nouvelId());
      const idB = await page.evaluate(() => B.nouvelId());
      const mA = await page.evaluate(([k, c, i]) => B.marquer(k, c, i).then((r) => ({ ...r, px: null })), [k, A, id]);
      const m0 = await page.evaluate(([k]) => B.marquer(k, null, 0).then((r) => ({ ...r, px: null })), [k]);
      const mB = await page.evaluate(([k, c, i]) => B.marquer(k, c, i).then((r) => ({ ...r, px: null })), [k, Bk, idB]);
      qual.push({ k, type: mA.type, ...(await page.evaluate(([k, c, i]) => B.qualite(k, c, i), [k, A, id])) });
      for (const [nom, groupe, ops] of CHAINES) {
        const e = res[nom] || (res[nom] = { groupe, lus: 0, total: 0, faux: 0, sansMarque: 0, autreCle: 0, nonMesure: 0, ms: [], tailles: new Set() });
        const passer = async (src, cleP = A, idP = id) => {
          let s = src, type = 'image/jpeg';
          for (let i = 0; i < ops.length;) {
            if (/^(c_|reglee|app_)/.test(ops[i][0])) { // La marque vérifiée de l'app est la MÊME pour toutes les formes d'un passage (même photo, même clé, même id) : calculée une
            // fois par image, puis chaque forme du site part de ce même fichier.
            const cleCache = i === 0 && ops[i][0] === 'app_verifie' ? JSON.stringify([ops[i], cleP, idP]) : null;
            const r = cleCache && cacheApp.has(cleCache) ? cacheApp.get(cleCache) : await page.evaluate(([s, t, op, cle, idm]) => B.chrome(s, t, op, cle, idm), [s, type, ops[i], cleP, idP]);
            if (cleCache) cacheApp.set(cleCache, r); s = r.s; type = r.type; if (r.verif != null && cleP === A) { e.verif = e.verif || {}; e.verif[r.verif] = (e.verif[r.verif] || 0) + 1; if (r.psnr != null) { (e.psnrV = e.psnrV || []).push(r.psnr); (e.psnrT = e.psnrT || []).push([mA.type, Math.round(r.psnr * 10) / 10, r.verif]); } } i++; continue; }
            const lot = []; while (i < ops.length && !/^(c_|reglee|app_)/.test(ops[i][0])) lot.push(ops[i++]);
            const fin = path.join(TMP, `${process.pid}-${k}-${Math.random().toString(36).slice(2)}`);
            fs.writeFileSync(fin + '.in', Buffer.from(s, 'base64'));
            const r = await pilFaire({ in: fin + '.in', out: fin + '.out', ops: lot, meta: { objet: mA.objet } });
            if (!r.ok) { try { fs.unlinkSync(fin + '.in'); } catch (_) {} return null; }
            s = fs.readFileSync(fin + '.out').toString('base64'); type = { JPEG: 'image/jpeg', WEBP: 'image/webp', AVIF: 'image/avif', PNG: 'image/png' }[r.format] || 'image/png';
            fs.unlinkSync(fin + '.in'); fs.unlinkSync(fin + '.out');
          }
          return { s, type };
        };
        // Les chaînes du studio marquent PAR CONSTRUCTION toute photo du dossier : pas de contrôle « sans marque » pour elles.
        const verifiee = ops[0][0] === 'app_verifie';
        // La vraie chaîne : la photo SANS marque entre dans l'app ; contrôles (sans marque, marque d'un autre vendeur) sur CHAQUE image.
        const faux = verifiee || (k % FAUX_TOUS === 0 && !ops.some((o) => /^app_/.test(o[0])));
        const pa = verifiee ? await passer(m0.jpeg) : await passer(mA.jpeg);
        const p0 = !faux ? true : verifiee ? await passer(m0.jpeg, null, 0) : await passer(m0.jpeg);
        const pb = !faux ? true : verifiee ? await passer(m0.jpeg, Bk, idB) : await passer(mB.jpeg);
        if (!pa || !p0 || !pb) { e.nonMesure++; continue; }
        const la = await page.evaluate(([s, t, c]) => B.lire(s, t, c), [pa.s, pa.type, [A]]);
        e.total++; e.tailles.add(`${la.w}×${la.h}`);
        const r = la.r[0]; e.ms.push(r.ms);
        if (r.etat === 'lu' && r.id === id) e.lus++; else if (r.etat === 'lu') e.faux++;
        else if (process.env.MARQUE_TRACE) process.stderr.write(`  raté ${nom} · ${mA.type} · score ${r.score}\n`);
        if (faux) {
          const l0 = await page.evaluate(([s, t, c]) => B.lire(s, t, c), [p0.s, p0.type, [A]]);
          const lb = await page.evaluate(([s, t, c]) => B.lire(s, t, c), [pb.s, pb.type, [A]]);
          e.lecturesFaux = (e.lecturesFaux || 0) + 2;
          if (l0.r[0].etat === 'lu') e.sansMarque++;
          if (lb.r[0].etat === 'lu') e.autreCle++;
        }
      }
      n++; process.stderr.write(`image ${n}/${NB_IMAGES} (${mA.type})\n`);
    }
  };
  await Promise.all(pages.map(parPage));
  if (CAPTURES) {
    fs.mkdirSync(CAPTURES, { recursive: true });
    const p = pages[0];
    for (const [k, nom, x, y] of [[0, 'studio-blanc', 120, 160], [2, 'beton', 400, 600], [4, 'sombre', 120, 160]]) {
      const v = await p.evaluate(([k, c, x, y]) => B.vue(k, c, 4242, x, y, 256), [k, A, x, y]);
      fs.writeFileSync(path.join(CAPTURES, `${nom}-100.png`), Buffer.from(v.z1, 'base64'));
      fs.writeFileSync(path.join(CAPTURES, `${nom}-200.png`), Buffer.from(v.z2, 'base64'));
    }
  }
  await nav.close(); try { pil.stdin.end(); } catch (_) {}
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  const pct = (a, b) => (b ? Math.round(1000 * a / b) / 10 : null);
  const med = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
  const tableau = Object.entries(res).map(([nom, e]) => ({ chaine: nom, groupe: e.groupe, verif: e.verif || null, psnrT: e.psnrT || null, psnrV: e.psnrV && e.psnrV.length ? { min: Math.min(...e.psnrV), med: med(e.psnrV) } : null, lus: e.lus, total: e.total, pct: pct(e.lus, e.total), faux: e.faux, sansMarque: e.sansMarque, autreCle: e.autreCle, lecturesFaux: e.lecturesFaux || 0, nonMesure: e.nonMesure, msMed: med(e.ms), tailles: [...e.tailles].slice(0, 3) }));
  const sum = (f) => tableau.reduce((a, t) => a + t[f], 0);
  const min = (l) => Math.min(...l.filter((x) => x != null)), max = (l) => Math.max(...l.filter((x) => x != null));
  const bilan = { regle: path.relative(RACINE, REGLE), images: NB_IMAGES, lectures: sum('total') + sum('lecturesFaux'), lecturesFaux: sum('lecturesFaux'), lus: sum('lus'), total: sum('total'), faux: sum('faux'), sansMarque: sum('sansMarque'), autreCle: sum('autreCle'),
    psnrMin: min(qual.map((q) => q.psnr)), psnrAppMin: min(qual.map((q) => q.psnrApp)), ssimMin: min(qual.map((q) => q.ssim)), grainMax: max(qual.map((q) => q.grain)), qualite: qual, tableau };
  console.log('chaîne                         groupe       lus/total    %     faux sans autre  ms');
  for (const t of tableau) console.log(t.chaine.padEnd(30), t.groupe.padEnd(12), String(t.lus + '/' + t.total).padStart(7), String(t.pct).padStart(6), String(t.faux).padStart(5), String(t.sansMarque).padStart(4), String(t.autreCle).padStart(5), String(t.msMed).padStart(6), t.nonMesure ? ' NON MESURÉ ' + t.nonMesure : '', t.verif ? ' vérif ' + JSON.stringify(t.verif) : '', t.psnrV ? ` PSNR marque posée min ${t.psnrV.min.toFixed(1)} méd ${t.psnrV.med.toFixed(1)} dB` : '');
  console.log(`TOTAL ${bilan.lus}/${bilan.total} = ${pct(bilan.lus, bilan.total)} % · lectures fausses ${bilan.faux} · sur photo sans marque ${bilan.sansMarque} · avec la clé d'un autre vendeur ${bilan.autreCle} (sur ${bilan.lecturesFaux} lectures de contrôle)`);
  console.log(`PSNR studio (améliorée+marquée vs améliorée) min ${min(qual.map((q) => q.psnrApp)).toFixed(1)} dB`);
  console.log(`PSNR min ${bilan.psnrMin.toFixed(1)} dB · SSIM min ${bilan.ssimMin.toFixed(4)} · grain des aplats max ${bilan.grainMax == null ? '—' : bilan.grainMax.toFixed(2)} niveau(x)`);
  if (SORTIE) fs.writeFileSync(SORTIE, JSON.stringify(bilan, null, 1));
  process.exit(0);
})().catch((e) => { console.error(e); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} process.exit(2); });
