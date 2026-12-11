// ── src/ebay/preuvesRetour.js — LES PHOTOS DU COLIS D'UNE VENTE eBAY, pour le contrôle d'un retour ──
// (9 déc., lot ebay-retour-video) La « photo preuve à l'emballage » (lot photo-preuve-colis, src/preuveColis.js,
// `photosPreuveDe`) est faite par un autre chantier. Tant qu'elle n'est pas fusionnée, `import.meta.glob` rend {}
// et ce module se replie PROPREMENT sur la photo du carton (src/photoCarton.js) — qui, sur main, ne range pas
// encore eBay : l'écran dit alors « pas de photo du colis pour eBay », jamais « aucune » à la place de « pas su ».
// Trois états : { etat: 'lu', photos } · { etat: 'pas-su' } · { etat: 'non-gere' | 'sans-identite' }.
import { idPhotoCarton, photoCartonDe } from '../photoCarton.js';

const MODULES = import.meta.glob('../preuveColis.js');

export async function photosPreuveRetour(orderId) {
  const tx = String(orderId == null ? '' : orderId).trim();
  if (!tx) return { etat: 'sans-identite', photos: [] };
  const charger = MODULES['../preuveColis.js'];
  if (charger) {
    try {
      const m = await charger();
      if (m && typeof m.photosPreuveDe === 'function') {
        // Une commande que la règle de preuve ne sait pas désigner rend [] : ce n'est pas « aucune photo ».
        if (typeof m.identitePreuve === 'function' && !m.identitePreuve({ site: 'ebay', tx })) return { etat: 'non-gere', photos: [] };
        const l = await m.photosPreuveDe({ site: 'ebay', tx });
        return Array.isArray(l) ? { etat: 'lu', photos: l.filter((p) => p && p.src).slice(0, 2) } : { etat: 'pas-su', photos: [] };
      }
    } catch (_) { return { etat: 'pas-su', photos: [] }; }
  }
  if (!idPhotoCarton('ebay', tx)) return { etat: 'non-gere', photos: [] };
  let v = null; try { v = await photoCartonDe(tx, 'ebay'); } catch (_) { v = null; }
  if (v == null) return { etat: 'pas-su', photos: [] };
  return { etat: 'lu', photos: v && v.src ? [{ src: v.src, at: v.at || null, rang: 1 }] : [] };
}
