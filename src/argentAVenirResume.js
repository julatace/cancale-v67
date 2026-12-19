// ════════════════════════════════════════════════════════════════════════════
//  « ARGENT À VENIR » — LE RÉSUMÉ DE LA CARTE (17 déc. 2026, budget-ventes)
//  Sorti tel quel de src/ArgentAVenirEcran.jsx, qui le réexporte : la couverture du total (ce qui manque, nommé), les étapes
//  en une ligne, et l'ouverture de l'écran. La carte de Ventes, de Ma journée et d'Argent ne lit que ça ; l'écran lui-même se
//  charge à son ouverture (src/App.jsx `ArgentAVenirEcran`, à la demande).
// ════════════════════════════════════════════════════════════════════════════
import { tr } from './i18n/index.js';
import { montant } from './format.js';
import { ETAPES_A_VENIR } from './argentAVenir.js';
// La feuille de style de la carte ET de l'écran : chargée avec le résumé (la carte est sur Ventes, Ma journée, Argent), au même
// rang qu'avant dans App.jsx ; l'écran l'importe aussi (une seule feuille).
import './styles-avenir.css';

// La couverture du total : ce qui manque, nommé ; rien quand tout est lu.
export function couvertureAVenir(A) {
  if (!A) return [];
  const out = [];
  const nc = A.nonComptees || [];
  if ((A.manque || []).length) out.push({ cle: 'manque', texte: tr('avenir.sansLu', { x: A.manque.join(', ') }) });
  const dev = nc.filter((x) => x.sorte === 'devise');
  if (dev.length) out.push({ cle: 'devise', n: dev.length, texte: tr('avenir.devise', { n: dev.length, d: [...new Set(dev.map((x) => x.devise || '?'))].join(', ') }) });
  const ill = nc.filter((x) => x.sorte !== 'devise');
  if (ill.length) out.push({ cle: 'illisible', n: ill.length, texte: tr('avenir.illisible', { n: ill.length }) });
  if (A.estimes && A.estimes.n > 0) out.push({ cle: 'estime', n: A.estimes.n, texte: tr('avenir.estime', { n: A.estimes.n, m: montant(A.estimes.eur) }) });
  return out;
}


// ── LE RÉSUMÉ COMPACT (Ventes, Ma journée, Argent) : le total, sa couverture, les étapes en une ligne. ──
// Toute la carte se touche et ouvre l'écran (`onOuvrir`). Les data-* d'avant restent (bancs, instantané).
export function resumeEtapes(A, plateforme = null) {
  if (!A || !Array.isArray(A.lignes)) return [];
  const dans = (l) => !plateforme || l.plateforme === plateforme;
  const out = [];
  for (const k of ETAPES_A_VENIR) {
    const n = A.lignes.filter((l) => dans(l) && (l.etape || 'autre') === k).length;
    if (n) out.push({ cle: k, n, texte: tr('avenir.court.' + k, { n }) });
  }
  const nb = A.bloquees && Array.isArray(A.bloquees.lignes) ? A.bloquees.lignes.filter(dans).length : 0;
  if (nb) out.push({ cle: 'bloquee', n: nb, texte: tr('avenir.court.bloquee', { n: nb }) });
  return out;
}
// Ouvrir l'écran depuis n'importe où (la coque l'écoute et le monte).
export const ouvrirArgentAVenir = () => { try { window.dispatchEvent(new CustomEvent('vrm:argent-a-venir')); } catch (_) {} };
export { ETAPES_A_VENIR };
