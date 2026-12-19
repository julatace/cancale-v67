// ════════════════════════════════════════════════════════════════════════════
//  ÉTIQUETTES DE COLIS INVENTÉES (18 déc., lot scanner-colis) — partagé par scripts/audit-scanner-reconnaissance.cjs
//  et le banc scripts/bancs/scanner-lecture.cjs. Les codes sont GÉNÉRÉS par zxing-cpp (paquet `zxing-wasm`, le même
//  moteur que le lecteur de l'app), les n° sont INVENTÉS (dépôt public : aucune donnée réelle). Une scène = une étiquette
//  blanche posée sur une table, vue par une caméra : sous-échantillonnée (le module tombe entre deux pixels), inclinée,
//  bruitée ; `inverse` = l'écran d'un téléphone en mode sombre (clair sur sombre).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const ZW = path.join(RACINE, 'node_modules', 'zxing-wasm', 'dist');
const imp = (p) => import(pathToFileURL(p).href);

let modules = null;
async function zxing() {
  if (modules) return modules;
  const W = await imp(path.join(ZW, 'es', 'writer', 'index.js')), R = await imp(path.join(ZW, 'es', 'reader', 'index.js'));
  W.prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync(path.join(ZW, 'writer', 'zxing_writer.wasm')) }, fireImmediately: true });
  R.prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync(path.join(ZW, 'reader', 'zxing_reader.wasm')) }, fireImmediately: true });
  modules = { W, R };
  return modules;
}

// UPU S10 : la clé de contrôle (la règle de src/scanColis.js), pour INVENTER des n° valides.
const cleS10 = (h) => { const P = [8, 6, 4, 2, 3, 5, 9, 7]; let t = 0; for (let i = 0; i < 8; i++) t += Number(h[i]) * P[i]; const c = 11 - (t % 11); return c === 10 ? 0 : c === 11 ? 5 : c; };
const s10 = (huit, pre = 'XW', suf = 'TS') => pre + huit + cleS10(huit) + suf;

const UN_D = new Set(['Code128', 'Code39', 'ITF', 'EAN13']);
// label : { l, h (mm), elements: [{ texte, format, x, y, mod (mm par module), h (mm, codes 1D) }], textes: [{ x, y, l, h }] }
// Rend { width, height, gris: Uint8ClampedArray (un octet par pixel) }.
async function scene(label, { Wf = 720, Hf = 1280, pxmm = 6, ang = 0.03, inverse = false, cy = 0.46, sansCodes = false } = {}) {
  const { W } = await zxing();
  const syms = new Map();
  for (const e of sansCodes ? [] : label.elements) { const w = await W.writeBarcode(e.texte, { format: e.format, scale: 1 }); if (w.error) throw new Error(e.texte + ' : ' + w.error); syms.set(e, w.symbol); }
  const g = new Uint8ClampedArray(Wf * Hf);
  const ca = Math.cos(ang), sa = Math.sin(ang), X0 = Wf / 2, Y0 = Hf * cy, SS = 2, FOND = 245, ENCRE = 25;
  const val = (u, v) => {
    if (u < 0 || v < 0 || u > label.l || v > label.h) return null;
    for (const e of label.elements) {
      const s = syms.get(e); if (!s) continue;
      const un = UN_D.has(e.format), lw = s.width * e.mod, lh = un ? e.h : s.height * e.mod;
      if (u >= e.x && u < e.x + lw && v >= e.y && v < e.y + lh) {
        const i = Math.floor((u - e.x) / e.mod), j = un ? 0 : Math.floor((v - e.y) / e.mod);
        return s.data[Math.min(s.height - 1, j) * s.width + Math.min(s.width - 1, i)] ? FOND : ENCRE;
      }
    }
    for (const t of label.textes || []) if (u >= t.x && u < t.x + t.l && v >= t.y && v < t.y + t.h) return ((Math.floor(u * 1.3) + Math.floor(v * 0.7)) % 3) ? 70 : FOND;
    return FOND;
  };
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let y = 0; y < Hf; y++) for (let x = 0; x < Wf; x++) {
    let acc = 0;
    for (let a = 0; a < SS; a++) for (let b = 0; b < SS; b++) {
      const px = x + (a + 0.5) / SS - X0, py = y + (b + 0.5) / SS - Y0;
      const u = (ca * px + sa * py) / pxmm + label.l / 2, v = (-sa * px + ca * py) / pxmm + label.h / 2;
      const w = val(u, v); acc += w == null ? 92 + 22 * Math.sin(x * 0.05) * Math.cos(y * 0.031) : w;
    }
    let l = acc / (SS * SS) + (rnd() - 0.5) * 10; if (inverse) l = 255 - l;
    g[y * Wf + x] = l;
  }
  return { width: Wf, height: Hf, gris: g };
}
// En RGBA (pour `readBarcodes`).
const rgba = (s) => { const o = new Uint8ClampedArray(s.width * s.height * 4); for (let i = 0; i < s.gris.length; i++) { const j = i * 4; o[j] = o[j + 1] = o[j + 2] = s.gris[i]; o[j + 3] = 255; } return { width: s.width, height: s.height, data: o }; };

// Les dispositions (inspirées des étiquettes réelles : plusieurs codes par étiquette), à remplir de n° inventés.
const ETIQUETTES = {
  // Un code de tri en DataMatrix À CÔTÉ du Code 128 du n° de suivi (Chronopost, DPD, Vinted Go…).
  transporteur: (n128) => ({ l: 100, h: 60, elements: [
    { texte: '250 X42 TRI 0750 B 001 0003', format: 'DataMatrix', x: 4, y: 12, mod: 0.6 },
    { texte: n128, format: 'Code128', x: 30, y: 15, mod: 0.38, h: 18 }], textes: [{ x: 30, y: 38, l: 60, h: 14 }] }),
  // Mondial Relay : un petit code de tri, puis le grand Code 128 de 26 chiffres.
  mondialrelay: (huit) => ({ l: 100, h: 70, elements: [
    { texte: 'R07X', format: 'Code128', x: 10, y: 6, mod: 0.33, h: 9 },
    { texte: '55' + huit + '0000000000000012', format: 'Code128', x: 6, y: 30, mod: 0.5, h: 22 }], textes: [{ x: 8, y: 56, l: 60, h: 10 }] }),
  // Colissimo : le GeoLabel (Code 128 « % ») et le DataMatrix qui porte l'ID13.
  colissimo: (id13) => ({ l: 100, h: 80, elements: [
    { texte: '%007500111' + id13.slice(0, 12) + '250250', format: 'Code128', x: 8, y: 6, mod: 0.33, h: 14 },
    { texte: 'FR75001 ' + id13 + ' 0250 X', format: 'DataMatrix', x: 66, y: 30, mod: 0.6 }], textes: [{ x: 8, y: 30, l: 50, h: 40 }] }),
  // Relais Colis : un QR de tri, le Code 128 du n° de colis.
  relaiscolis: (n) => ({ l: 100, h: 60, elements: [
    { texte: 'RC TRI 35 0042', format: 'QRCode', x: 4, y: 10, mod: 0.7 },
    { texte: n, format: 'Code128', x: 32, y: 14, mod: 0.38, h: 18 }], textes: [{ x: 32, y: 36, l: 60, h: 12 }] }),
  // Vinted Go / InPost : un DataMatrix de tri, le Code 128 du n° de colis (24 chiffres).
  vintedgo: (n) => ({ l: 100, h: 60, elements: [
    { texte: 'VGO 0750 L 12', format: 'DataMatrix', x: 4, y: 12, mod: 0.6 },
    { texte: n, format: 'Code128', x: 26, y: 15, mod: 0.32, h: 18 }], textes: [{ x: 26, y: 38, l: 60, h: 12 }] }),
  // DPD : le Code 128 « % » (code postal + n° de colis à 14 chiffres + service + pays).
  dpd: (quatorze) => ({ l: 100, h: 60, elements: [
    { texte: '%0035260' + quatorze + '101250', format: 'Code128', x: 6, y: 14, mod: 0.33, h: 20 }], textes: [{ x: 6, y: 38, l: 70, h: 12 }] }),
  // Le code de retrait en QR (l'écran de l'app du transporteur).
  retrait: (code) => ({ l: 60, h: 60, elements: [{ texte: code, format: 'QRCode', x: 15, y: 15, mod: 1.2 }] }),
};

module.exports = { zxing, scene, rgba, ETIQUETTES, cleS10, s10 };
