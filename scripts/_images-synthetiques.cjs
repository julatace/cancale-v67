// ══════════════════════════════════════════════════════════════════════════════
//  IMAGES SYNTHÉTIQUES POUR L'ATELIER (9 déc., lot atelier-vente) — jamais une vraie photo dans le dépôt (public).
//  Un « article » = un fond, une paire (dessus coloré + semelle claire), photographiée sous plusieurs angles ; la dernière
//  photo de chaque article est son étiquette (une carte claire posée sur le même fond). `dessiner` est AUTONOME (aucune
//  variable extérieure) : le banc le recopie tel quel dans la page (`dessiner.toString()`).
//  Utilisé par scripts/audit-atelier-paquets.cjs (node) et scripts/bancs/atelier-vente.cjs (navigateur).
// ══════════════════════════════════════════════════════════════════════════════
'use strict';

// Un générateur pseudo-aléatoire reproductible.
function alea(graine) { let s = (graine >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

function hsl(h, s, l) {
  const a = s * Math.min(l, 1 - l); const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
}

// Les paramètres d'une photo : { fond:[r,g,b], dessus:[r,g,b], semelle:[r,g,b], angle, echelle, dx, dy, lumiere, graine, etiquette }
function dessiner(rgba, w, h, p) {
  let s = (p.graine >>> 0) || 1; const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const ca = Math.cos(p.angle), sa = Math.sin(p.angle);
  const cx = w / 2 + p.dx * w, cy = h / 2 + p.dy * h, E = p.echelle * Math.min(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ux = ((x - cx) * ca + (y - cy) * sa) / E, uy = (-(x - cx) * sa + (y - cy) * ca) / E;
      let c = p.fond;
      // une ombre douce sous la paire
      const ombre = ((ux * ux) / 0.5 + ((uy - 0.32) * (uy - 0.32)) / 0.006) < 1;
      if (p.etiquette) {
        if (Math.abs(ux) < 0.42 && Math.abs(uy) < 0.3) c = Math.abs(uy + 0.1) < 0.03 && Math.abs(ux) < 0.3 ? [90, 90, 96] : [236, 236, 232];
      } else {
        const dessus = (((ux + 0.05) * (ux + 0.05)) / 0.2 + ((uy + 0.02) * (uy + 0.02)) / 0.035) < 1 && uy < 0.12;
        const pointe = ux > 0 && ux < 0.5 && uy > -0.02 && uy < 0.12 && uy > -0.25 * ux + 0.02;
        const semelle = Math.abs(ux) < 0.5 && uy >= 0.12 && uy < 0.2;
        if (semelle) c = p.semelle; else if (dessus || pointe) c = p.dessus; else if (ombre) c = [p.fond[0] * 0.8, p.fond[1] * 0.8, p.fond[2] * 0.8];
      }
      const i = (y * w + x) * 4; const bruit = (r() - 0.5) * 14;
      rgba[i] = Math.max(0, Math.min(255, c[0] * p.lumiere + bruit));
      rgba[i + 1] = Math.max(0, Math.min(255, c[1] * p.lumiere + bruit));
      rgba[i + 2] = Math.max(0, Math.min(255, c[2] * p.lumiere + bruit));
      rgba[i + 3] = 255;
    }
  }
}

// Le jeu : `n` articles de `min`..`max` photos chacun. Les teintes des paires sont réparties sur le cercle (aucune paire n'a
// la teinte d'une autre), les fonds sont des gris colorés différents. `jumeaux` : l'article j est la MÊME paire, sur le même
// fond, que l'article i (photographiée deux fois, séparée par une pause) ⇒ « semblable ».
// Rend [{ article, k, params, heure }] dans l'ordre de prise.
// `fondCommun` : la même table pour toutes les paires ; `intrus` : [a, b] ⇒ une photo de la paire a prise AU MILIEU de la séance
// de b (l'heure dit b, la photo dit a) ⇒ « à vérifier ».
function jeu({ n = 10, min = 6, max = 14, graine = 7, debut = Date.UTC(2026, 11, 9, 9, 0, 0), pause = 4 * 60e3, jumeaux = null, fondCommun = false, intrus = null } = {}) {
  const r = alea(graine); const out = []; let t = debut; const arts = [];
  const table = hsl(30, 0.1, 0.28);
  for (let a = 0; a < n; a++) {
    const teinte = (a * 360) / n + r() * 8;
    let art = { dessus: hsl(teinte, 0.62, 0.55), semelle: hsl(teinte, 0.08, 0.9), fond: hsl((teinte + 180 + r() * 40) % 360, 0.16, 0.22 + r() * 0.1) };
    if (fondCommun) art.fond = table;
    if (jumeaux && jumeaux[1] === a) art = arts[jumeaux[0]];
    arts.push(art);
    const nb = min + Math.floor(r() * (max - min + 1));
    for (let k = 0; k < nb; k++) {
      const etiquette = k === nb - 1;
      out.push({ article: a, k, heure: t, params: { ...art, angle: (r() - 0.5) * 0.9, echelle: 0.62 + r() * 0.3, dx: (r() - 0.5) * 0.16, dy: (r() - 0.5) * 0.12, lumiere: 0.85 + r() * 0.3, graine: Math.floor(r() * 1e9) + 1, etiquette } });
      t += 4e3 + Math.floor(r() * 9e3);
      if (intrus && intrus[1] === a && k === Math.floor(nb / 2) && arts[intrus[0]]) {
        out.push({ article: intrus[0], k: 99, intrus: true, heure: t, params: { ...arts[intrus[0]], angle: 0.1, echelle: 0.75, dx: 0, dy: 0, lumiere: 1, graine: 4242 + a, etiquette: false } });
        t += 6e3;
      }
    }
    t += pause + Math.floor(r() * 3 * 60e3);
  }
  return out;
}

function rgbaDe(params, w = 96, h = 72) { const d = new Uint8ClampedArray(w * h * 4); dessiner(d, w, h, params); return d; }

module.exports = { alea, hsl, dessiner, jeu, rgbaDe };
