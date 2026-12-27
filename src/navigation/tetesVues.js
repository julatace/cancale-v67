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
