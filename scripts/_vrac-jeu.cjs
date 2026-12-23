// Le JEU DE TEST de « Photos en vrac » (23 déc.) — INVENTÉ, procédural, à graine fixe : jamais une photo réelle.
// Des « articles » (une chaussure dessinée : tige, semelle, bande, d'une couleur), photographiés sous plusieurs angles
// (profil, dessus, semelle, talon, détail), sur le MÊME sol pour tout le lot (comme chez lui), lumière et cadrage qui varient ;
// des heures réalistes (2 à 12 s entre deux photos d'un article, 25 à 150 s pour changer d'article, quelques pièges) ;
// des articles SEMBLABLES (trois blanches, deux noires) ; en option une photo « intercalaire » (feuille blanche).
// Utilisé par scripts/mesure-vrac.cjs (node, octets RGBA) et par le banc photos-en-vrac (les mêmes dessins en JPEG).
'use strict';
function graine(s) { let x = s >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const ARTICLES = [
  { tige: [238, 238, 234], bande: [30, 30, 32], semelle: [245, 245, 240] },   // blanche, bande noire
  { tige: [236, 236, 232], bande: [40, 110, 70], semelle: [240, 240, 236] },  // blanche, bande verte (semblable)
  { tige: [240, 239, 236], bande: [200, 200, 205], semelle: [228, 214, 180] },// blanche, semelle gomme (semblable)
  { tige: [28, 28, 30], bande: [240, 240, 240], semelle: [240, 240, 236] },   // noire bande blanche
  { tige: [34, 32, 34], bande: [34, 32, 34], semelle: [30, 30, 30] },         // toute noire (semblable)
  { tige: [175, 40, 40], bande: [245, 245, 245], semelle: [240, 240, 236] },  // rouge
  { tige: [40, 80, 150], bande: [235, 235, 235], semelle: [235, 235, 230] },  // bleue
  { tige: [205, 185, 145], bande: [120, 80, 50], semelle: [80, 60, 40] },     // beige / marron
  { tige: [120, 125, 132], bande: [230, 230, 230], semelle: [235, 235, 230] },// grise
  { tige: [60, 120, 80], bande: [235, 235, 230], semelle: [240, 240, 236] },  // verte
  { tige: [220, 200, 60], bande: [30, 30, 30], semelle: [240, 240, 236] },    // jaune
  { tige: [150, 70, 120], bande: [240, 240, 240], semelle: [240, 240, 236] }, // prune
];
const SOL = [148, 140, 128];
// Dessine une vue (W×H RGBA) d'un article. `vue` : 0 profil, 1 dessus, 2 semelle, 3 talon, 4 détail.
function dessiner(a, vue, r, W = 96, H = 128) {
  const d = new Uint8ClampedArray(W * H * 4);
  const lumi = 0.85 + r() * 0.3, cx = W / 2 + (r() - 0.5) * 14, cy = H / 2 + (r() - 0.5) * 16, ech = 0.85 + r() * 0.3, ang = (r() - 0.5) * 0.5;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let X = ((x - cx) * ca + (y - cy) * sa) / ech, Y = (-(x - cx) * sa + (y - cy) * ca) / ech;
    let c = SOL.map((v) => v + ((x * 7 + y * 13) % 11) - 5 + (y / H) * -18);
    if (vue === 0) { // profil : tige au-dessus d'une semelle
      if (Math.abs(X) < 40 && Y > 8 && Y < 16) c = a.semelle;
      else if (Math.abs(X) < 38 && Y <= 8 && Y > -14 + Math.max(0, X) * 0.5) c = (Math.abs(Y + 2 - X * 0.15) < 3) ? a.bande : a.tige;
    } else if (vue === 1) { // dessus : ovale vertical, languette
      const e = (X * X) / (18 * 18) + (Y * Y) / (44 * 44);
      if (e < 1) c = Math.abs(X) < 5 && Y < 10 ? a.bande : e > 0.8 ? a.semelle : a.tige;
    } else if (vue === 2) { // semelle : ovale presque tout semelle, motif
      const e = (X * X) / (17 * 17) + (Y * Y) / (44 * 44);
      if (e < 1) c = ((Math.floor(Y / 6) & 1) ? a.semelle.map((v) => v * 0.85) : a.semelle);
    } else if (vue === 3) { // talon : ovale court
      const e = (X * X) / (22 * 22) + ((Y - 6) * (Y - 6)) / (26 * 26);
      if (e < 1) c = Y > 22 ? a.semelle : Math.abs(X) < 4 ? a.bande : a.tige;
    } else { // détail : gros plan de la tige et de la bande
      c = Math.abs(Y - X * 0.3) < 10 ? a.bande : Y > 30 ? a.semelle : a.tige;
    }
    const i = (y * W + x) * 4; const n = (r() - 0.5) * 8;
    d[i] = c[0] * lumi + n; d[i + 1] = c[1] * lumi + n; d[i + 2] = c[2] * lumi + n; d[i + 3] = 255;
  }
  return d;
}
function intercalaire(r, W = 96, H = 128) { const d = new Uint8ClampedArray(W * H * 4); const v = 235 + r() * 15; for (let i = 0; i < W * H; i++) { const n = (r() - 0.5) * 4; d[i * 4] = v + n; d[i * 4 + 1] = v + n; d[i * 4 + 2] = v - 3 + n; d[i * 4 + 3] = 255; } return d; }

// Un lot : { photos: [{ rgba, w, h, t, verite (index article ou -1) }], verite: [[index photo…] par article] }.
// opts : { seed, n (articles), heure: 'exif'|'aucune', intercalaires: bool, melange: bool (import dans le désordre) }
function lot({ seed = 1, n = 10, heure = 'exif', intercalaires = false, melange = false, pieges = true, W = 96, H = 128 } = {}) {
  const r = graine(seed * 7919 + 13);
  const ordreArts = ARTICLES.map((_, i) => i).sort(() => r() - 0.5).slice(0, n);
  // les semblables d'abord ensemble (le piège : blanche, blanche, blanche à la suite)
  if (seed % 2 === 0) { const bl = ordreArts.filter((i) => i <= 2); const reste = ordreArts.filter((i) => i > 2); ordreArts.splice(0, ordreArts.length, ...reste.slice(0, 2), ...bl, ...reste.slice(2)); }
  let t = Date.UTC(2026, 11, 20, 14, 0, 0);
  const photos = [], verite = [];
  ordreArts.forEach((ai, k) => {
    if (k > 0) {
      t += (k === 3 && pieges ? 10 + r() * 6 : 25 + r() * 125) * 1000;   // piège : un changement d'article rapide (10–16 s)
      if (intercalaires) { photos.push({ rgba: intercalaire(r, W, H), w: W, h: H, t, verite: -1 }); t += (3 + r() * 5) * 1000; }
    }
    const np = 6 + Math.floor(r() * 9); const ids = [];
    for (let j = 0; j < np; j++) {
      if (j > 0) t += (j === 4 && k === 5 && pieges ? 35 + r() * 10 : 2 + r() * 10) * 1000;   // piège : une pause de 35–45 s dans un article
      const vue = j === 0 ? 0 : Math.floor(r() * 5);
      ids.push(photos.length); photos.push({ rgba: dessiner(ARTICLES[ai], vue, r, W, H), w: W, h: H, t, verite: k });
    }
    verite.push(ids);
  });
  if (heure === 'aucune') for (const p of photos) p.t = null;
  if (melange) { // l'import dans le désordre (la pellicule triée autrement) ; la vérité suit les index
    const perm = photos.map((_, i) => i).sort(() => r() - 0.5); const inv = []; perm.forEach((v, i) => { inv[v] = i; });
    const p2 = perm.map((i) => photos[i]); return { photos: p2, verite: verite.map((l) => l.map((i) => inv[i])) };
  }
  return { photos, verite };
}
module.exports = { lot, dessiner, intercalaire, ARTICLES, graine };
