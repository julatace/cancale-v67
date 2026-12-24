// « PHOTOS EN VRAC » — LES CALCULS D'UNE PHOTO DÉCODÉE (23 déc. 2026). PUR : partagé par le worker (src/serie/vrac/vrac.worker.js)
// et la page (sans worker). `petite` : les octets d'une copie ≈ 96 px ; `grande` : ceux de la photo (≤ 1600 px) pour la marque.
import { empreinte } from './empreinte.js';
import { lireFiligraneImage } from '../../enAttente/filigrane.js';

export function calculerEmpreinte(petite) { return petite ? empreinte(petite.data, petite.w, petite.h) : null; }
// Le SÉPARATEUR lu par la règle du scanner (l'ancienne marque, qui porte le N°) ; rien lu ⇒ null (jamais une preuve d'absence).
export function lireSeparateur(grande) {
  if (!grande) return null;
  try { const r = lireFiligraneImage(grande.data, grande.w, grande.h); return r && r.etat === 'lu' && /^\d{1,7}$/.test(String(r.numero || '')) ? { numero: String(r.numero) } : null; } catch (_) { return null; }
}
