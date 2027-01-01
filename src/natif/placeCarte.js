// ── LA PLACE DES REPÈRES (31 déc.) — module pur, lu par la carte (CartePoints) ET par son attente (CarteRetraitsOrdi) ──
// Avant, l'attente posait les repères « à peu près » : au dessin du fond, ils sautaient. Ici la MÊME projection (Web Mercator, tuiles de 512) et le MÊME
// cadrage que `fitBounds` : le repère est à sa place définitive dès la première image. Et la règle qui réunit deux repères qui se toucheraient.
const rad = Math.PI / 180;
export const mercator = (lat, lon) => { const s = Math.sin(Math.max(-85.05, Math.min(85.05, Number(lat))) * rad); return { x: (Number(lon) + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) }; };
export const margesDe = (m) => (m && typeof m === 'object' ? { top: 0, bottom: 0, left: 0, right: 0, ...m } : { top: Number(m) || 0, bottom: Number(m) || 0, left: Number(m) || 0, right: Number(m) || 0 });
// `cible` : les points cadrés ; `tous` : ceux qu'on place. Rend [{ r, x, y }] en px (null : boîte trop petite).
export function placerReperes({ cible, tous, largeur, hauteur, marge, zoomMax = 13.5 }) {
  const m = margesDe(marge), L = largeur - m.left - m.right, H = hauteur - m.top - m.bottom; if (!cible.length || L <= 0 || H <= 0) return null;
  const P = cible.map((r) => mercator(r.lat, r.lon)), x0 = Math.min(...P.map((p) => p.x)), x1 = Math.max(...P.map((p) => p.x)), y0 = Math.min(...P.map((p) => p.y)), y1 = Math.max(...P.map((p) => p.y));
  const e = Math.min(x1 > x0 ? L / (x1 - x0) : Infinity, y1 > y0 ? H / (y1 - y0) : Infinity, 512 * 2 ** zoomMax);
  return tous.map((r) => { const p = mercator(r.lat, r.lon); return { r, x: m.left + L / 2 + (p.x - (x0 + x1) / 2) * e, y: m.top + H / 2 + (p.y - (y0 + y1) / 2) * e }; });
}
export const ECART_X = 52, ECART_Y = 32;
// Deux repères qui se toucheraient n'en font qu'un, avec leur somme. `places` : [{ cle, n, x, y }] ⇒ [{ ...premier, n, cles }].
export function reunir(places) {
  const out = [];
  for (const p of places) { const v = out.find((y) => Math.abs(y.x - p.x) < ECART_X && Math.abs(y.y - p.y) < ECART_Y); if (v) { v.n += Number(p.n) || 0; v.cles.push(p.cle); } else out.push({ ...p, n: Number(p.n) || 0, cles: [p.cle] }); }
  return out;
}
