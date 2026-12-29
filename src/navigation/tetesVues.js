// ── src/navigation/tetesVues.js — LA TÊTE QUE CHAQUE ÉCRAN A EUE LA DERNIÈRE FOIS (26 déc. 2026, chargement à sa place) ───────────
// Julien : « Au chargement, c'est pas possible, les boutons ont une place précise. » Un écran d'un site (Annonces, Ventes, Achats,
// Messages) porte SA tête d'espace (« ‹ » à gauche, « ⋯ » à droite, 60 px) ou non selon les sites prouvés — su seulement après des
// lectures. L'appareil retient ce qui a été dessiné : la forme d'avant l'app (public/demarrage-titres.js) et la coque (`attenteEsp`,
// App.jsx) posent la MÊME tête dès la première image. Une préférence d'affichage de l'appareil, réécrite à chaque écran posé ; rien de
// métier. { 'ventes:toutes': 'vinted' | 'ebay' | … | '' (le niveau 1, aucune tête d'espace) } ; absent = pas su.
import { ongletDeLEcran } from './espaces.js';
export const CLE_TETES = 'vrm_tetes_vues';
// L'écran ⇒ sa clé : l'onglet et le site de SON filtre (« toutes » quand il n'en a pas). La même que public/demarrage-titres.js.
export function cleTete(tab, sub, zone = '') {
  if (tab === 'messages' && zone === 'favoris') return 'favoris';
  const r = ongletDeLEcran(tab, sub);
  return r ? tab + ':' + r.site : '';
}
const lire = (st) => { try { const o = JSON.parse((st && st.getItem(CLE_TETES)) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; } };
// Le site de la tête (« vinted »…), '' (aucune), ou undefined (jamais vu).
export function teteVue(stockage, cle) { const v = cle ? lire(stockage)[cle] : undefined; return typeof v === 'string' ? v : undefined; }
export function noterTete(stockage, cle, site) {
  if (!stockage || !cle) return false;
  const o = lire(stockage), v = String(site || '');
  if (o[cle] === v) return false;
  try { stockage.setItem(CLE_TETES, JSON.stringify({ ...o, [cle]: v })); return true; } catch (_) { return false; }
}
// (28 déc., v18-visuel2 — Julien : « ça bouge dans tous les sens ») Les sites SUS : la tête de CHAQUE écran d'un site est notée, pas
// seulement celle de l'écran montré. Avant, la première visite de Ventes (Aujourd'hui vu d'abord) n'avait rien de noté : la forme d'avant
// l'app posait la tête d'un espace (« ‹ », la loupe seule), l'écran vrai celle du niveau 1 (loupe, Messages, « ⋯ », Menu) — le « ? » et la
// loupe glissaient de 38 à 86 px. `espaceDe(tab, sub, zone)` : le site de l'espace que l'app montrerait (src/navigation/espaces.js
// `espaceCourant`, avec SES sites), '' pour le niveau 1. Une seule écriture ; rien de métier.
const ECRANS_TETE = Object.freeze(['ventes', 'messages', 'annonces', 'achats']);
const SUBS_TETE = Object.freeze([undefined, 'vinted', 'ebay', 'leboncoin', 'vestiaire']);
export function noterTetesSues(stockage, espaceDe) {
  if (!stockage || typeof espaceDe !== 'function') return false;
  const o = lire(stockage), n = { ...o };
  const poser = (tab, sub, zone) => { const cle = cleTete(tab, sub, zone); if (!cle) return; const v = espaceDe(tab, sub, zone); if (typeof v === 'string') n[cle] = v; };
  for (const tab of ECRANS_TETE) for (const sub of SUBS_TETE) poser(tab, sub, '');
  poser('messages', undefined, 'favoris');
  const j = JSON.stringify(n);
  if (j === JSON.stringify(o)) return false;
  try { stockage.setItem(CLE_TETES, j); return true; } catch (_) { return false; }
}
