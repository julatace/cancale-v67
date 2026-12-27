// ── LE POINT D'UN MEMBRE SUR LA CARTE (26 déc.) ─────────────────────────────
// Julien : « il faut bien préciser que c'est pas la position exacte… c'est un point aléatoire dans la ville ».
// La base ne reçoit et ne rend toujours QUE la ville arrondie à 0,05° (018) : le point est posé ICI, à l'affichage, à une
// distance de 1 à 3 km de ce centre, dans une direction tirée du `pid` PUBLIC. Le même membre a donc toujours le même point
// (il ne « bouge » pas d'une ouverture à l'autre) et le retrouver ne dit rien de plus que sa ville : le tirage ne lit rien d'autre.
import { distanceKm, RAYON_PRES_KM } from './regles.js';

export const RAYON_MIN_KM = 1, RAYON_MAX_KM = 3;
const KM_PAR_DEGRE = 111.32;
// Deux tirages indépendants dans [0, 1[ à partir du pid (FNV-1a, puis un mélange final).
function tirage(texte, sel) {
  let h = 2166136261 ^ sel;
  for (const c of String(texte)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const centre = (x) => Math.round(Number(x) * 20) / 20;   // jamais plus fin que la ville, même si une base rendait plus précis

export function pointAuHasard(p) {
  const lat = Number(p && p.lat), lon = Number(p && p.lon);
  if (!p || p.lat == null || p.lon == null || !p.pid || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const la = centre(lat), lo = centre(lon);
  const angle = tirage(p.pid, 17) * 2 * Math.PI;
  const km = RAYON_MIN_KM + tirage(p.pid, 90001) * (RAYON_MAX_KM - RAYON_MIN_KM);
  const cos = Math.max(0.05, Math.cos((la * Math.PI) / 180));
  return { lat: la + (km * Math.cos(angle)) / KM_PAR_DEGRE, lon: lo + (km * Math.sin(angle)) / (KM_PAR_DEGRE * cos) };
}

// Une épingle PAR MEMBRE (la même forme que `cellules`, pour les mêmes regroupements au zoom). « Près de toi » se mesure
// toujours de ville à ville, jamais entre deux points tirés au hasard.
export function epingles(profils, moi) {
  const ici = moi && moi.lat != null && Number.isFinite(Number(moi.lat)) ? { lat: Number(moi.lat), lon: Number(moi.lon) } : null;
  const out = [];
  for (const p of profils || []) {
    const pt = pointAuHasard(p);
    if (!pt) continue;
    out.push({ cle: String(p.pid), ...pt, personnes: [p], villes: [p.ville], moi: !!p.moi,
      pres: !!ici && !p.moi && distanceKm(ici, { lat: Number(p.lat), lon: Number(p.lon) }) <= RAYON_PRES_KM });
  }
  return out;
}
