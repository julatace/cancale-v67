// ── LE NOM DU PAPIER, TEL QU'IL SORTIRA (9 déc., lot thermique-imprimante) ──
// La pastille disait « Thermique · 10×15 » quel que soit le rouleau (Dymo 4XL, Brother 62 mm, 4×6 pouces…) :
// `impr.format.thermique` porte maintenant `{papier}`, le nom COURT du papier choisi dans `vrm_impression`
// (`nomCourtPapier`, le même réglage que l'impression lit — §11). Tous les endroits qui nomment le format du lot
// passent par ici ; un `impr.format.${…}` écrit à la main est refusé par `audit-thermique-imprimante`.
import { tr } from '../i18n/index.js';
import { CLE_IMPRESSION, reglageImpression, nomCourtPapier } from './thermique.js';

const lireReglage = () => {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem(CLE_IMPRESSION) : null; return reglageImpression(v ? JSON.parse(v) : null); } catch (_) { return reglageImpression(null); }
};
export const papierCourtChoisi = (reg) => nomCourtPapier(reg || lireReglage());
export const nomFormatImpression = (format, reg = null) => (String(format) === 'thermique'
  ? tr('impr.format.thermique', { papier: papierCourtChoisi(reg) })
  : tr(`impr.format.${format}`));
