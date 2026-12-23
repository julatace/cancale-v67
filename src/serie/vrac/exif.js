// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » — L'HEURE DE PRISE DE VUE (23 déc. 2026, photos-en-vrac ; docs/passation/2026-12-23-photos-en-vrac.md)
//  Module PUR (aucun DOM) : le début d'un JPEG (≤ 256 Ko suffisent, l'EXIF est en tête) ⇒ l'heure de prise de vue
//  (`DateTimeOriginal`, 0x9003 ; ses fractions 0x9291 et son décalage 0x9011 s'ils sont là), sinon `DateTime` (0x0132).
//  Rend un nombre de millisecondes (une horloge RELATIVE : seule la différence entre deux photos sert) ou null — jamais
//  une heure devinée. Pas de JPEG, pas d'EXIF, une date illisible ⇒ null (« pas su » : `lastModified` prendra le relais).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const OCTETS_EXIF = 262144;

function lireAscii(v, off, n) { let s = ''; for (let k = 0; k < n && off + k < v.byteLength; k++) { const c = v.getUint8(off + k); if (!c) break; s += String.fromCharCode(c); } return s; }

// « 2026:12:23 14:05:09 » (+ « 123 » de fractions, + « +01:00 ») ⇒ ms ; illisible ⇒ null.
export function dateExifVersMs(txt, fractions = '', decalage = '') {
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(txt || '').trim());
  if (!m) return null;
  const [an, mo, j, h, mi, s] = m.slice(1).map(Number);
  if (an < 1990 || mo < 1 || mo > 12 || j < 1 || j > 31 || h > 23 || mi > 59 || s > 60) return null;
  let ms = Date.UTC(an, mo - 1, j, h, mi, s);
  const f = /^\d{1,3}/.exec(String(fractions || '').trim()); if (f) ms += Math.round(Number('0.' + f[0]) * 1000);
  const d = /^([+-])(\d{2}):(\d{2})$/.exec(String(decalage || '').trim()); if (d) ms -= (d[1] === '-' ? -1 : 1) * (Number(d[2]) * 60 + Number(d[3])) * 60000;
  return Number.isFinite(ms) ? ms : null;
}

// Les entrées d'un IFD ⇒ { [tag]: { type, n, off } } (off : où lire la valeur, déjà résolu).
function entrees(v, tiff, ifd, le) {
  const out = {};
  if (ifd < 0 || tiff + ifd + 2 > v.byteLength) return out;
  const n = v.getUint16(tiff + ifd, le);
  for (let k = 0; k < n && k < 400; k++) {
    const e = tiff + ifd + 2 + k * 12; if (e + 12 > v.byteLength) break;
    const tag = v.getUint16(e, le), type = v.getUint16(e + 2, le), cnt = v.getUint32(e + 4, le);
    const taille = ({ 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 })[type] || 1;
    const off = cnt * taille > 4 ? tiff + v.getUint32(e + 8, le) : e + 8;
    out[tag] = { type, n: cnt, off };
  }
  return out;
}

// `buffer` : ArrayBuffer (le début du fichier). Rend { ms, source: 'exif' } ou null.
export function heureExif(buffer) {
  if (!buffer || !(buffer.byteLength > 4)) return null;
  const v = new DataView(buffer);
  if (v.getUint16(0) !== 0xFFD8) return null;
  let p = 2;
  while (p + 4 <= v.byteLength) {
    if (v.getUint8(p) !== 0xFF) return null;
    const mk = v.getUint8(p + 1);
    if (mk === 0xD9 || mk === 0xDA) return null;            // fin d'image, ou début des pixels : aucun EXIF avant
    const len = v.getUint16(p + 2);
    if (mk === 0xE1 && lireAscii(v, p + 4, 4) === 'Exif') {
      const tiff = p + 10; if (tiff + 8 > v.byteLength) return null;
      const bo = v.getUint16(tiff); const le = bo === 0x4949; if (!le && bo !== 0x4D4D) return null;
      const ifd0 = entrees(v, tiff, v.getUint32(tiff + 4, le), le);
      let txt = '', frac = '', dec = '';
      const ptr = ifd0[0x8769];
      if (ptr) {
        const ex = entrees(v, tiff, v.getUint32(ptr.off, le), le);
        if (ex[0x9003]) txt = lireAscii(v, ex[0x9003].off, ex[0x9003].n);
        if (ex[0x9291]) frac = lireAscii(v, ex[0x9291].off, ex[0x9291].n);
        if (ex[0x9011]) dec = lireAscii(v, ex[0x9011].off, ex[0x9011].n);
      }
      if (!txt && ifd0[0x0132]) txt = lireAscii(v, ifd0[0x0132].off, ifd0[0x0132].n);
      const ms = dateExifVersMs(txt, frac, dec);
      return ms == null ? null : { ms, source: 'exif' };
    }
    p += 2 + len;
  }
  return null;
}

// Pour le banc et la mesure : un segment APP1 EXIF minimal portant `DateTimeOriginal` (big-endian), à glisser après FFD8.
export function segmentExif(txt) {
  const s = String(txt).slice(0, 19) + '\0';           // 20 octets
  const tiff = [0x4D, 0x4D, 0, 42, 0, 0, 0, 8];
  const u16 = (x) => [(x >> 8) & 255, x & 255], u32 = (x) => [(x >>> 24) & 255, (x >> 16) & 255, (x >> 8) & 255, x & 255];
  const ifd0 = [...u16(1), ...u16(0x8769), ...u16(4), ...u32(1), ...u32(26), ...u32(0)];   // 8 + 18 = 26
  const exif = [...u16(1), ...u16(0x9003), ...u16(2), ...u32(20), ...u32(44), ...u32(0)];  // 26 + 18 = 44
  const val = [...s].map((c) => c.charCodeAt(0));
  const corps = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff, ...ifd0, ...exif, ...val];
  return [0xFF, 0xE1, ...u16(corps.length + 2), ...corps];
}
