// ── LE MOIS DES CHIFFRES DU WIDGET, À L'HEURE DE PARIS (30 nov., lot benefices-jours) ──────────
// Le widget n'affiche la photo de l'app (`widget_stats` : vendu du mois, nombre de ventes) que si
// elle est DU MOIS EN COURS (mois de Paris). La règle du mois d'un instant est celle de l'app
// (src/dateParis.js, `moisParis`) : jamais `toISOString().slice(0, 7)` (le mois UTC).
import { moisParis } from '../../src/dateParis.js';

// Le mois d'une photo `widget_stats` : celui que l'app y écrit (`ym`), sinon le mois de Paris de
// son heure (`updatedAt`) ; null si rien ne se lit (photo refusée, jamais devinée).
export const moisPhotoWidget = (snap) => {
  if (!snap || typeof snap !== 'object') return null;
  if (/^\d{4}-\d{2}$/.test(String(snap.ym || ''))) return String(snap.ym);
  if (!snap.updatedAt) return null;
  const t = Date.parse(String(snap.updatedAt));
  return Number.isFinite(t) ? (moisParis(t) || null) : null;
};

// Le mois de Paris d'une vente vue par e-mail (`receivedAt`, ISO) ; '' si illisible.
export const moisVenteEmail = (receivedAt) => {
  const t = Date.parse(String(receivedAt || ''));
  return Number.isFinite(t) ? moisParis(t) : '';
};
